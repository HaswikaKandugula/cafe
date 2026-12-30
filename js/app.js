/* Chooses the page from the address after the # sign. */
(function (root) {
  const main = document.getElementById("main"), Pages = root.CafePages;
  function show(moved) {
    const [path, search = ""] = location.hash.replace(/^#\/?/, "").split("?");
    const [first = "", id] = path.split("/");
    const name = !first ? "home" : first === "postcards" ? "find" : first;
    const page = Object.hasOwn(Pages, name) ? Pages[name] : root.CafeUI.missing;
    document.body.dataset.page = name;
    let key = id; try { key = decodeURIComponent(id || ""); } catch { /* keep the raw text */ }
    page(main, key, new URLSearchParams(search));
    root.CafeProfile.header();
    document.querySelectorAll("[data-nav]").forEach((a) => a.dataset.nav === (first || "home") ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
    const title = main.querySelector("h1")?.textContent;
    document.title = name === "home" || !title ? "Cafe finder" : `${title} | Cafe finder`;
    if (moved) { window.scrollTo({ top: 0, behavior: "instant" }); main.focus({ preventScroll: true }); }
  }
  window.addEventListener("hashchange", () => show(true));
  root.CafeApp = { show };
  show(false);
})(this);
