/* Chooses the page from the address after the # sign. */
(function (root) {
  const main = document.getElementById("main"), Pages = root.CafePages;
  function show(moved) {
    const [path, search = ""] = location.hash.replace(/^#\/?/, "").split("?");
    const [first = "", id] = path.split("/");
    const name = !first ? "find" : first === "postcards" && id ? "postcard" : first;
    const page = Object.hasOwn(Pages, name) ? Pages[name] : root.CafeUI.missing;
    let key = id; try { key = decodeURIComponent(id || ""); } catch { /* keep the raw text */ }
    page(main, key, new URLSearchParams(search));
    document.querySelectorAll("[data-nav]").forEach((a) => a.dataset.nav === (first || "find") ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
    const title = main.querySelector("h1")?.textContent;
    document.title = name === "find" || !title ? "Cafe finder" : `${title} | Cafe finder`;
    if (moved) { window.scrollTo(0, 0); main.focus({ preventScroll: true }); }
  }
  window.addEventListener("hashchange", () => show(true));
  root.CafeApp = { show };
  show(false);
})(this);
