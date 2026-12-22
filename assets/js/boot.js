/* Runs before the first paint. Once per visit, the page opens on the old dark sky, and white light takes it.
   No cookie: the note that it has played lives in this tab only and is gone when the tab closes. */
(function () {
  var root = document.documentElement;
  root.classList.remove("no-js");
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var seen = true;
  try { seen = sessionStorage.getItem("dawn") === "1"; sessionStorage.setItem("dawn", "1"); } catch (e) { seen = true; }
  // a link straight to a section skips the opening
  if (!still && !seen && !location.hash) {
    root.classList.add("dawn");
    window.setTimeout(function () { root.classList.remove("dawn"); }, 3200);
  }
})();
