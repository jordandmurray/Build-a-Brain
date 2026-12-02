// ---------- DATA ----------
// Each object has a "family": objects that look alike when blurred.
// A wrong guess is remembered per family and shows up in later objects of that family.
// To use real photos, replace `emoji` with `img: "images/mug.png"` and update render().
const SCENES = [
  {
    title: "Kitchen counter",
    objects: [
      { emoji: "☕", family: "drinkware", truth: "coffee mug", options: ["coffee mug", "beer stein", "teapot"] },
      { emoji: "🔦", family: "light", truth: "flashlight", options: ["flashlight", "candle", "bottle"] }
    ]
  },
  {
    title: "Garage shelf",
    objects: [
      { emoji: "🔨", family: "tool", truth: "hammer", options: ["hammer", "axe", "pickaxe"] },
      { emoji: "🍺", family: "drinkware", truth: "beer stein", options: ["beer stein", "coffee mug", "paint can"] }
    ]
  },
  {
    title: "Camping trip",
    objects: [
      { emoji: "🕯️", family: "light", truth: "candle", options: ["candle", "flashlight", "marker"] },
      { emoji: "🪓", family: "tool", truth: "axe", options: ["axe", "hammer", "shovel"] },
      { emoji: "🫖", family: "drinkware", truth: "teapot", options: ["teapot", "coffee mug", "kettle"] }
    ]
  }
];

// ---------- STATE ----------
let state;
function resetState() {
  state = { scene: 0, obj: 0, memory: {}, log: [], locked: false };
}

// ---------- ELEMENTS ----------
const stage = document.getElementById("stage");
const sceneTitle = document.getElementById("scene-title");
const menu = document.getElementById("menu");
const endScreen = document.getElementById("end");
const summary = document.getElementById("summary");
const logList = document.getElementById("log");

// ---------- RENDER ----------
function renderScene() {
  const scene = SCENES[state.scene];
  sceneTitle.textContent = `Scene ${state.scene + 1} of ${SCENES.length}: ${scene.title}`;
  stage.innerHTML = "";
  scene.objects.forEach((o, i) => {
    const el = document.createElement("div");
    el.className = "obj";
    el.dataset.index = i;
    el.innerHTML = `<div class="shape">${o.emoji}</div><div class="caption"></div>`;
    el.addEventListener("mouseenter", () => openMenu(i));
    el.addEventListener("click", () => openMenu(i));
    stage.appendChild(el);
  });
  updateActive();
}

function updateActive() {
  document.querySelectorAll(".obj").forEach((el) => {
    el.classList.toggle("active", Number(el.dataset.index) === state.obj && !state.locked);
  });
}

// ---------- OPTIONS (this is where memory changes perception) ----------
function buildOptions(o) {
  let opts = [...o.options];
  const remembered = state.memory[o.family];
  let usedMemory = false;
  if (remembered && remembered !== o.truth) {
    // Put the earlier wrong label first, even if it doesn't really fit.
    opts = opts.filter((x) => x !== remembered);
    if (opts.length >= 3) {
      // drop one non-truth option to make room
      const drop = opts.findIndex((x) => x !== o.truth);
      opts.splice(drop, 1);
    }
    opts.unshift(remembered);
    usedMemory = true;
  } else {
    opts.sort(() => Math.random() - 0.5);
  }
  return { opts, remembered: usedMemory ? remembered : null };
}

// ---------- MENU ----------
function openMenu(i) {
  if (state.locked || i !== state.obj) return;
  const o = SCENES[state.scene].objects[i];
  const el = stage.children[i];
  const { opts, remembered } = buildOptions(o);

  menu.innerHTML = "";
  opts.forEach((label) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.addEventListener("click", () => choose(label, o, el, remembered));
    menu.appendChild(b);
  });

  const r = el.getBoundingClientRect();
  menu.style.left = `${Math.max(8, r.left + r.width / 2 - 85)}px`;
  menu.style.top = `${r.bottom + 12}px`;
  menu.classList.remove("hidden");
}

function closeMenu() { menu.classList.add("hidden"); }

// ---------- CHOICE ----------
function choose(label, o, el, remembered) {
  state.locked = true;
  closeMenu();
  const correct = label === o.truth;
  const carried = !correct && label === remembered;

  state.log.push({ truth: o.truth, chosen: label, correct, carried });
  if (!correct && !state.memory[o.family]) state.memory[o.family] = label;

  el.classList.add("revealed", "done");
  el.querySelector(".caption").textContent = `You said: ${label}`;
  updateActive();

  setTimeout(advance, 1500);
}

function advance() {
  state.locked = false;
  state.obj++;
  if (state.obj >= SCENES[state.scene].objects.length) {
    state.scene++;
    state.obj = 0;
    if (state.scene >= SCENES.length) return showEnd();
    renderScene();
  } else {
    updateActive();
  }
}

// ---------- END SCREEN ----------
function showEnd() {
  document.querySelector("main").classList.add("hidden");
  const wrong = state.log.filter((l) => !l.correct).length;
  const carried = state.log.filter((l) => l.carried).length;
  summary.textContent =
    `You misidentified ${wrong} of ${state.log.length} objects. ` +
    `${carried} of your later answers repeated an earlier mistake.`;
  logList.innerHTML = state.log
    .map((l) => {
      const note = l.correct ? "" : l.carried ? " (carried over from an earlier mistake)" : "";
      return `<li class="${l.correct ? "" : "bad"}">It was a <b>${l.truth}</b>. You said <b>${l.chosen}</b>.${note}</li>`;
    })
    .join("");
  endScreen.classList.remove("hidden");
}

document.getElementById("restart").addEventListener("click", start);
document.addEventListener("click", (e) => {
  if (!e.target.closest(".obj") && !e.target.closest("#menu")) closeMenu();
});

function start() {
  resetState();
  endScreen.classList.add("hidden");
  document.querySelector("main").classList.remove("hidden");
  renderScene();
}
start();
