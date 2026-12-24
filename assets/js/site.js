/* Dushyant Sharma, portfolio. No libraries. Every animation respects prefers-reduced-motion.
   Words shown to a visitor come from the page (content/page.json); this file holds behaviour, not copy. */
(() => {
  "use strict";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasIO = "IntersectionObserver" in window;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // a paper copy shows every fold open
  window.addEventListener("beforeprint", () => document.querySelectorAll("details.more").forEach((d) => { d.dataset.wasOpen = d.open ? "1" : ""; d.open = true; }));
  window.addEventListener("afterprint", () => document.querySelectorAll("details.more").forEach((d) => { d.open = d.dataset.wasOpen === "1"; }));

  /* ---------- reveal: only what starts below the fold waits for the scroll ---------- */
  if (!reduce && hasIO) {
    const below = [...document.querySelectorAll(".reveal")].filter((el) => !el.closest(".hero") && el.getBoundingClientRect().top > window.innerHeight * 0.95);
    const io = new IntersectionObserver((entries) => {
      entries.filter((e) => e.isIntersecting).forEach((e, i) => {
        e.target.style.setProperty("--d", `${Math.min(i * 0.08, 0.4)}s`); e.target.classList.add("is-in"); io.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.02 });
    below.forEach((el) => { el.classList.add("reveal-armed"); io.observe(el); });
    // never leave anything hidden: reveal whatever is on screen if the observer is late
    window.addEventListener("scroll", () => below.forEach((el) => { if (!el.classList.contains("is-in") && el.getBoundingClientRect().top < window.innerHeight) el.classList.add("is-in"); }), { passive: true });
  }

  /* ---------- nav: border on scroll, active section, phone menu ---------- */
  const nav = document.querySelector("[data-nav]");
  const menu = document.querySelector("[data-menu]");
  const toggle = document.querySelector("[data-toggle]");
  if (menu && toggle) {
    menu.id = "menu";
    toggle.addEventListener("click", () => {
      const open = toggle.getAttribute("aria-expanded") !== "true";
      toggle.setAttribute("aria-expanded", String(open)); menu.classList.toggle("is-open", open);
    });
    menu.addEventListener("click", (e) => { if (e.target.closest("a")) { toggle.setAttribute("aria-expanded", "false"); menu.classList.remove("is-open"); } });
  }
  const links = [...document.querySelectorAll(".nav__links a")];
  const targets = links.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  if (hasIO) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) links.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === `#${e.target.id}`)); });
    }, { rootMargin: "-45% 0px -50% 0px" });
    targets.forEach((t) => spy.observe(t));
  }

  /* ---------- copy the install line ---------- */
  document.querySelectorAll("[data-copy-btn]").forEach((btn) => {
    const idle = btn.textContent;
    btn.addEventListener("click", async () => {
      const text = btn.parentElement.querySelector("code").textContent.trim();
      try { await navigator.clipboard.writeText(text); btn.textContent = btn.dataset.done || idle; btn.classList.add("is-done"); }
      catch { btn.textContent = btn.dataset.fallback || idle; }
      setTimeout(() => { btn.textContent = idle; btn.classList.remove("is-done"); }, 1800);
    });
  });

  // films: starting one pauses any other, so two never play at once
  document.addEventListener("play", (e) => {
    if (!(e.target instanceof HTMLVideoElement)) return;
    document.querySelectorAll("video").forEach((v) => { if (v !== e.target) v.pause(); });
  }, true);

  /* ---------- panels: a soft gold light follows the pointer, and the edge nearest to it lights up ---------- */
  if (!reduce) document.querySelectorAll(".lit").forEach((el) => {
    let raf = 0, x = 0, y = 0, ready = false;
    const follow = (e) => {
      if (e.pointerType !== "mouse") return;                          // a finger covers its own light
      if (!ready) { ready = true; for (const c of ["lit__edge", "lit__glow"]) { const i = document.createElement("i"); i.className = c; i.setAttribute("aria-hidden", "true"); el.prepend(i); } }
      const r = el.getBoundingClientRect(); x = e.clientX - r.left; y = e.clientY - r.top;
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; el.style.setProperty("--mx", `${x}px`); el.style.setProperty("--my", `${y}px`); });
    };
    el.addEventListener("pointerenter", follow); el.addEventListener("pointermove", follow, { passive: true });
  });

  /* ---------- each project's five steps: the tracker beside them follows the reading ---------- */
  document.querySelectorAll("[data-stepper]").forEach((stepper) => {
    const walk = stepper.closest(".walk"); if (!walk || !hasIO) return;
    const steps = [...walk.querySelectorAll("[data-step]")], fillEl = stepper.querySelector(".stepper__fill");
    const linkOf = (k) => stepper.querySelector(`[data-step-link="${k}"]`);
    const set = (i) => {
      steps.forEach((s, j) => { const a = linkOf(s.dataset.step); if (!a) return; a.classList.toggle("is-done", j < i); if (j === i) a.setAttribute("aria-current", "step"); else a.removeAttribute("aria-current"); });
      if (fillEl) fillEl.style.transform = `scaleY(${steps.length > 1 ? i / (steps.length - 1) : 0})`;
    };
    const seen = new Set();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); });
      const first = steps.findIndex((st) => seen.has(st));
      if (first >= 0) set(first);
    }, { rootMargin: "-35% 0px -55% 0px" });
    steps.forEach((st) => io.observe(st));
    set(0);
  });

  /* ---------- the rail (wide screens) and the thread (the rest): where you are among the projects ---------- */
  const rail = document.querySelector("[data-rail-nav]"), thread = document.querySelector("[data-thread]");
  const stops = [...document.querySelectorAll("[data-rail]")].map((a) => ({ a, target: document.getElementById(a.dataset.rail) })).filter((s) => s.target);
  if (stops.length && (rail || thread)) {
    const railFill = rail && rail.querySelector(".rail__fill"), threadFill = thread && thread.querySelector("span");
    let queued = 0;
    const measure = () => {
      queued = 0;
      const mid = window.innerHeight * 0.45;
      const top = stops[0].target.getBoundingClientRect().top, end = stops[stops.length - 1].target.getBoundingClientRect().bottom;
      const inside = top < mid && end > mid;
      if (rail) rail.classList.toggle("is-on", inside);
      if (thread) thread.classList.toggle("is-on", inside);
      let current = -1;
      stops.forEach((s, i) => { if (s.target.getBoundingClientRect().top <= mid) current = i; });
      stops.forEach((s, i) => { if (i === current && inside) s.a.setAttribute("aria-current", "location"); else s.a.removeAttribute("aria-current"); });
      const p = clamp((mid - top) / Math.max(1, end - top), 0, 1);
      if (threadFill) threadFill.style.transform = `scaleX(${p.toFixed(4)})`;
      if (railFill) railFill.style.transform = `scaleY(${(stops.length > 1 ? clamp(current, 0, stops.length - 1) / (stops.length - 1) : 0).toFixed(4)})`;
    };
    const ask = () => { if (!queued) queued = requestAnimationFrame(measure); };
    window.addEventListener("scroll", ask, { passive: true }); window.addEventListener("resize", ask, { passive: true }); measure();
  }
  /* phone: the bar steps out of the way while reading down and comes back on the first move up (or with the menu, or a key) */
  const phone = window.matchMedia("(max-width: 760px)");
  let lastY = window.scrollY;
  const onScroll = () => {
    if (!nav) return;
    const y = window.scrollY;
    nav.classList.toggle("is-scrolled", y > 12);
    if (!phone.matches) { nav.classList.remove("is-tucked"); return; }
    if (y < 120 || (toggle && toggle.getAttribute("aria-expanded") === "true")) { nav.classList.remove("is-tucked"); lastY = y; return; }
    if (Math.abs(y - lastY) < 6) return;
    nav.classList.toggle("is-tucked", y > lastY); lastY = y;
  };
  if (nav) nav.addEventListener("focusin", () => nav.classList.remove("is-tucked"));
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  /* ---------- figures from the reports: one viewer for every gallery ---------- */
  const viewer = document.querySelector("[data-viewer]");
  if (viewer && typeof viewer.showModal === "function") {
    const img = viewer.querySelector("[data-viewer-img]"), cap = viewer.querySelector("[data-viewer-cap]"), count = viewer.querySelector("[data-viewer-count]");
    const prev = viewer.querySelector("[data-viewer-prev]"), next = viewer.querySelector("[data-viewer-next]");
    let set = [], at = 0, opener = null;
    const show = (i) => {
      at = clamp(i, 0, set.length - 1);
      const a = set[at], thumb = a.querySelector("img");
      img.src = a.getAttribute("href"); img.width = Number(a.dataset.w) || 0; img.height = Number(a.dataset.h) || 0; img.alt = thumb ? thumb.alt : "";
      cap.textContent = a.closest("figure").querySelector("figcaption").textContent;
      count.textContent = (count.dataset.count || "").replace("{i}", at + 1).replace("{n}", set.length);
      prev.setAttribute("aria-disabled", String(at === 0)); next.setAttribute("aria-disabled", String(at === set.length - 1));
    };
    document.addEventListener("click", (e) => {
      const a = e.target.closest("[data-shot]"); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      e.preventDefault(); opener = a; set = [...a.closest("[data-shots]").querySelectorAll("[data-shot]")]; show(set.indexOf(a)); viewer.showModal();
    });
    prev.addEventListener("click", () => show(at - 1)); next.addEventListener("click", () => show(at + 1));
    viewer.querySelector("[data-viewer-close]").addEventListener("click", () => viewer.close());
    viewer.addEventListener("click", (e) => { if (e.target === viewer) viewer.close(); });           // a click on the dark surround closes it
    viewer.addEventListener("close", () => { img.removeAttribute("src"); if (opener) opener.focus(); });
    viewer.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") show(at - 1); else if (e.key === "ArrowRight") show(at + 1);
      else if (e.key === "Home") show(0); else if (e.key === "End") show(set.length - 1); else return;
      e.preventDefault();
    });
    let x0 = null;
    viewer.addEventListener("pointerdown", (e) => { x0 = e.pointerType === "touch" ? e.clientX : null; });
    viewer.addEventListener("pointerup", (e) => { if (x0 === null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 48) show(at + (dx < 0 ? 1 : -1)); });
  }

  /* ---------- the agent team: pick a seat to read its rules, or run a piece through ---------- */
  const team = document.querySelector("[data-team]");
  if (team) {
    const seats = [...team.querySelectorAll("[data-seat]")], panels = [...team.querySelectorAll(".team__panel")];
    const note = team.querySelector("[data-team-default]"), idle = note.textContent;
    const captions = JSON.parse(team.querySelector("[data-team-captions]").textContent);
    const line = (k) => team.querySelector(`[data-tier-line="${k}"]`);
    const by = (tier) => seats.filter((s) => s.dataset.tier === tier), seat = (id) => seats.filter((s) => s.dataset.seat === id);
    // what lights on each beat, in the order the captions tell it
    const beats = [
      { seats: by("chair"), lines: ["briefs"] }, { seats: by("maker"), lines: [] }, { seats: [], lines: ["receipts"] },
      { seats: seat("seat-facts"), lines: [] }, { seats: seat("seat-assembly"), lines: ["piece"] }, { seats: by("gate"), lines: [] },
    ].slice(0, captions.length);
    let beat = -1, timers = [];
    const pick = (id) => {
      seats.forEach((s) => s.setAttribute("aria-pressed", String(s.dataset.seat === id)));
      panels.forEach((p) => { p.hidden = p.id !== id; });
      note.hidden = Boolean(id); team.classList.toggle("has-pick", Boolean(id));
    };
    const paint = () => {
      team.classList.toggle("is-run", beat >= 0);
      seats.forEach((s) => s.classList.remove("is-lit")); ["briefs", "receipts", "piece"].forEach((k) => line(k) && line(k).classList.remove("is-lit"));
      for (let i = 0; i <= beat; i++) { beats[i].seats.forEach((s) => s.classList.add("is-lit")); beats[i].lines.forEach((k) => line(k) && line(k).classList.add("is-lit")); }
      note.textContent = beat >= 0 ? captions[beat] : idle;
    };
    const stop = () => { timers.forEach(clearTimeout); timers = []; };
    const go = (i) => { pick(""); beat = i; paint(); };
    seats.forEach((s) => s.addEventListener("click", () => { stop(); beat = -1; paint(); pick(s.getAttribute("aria-pressed") === "true" ? "" : s.dataset.seat); }));
    team.querySelector("[data-team-step]").addEventListener("click", () => { stop(); go(beat + 1 >= beats.length ? 0 : beat + 1); });
    team.querySelector("[data-team-run]").addEventListener("click", () => { stop(); beats.forEach((_, i) => timers.push(setTimeout(() => go(i), i * (reduce ? 1600 : 1250)))); });
    team.querySelector("[data-team-reset]").addEventListener("click", () => { stop(); pick(""); beat = -1; paint(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && team.classList.contains("has-pick") && team.contains(document.activeElement)) pick(""); });
  }
})();
