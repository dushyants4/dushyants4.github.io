/* Instruments: the small things a visitor can run. One shared clock, one moving instrument at a time, nothing
   loaded from anywhere. Each stops off screen and in a hidden tab. Every word shown comes from the page (the
   JSON block inside each figure, written from content/page.json); this file holds behaviour, not copy. */
(() => {
  "use strict";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SVG = "http://www.w3.org/2000/svg";
  const svg = (name, attrs = {}, parent, text) => { const n = document.createElementNS(SVG, name); for (const k in attrs) n.setAttribute(k, attrs[k]); if (text != null) n.textContent = text; if (parent) parent.appendChild(n); return n; };
  const el = (tag, attrs = {}, parent, text) => { const n = document.createElement(tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (text != null) n.textContent = text; if (parent) parent.appendChild(n); return n; };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const fill = (s, map) => s.replace(/\{(\w+)\}/g, (_, k) => (k in map ? map[k] : ""));

  // ── one clock for every instrument ──
  const running = new Set();
  let raf = 0;
  const tick = (now) => { raf = 0; for (const inst of running) inst.frame(now); if (running.size) raf = requestAnimationFrame(tick); };
  const begin = (inst) => {
    for (const other of [...running]) if (other !== inst) other.halt();
    document.querySelectorAll("video").forEach((v) => { if (!v.paused) v.pause(); });
    running.add(inst); document.dispatchEvent(new CustomEvent("instrument:start"));
    if (!raf) raf = requestAnimationFrame(tick);
  };
  const end = (inst) => { running.delete(inst); if (!running.size) document.dispatchEvent(new CustomEvent("instrument:stop")); };
  document.addEventListener("visibilitychange", () => { if (document.hidden) for (const i of [...running]) i.halt(); });
  document.addEventListener("playing", () => { for (const i of [...running]) i.halt(); }, true);   // a film starting stops any instrument

  const frameOf = (root) => {
    const state = root.querySelector("[data-pl-state]"), status = root.querySelector("[data-pl-status]");
    const data = JSON.parse(root.querySelector("[data-pl-data]").textContent);
    return {
      data, stage: root.querySelector("[data-pl-stage]"), ctl: root.querySelector("[data-pl-ctl]"),
      setState(key) { state.textContent = data.state[key]; root.dataset.state = key; },
      say(text) { status.textContent = text; },
      button(label, primary) { return el("button", { type: "button", class: `btn btn--small ${primary ? "btn--primary" : "btn--ghost"}` }, this.ctl, label); },
      watch(inst) { if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => { if (!e.isIntersecting && running.has(inst)) inst.halt(); }, { threshold: 0.05 }).observe(root); },
    };
  };

  /* ── the loop: three billed tries, the fourth stopped before it is sent ── */
  const loop = (root) => {
    const ui = frameOf(root), d = ui.data;
    ui.stage.classList.add("pl__stage--flow");
    const log = el("ol", { class: "loop__log", "aria-hidden": "true" }, ui.stage);
    const tries = el("div", { class: "loop__tries", "aria-hidden": "true" }, ui.stage);
    const cells = d.rows.map((_, i) => el("span", {}, tries, String(i + 1)));
    const meter = el("div", { class: "loop__meter" }, ui.stage); el("span", {}, meter, d.meter); const billed = el("strong", {}, meter, "0");
    const step = ui.button(d.controls.step, true), all = ui.button(d.controls.all), reset = ui.button(d.controls.reset);
    let n = 0, timers = [];
    const clear = () => { timers.forEach(clearTimeout); timers = []; n = 0; log.textContent = ""; billed.textContent = "0"; cells.forEach((c) => (c.className = "")); ui.setState("ready"); ui.say(d.status.ready); };
    const advance = () => {
      if (n >= d.rows.length) clear();
      const r = d.rows[n], last = n === d.rows.length - 1;
      const li = el("li", last ? { class: "is-stop" } : {}, log);
      el("span", { class: "t" }, li, r.try); el("span", { class: "q" }, li, r.request); el("span", { class: "s" }, li, r.decision);
      requestAnimationFrame(() => li.classList.add("is-in"));
      cells[n].classList.add(last ? "is-stopped" : "is-billed");
      if (!last) billed.textContent = String(n + 1);
      n += 1;
      ui.say(last ? `${d.status["try" + n]} ${d.status.done}` : d.status["try" + n]);
      ui.setState(last ? "stopped" : "running");
    };
    const runAll = () => { clear(); d.rows.forEach((_, i) => timers.push(setTimeout(advance, reduce ? 0 : 450 + i * 900))); };
    step.addEventListener("click", () => { timers.forEach(clearTimeout); timers = []; advance(); });
    all.addEventListener("click", runAll);
    reset.addEventListener("click", clear);
    clear();
    if ("IntersectionObserver" in window && !reduce) new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); if (!n) runAll(); } }, { threshold: 0.5 }).observe(root);
  };

  /* ── the payment check: each invoice meets the rules before it is paid ── */
  const pay = (root) => {
    const ui = frameOf(root), d = ui.data;
    ui.stage.classList.add("pl__stage--flow", "pay");
    const list = el("ol", { class: "pay__list" }, ui.stage);
    const side = el("div", { class: "pay__side" }, ui.stage);
    const gate = el("ul", { class: "pay__rules" }, side);
    const rules = d.rules.map((r) => el("li", {}, gate, r));
    const tray = el("div", { class: "pay__tray" }, side); el("p", { class: "pay__tray-label" }, tray, d.tray); const paid = el("ul", {}, tray);
    const rows = d.invoices.map((inv, i) => {
      const li = el("li", { class: "pay__row" }, list);
      const b = el("button", { type: "button", class: "pay__inv" }, li);
      el("span", { class: "pay__id" }, b, inv.invoice); el("span", { class: "pay__amt" }, b, inv.amount);
      el("span", { class: "pay__to" }, b, inv.payee); el("span", { class: "pay__for" }, b, inv.for);
      const verdict = el("span", { class: "pay__verdict" }, b, d.controls.send_one);
      b.addEventListener("click", () => send(i));
      return { li, b, verdict, done: false };
    });
    const all = ui.button(d.controls.send_all, true), reset = ui.button(d.controls.reset);
    let timers = [], busy = false;
    const left = () => rows.findIndex((r) => !r.done);
    const send = (i, then) => {
      const r = rows[i], inv = d.invoices[i];
      if (r.done || busy) return;
      busy = true; ui.setState("running");
      const ok = inv.verdict === "paid", lit = ok ? rules.length : 1;   // the look-alike fails the first rule: its payee is not on the list
      const finish = () => {
        rules.forEach((x) => x.classList.remove("is-on", "is-no"));
        r.done = true; r.li.classList.add(ok ? "is-paid" : "is-refused"); r.b.disabled = true; r.verdict.textContent = inv.verdict;
        if (ok) el("li", {}, paid, `${inv.invoice} ${inv.amount}`);
        const line = fill(ok ? d.status.paid : d.status.refused, { n: i + 1, payee: inv.payee, amount: inv.amount });
        busy = false;
        if (left() < 0) { ui.setState("stopped"); ui.say(`${line} ${d.status.done}`); } else ui.say(line);
        if (then) then();
      };
      if (reduce) { finish(); return; }
      rules.slice(0, lit).forEach((x, k) => timers.push(setTimeout(() => x.classList.add(k === lit - 1 && !ok ? "is-no" : "is-on"), 140 * (k + 1))));
      timers.push(setTimeout(finish, 140 * lit + 460));
    };
    const clear = () => {
      timers.forEach(clearTimeout); timers = []; busy = false; paid.textContent = ""; rules.forEach((x) => x.classList.remove("is-on", "is-no"));
      rows.forEach((r) => { r.done = false; r.li.classList.remove("is-paid", "is-refused"); r.b.disabled = false; r.verdict.textContent = d.controls.send_one; });
      ui.setState("ready"); ui.say(d.status.ready);
    };
    all.addEventListener("click", () => {
      if (busy) return;
      if (left() < 0) clear();
      const next = () => { const i = left(); if (i >= 0) send(i, () => timers.push(setTimeout(next, reduce ? 0 : 280))); };
      next();
    });
    reset.addEventListener("click", clear);
    clear();
  };

  /* ── the quadrotor: the report's linearised model in the Y-Z plane ──
     z'' = g - u1/m,  y'' = g * phi,  phi'' = u2 / Ixx,  with m = 0.2 kg and Ixx = 0.1 (the report's values).
     Reference path from the report: z = 5 sin t, y = 0.5 sin 0.5t (a figure-eight). One PID for height; a cascade for
     sideways motion: position outside, roll inside, with a limit on the roll asked for. The report prints no gains:
     the ones below are chosen for this page. */
  const quad = (root) => {
    const ui = frameOf(root), d = ui.data;
    const W = 848, H = 320, PAD = 34, G = 9.81, M = 0.2, IXX = 0.1, DT = 1 / 120, PERIOD = 4 * Math.PI;
    const K = { zp: 140, zi: 60, zd: 24, yp: 7.5, yi: 1.2, yd: 5.2, pp: 150, pd: 24, rollMax: 0.45 };
    const sx = (z) => W / 2 + (z / 5.9) * (W / 2 - PAD), sy = (y) => H / 2 - (y / 0.72) * (H / 2 - PAD);
    const ref = (t) => ({ z: 5 * Math.sin(t), y: 0.5 * Math.sin(0.5 * t), zd: 5 * Math.cos(t), yd: 0.25 * Math.cos(0.5 * t) });
    const canvas = el("canvas", { class: "pl__trail" }, ui.stage);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = W * dpr; canvas.height = H * dpr;
    const ctx = canvas.getContext("2d"); ctx.scale(dpr, dpr);
    const g = svg("svg", { viewBox: `0 0 ${W} ${H}`, class: "pl__svg", "aria-hidden": "true" }, ui.stage);
    svg("path", { d: `M${PAD} ${H / 2}H${W - PAD}M${W / 2} ${PAD - 8}V${H - PAD + 8}`, class: "pl__axis" }, g);
    for (const z of [-4, -2, 2, 4]) { svg("path", { d: `M${sx(z)} ${H / 2 - 4}v8`, class: "pl__axis" }, g); svg("text", { x: sx(z), y: H / 2 + 20, class: "pl__tick", "text-anchor": "middle" }, g, z); }
    for (const y of [-0.4, 0.4]) { svg("path", { d: `M${W / 2 - 4} ${sy(y)}h8`, class: "pl__axis" }, g); svg("text", { x: W / 2 - 10, y: sy(y) + 4, class: "pl__tick", "text-anchor": "end" }, g, y); }
    svg("text", { x: W - PAD, y: H / 2 - 10, class: "pl__tick", "text-anchor": "end" }, g, d.axes.z);
    svg("text", { x: W / 2 + 10, y: PAD - 2, class: "pl__tick" }, g, d.axes.y);
    let path = "";
    for (let i = 0; i <= 240; i++) { const r = ref((i / 240) * PERIOD); path += `${i ? "L" : "M"}${sx(r.z).toFixed(1)} ${sy(r.y).toFixed(1)}`; }
    svg("path", { d: path, class: "pl__path" }, g);
    const target = svg("circle", { r: 5, class: "pl__target" }, g);
    const drone = svg("g", { class: "pl__drone" }, g);
    svg("path", { d: "M-20 0H20M-20 0v-7M20 0v-7M-27 -7h14M13 -7h14", class: "pl__body" }, drone);
    svg("rect", { x: -6, y: -4, width: 12, height: 8, class: "pl__hub" }, drone);
    const startBtn = ui.button(d.controls.start, true), resetBtn = ui.button(d.controls.reset);
    const swWrap = el("span", { class: "pl__switch" }, ui.ctl, d.controls.switch + " ");
    const sw = el("button", { type: "button", role: "switch", "aria-checked": "true", "aria-label": d.controls.switch }, swWrap);
    el("span", {}, sw, d.controls.off); el("span", {}, sw, d.controls.on);
    let s, t, acc, last, on = true, lastPt, flying = false, told = 0;
    const lost = () => Math.abs(s.z) > 9 || Math.abs(s.y) > 1.6;
    const place = () => {
      const r = ref(t), x = sx(s.z), y = sy(s.y);
      target.setAttribute("transform", `translate(${sx(r.z).toFixed(2)} ${sy(r.y).toFixed(2)})`);
      drone.setAttribute("transform", `translate(${clamp(x, -60, W + 60).toFixed(2)} ${clamp(y, -60, H + 60).toFixed(2)}) rotate(${(s.p * 57.2958).toFixed(2)})`);
      if (lastPt && (flying || reduce)) { ctx.beginPath(); ctx.moveTo(lastPt[0], lastPt[1]); ctx.lineTo(x, y); ctx.strokeStyle = "#c5a059"; ctx.lineWidth = 2.5; ctx.lineCap = "round"; ctx.stroke(); }
      lastPt = [x, y];
    };
    const reset = () => {
      s = { z: 0, zv: 0, y: 0, yv: 0, p: 0, pv: 0, iz: 0, iy: 0 }; t = 0; acc = 0; last = 0; lastPt = null; told = 0;
      ctx.clearRect(0, 0, W, H); place(); ui.setState("ready"); ui.say(d.status.ready); startBtn.textContent = d.controls.start;
    };
    const step = () => {
      const r = ref(t); let u1 = M * G, u2 = 0;
      if (on) {
        const ez = r.z - s.z, ey = r.y - s.y;
        s.iz = clamp(s.iz + ez * DT, -2, 2); s.iy = clamp(s.iy + ey * DT, -2, 2);
        u1 = M * (G - (K.zp * ez + K.zi * s.iz + K.zd * (r.zd - s.zv)));                                   // height: one PID
        const want = clamp((K.yp * ey + K.yi * s.iy + K.yd * (r.yd - s.yv)) / G, -K.rollMax, K.rollMax);   // the outside loop asks for a roll
        u2 = IXX * (K.pp * (want - s.p) - K.pd * s.pv);                                                     // the inside loop turns the drone to it
      }
      s.zv += (G - u1 / M) * DT; s.z += s.zv * DT; s.yv += G * s.p * DT; s.y += s.yv * DT; s.pv += (u2 / IXX) * DT; s.p += s.pv * DT; t += DT;
    };
    const report = () => {
      const r = ref(t), off = Math.hypot(r.z - s.z, r.y - s.y);
      ui.say(fill(on && off < 0.05 ? d.status.running_on_path : d.status.running_off_path, { t: t.toFixed(1), state: (on ? d.controls.on : d.controls.off).toLowerCase(), d: off.toFixed(2) }));
    };
    const inst = {
      frame(now) {
        if (!last) last = now;
        acc = Math.min(acc + (now - last) / 1000, 0.05); last = now;
        while (acc >= DT) { step(); acc -= DT; }
        place();
        if (t - told >= 0.2) { told = t; report(); }
        if (lost()) { inst.halt(); ui.say(fill(d.status.lost, { t: t.toFixed(1) })); }
        else if (t >= PERIOD * 2) { inst.halt(); ui.say(on ? d.status.end_on : d.status.end_off); }
      },
      halt() { flying = false; end(inst); ui.setState("stopped"); startBtn.textContent = d.controls.start; },
    };
    const start = () => {
      if (flying) { inst.halt(); return; }
      if (t >= PERIOD * 2 || lost()) reset();
      if (reduce) {   // no motion: draw the whole flight at once and say how it ended
        reset(); flying = true;
        for (let i = 0; i < PERIOD * 2 * 120; i++) { step(); if (i % 4 === 0) place(); if (lost()) break; }
        flying = false; place(); ui.setState("stopped"); ui.say(on ? d.status.end_on : d.status.end_off); return;
      }
      flying = true; last = 0; ui.setState("running"); startBtn.textContent = d.controls.pause; begin(inst);
    };
    startBtn.addEventListener("click", start);
    resetBtn.addEventListener("click", () => { if (flying) inst.halt(); reset(); });
    sw.addEventListener("click", () => { on = sw.getAttribute("aria-checked") !== "true"; sw.setAttribute("aria-checked", String(on)); ui.say(on ? d.status.switch_on : d.status.switch_off); if (reduce && t > 0) start(); });
    ui.watch(inst); reset();
  };

  /* ── the arm: one slider per joint and one for speed, positions saved and replayed, as on the phone app.
     A side view: the waist turns about the upright, so it is drawn as a dial seen from above ── */
  const arm = (root) => {
    const ui = frameOf(root), d = ui.data;
    ui.stage.classList.add("pl__stage--flow", "arm");
    const view = svg("svg", { viewBox: "0 -40 420 330", class: "arm__view", "aria-hidden": "true" }, ui.stage);
    svg("path", { d: "M30 270H390", class: "pl__axis" }, view);
    const dial = svg("g", { transform: "translate(62 52)" }, view);
    svg("circle", { r: 26, class: "arm__dial" }, dial); svg("path", { d: "M0 -26v6M0 26v-6M-26 0h6M26 0h-6", class: "pl__axis" }, dial);
    const needle = svg("path", { d: "M0 0V-21", class: "arm__needle" }, dial);
    svg("text", { x: 62, y: 100, class: "pl__tick", "text-anchor": "middle" }, view, d.sliders[0]);
    const base = svg("g", { transform: "translate(176 270) scale(1.24)" }, view);
    svg("path", { d: "M-40 0V-14H40V0M-24 -14V-26H24V-14", class: "arm__base" }, base);
    const j1 = svg("g", {}, base); svg("rect", { x: -8, y: -92, width: 16, height: 92, class: "arm__link" }, j1); svg("circle", { r: 9, class: "arm__joint" }, j1);
    const j2 = svg("g", {}, j1); svg("rect", { x: -7, y: -78, width: 14, height: 78, class: "arm__link" }, j2); svg("circle", { r: 8, class: "arm__joint" }, j2);
    const j3 = svg("g", {}, j2); svg("rect", { x: -6, y: -40, width: 12, height: 40, class: "arm__link" }, j3); svg("circle", { r: 7, class: "arm__joint" }, j3);
    const roll = svg("path", { d: "M0 -12V-30", class: "arm__roll" }, j3);
    const jawL = svg("path", { d: "M0 -40V-48H-3V-66", class: "arm__jaw" }, j3), jawR = svg("path", { d: "M0 -40V-48H3V-66", class: "arm__jaw" }, j3);
    const panel = el("div", { class: "arm__sliders" }, ui.stage);
    const START = [90, 105, 60, 90, 80, 60, 50], uid = root.getAttribute("aria-labelledby");
    const inputs = d.sliders.map((name, i) => {
      const id = `${uid}-s${i}`, row = el("div", { class: "arm__row" }, panel);
      el("label", { for: id }, row, name);
      const inp = el("input", { type: "range", id, min: "0", max: i === 6 ? "100" : "180", value: String(START[i]) }, row);
      const out = el("output", { for: id }, row, String(START[i]));
      inp.addEventListener("input", () => { out.textContent = inp.value; if (!playing) pose(read()); });
      return { inp, out };
    });
    const read = () => inputs.slice(0, 6).map((x) => Number(x.inp.value));
    const pose = (a) => {
      needle.setAttribute("transform", `rotate(${(a[0] - 90).toFixed(1)})`);
      j1.setAttribute("transform", `translate(0 -26) rotate(${((a[1] - 90) * 0.7).toFixed(1)})`);
      j2.setAttribute("transform", `translate(0 -92) rotate(${(a[2] * 0.75).toFixed(1)})`);
      j3.setAttribute("transform", `translate(0 -78) rotate(${((a[4] - 90) * 0.8).toFixed(1)})`);
      roll.setAttribute("transform", `translate(${(((a[3] - 90) / 90) * 4.5).toFixed(2)} 0)`);
      const open = 1 + (a[5] / 180) * 9; jawL.setAttribute("transform", `translate(${-open.toFixed(2)} 0)`); jawR.setAttribute("transform", `translate(${open.toFixed(2)} 0)`);
    };
    const save = ui.button(d.controls.save, true), run = ui.button(d.controls.run), reset = ui.button(d.controls.reset);
    const chips = el("span", { class: "arm__chips" }, ui.ctl);
    let saved = [], leg = 0, from = null, t0 = 0, playing = false;
    const setSliders = (a) => inputs.slice(0, 6).forEach((x, i) => { x.inp.value = String(Math.round(a[i])); x.out.textContent = x.inp.value; });
    const mark = (i) => [...chips.children].forEach((c, j) => c.classList.toggle("is-on", j === i));
    const inst = {
      frame(now) {
        if (!t0) { t0 = now; mark(leg); }
        const speed = 0.35 + Number(inputs[6].inp.value) / 55, k = clamp(((now - t0) / 1000) * speed, 0, 1), to = saved[leg];
        const a = from.map((v, i) => v + (to[i] - v) * (k * k * (3 - 2 * k)));
        pose(a); setSliders(a);
        if (k >= 1) { from = to; leg += 1; t0 = 0; if (leg >= saved.length) inst.halt(); }
      },
      halt() { playing = false; end(inst); ui.setState("stopped"); },
    };
    save.addEventListener("click", () => { if (saved.length >= 6) saved.shift(), chips.firstChild.remove(), [...chips.children].forEach((c, j) => (c.textContent = fill(d.chip, { n: j + 1 }))); saved.push(read()); el("span", { class: "arm__chip" }, chips, fill(d.chip, { n: saved.length })); ui.say(fill(d.status.saved, { n: saved.length })); });
    run.addEventListener("click", () => {
      if (playing) return;
      if (!saved.length) { ui.say(d.status.empty); return; }
      ui.say(fill(d.status.running, { n: saved.length })); ui.setState("running");
      if (reduce) { let i = 0; const hop = () => { pose(saved[i]); setSliders(saved[i]); mark(i); i += 1; if (i < saved.length) setTimeout(hop, 700); else ui.setState("stopped"); }; hop(); return; }
      from = read(); leg = 0; t0 = 0; playing = true; begin(inst);
    });
    reset.addEventListener("click", () => { if (playing) inst.halt(); saved = []; chips.textContent = ""; inputs.forEach((x, i) => { x.inp.value = String(START[i]); x.out.textContent = x.inp.value; }); pose(read()); ui.setState("ready"); ui.say(d.status.reset); });
    ui.watch(inst); pose(read()); ui.setState("ready"); ui.say(d.status.ready);
  };

  /* ── the amplifier: a small wave in, a large wave out, and the targets it met. The drawing shows the wave growing
     through two stages; it carries no scale and prints no gain ── */
  const amp = (root) => {
    const ui = frameOf(root), d = ui.data;
    ui.stage.classList.add("pl__stage--flow", "amp");
    const row = el("ol", { class: "amp__nodes" }, ui.stage);
    const grow = [1, 2.3, 4.6, 4.6], keys = ["input", "stage1", "stage2", "output"];
    const nodes = d.nodes.map((name, i) => {
      const li = el("li", { class: "amp__node" }, row), b = el("button", { type: "button", class: "amp__btn" }, li);
      const v = svg("svg", { viewBox: "0 0 160 100", class: "amp__wave", "aria-hidden": "true" }, b); svg("path", { d: "M0 50H160", class: "pl__axis" }, v);
      let p = ""; for (let k = 0; k <= 80; k++) p += `${k ? "L" : "M"}${k * 2} ${(50 - 9 * Math.sin((k / 80) * Math.PI * 6)).toFixed(2)}`;
      const sig = svg("path", { d: p, class: "amp__sig" }, v);
      el("span", {}, b, name);
      b.addEventListener("click", () => { stop(); light(i); });
      return { li, sig };
    });
    const sizeWrap = el("label", { class: "amp__size" }, ui.ctl); el("span", {}, sizeWrap, d.controls.slider);
    const size = el("input", { type: "range", min: "20", max: "100", value: "60" }, sizeWrap);
    const walk = ui.button(d.controls.walk, true), reset = ui.button(d.controls.reset);
    const chips = el("ul", { class: "amp__targets" }, ui.stage);
    d.targets.forEach((tg) => { const li = el("li", {}, chips), b = el("button", { type: "button", class: "amp__target", "aria-pressed": "false" }, li, tg.chip);
      b.addEventListener("click", () => { chips.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); ui.say(tg.status); }); });
    let timers = [];
    const stop = () => { timers.forEach(clearTimeout); timers = []; };
    const draw = () => nodes.forEach((n, i) => { n.sig.style.transform = `scaleY(${Math.min(4.9, (Number(size.value) / 100) * grow[i]).toFixed(3)})`; });
    const light = (i) => { nodes.forEach((n, j) => n.li.classList.toggle("is-on", j <= i)); ui.say(d.status[keys[i]]); ui.setState(i === nodes.length - 1 ? "stopped" : "running"); };
    const clear = () => { stop(); nodes.forEach((n) => n.li.classList.remove("is-on")); chips.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", "false")); ui.setState("ready"); ui.say(d.status.ready); };
    size.addEventListener("input", draw);
    walk.addEventListener("click", () => { clear(); nodes.forEach((_, i) => timers.push(setTimeout(() => light(i), reduce ? 0 : 60 + i * 620))); });
    reset.addEventListener("click", () => { size.value = "60"; draw(); clear(); });
    draw(); clear();
  };

  /* ── the mixer: each metabolite has its own peaks, and a mixture's spectrum is their sum. The peak positions are
     the textbook proton shifts for each compound in water, in ppm; every peak is drawn at one height ── */
  const mix = (root) => {
    const ui = frameOf(root), d = ui.data;
    ui.stage.classList.add("pl__stage--flow", "mix");
    const LIB = [["Lactate", [1.33, 4.11]], ["Alanine", [1.48, 3.78]], ["Acetate", [1.92]], ["Citrate", [2.54, 2.69]], ["Creatine", [3.03, 3.93]], ["Taurine", [3.26, 3.43]], ["Glycine", [3.56]]];
    const W = 848, H = 210, FLOOR = H - 42, x = (ppm) => 50 + ((4.6 - ppm) / 3.8) * (W - 100);
    const view = svg("svg", { viewBox: `0 0 ${W} ${H}`, class: "mix__view", "aria-hidden": "true" }, ui.stage);
    svg("path", { d: `M40 ${FLOOR}H${W - 40}`, class: "pl__axis" }, view);
    for (const p of [4, 3, 2, 1]) { svg("path", { d: `M${x(p)} ${FLOOR}v7`, class: "pl__axis" }, view); svg("text", { x: x(p), y: FLOOR + 24, class: "pl__tick", "text-anchor": "middle" }, view, p); }
    svg("text", { x: W - 40, y: FLOOR + 24, class: "pl__tick", "text-anchor": "end" }, view, "ppm");
    const traces = [svg("path", { class: "mix__part mix__part--a" }, view), svg("path", { class: "mix__part mix__part--b" }, view)];
    const sum = svg("path", { class: "mix__trace" }, view);
    const picks = el("div", { class: "mix__picks", role: "group", "aria-label": d.controls.pick }, ui.stage);
    let chosen = [];
    const curve = (peaks) => { let p = `M40 ${FLOOR}`; for (let px = 40; px <= W - 40; px += 2) { let y = 0; for (const pk of peaks) { const dx = (px - x(pk)) / 4.5; y += 120 * Math.exp((-dx * dx) / 2); } p += `L${px} ${(FLOOR - Math.min(y, 140)).toFixed(1)}`; } return p; };
    const render = () => {
      traces.forEach((tr, k) => tr.setAttribute("d", k < chosen.length ? `${curve(LIB[chosen[k]][1])}V${FLOOR}Z` : ""));
      sum.setAttribute("d", chosen.length ? curve(chosen.flatMap((i) => LIB[i][1])) : `M40 ${FLOOR}H${W - 40}`);
      btns.forEach((b, i) => { b.setAttribute("aria-pressed", String(chosen.includes(i))); b.dataset.slot = chosen.indexOf(i) < 0 ? "" : "ab"[chosen.indexOf(i)]; });
      ui.setState(chosen.length === 2 ? "stopped" : chosen.length ? "running" : "ready");
      ui.say(chosen.length === 0 ? d.status.ready : chosen.length === 1 ? fill(d.status.one, { a: LIB[chosen[0]][0] }) : fill(d.status.two, { a: LIB[chosen[0]][0], b: LIB[chosen[1]][0] }));
    };
    const btns = LIB.map(([name], i) => { const b = el("button", { type: "button", class: "mix__pick", "aria-pressed": "false" }, picks, name);
      b.addEventListener("click", () => { chosen = chosen.includes(i) ? chosen.filter((c) => c !== i) : [...chosen, i].slice(-2); render(); }); return b; });
    ui.button(d.controls.reset).addEventListener("click", () => { chosen = []; render(); });
    render();
  };

  const kinds = { loop, pay, quad, arm, amp, mix };
  document.querySelectorAll("[data-play]").forEach((root) => { const make = kinds[root.dataset.play]; if (make) make(root); });
})();
