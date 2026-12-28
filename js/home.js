const projects = [
  { name: "小米数字对讲机", image: "assets/project-radio.webp?v=20261228f", page: "project.html", imageFrame: { left: -292, top: 0, width: 651, height: 366 } },
  { name: "小米对讲机APP", image: "assets/project-app.webp?v=20261228f", page: "project-app.html", background: "#eeeeee", imageFrame: { left: 59, top: 36, width: 223, height: 457 } },
  { name: "小米运动对讲机", image: "assets/project-sport.webp?v=20261228f", page: "project-sport.html", background: "#2a2b2d", imageFrame: { left: 13, top: 57, width: 306, height: 332 } },
  { name: "小米车载对讲机", image: "assets/project-car.webp?v=20261228f", imageFrame: { left: 0, top: -1, width: 341, height: 381 } },
  { name: "独角兽设计规范", image: "assets/project-djs.webp?v=20261228f", page: "project-djs.html", imageFrame: { left: -12, top: 0, width: 365, height: 366 } },
  { name: "BEEBEST", image: "assets/project-beebest.webp?v=20261228f", page: "project-beebest.html", background: "#292a2c", imageFrame: { left: 53, top: 26, width: 236, height: 314 } },
  { name: "极蜂头盔耳机", image: "assets/project-helmet.webp?v=20261228f", imageFrame: { left: -6, top: 0, width: 354, height: 455 } },
  { name: "小米公网对讲机 Mini", image: "assets/project-mini.webp?v=20261228f", imageFrame: { left: -95, top: -56, width: 532, height: 422 } },
  { name: "极蜂官网", image: "assets/project-site.webp?v=20261228f", imageFrame: { left: -87, top: 0, width: 488, height: 366 } }
];

const magicWheel = createMagicWheel({
  wheel: document.getElementById("wheel"),
  toast: document.getElementById("toast"),
  projects,
  direction: "counterclockwise",
  onUnarmedWheel() { armRotation(); }
});

const snap = document.getElementById("snap");
const root = document.documentElement;

function syncLogo() {
  const progress = Math.min(1, Math.max(0, snap.scrollTop / snap.clientHeight));
  root.style.setProperty("--p", progress.toFixed(4));
}

if (root.classList.contains("at-work")) {
  snap.style.scrollBehavior = "auto";
  snap.scrollTop = snap.clientHeight;
  snap.style.scrollBehavior = "";
} else {
  const pinCover = () => {
    snap.scrollTop = 0;
    syncLogo();
  };
  pinCover();
  requestAnimationFrame(pinCover);
  const guardUntil = performance.now() + 400;
  const guard = () => {
    if (performance.now() > guardUntil) {
      snap.removeEventListener("scroll", guard);
      return;
    }
    if (snap.scrollTop !== 0) pinCover();
  };
  snap.addEventListener("scroll", guard);
}
syncLogo();
snap.addEventListener("scroll", syncLogo, { passive: true });

let armTimer = 0;

function syncWheelRun() {
  magicWheel.setRunning(snap.scrollTop > 1);
}

function armRotation() {
  clearTimeout(armTimer);
  armTimer = window.setTimeout(() => {
    magicWheel.setArmed(Math.abs(snap.scrollTop - snap.clientHeight) < 2);
  }, 180);
}

snap.addEventListener("scroll", () => {
  magicWheel.setArmed(false);
  syncWheelRun();
  armRotation();
}, { passive: true });
syncWheelRun();
if (Math.abs(snap.scrollTop - snap.clientHeight) < 2) armRotation();

document.getElementById("to-work").addEventListener("click", () => {
  snap.scrollTo({ top: snap.clientHeight, behavior: "smooth" });
});

document.getElementById("logo").addEventListener("click", (event) => {
  event.preventDefault();
  snap.scrollTo({ top: 0, behavior: "smooth" });
});

const drawer = document.getElementById("drawer");
function openDrawer() { drawer.classList.add("is-open"); }
function closeDrawer() { drawer.classList.remove("is-open"); }

document.getElementById("open-contact").addEventListener("click", openDrawer);
document.getElementById("close-contact").addEventListener("click", closeDrawer);
document.getElementById("close-dim").addEventListener("click", closeDrawer);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeDrawer();
});

requestAnimationFrame(() => root.classList.add("is-in"));
