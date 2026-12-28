const PIN_START = 6000;
const PIN_LEN = 1800;
const STILL = { left: 263, top: 6182, width: 424.215, height: 861 };
const LIVE = { left: 730, top: 7843, width: 459, height: 994 };
const SCREEN = { x: 66 / 1080, y: 65 / 2192, w: 949 / 1080, h: 2061 / 2192 };

const veil = document.getElementById("beeVeil");
const fly = document.getElementById("beeFly");
const flyShell = fly.querySelector(".bee-shell");
const flyScreen = fly.querySelector(".bee-screen");
const flyPhone = fly.querySelector(".bee-screen-phone");
const pageStill = document.getElementById("beeStill");
const pageLive = document.getElementById("beeLive");
const fades = document.querySelectorAll(".bee-fade");

function fit() {
  return Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
}

function stage() {
  const scale = fit();
  return {
    scale,
    left: window.innerWidth / 2 - 960 * scale,
    top: window.innerHeight / 2 - 540 * scale
  };
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function ease(value) {
  return value * value * (3 - 2 * value);
}

function mix(a, b, t) {
  return a + (b - a) * t;
}

function coverExtra() {
  const view = window.innerWidth / fit();
  return Math.max(0, 1443 * (view / 1920 - 1));
}

function designScroll() {
  const box = stage();
  return (window.scrollY - box.top) / box.scale;
}

function syncFrame() {
  document.querySelector(".long-frame").style.setProperty("--h", String(10195 + coverExtra()));
}

function rectAt(item, scrollDesign) {
  const box = stage();
  return {
    left: box.left + item.left * box.scale,
    top: box.top - scrollDesign * box.scale + item.top * box.scale,
    width: item.width * box.scale,
    height: item.height * box.scale
  };
}

function screenOf(composite) {
  return {
    left: composite.left + composite.width * SCREEN.x,
    top: composite.top + composite.height * SCREEN.y,
    width: composite.width * SCREEN.w,
    height: composite.height * SCREEN.h
  };
}

function compositeOf(screen) {
  const scaleX = screen.width / (STILL.width * SCREEN.w);
  const scaleY = screen.height / (STILL.height * SCREEN.h);
  return {
    left: screen.left - STILL.width * SCREEN.x * scaleX,
    top: screen.top - STILL.height * SCREEN.y * scaleY,
    width: STILL.width * scaleX,
    height: STILL.height * scaleY
  };
}

function setBox(node, box) {
  node.style.left = box.left + "px";
  node.style.top = box.top + "px";
  node.style.width = box.width + "px";
  node.style.height = box.height + "px";
}

function render() {
  syncFrame();
  const extra = coverExtra();
  const scroll = designScroll();
  const progress = clamp((scroll - (PIN_START + extra)) / PIN_LEN, 0, 1);
  const inPin = progress > 0 && progress < 1;
  const fade = 1 - ease(clamp(progress / 0.32, 0, 1));
  const dark = ease(clamp((progress - 0.04) / 0.5, 0, 1));
  const move = ease(clamp((progress - 0.12) / 0.58, 0, 1));
  const shellOut = ease(clamp((progress - 0.72) / 0.12, 0, 1));
  const liveOn = progress >= 0.84;

  fades.forEach((node) => {
    node.style.opacity = String(fade);
  });

  pageStill.style.opacity = inPin || progress >= 1 ? "0" : "1";
  pageLive.style.opacity = progress >= 1 ? "1" : "0";
  pageLive.classList.toggle("is-live", progress >= 1);

  if (!inPin) {
    veil.classList.remove("is-on");
    flyPhone.classList.remove("is-live");
    fly.classList.remove("is-settled");
    flyShell.style.opacity = "1";
    document.body.style.backgroundColor = "";
    return;
  }

  const startScreen = screenOf(rectAt({ ...STILL, top: STILL.top + extra }, PIN_START + extra));
  const endScreen = rectAt({ ...LIVE, top: LIVE.top + extra }, PIN_START + PIN_LEN + extra);
  const screen = {
    left: mix(startScreen.left, endScreen.left, move),
    top: mix(startScreen.top, endScreen.top, move),
    width: mix(startScreen.width, endScreen.width, move),
    height: mix(startScreen.height, endScreen.height, move)
  };

  veil.classList.add("is-on");
  veil.style.background = "rgba(45, 45, 45, " + dark + ")";
  document.body.style.backgroundColor = "rgba(45, 45, 45, " + dark + ")";
  setBox(fly, compositeOf(screen));
  flyShell.style.opacity = String(1 - shellOut);
  fly.classList.toggle("is-settled", shellOut >= 1);
  flyScreen.style.borderRadius = shellOut >= 1 ? (52 * fit()) + "px" : (screen.width * 118 / 949) + "px";
  flyPhone.classList.toggle("is-live", liveOn);
}

function animationScrollY() {
  const extra = coverExtra();
  const box = stage();
  return box.top + (PIN_START + PIN_LEN + extra) * box.scale;
}

let snapTimer = 0;
let snapping = false;
let lastScrollY = window.scrollY;
let goingDown = true;

function snapToAnimation() {
  const extra = coverExtra();
  const scroll = designScroll();
  const progress = (scroll - (PIN_START + extra)) / PIN_LEN;
  if (!goingDown || progress <= 1 / 3 || progress >= 1) {
    snapping = false;
    return;
  }
  snapping = true;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: animationScrollY(), behavior: reduce ? "auto" : "smooth" });
}

function onScroll() {
  if (window.scrollY > lastScrollY) goingDown = true;
  else if (window.scrollY < lastScrollY) goingDown = false;
  lastScrollY = window.scrollY;
  render();
  if (snapping) {
    if (designScroll() >= PIN_START + PIN_LEN + coverExtra() - 1) snapping = false;
    return;
  }
  clearTimeout(snapTimer);
  snapTimer = setTimeout(snapToAnimation, 90);
}

window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", render);
render();
