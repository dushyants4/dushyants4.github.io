/* Dushyant Sharma, portfolio. No libraries. Every animation respects prefers-reduced-motion. */
(() => {
  "use strict";
  const doc = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // a paper copy shows every fold open
  window.addEventListener("beforeprint", () => document.querySelectorAll("details.more").forEach((d) => { d.dataset.wasOpen = d.open ? "1" : ""; d.open = true; }));
  window.addEventListener("afterprint", () => document.querySelectorAll("details.more").forEach((d) => { d.open = d.dataset.wasOpen === "1"; }));

  /* ---------- reveal: only what starts below the fold waits for the scroll ---------- */
  if (!reduce && "IntersectionObserver" in window) {
    const below = [...document.querySelectorAll(".reveal")].filter((el) => !el.closest(".hero") && el.getBoundingClientRect().top > window.innerHeight * 0.95);
    const io = new IntersectionObserver((entries) => {
      entries.filter((e) => e.isIntersecting).forEach((e, i) => {
        e.target.style.setProperty("--d", `${Math.min(i * 0.08, 0.4)}s`); e.target.classList.add("is-in"); io.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.08 });
    below.forEach((el) => { el.classList.add("reveal-armed"); io.observe(el); });
    // never leave anything hidden: reveal whatever is on screen if the observer is late
    window.addEventListener("scroll", () => below.forEach((el) => { if (!el.classList.contains("is-in") && el.getBoundingClientRect().top < window.innerHeight) el.classList.add("is-in"); }), { passive: true });
  }

  /* ---------- nav: border on scroll, active section, phone menu ---------- */
  const nav = document.querySelector("[data-nav]");
  const onScroll = () => nav && nav.classList.toggle("is-scrolled", window.scrollY > 12);
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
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
  if ("IntersectionObserver" in window) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) links.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === `#${e.target.id}`)); });
    }, { rootMargin: "-45% 0px -50% 0px" });
    targets.forEach((t) => spy.observe(t));
  }

  /* ---------- copy the install line ---------- */
  document.querySelectorAll("[data-copy-btn]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const text = btn.parentElement.querySelector("code").textContent.trim();
      try { await navigator.clipboard.writeText(text); btn.textContent = "Copied"; btn.classList.add("is-done"); }
      catch { btn.textContent = "Select and copy"; }
      setTimeout(() => { btn.textContent = "Copy"; btn.classList.remove("is-done"); }, 1800);
    });
  });

  /* ---------- the loop: three billed tries, the fourth stopped ---------- */
  const loop = document.querySelector("[data-loop]");
  if (loop) {
    const log = loop.querySelector("[data-loop-log]");
    const billed = loop.querySelector("[data-billed]");
    const tries = [...loop.querySelectorAll("[data-try]")];
    const steps = [
      { q: '"Fix the failing test in billing.py"', s: "billed" },
      { q: "same request, word for word", s: "billed" },
      { q: "same request, word for word", s: "billed" },
      { q: "stopped before the model call", s: "stopped", stop: true },
    ];
    let timers = [], played = false;
    const clear = () => { timers.forEach(clearTimeout); timers = []; log.innerHTML = ""; billed.textContent = "0"; tries.forEach((t) => t.className = ""); };
    const play = () => {
      clear();
      steps.forEach((st, i) => {
        timers.push(setTimeout(() => {
          const li = document.createElement("li");
          if (st.stop) li.className = "is-stop";
          li.innerHTML = `<span class="t">try ${i + 1}</span><span class="q"></span><span class="s">${st.s}</span>`;
          li.querySelector(".q").textContent = st.q;
          log.appendChild(li);
          requestAnimationFrame(() => li.classList.add("is-in"));
          tries[i].classList.add(st.stop ? "is-stopped" : "is-billed");
          if (!st.stop) billed.textContent = String(i + 1);
        }, reduce ? 0 : 500 + i * 950));
      });
    };
    loop.querySelector("[data-replay]").addEventListener("click", play);
    if ("IntersectionObserver" in window && !reduce) {
      new IntersectionObserver(([e], o) => { if (e.isIntersecting && !played) { played = true; play(); o.disconnect(); } }, { threshold: 0.45 }).observe(loop);
    } else play();
  }

  // contact: the owner's local time, for readers in other time zones
  const clock = document.querySelector("[data-clock]");
  if (clock && typeof Intl !== "undefined") {
    const fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });
    const tick = () => { clock.textContent = `It is ${fmt.format(new Date())} in Delhi right now.`; };
    tick(); clock.hidden = false; setInterval(tick, 30000);
  }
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
})();
