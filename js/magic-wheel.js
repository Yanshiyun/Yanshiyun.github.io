/* 魔术轮盘效果
   createMagicWheel({ wheel, toast, projects, stage })
   约定见 .cursor/skills/magic-wheel/SKILL.md
*/
function createMagicWheel(options) {
  const wheel = options.wheel;
  const toast = options.toast;
  const stageEl = options.stage || wheel.parentElement;
  const projects = options.projects;
  const STEP = 20;
  const CIRCLE = 360;
  const LOOP = projects.length * STEP;
  const HALF = LOOP / 2;
  const RADIUS = 1476;
  const stageCx = 959.5;
  const stageCy = 1992.5;
  const wheelCx = 3389 / 2;
  const wheelCy = 3381 / 2;

  let armed = false;
  let angle = 10;
  let toastTimer = 0;
  let pointerX = 0;
  let pointerY = 0;
  let pointerKnown = false;
  let inRing = false;
  let lastTick = performance.now();
  let hotCard = null;
  let audioCtx = null;
  let tickBuffer = null;
  const autoSpeed = 360 / 72;
  const direction = options.direction === "counterclockwise" ? -1 : 1;
  const detent = 20;

  function showToast() {
    if (!toast) return;
    toast.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("is-on"), 2600);
  }

  function makeCard(project) {
    const card = document.createElement(project.page ? "a" : "button");
    card.className = "card";
    if (project.page) card.href = project.page;
    else card.type = "button";
    let photoStyle = '';
    if (project.imageFrame) {
      const frame = project.imageFrame;
      photoStyle = ' style="position:absolute;left:' + (frame.left / 341 * 100) +
        '%;top:' + (frame.top / 366 * 100) +
        '%;width:' + (frame.width / 341 * 100) +
        '%;height:' + (frame.height / 366 * 100) +
        '%;object-fit:cover"';
    } else if (project.imagePosition) {
      photoStyle = ' style="object-position:' + project.imagePosition + '"';
    }
    const photo = project.image
      ? '<img src="' + project.image + '" alt=""' + photoStyle + '>'
      : '';
    const bodyStyle = project.background ? ' style="background:' + project.background + '"' : '';
    card.innerHTML = '<span class="card-face"><span class="card-title">' + project.name +
      '</span><img class="card-arrow" src="assets/card-arrow.svg" alt=""><span class="card-body"' +
      bodyStyle + '>' + photo + '</span></span>';
    if (!project.page) card.addEventListener("click", showToast);
    wheel.appendChild(card);
    return card;
  }

  const cards = projects.map(makeCard);

  function wrap(deg) {
    let x = (deg + HALF) % LOOP;
    if (x < 0) x += LOOP;
    return x - HALF;
  }

  function place(card, theta) {
    const rad = theta * Math.PI / 180;
    const stageX = stageCx + RADIUS * Math.sin(rad);
    const stageY = stageCy - RADIUS * Math.cos(rad);
    card.style.left = (stageX + 735 - 170.5) + "px";
    card.style.top = (stageY - 302 - 214.5) + "px";
    card.style.setProperty("--rot", (-theta) + "deg");
  }

  function slot(index) {
    return angle + direction * index * STEP;
  }

  function layoutCards() {
    cards.forEach((card, index) => {
      let p = slot(index) % LOOP;
      if (p < 0) p += LOOP;
      if (LOOP <= CIRCLE) {
        card.style.visibility = "visible";
        place(card, wrap(slot(index)));
        return;
      }
      if (p < CIRCLE) {
        card.style.visibility = "visible";
        place(card, p - CIRCLE / 2);
      } else {
        card.style.visibility = "hidden";
      }
    });
  }

  layoutCards();

  let ringInner = Infinity;
  let ringOuter = 0;
  wheel.querySelectorAll(".card").forEach((card) => {
    if (card.style.visibility === "hidden") return;
    const left = parseFloat(card.style.left);
    const top = parseFloat(card.style.top);
    const radius = Math.hypot(left + 170.5 - wheelCx, top + 214.5 - wheelCy);
    ringInner = Math.min(ringInner, radius - 214.5);
    ringOuter = Math.max(ringOuter, radius + 214.5);
  });

  function playTick() {
    if (!audioCtx) audioCtx = new AudioContext();
    if (audioCtx.state === "suspended") audioCtx.resume();
    if (!tickBuffer) {
      const rate = audioCtx.sampleRate;
      const length = Math.floor(rate * 0.026);
      tickBuffer = audioCtx.createBuffer(1, length, rate);
      const data = tickBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        const n = i / rate;
        const noise = (Math.random() * 2 - 1) * Math.exp(-n / 0.0016);
        const bright = Math.sin(2 * Math.PI * 2480 * n) * Math.exp(-n / 0.0032);
        const body = Math.sin(2 * Math.PI * 740 * n) * Math.exp(-n / 0.009);
        data[i] = noise * 0.62 + bright * 0.3 + body * 0.16;
      }
      let peak = 0;
      for (let i = 0; i < length; i++) peak = Math.max(peak, Math.abs(data[i]));
      const scale = peak > 0 ? 0.92 / peak : 1;
      for (let i = 0; i < length; i++) data[i] *= scale;
    }
    const t = audioCtx.currentTime;
    const click = audioCtx.createBufferSource();
    click.buffer = tickBuffer;
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.82, t);
    click.connect(gain);
    gain.connect(audioCtx.destination);
    click.start(t);
  }

  function turnBy(delta) {
    const next = angle + delta;
    const steps = Math.abs(Math.floor(next / detent) - Math.floor(angle / detent));
    angle = next;
    const count = Math.min(steps, 6);
    for (let i = 0; i < count; i++) window.setTimeout(playTick, i * 32);
  }

  function wheelPoint(clientX, clientY) {
    const rect = stageEl.getBoundingClientRect();
    const fit = rect.width / 1920;
    return {
      x: (clientX - rect.left) / fit + 735,
      y: (clientY - rect.top) / fit - 302
    };
  }

  function pointInRing(clientX, clientY) {
    const point = wheelPoint(clientX, clientY);
    const distance = Math.hypot(point.x - wheelCx, point.y - wheelCy);
    return distance >= ringInner && distance <= ringOuter;
  }

  function coveredByChrome(clientX, clientY) {
    const el = document.elementFromPoint(clientX, clientY);
    return !!(el && el.closest && el.closest(".contact-btn, .drawer"));
  }

  function rememberPointer(event) {
    pointerX = event.clientX;
    pointerY = event.clientY;
    pointerKnown = true;
    inRing = pointInRing(pointerX, pointerY) && !coveredByChrome(pointerX, pointerY);
  }

  function updateHot() {
    if (!pointerKnown) return;
    const el = document.elementFromPoint(pointerX, pointerY);
    const card = el && el.closest ? el.closest(".card") : null;
    if (card === hotCard) return;
    if (hotCard) hotCard.classList.remove("is-hot");
    if (card) card.classList.add("is-hot");
    hotCard = card;
  }

  function wheelPixels(event) {
    if (event.deltaMode === 1) return event.deltaY * 40;
    if (event.deltaMode === 2) return event.deltaY * window.innerHeight;
    return event.deltaY;
  }

  function onPointerMove(event) { rememberPointer(event); }

  function onWheel(event) {
    rememberPointer(event);
    if (!armed) {
      if (options.onUnarmedWheel) options.onUnarmedWheel();
      return;
    }
    if (!inRing) return;
    event.preventDefault();
    turnBy(wheelPixels(event) * 0.16);
  }

  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("wheel", onWheel, { passive: false });

  function turnWheel(now) {
    const dt = Math.min(0.05, (now - lastTick) / 1000);
    lastTick = now;
    if (!inRing) angle += autoSpeed * dt;
    layoutCards();
    updateHot();
    requestAnimationFrame(turnWheel);
  }
  requestAnimationFrame(turnWheel);

  return {
    setArmed(value) { armed = !!value; }
  };
}
