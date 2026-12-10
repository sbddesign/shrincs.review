// Progressive enhancement for the small-screen menu (<details> works without JS).
// Adds: Esc closes and returns focus to the toggle; a click outside or on a link closes it.
(function () {
  function init() {
    var menu = document.querySelector("details[data-nav-menu]");
    if (!menu) return;
    var summary = menu.querySelector("summary");
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menu.open) {
        menu.open = false;
        summary.focus();
      }
    });
    document.addEventListener("click", function (e) {
      if (menu.open && !menu.contains(e.target)) menu.open = false;
    });
    menu.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest("a")) menu.open = false;
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
