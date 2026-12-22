/* The sun, the disc that turns round it, and the gold stardust. Drawn here, no libraries, no pictures.
   On a dark page light is made by adding. On white, adding does nothing, so gold is laid on by multiplying
   and only the sun's own heart goes to white. Everything stops when it is off screen, when the tab is hidden,
   and for a reader who asked for less motion. */
(() => {
  "use strict";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const root = document.documentElement;
  const born = performance.now() + (root.classList.contains("dawn") ? 1150 : 0);   // the opening ends in the sun
  const birth = (now) => reduce ? 1 : 1 - Math.pow(1 - clamp((now - born) / 2200, 0, 1), 4);
  const GOLD = ["206,142,14", "230,170,36", "242,196,78"];

  // runs a frame function only while its element can be seen
  function whileSeen(el, frame) {
    let on = false, seen = false, raf = 0;
    const tick = (now) => { frame(now); if (on) raf = requestAnimationFrame(tick); };
    const set = () => { const want = seen && !document.hidden; if (want === on) return; on = want; cancelAnimationFrame(raf); if (on) raf = requestAnimationFrame(tick); };
    if (reduce) { requestAnimationFrame(frame); return () => requestAnimationFrame(frame); }
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; set(); }, { threshold: 0 }).observe(el);
    document.addEventListener("visibilitychange", set);
    return () => { if (!on) requestAnimationFrame(frame); };
  }

  /* ---------- the sun: a corona of moving noise, on the graphics chip ---------- */
  const sun = document.querySelector("[data-sun]"), avatar = document.querySelector("[data-avatar]");
  if (sun && avatar) {
    const gl = sun.getContext("webgl", { premultipliedAlpha: true, antialias: false, alpha: true, powerPreference: "low-power" });
    const VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
    const FS = `precision highp float;
      uniform vec2 res; uniform float t, k, birth;
      float hash(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float noise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
        return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
      float fbm(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
      void main(){
        vec2 q = (gl_FragCoord.xy - .5 * res) / (.5 * res.y) * k;      // 1.0 is the edge of the photo
        float r = length(q); vec2 d = q / max(r, 1e-4);
        float x = max(r - .96, 0.) / mix(.25, 1., birth);
        // the direction, not the angle, feeds the noise, so there is no seam anywhere round the disc
        float slow = fbm(vec3(d * 1.7, r * .42 - t * .085));
        vec2 w = d + .16 * vec2(slow - .5, fbm(vec3(d.yx * 2.1, t * .06)) - .5);
        float fine = fbm(vec3(w * 6.5, r * .34 - t * .15));
        float flare = smoothstep(.34, .78, slow) * .75 + smoothstep(.40, .82, fine) * .75;
        float body = exp(-x * 2.1), veil = exp(-x * .92), reach = exp(-x * mix(1.6, .80, flare));
        float i = 1.35 * body + .50 * veil + .95 * reach * flare;
        i *= birth * (1. + .035 * sin(t * .9));
        float edge = smoothstep(k, k * .52, r);
        float a = (1. - exp(-i * 1.25)) * edge;
        vec3 pale = vec3(1., .90, .62), gold = vec3(1., .785, .27), hot = vec3(1., .985, .92);
        vec3 c = mix(pale, gold, smoothstep(.06, .62, i));
        c = mix(c, hot, smoothstep(1.05, 1.95, i));
        a += (hash(vec3(gl_FragCoord.xy, t)) - .5) * .012 * edge;       // breaks up the bands in a slow gradient
        a = clamp(a, 0., 1.);
        gl_FragColor = vec4(c * a, a);
      }`;
    const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
    const vs = gl && make(gl.VERTEX_SHADER, VS), fs = gl && make(gl.FRAGMENT_SHADER, FS);
    const pr = vs && fs && gl.createProgram();
    if (pr) { gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr); }
    if (pr && gl.getProgramParameter(pr, gl.LINK_STATUS)) {
      gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      const u = (n) => gl.getUniformLocation(pr, n), uR = u("res"), uT = u("t"), uK = u("k"), uB = u("birth");
      const seed = rand(0, 60);
      // a machine that draws this slowly gets a smaller sun, then a still one: never a page that stutters
      let last = 0, scale = 0.75, slow = 0, count = 0, still = false;
      const size = () => { const n = Math.round(clamp(sun.clientWidth * scale, 160, 720)); sun.width = n; sun.height = n; gl.viewport(0, 0, n, n); };
      size();
      const poke = whileSeen(sun, (now) => {
        if (!reduce && (still || now - last < 30)) return;             // about 30 frames a second is enough for a slow fire
        if (!reduce && last && birth(now) === 1) {
          count++; if (now - last > 90) slow++;
          if (count >= 24) { if (slow > 12) { if (scale > 0.4) { scale = 0.35; size(); } else still = true; } count = slow = 0; }
        }
        last = now;
        gl.uniform2f(uR, sun.width, sun.height); gl.uniform1f(uT, seed + now / 1000);
        gl.uniform1f(uK, sun.clientWidth / avatar.offsetWidth); gl.uniform1f(uB, birth(now));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        sun.parentElement.classList.add("is-lit");                     // the plain CSS sun underneath steps back
      });
      let rt; window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { size(); last = 0; still = false; count = slow = 0; poke(); }, 150); });
      sun.addEventListener("webglcontextlost", () => sun.parentElement.classList.remove("is-lit"));
    }
  }

  /* ---------- sprites: one soft grain, one four-point glint, in each gold ---------- */
  const sprite = (n, paint) => { const c = document.createElement("canvas"); c.width = c.height = n; paint(c.getContext("2d"), n / 2); return c; };
  const grains = GOLD.map((c) => sprite(48, (x, m) => {
    const g = x.createRadialGradient(m, m, 0, m, m, m);
    g.addColorStop(0, `rgba(${c},1)`); g.addColorStop(0.16, `rgba(${c},.95)`); g.addColorStop(0.3, `rgba(${c},.32)`); g.addColorStop(1, `rgba(${c},0)`);
    x.fillStyle = g; x.fillRect(0, 0, m * 2, m * 2);
  }));
  const glint = sprite(96, (x, m) => {
    const g = x.createRadialGradient(m, m, 0, m, m, m * 0.62);
    g.addColorStop(0, "rgba(242,196,84,.75)"); g.addColorStop(1, "rgba(242,196,84,0)");
    x.fillStyle = g; x.fillRect(0, 0, m * 2, m * 2);
    x.fillStyle = "rgba(206,146,28,.95)"; x.beginPath();
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, r = i % 2 ? m * 0.075 : m * (i % 4 ? 0.62 : 0.96); x.lineTo(m + Math.cos(a) * r, m + Math.sin(a) * r); }
    x.fill();
    x.fillStyle = "#fffdf4"; x.beginPath(); x.arc(m, m, m * 0.085, 0, 7); x.fill();
  });

  /* ---------- the disc and the near stardust: the same tilted disc as before, in gold ---------- */
  const sky = document.querySelector("[data-sky]");
  if (sky && sky.getContext) {
    const ctx = sky.getContext("2d"), dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let w = 0, h = 0, R = 250, cx = 0, cy = 0, stars = [], disk = [], t0 = performance.now(), last = t0;
    let px = 0.5, py = 0.5, tx = 0.5, ty = 0.5;
    const TILT = 0.3, WIDTHS = [0.7, 1.05, 1.45];
    const TONES = ["#fffcee", "#d68a04", "#e09e18", "#e8b43e"];     // white-hot on the sun, gold on the stone

    function build() {
      const r = sky.getBoundingClientRect();
      w = Math.max(1, r.width); h = Math.max(1, r.height);
      sky.width = Math.round(w * dpr); sky.height = Math.round(h * dpr);
      const small = w < 760;
      R = 250; cx = w / 2; cy = h * 0.25;
      if (avatar) { const a = avatar.getBoundingClientRect(); R = (avatar.offsetWidth / 2 / 0.36) * 1.04; cx = a.left - r.left + a.width / 2; cy = a.top - r.top + a.height / 2; }
      // most of the dust hangs near the sun and thins with distance, a few grains reach the edges
      const n = Math.min(small ? 230 : 640, Math.round((w * h) / 2000));
      stars = Array.from({ length: n }, () => {
        const near = Math.random() < 0.62, a = rand(0, Math.PI * 2), d = R * (0.5 + Math.pow(Math.random(), 1.5) * 2.7);
        return { x: near ? (cx + Math.cos(a) * d) / w : Math.random(), y: near ? (cy + Math.sin(a) * d * 0.72) / h : Math.random(),
                 z: rand(0.15, 1), r: rand(2.2, 6.4), p: rand(0, Math.PI * 2), s: rand(0.5, 2), c: (Math.random() * 3) | 0, g: Math.random() < 0.075 };
      });
      disk = Array.from({ length: small ? 560 : 1300 }, () => {
        const k = Math.pow(Math.random(), 2.2), wide = (Math.random() * 3) | 0;
        return { a: rand(0, Math.PI * 2), r: R * (0.62 + k * 0.85), s: rand(0.5, 1.6), wide, tone: Math.random() < 0.62 - k * 1.6 ? 0 : k < 0.3 ? 1 : k < 0.66 ? 2 : 3 };
      });
    }

    function frame(now) {
      const t = (now - t0) / 1000, dt = Math.min(50, now - last) / 16.7, b = birth(now); last = now;
      px += (tx - px) * 0.04; py += (ty - py) * 0.04;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);

      for (const s of stars) {
        const tw = 0.5 + 0.5 * Math.sin(t * s.s + s.p);
        const x = s.x * w + (px - 0.5) * 34 * s.z, y = s.y * h + (py - 0.5) * 22 * s.z - ((t * 1.6 * s.z) % 26);
        const gx = cx + (x - cx) * b, gy = cy + (y - cy) * b;
        if (s.g) { const q = (11 + 19 * s.z) * (0.5 + 0.5 * tw); ctx.globalAlpha = b * (0.2 + 0.8 * tw * tw); ctx.drawImage(glint, gx - q / 2, gy - q / 2, q, q); }
        else { const q = s.r * (0.7 + 1.1 * s.z); ctx.globalAlpha = b * (0.35 + 0.65 * tw * s.z); ctx.drawImage(grains[s.c], gx - q / 2, gy - q / 2, q, q); }
      }
      ctx.globalAlpha = 1;

      // the governor breathes: every nine seconds a wave leaves the sun, the disc slows as it passes and then runs on
      const phase = (t % 9) / 9, wave = phase > 0.8 ? (phase - 0.8) / 0.2 : -1;
      const govern = wave >= 0 ? 1 - Math.sin(wave * Math.PI) * 0.65 : 1, front = R * (0.55 + wave * 1.05);
      const grow = 0.2 + 0.8 * b;
      // dashes of one colour, width and brightness are drawn as one path: hundreds of strokes become a few dozen
      const batch = new Map();
      for (const p of disk) {
        if (!reduce) p.a += 0.0026 * p.s * govern * dt * Math.pow((R * 0.62) / p.r, 1.5);
        const sn = Math.sin(p.a), back = sn < 0, rad = p.r * grow;
        const near = 1 - (p.r - R * 0.62) / (R * 0.85);
        const lit = wave >= 0 ? Math.exp(-Math.pow((p.r - front) / (R * 0.1), 2)) * (1 - wave * 0.6) : 0;
        const a = Math.min(1, (back ? 0.42 : 0.9) * (0.3 + 0.7 * near) + lit * 0.6) * b;
        const level = Math.round(a * 10); if (!level) continue;
        const key = p.tone * 1000 + p.wide * 100 + (back ? 50 : 0) + level;
        let path = batch.get(key); if (!path) batch.set(key, (path = new Path2D()));
        const len = 0.05 * (1 + lit);
        path.moveTo(cx + Math.cos(p.a - len) * rad, cy + Math.sin(p.a - len) * rad * TILT);
        path.lineTo(cx + Math.cos(p.a) * rad, cy + sn * rad * TILT);
      }
      ctx.lineCap = "round";
      for (const [key, path] of batch) {
        ctx.globalAlpha = (key % 50) / 10; ctx.strokeStyle = TONES[Math.floor(key / 1000)];
        ctx.lineWidth = (key % 100 >= 50 ? 0.9 : 1.35) * WIDTHS[Math.floor((key % 1000) / 100)];
        ctx.stroke(path);
      }
      ctx.globalAlpha = 1;
    }

    build();
    const poke = whileSeen(sky, frame);
    if (!reduce) window.addEventListener("pointermove", (e) => { tx = e.clientX / window.innerWidth; ty = e.clientY / window.innerHeight; }, { passive: true });
    let rt, lw = 0, lh = 0, ly = 0;
    const again = () => {
      const r = sky.getBoundingClientRect(), y = avatar ? avatar.offsetTop : 0;
      if (Math.abs(r.width - lw) < 2 && Math.abs(r.height - lh) < 2 && y === ly) return;
      lw = r.width; lh = r.height; ly = y; build(); poke();
    };
    const later = () => { clearTimeout(rt); rt = setTimeout(again, 100); };
    if ("ResizeObserver" in window) new ResizeObserver(later).observe(sky); else window.addEventListener("resize", later);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(later);
  }

  /* ---------- stardust over the whole page: gold in the light, at three depths ---------- */
  const dust = document.querySelector("[data-dust]");
  if (dust && dust.getContext) {
    const dc = dust.getContext("2d"), dpr = Math.min(window.devicePixelRatio || 1, 1.5), hero = document.querySelector(".hero");
    let w = 0, h = 0, motes = [], on = false, raf = 0, last = performance.now(), lastScroll = window.scrollY;
    const size = () => {
      w = window.innerWidth; h = window.innerHeight;
      dust.width = Math.round(w * dpr); dust.height = Math.round(h * dpr); dc.setTransform(dpr, 0, 0, dpr, 0, 0);
      motes = Array.from({ length: Math.min(w < 760 ? 110 : 260, Math.round((w * h) / 4900)) }, () => {
        const z = Math.pow(Math.random(), 1.6), g = Math.random() < 0.07;
        return { x: Math.random() * w, y: Math.random() * h, z, g, r: g ? 13 + z * 19 : 3 + z * 7, vx: rand(-4, 4), vy: rand(-9, -2) * (0.4 + z), p: rand(0, Math.PI * 2), tw: rand(0.4, 1.6), c: (Math.random() * 3) | 0 };
      });
    };
    const draw = (dt, t) => {
      const sc = window.scrollY, ds = reduce ? 0 : sc - lastScroll; lastScroll = sc;
      // over the hero the sun's own dust already shines, so this layer comes up as the hero leaves
      const fade = hero ? clamp(1 - hero.getBoundingClientRect().bottom / (h * 1.1), 0.2, 1) : 1;
      dc.clearRect(0, 0, w, h);
      for (const m of motes) {
        m.x += m.vx * dt; m.y += m.vy * dt - ds * m.z * 0.22;
        if (m.y < -16) { m.y = h + 16; m.x = Math.random() * w; } else if (m.y > h + 16) { m.y = -16; m.x = Math.random() * w; }
        if (m.x < -16) m.x = w + 16; else if (m.x > w + 16) m.x = -16;
        const tw = 0.5 + 0.5 * Math.sin(t * m.tw + m.p);
        const q = m.g ? m.r * (0.4 + 0.6 * tw) : m.r;
        dc.globalAlpha = fade * (m.g ? 0.1 + 0.9 * tw * tw : (0.38 + 0.6 * m.z) * (0.45 + 0.55 * tw));
        dc.drawImage(m.g ? glint : grains[m.c], m.x - q / 2, m.y - q / 2, q, q);
      }
    };
    const loop = (now) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; draw(dt, now / 1000); if (on) raf = requestAnimationFrame(loop); };
    const go = () => { if (!on && !reduce) { on = true; last = performance.now(); raf = requestAnimationFrame(loop); } };
    const halt = () => { on = false; cancelAnimationFrame(raf); };
    size(); draw(0, 0); dust.classList.add("is-on");
    let st; window.addEventListener("resize", () => { clearTimeout(st); st = setTimeout(() => { size(); draw(0, performance.now() / 1000); }, 150); });
    if (reduce) window.addEventListener("scroll", () => draw(0, 0), { passive: true });
    else { go(); document.addEventListener("visibilitychange", () => (document.hidden ? halt() : go())); }
  }
})();
