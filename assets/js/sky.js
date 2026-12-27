/* The opening's picture (the owner's pick, 27 Dec 2026, drawn by the design seat as "look 8g"): a night sky with cold
   stardust, a cold sun rising behind the photo on the horizon, a pearl floor ruled in true perspective, and gold as
   metal and as a dawn colour (the sun's limb, the dawn band, the horizon rule, major ticks, a reflection on the floor).
   One canvas, a fixed seed, redrawn on resize. The layout is CSS; this file measures the photo's box and draws round
   it. Colours and the gold strength come from the custom properties on .hero__art. No sentence lives here: the two
   labels come from the section's data-l-* attributes. One movement, once, on arrival: the sun comes up.
   Since the glide (27 Dec): on the page the picture is two canvases. The sky, the sun and the horizon's marks are
   in the opening and leave with it. The floor is its own layer ([data-floor]), as tall as the window: it starts on
   the horizon, rises with the page until the horizon meets the top bar, and stays there for the rest of the page
   (CSS sticky, no script on scroll). Where there is no floor layer (the share card) one canvas carries it all. */
(() => {
  const hero = document.querySelector("[data-sky]");
  if (!hero) return;
  const host = hero.querySelector(".hero__art"), stage = hero.querySelector("[data-avatar]"), cv = host && host.querySelector("canvas");
  if (!host || !stage || !cv || !cv.getContext) return;
  const ctx = cv.getContext("2d");
  const floorEl = document.querySelector("[data-floor]"), fv = floorEl && floorEl.querySelector("canvas"), fx = fv && fv.getContext ? fv.getContext("2d") : null;
  const rng = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rgb = (h) => { h = h.trim().replace("#", ""); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
  const al = (h, a) => `rgba(${rgb(h).join(",")},${a})`;
  const D2R = Math.PI / 180, TAU = 6.2832;
  const lin = (g, x0, y0, x1, y1, stops) => { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => gr.addColorStop(Math.min(1, Math.max(0, o)), c)); return gr; };
  const rad = (g, x, y, r0, r1, stops) => { const gr = g.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, c]) => gr.addColorStop(Math.min(1, Math.max(0, o)), c)); return gr; };
  const seg = (g, x1, y1, x2, y2, c, w = 1) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let M = null, arrived = false, anim = 0;

  function measure() {
    const hr = hero.getBoundingClientRect(), sr = stage.getBoundingClientRect();
    const W = Math.round(hr.width), s = sr.width;
    const HZ = Math.round(sr.bottom - hr.top), VX = sr.left - hr.left + s * 0.49;
    const bar = document.querySelector(".nav"), navH = bar ? bar.offsetHeight : 0;
    // FH: how much floor is drawn. FHV: how much of it the first screen shows; the light on it is sized to that
    const FH = fx ? floorEl.offsetHeight - 1 : Math.round(hr.height) - HZ, H = HZ + FH, FHV = fx ? Math.max(260, Math.min(FH, FH + navH - HZ)) : FH;
    if (W < 40 || FH < 40 || s < 40 || HZ < 40) return null;                      // not laid out yet: nothing to draw
    const css = getComputedStyle(host), C = (n) => css.getPropertyValue(n).trim(), N = (n) => parseFloat(C(n)) || 0;
    const wide = W >= 900, R = s, CREST = s * 0.36, CY = HZ + R - CREST, R2 = R + (wide ? Math.max(18, s * 0.055) : 17);
    const clear = [...document.querySelectorAll(".nav a, .nav button")].filter((n) => n.getClientRects().length && getComputedStyle(n).visibility !== "hidden").map((n) => { const b = n.getBoundingClientRect(); return [b.left - hr.left - 8, b.top + 6, b.right - hr.left + 8, b.bottom - 6]; });
    return { W, H, FH, FHV, s, HZ, VX, wide, R, CREST, CY, R2, C, N, clear, navH, dpr: Math.min(2, window.devicePixelRatio || 1),
      g: { limb: N("--g-limb"), dawn: N("--g-dawn"), ref: N("--g-reflect"), stars: N("--g-stars"), inlay: N("--g-inlay"), tick: N("--g-tick"), hor: N("--g-horizon") },
      mono: C("--mono") || "ui-monospace, monospace", lHorizon: hero.dataset.lHorizon || "", lLimb: hero.dataset.lLimb || "" };
  }
  const label = (g, m, t, x, y, c, align = "left") => { if (!t) return; g.fillStyle = c; g.textAlign = align; g.font = `400 11.5px ${m.mono}`; g.fillText(t, x, y); };

  /* the night: sky, stardust, and the long sweeping curve with its ticks */
  function paintSky(g, m) {
    const { W, HZ, VX, CY, R, R2, s, wide, C } = m;
    const d1 = mix(C("--dawn-cold-1"), C("--dawn-warm-1"), m.g.dawn), d2 = mix(C("--dawn-cold-2"), C("--dawn-warm-2"), m.g.dawn), d3 = mix(C("--dawn-cold-3"), C("--dawn-warm-3"), m.g.dawn);
    g.fillStyle = lin(g, 0, 0, 0, HZ, [[0, C("--night-0")], [0.24, C("--night-1")], [0.5, C("--night-2")], [0.69, C("--steel-lift")], [0.80, C("--day-blue")], [0.87, C("--day-pale")], [0.91, d1], [0.955, d2], [1, d3]]);
    g.fillRect(0, 0, W, HZ);
    g.save(); g.beginPath(); g.rect(0, 0, W, HZ); g.clip();
    const r = rng(m.N("--seed") || 88);
    const gauss = () => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(TAU * r());
    const free = (x, y) => !m.clear.some((b) => x > b[0] && x < b[2] && y > b[1] && y < b[3]) && Math.hypot(x - VX, y - CY) > R + (wide ? 44 : 30);
    const under = (y) => Math.max(0, Math.min(1, (y - m.navH) / 40));                 // plain night behind the top bar, stars easing in below it
    const dot = (x, y, rr, col, a) => { a *= under(y); if (a < 0.02 || !free(x, y)) return; g.fillStyle = al(col, a.toFixed(2)); g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill(); };
    const tint = () => { const k = r(); return k < m.g.stars ? "#ecd39a" : k < m.g.stars + 0.3 ? "#cfe6ff" : "#ffffff"; };
    const ax = -40, ay = HZ * (wide ? 0.5 : 0.62), bx = W + 40, by = -HZ * 0.06, L = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / L, ny = (bx - ax) / L;
    for (let i = 0; i < (wide ? 3000 : 1100); i++) {
      const t = r(), o = gauss() * (wide ? 48 : 30) * (i % 7 ? 1 : 2.6);
      const x = ax + (bx - ax) * t + nx * o, y = ay + (by - ay) * t + ny * o, k = r(), fade = Math.max(0, 1 - (Math.max(0, y) / (HZ * 0.82)) ** 2);
      dot(x, y, k > 0.985 ? 1.2 + r() : 0.3 + r() * 0.55, tint(), (0.28 + r() * 0.65) * fade);
    }
    for (let i = 0; i < (wide ? 520 : 200); i++) {
      const x = r() * W, y = r() * r() * HZ * 0.85, fade = Math.max(0, 1 - y / (HZ * 0.86));
      dot(x, y, r() > 0.97 ? 1.3 : 0.35 + r() * 0.6, tint(), (0.3 + r() * 0.6) * fade);
    }
    const headTop = HZ - s * 0.772;
    const P = wide
      ? [[-30, HZ * 0.70], [W * 0.17, HZ * 0.27], [W * 0.55, HZ * 0.36], [W + 30, HZ * 0.17]]
      : [[-16, HZ - s * 0.56], [W * 0.16, headTop - s * 0.07], [W * 0.56, headTop + s * 0.16], [W + 16, headTop - 10]];
    const bz = (t) => { const u = 1 - t; return [0, 1].map((k) => u * u * u * P[0][k] + 3 * u * u * t * P[1][k] + 3 * u * t * t * P[2][k] + t * t * t * P[3][k]); };
    let prev = bz(0), acc = 0, n = 0;
    for (let i = 1; i <= 900; i++) {
      const p = bz(i / 900), dx = p[0] - prev[0], dy = p[1] - prev[1], l = Math.hypot(dx, dy) || 1;
      if (Math.hypot(p[0] - VX, p[1] - CY) > R2 + 16 && p[1] > m.navH + 6) {
        seg(g, prev[0], prev[1], p[0], p[1], "rgba(226,236,248,.72)", 1);
        acc += l;
        if (acc >= (wide ? 15 : 11)) {
          acc = 0; n++;
          const major = n % 6 === 0, len = major ? (wide ? 14 : 10) : (wide ? 6 : 4);
          seg(g, p[0], p[1], p[0] - (dy / l) * len, p[1] + (dx / l) * len, major ? mix(C("--tick-silver"), C("--tick-gold"), m.g.tick) : "rgba(226,236,248,.72)", major ? 1.6 : 1);
        }
      }
      prev = p;
    }
    g.restore();
  }

  /* the sun: its light, its body, the gold limb, the scale ring, and the limb called out */
  function paintSun(g, m) {
    const { HZ, VX, CY, R, R2, CREST, s, wide, C } = m;
    const rim = wide ? Math.min(150, s * 0.34) : 100;
    g.fillStyle = rad(g, VX, CY, R - 3, R + rim, [[0, "rgba(255,255,255,.82)"], [0.14, "rgba(234,245,255,.34)"], [0.48, "rgba(159,205,245,.10)"], [1, "rgba(125,211,252,0)"]]);
    g.beginPath(); g.arc(VX, CY, R + rim, 0, TAU); g.fill();
    g.fillStyle = rad(g, VX, CY, 0, R, [[0, "#ffffff"], [(R - CREST * 0.34) / R, "#ffffff"], [(R - 12) / R, "#f4f9ff"], [1, mix("#e2effd", "#fbf1d8", m.g.dawn * 0.8)]]);
    g.beginPath(); g.arc(VX, CY, R, 0, TAU); g.fill();
    // the limb, as a sunrise from orbit shows it: a thin gold line, richest near the horizon, white over the head
    const half = Math.sqrt(Math.max(0, R * R - (R - CREST) ** 2)), aEnd = Math.atan2(CY - HZ, half);
    for (let a = aEnd; a <= Math.PI - aEnd; a += 0.5 * D2R) {
      const side = Math.min(1, Math.abs(a - Math.PI / 2) / (Math.PI / 2 - aEnd));     // 0 at the crest, 1 at the floor
      const w = m.g.limb * Math.min(1, 0.18 + side * 1.15);
      if (side > 0.2) {                                                               // a soft warm bleed outside the line, sides only
        const spread = 5 + 9 * m.g.dawn;
        g.strokeStyle = al("#e6c47c", (0.34 * m.g.limb * (side - 0.2)).toFixed(3)); g.lineWidth = spread;
        g.beginPath(); g.arc(VX, CY, R + spread / 2, -a - 0.5 * D2R, -a); g.stroke();
      }
      g.strokeStyle = mix("#ffffff", C("--art-gold"), w); g.lineWidth = 1.2 + m.g.limb * 0.9;
      g.beginPath(); g.arc(VX, CY, R, -a - 0.7 * D2R, -a); g.stroke();
    }
    g.strokeStyle = al(C("--tick-silver"), 0.8); g.lineWidth = 1; g.beginPath(); g.arc(VX, CY, R2, 0, TAU); g.stroke();
    for (let a = 30; a <= 150; a += 2) {
      const major = a % 10 === 0, len = major ? (wide ? 12 : 9) : (wide ? 5 : 3), c = Math.cos(a * D2R), sn = Math.sin(a * D2R);
      if (CY - sn * R2 > HZ - 3) continue;                                            // no tick without its ring above the floor
      const col = major ? mix(C("--tick-silver"), C("--tick-gold"), m.g.tick) : (m.g.inlay ? mix(C("--tick-silver"), C("--tick-gold"), 0.7) : C("--tick-silver"));
      seg(g, VX + c * R2, CY - sn * R2, VX + c * (R2 + len), CY - sn * (R2 + len), col, major ? 1.6 : 1);
    }
    if (wide && m.lLimb) {
      const a = 123 * D2R, lx = VX + Math.cos(a) * R, ly = CY - Math.sin(a) * R;
      seg(g, lx, ly, lx - 44, ly - 50, "#ffffff"); seg(g, lx - 44, Math.round(ly - 50) + 0.5, lx - 94, Math.round(ly - 50) + 0.5, "#ffffff");
      g.fillStyle = C("--ink-line"); g.beginPath(); g.arc(lx, ly, 3, 0, TAU); g.fill();
      label(g, m, m.lLimb, lx - 94, ly - 56, "#ffffff");
    }
  }

  /* the floor: pearl at the horizon, silver lines in true perspective, the sun lying on it, the horizon rule */
  function paintFloor(g, m) {
    const { W, H, FH, FHV, HZ, VX, s, wide, C, dpr } = m, HV = HZ + FHV;
    g.fillStyle = lin(g, 0, HZ, 0, HV, [[0, mix("#f7fbff", "#fdf8ea", m.g.dawn)], [0.3, C("--pearl")], [1, C("--floor-shade")]]);
    g.fillRect(0, HZ, W, FH);
    // the lines are drawn apart, so they can sheen across and fade into the distance
    const off = document.createElement("canvas"); off.width = Math.round(W * dpr); off.height = Math.max(1, Math.round((FH + 2) * dpr));
    const o = off.getContext("2d"); o.setTransform(dpr, 0, 0, dpr, 0, -HZ * dpr);
    const sheen = lin(o, 0, 0, W, 0, [[0, C("--silver-line")], [VX / W - 0.22, C("--silver-line")], [VX / W - 0.07, "#c3ced9"], [VX / W, "#a9b5c4"], [VX / W + 0.07, "#c3ced9"], [VX / W + 0.22, C("--silver-line")], [1, C("--silver-line")]]);
    const f = wide ? 760 : 420, cell = 0.55, zNear = f / (Math.max(FHV, 260) + 2), zEdge = f / (Math.max(FH, 260) + 2);   // the first screen's nearest row, and the whole floor's
    const nV = Math.ceil((W / 2 + 200) / ((f * cell) / 14)) + 2;
    for (let k = -nV; k <= nV; k++) {
      const X = (k + 0.5) * cell, gold = m.g.inlay && ((k % 4) + 4) % 4 === 0;
      seg(o, VX + (f * X) / zEdge, HZ + f / zEdge, VX + (f * X) / 40, HZ + f / 40, gold ? al(C("--art-gold"), m.g.inlay) : sheen, gold ? 1.4 : 1);
    }
    let prevY = H + 60;
    for (let k = Math.ceil((zEdge - zNear) / cell + 0.45); k < 70; k++) {              // the same rows as ever, carried on towards the eye
      const y = HZ + f / (zNear + k * cell - cell * 0.45);
      if (y - HZ < 14) break;
      if (prevY - y < 6) continue;
      prevY = y; seg(o, 0, Math.round(y) + 0.5, W, Math.round(y) + 0.5, sheen, 1);
    }
    o.globalCompositeOperation = "destination-in";
    o.fillStyle = lin(o, 0, HZ, 0, HV, [[0, "rgba(0,0,0,0)"], [0.05, "rgba(0,0,0,0)"], [0.28, "rgba(0,0,0,.42)"], [1, "rgba(0,0,0,.9)"]]);
    o.fillRect(0, HZ, W, FH + 2);
    g.drawImage(off, 0, HZ, W, FH + 2);
    // calm light behind the words
    g.save(); g.translate(W / 2, HZ + FHV * 0.48); g.scale(wide ? 600 : 300, FHV * 0.56);
    g.fillStyle = rad(g, 0, 0, 0, 1, [[0, al(C("--pearl"), 0.92)], [0.6, al(C("--pearl"), 0.78)], [1, al(C("--pearl"), 0)]]);
    g.fillRect(-1, -1, 2, 2); g.restore();
    // the sun again, lying on the polished floor
    if (m.g.ref > 0) {
      g.save(); g.beginPath(); g.rect(0, HZ, W, FH); g.clip();
      g.translate(VX, HZ); g.scale(Math.min(s * 0.74, W * 0.5), FHV * 1.04);
      g.fillStyle = rad(g, 0, 0, 0, 1, [[0, al("#e7c579", (0.66 * m.g.ref).toFixed(3))], [0.34, al("#e9cd8e", (0.42 * m.g.ref).toFixed(3))], [0.68, al("#f1e2bd", (0.2 * m.g.ref).toFixed(3))], [1, al("#f1e2bd", 0)]]);
      g.fillRect(-1.2, 0, 2.4, 1.2); g.restore();
      const rg = rng(1307);                                                           // broken glints close under the horizon, above the words
      for (let i = 0; i < 56; i++) {
        const t = rg() ** 1.6, y = HZ + 3 + t * Math.min(15, FHV * 0.05), w = 8 + rg() * 42 * (1 - t * 0.5);
        const x = VX + (rg() - 0.5) * (s * 0.9 + t * s * 0.5);
        seg(g, x - w / 2, Math.round(y) + 0.5, x + w / 2, Math.round(y) + 0.5, al(rg() < 0.5 ? C("--art-gold") : "#ffffff", ((0.25 + rg() * 0.5) * m.g.ref * (1 - t * 0.6)).toFixed(3)), 1);
      }
    }
    paintRule(g, m);
  }

  /* the horizon rule: the floor's own top edge; on the page the sky carries a copy, so the seam between the two layers never shows */
  function paintRule(g, m) {
    const { W, HZ, VX, s, C } = m, hy = Math.round(HZ) + 0.5;
    if (m.g.hor) seg(g, 0, hy + 0.25, W, hy + 0.25, lin(g, 0, 0, W, 0, [[0, C("--art-gold-deep")], [0.26, C("--art-gold")], [VX / W, "#f3dfae"], [0.74, C("--art-gold")], [1, C("--art-gold-deep")]]), 1.8);
    else { seg(g, 0, hy, W, hy, C("--ink-line"), 1); seg(g, VX - s * 0.55, hy + 1, VX + s * 0.55, hy + 1, al(C("--art-gold"), 0.8), 1); }
  }

  /* the angle ticks and the two labels standing on the horizon: sky furniture, they leave with the sky */
  function paintMarks(g, m) {
    const { W, HZ, VX, s, wide, C } = m, hy = Math.round(HZ) + 0.5;
    const fA = wide ? Math.max(W * 0.52, 640) : 300;
    for (let a = -60; a <= 60; a += 5) {
      const x = VX + fA * Math.tan(a * D2R);
      if (x < 8 || x > W - 8 || (x > VX - s * 0.56 && x < VX + s * 0.56)) continue;
      const major = a % 15 === 0;
      seg(g, Math.round(x) + 0.5, hy, Math.round(x) + 0.5, hy - (major ? 11 : 5), major && m.g.hor ? C("--art-gold-deep") : C("--ink-line"), major && m.g.hor ? 1.6 : 1);
      if (wide && a % 30 === 0 && a) label(g, m, Math.abs(a) + "\u00b0", x, hy - 17, "#10233c", "center");
    }
    label(g, m, m.lHorizon, wide ? 56 : 8, hy - 16, "#0b1b30");
  }

  const layer = (m, paint) => { const c = document.createElement("canvas"); c.width = cv.width; c.height = cv.height; const g = c.getContext("2d"); g.setTransform(m.dpr, 0, 0, m.dpr, 0, 0); paint(g, m); return c; };
  /* what goes over the sun on the sky's canvas: with a floor layer, only the rule and the marks; without one, the floor too */
  const paintTop = (g, m) => { if (fx) paintRule(g, m); else paintFloor(g, m); paintMarks(g, m); };

  /* p runs 0 to 1: how far the sun has come up. 1 is the finished picture. */
  function compose(L, p) {
    const m = L.m, d = m.dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.drawImage(L.sky, 0, 0);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, cv.width, Math.round(m.HZ * d)); ctx.clip();
    ctx.globalAlpha = 0.35 + 0.65 * p; ctx.drawImage(L.sun, 0, Math.round((1 - p) * m.CREST * 0.62 * d)); ctx.restore();
    ctx.drawImage(L.top, 0, 0);
  }

  function draw() {
    const m = measure(); if (!m) return;
    M = m;
    {                                                                                  // the sky's own colours at the top bar's two edges
      const t = Math.min(1, m.navH / m.HZ), c = t <= 0.24 ? mix(m.C("--night-0"), m.C("--night-1"), t / 0.24) : mix(m.C("--night-1"), m.C("--night-2"), Math.min(1, (t - 0.24) / 0.26));
      const st = document.documentElement.style; st.setProperty("--sky-nav-0", m.C("--night-0")); st.setProperty("--sky-nav-1", c);
    }
    const skyH = fx ? m.HZ + 2 : m.H;                                                  // with a floor layer the sky's canvas ends just under the rule
    host.style.height = fx ? skyH + "px" : "";
    cv.width = Math.round(m.W * m.dpr); cv.height = Math.round(skyH * m.dpr);
    if (fx) {                                                                          // the floor, once: its second row is the horizon, its first the dawn's last colour
      fv.width = cv.width; fv.height = Math.round((m.FH + 1) * m.dpr);
      fx.setTransform(m.dpr, 0, 0, m.dpr, 0, (1 - m.HZ) * m.dpr);
      fx.fillStyle = mix(m.C("--dawn-cold-3"), m.C("--dawn-warm-3"), m.g.dawn); fx.fillRect(0, m.HZ - 1, m.W, 1);
      paintFloor(fx, m);
      floorEl.classList.add("is-drawn");
    }
    cancelAnimationFrame(anim);
    if (arrived || still.matches) {                                                    // the finished picture, straight onto the canvas
      arrived = true;
      ctx.setTransform(m.dpr, 0, 0, m.dpr, 0, 0); ctx.clearRect(0, 0, m.W, skyH);
      paintSky(ctx, m);
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, m.W, m.HZ); ctx.clip(); paintSun(ctx, m); ctx.restore();
      paintTop(ctx, m);
      hero.classList.add("is-drawn");
      return;
    }
    arrived = true;                                                                    // once: the sun comes up
    const L = { m, sky: layer(m, paintSky), sun: layer(m, paintSun), top: layer(m, paintTop) };
    const t0 = performance.now(), T = 1500;
    const step = (now) => {
      const t = Math.min(1, (now - t0) / T), p = 1 - (1 - t) ** 4;
      compose(L, p);
      if (t < 1 && M === m) anim = requestAnimationFrame(step); else if (M === m) compose(L, 1);
    };
    compose(L, 0); hero.classList.add("is-drawn"); anim = requestAnimationFrame(step);
  }

  let raf = 0, last = "";
  const redraw = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { const r = hero.getBoundingClientRect(), key = [Math.round(r.width), Math.round(r.height), Math.round(stage.getBoundingClientRect().width), floorEl ? floorEl.offsetHeight : 0].join(); if (key === last && M) return; last = key; draw(); }); };
  const img = stage.querySelector("img");
  const ready = [document.fonts && document.fonts.load ? document.fonts.load('400 12px "Plex Mono"').catch(() => {}) : null, document.fonts && document.fonts.ready, img && img.decode ? img.decode().catch(() => {}) : null];
  Promise.all(ready).then(() => {
    redraw();
    if ("ResizeObserver" in window) { const ro = new ResizeObserver(redraw); ro.observe(hero); ro.observe(stage); if (floorEl) ro.observe(floorEl); }
    addEventListener("resize", redraw);
  });
})();
