/* A drawn map of the sample town, with zoom, drag and pins. Swap this file for a real map service later. */
(function (root) {
  const AREAS = root.CafeData.AREAS;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const CUP = "M-8-5h12.500q4.500 0 4.500 4t-5 4.500q-1.500 3.500-5 3.500h-2q-5 0-5-6z M-4-8v-3 M0-8v-3";

  let streets = "";
  for (let i = -26; i < 40; i++) streets += `M${i * 46} -900L${i * 46 + 260} 1500M-900 ${i * 46}L1700 ${i * 46 - 380}`;
  const TOWN = `<defs><pattern id="trees" width="16" height="16" patternUnits="userSpaceOnUse"><path class="grove" d="M0 0h16v16h-16z"/><circle class="tree" cx="4" cy="4" r="2.600"/><circle class="tree" cx="12" cy="12" r="2.600"/></pattern></defs><path class="land" d="M-1500-1500h3800v3600h-3800z"/><path class="street" d="${streets}"/>
    <path class="green" d="M452 400q56-44 124-8t44 92l-40 60-104 6q-60-70-24-150z"/><path class="green" d="M646 170q60-46 150-10l90 80-40 130q-120 10-170-30-60-90-30-170z"/><path class="green" d="M250-160q110-40 170 30t-20 130-160-20-10-140z"/>
    <path class="river" d="M-120 250C40 330 20 440 90 560S130 800 200 1300"/><path class="water" d="M-1500-300h1510q90 160 82 280t-30 190q-24 150-130 220t-260 60h-1172z"/>
    <path class="road" d="M-400 520q300-110 470-190t310-90 380-160 700-160M190 1300q-10-600 0-760 20-190 150-290t60-240-40-700M330 240q90 120 180 150t230 20 700-60"/>
    <path class="rail" d="M-900 640C-300 580 0 450 190 402S560 470 800 462 1400 480 1700 500"/>`;

  function setup(el) {
    el.classList.add("map");
    el.innerHTML = `<svg role="img"></svg><div class="zoom"><button type="button" data-z="1.5" aria-label="Zoom in">+</button><button type="button" data-z="0.667" aria-label="Zoom out">−</button></div>`;
    const svg = el.querySelector("svg"), m = { el, svg, cx: 370, cy: 250, z: 1, pins: [], opts: {}, moved: false };
    m.scale = () => Math.max(760 / (el.clientWidth || 760), 510 / (el.clientHeight || 510)) / m.z;
    m.draw = () => draw(m);
    el.querySelector(".zoom").addEventListener("click", (e) => { const f = Number(e.target.dataset.z); if (f) { m.z = Math.min(6, Math.max(1, m.z * f)); if (m.z === 1) { m.cx = 370; m.cy = 250; } m.draw(); } });
    let from = null;
    svg.addEventListener("pointerdown", (e) => { from = { x: e.clientX, y: e.clientY, cx: m.cx, cy: m.cy }; m.moved = false; });
    svg.addEventListener("pointermove", (e) => {
      if (!from || !e.buttons) return;
      const dx = e.clientX - from.x, dy = e.clientY - from.y;
      if (!m.moved && Math.hypot(dx, dy) < 6) return;
      m.moved = true; m.cx = Math.min(740, Math.max(0, from.cx - dx * m.scale())); m.cy = Math.min(500, Math.max(0, from.cy - dy * m.scale())); m.draw();
    });
    window.addEventListener("pointerup", () => { from = null; });
    svg.addEventListener("click", (e) => { if (m.moved) { e.preventDefault(); e.stopPropagation(); } }, true);
    svg.addEventListener("dragstart", (e) => e.preventDefault());
    svg.addEventListener("click", (e) => {
      if (!m.opts.pick) return;
      e.preventDefault(); const b = svg.getBoundingClientRect(), k = m.scale();
      m.opts.pick(Math.round(m.cx + (e.clientX - b.left - b.width / 2) * k) / 100, Math.round(m.cy + (e.clientY - b.top - b.height / 2) * k) / 100);
    });
    new ResizeObserver(() => m.draw()).observe(el);
    return m;
  }

  function draw(m) {
    const w = m.el.clientWidth, h = m.el.clientHeight, k = m.scale(), { origin, people = [], route, pick } = m.opts;
    if (!w || !h) return;
    m.svg.setAttribute("viewBox", `${m.cx - w * k / 2} ${m.cy - h * k / 2} ${w * k} ${h * k}`);
    m.svg.setAttribute("aria-label", `Map of the sample town with ${m.pins.length} ${m.pins.length === 1 ? "cafe" : "cafes"} marked`);
    m.svg.classList.toggle("pickable", !!pick);
    const at = (a) => `translate(${a.x * 100} ${a.y * 100}) scale(${k})`, seen = [];
    const pins = m.pins.map((p) => {
      let x = p.cafe.x * 100; const y = p.cafe.y * 100;
      while (seen.some(([a, b]) => Math.hypot(a - x, b - y) < 30 * k)) x += 30 * k;
      seen.push([x, y]);
      return `<a href="#/cafe/${esc(p.cafe.id)}" tabindex="-1" class="pin${p.strong ? " strong" : ""}" data-pin="${esc(p.cafe.id)}"><title>${esc(p.cafe.name)}</title><g transform="translate(${x} ${y}) scale(${k})"><circle r="18"/>${p.text ? `<text y="6">${esc(p.text)}</text>` : `<path d="${CUP}"/>`}</g></a>`;
    }).join("");
    m.svg.innerHTML = TOWN + (route ? `<path class="route" d="M${origin.x * 100} ${origin.y * 100}Q${route.x * 100} ${origin.y * 100} ${route.x * 100} ${route.y * 100}" stroke-width="${5 * k}" stroke-dasharray="${2 * k} ${10 * k}"/>` : "")
      + Object.values(AREAS).map((a) => `<text class="area" transform="${at(a)}" y="${[36, -26, 58, -46, 80].find((dy) => !seen.some(([x, y]) => Math.abs(x - a.x * 100) < 62 * k && Math.abs(y - a.y * 100 - (dy - 5) * k) < 25 * k)) ?? 36}">${esc(a.name)}</text>`).join("")
      + (origin ? `<g transform="${at(origin)}"><circle class="origin" r="9"/></g>` : "") + people.map((q) => `<g transform="${at(q.from)}"><circle class="origin" r="9"/></g>`).join("") + pins;
  }

  // Draws or updates the map inside el. The zoom and position are kept between updates.
  root.CafeMap = function (el, pins, opts = {}) {
    const m = el._map || (el._map = setup(el));
    m.pins = pins; m.opts = opts; m.draw();
    return m;
  };
  root.CafeMap.TOWN = TOWN; // the home page pours its own round map
})(this);
