/* The opening page: a cup comes apart, pours, and the coffee turns into the search controls.
   Scrolling drives the picture. The choices are shared with the Find page through CafeUI.query. */
(function (root) {
  const D = root.CafeData, C = root.CafeCore, S = root.CafeStore, U = root.CafeUI, Scenes = root.CafeScenes;
  const { esc, money, query } = U, { AREAS, SETTINGS } = D, { min: LOW, max: HIGH, step: STEP } = SETTINGS.budget;
  const [B, R2, R, I, Y, P] = ["#80002a", "#b32b48", "#d96076", "#fcffe3", "#fffcd0", "#fff3c6"]; // the site's six colours
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), span = (x, a, b) => clamp((x - a) / (b - a)), lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => t * t * (3 - 2 * t), out = (t) => 1 - (1 - t) ** 3;
  const pol = (a, r) => [Math.cos(a * Math.PI / 180) * r, Math.sin(a * Math.PI / 180) * r].map((n) => +n.toFixed(1));

  /* ---------- drawings ---------- */
  // The cup is in layers, so that it can come apart.
  const CUP = {
    saucer: `<ellipse cy="-28" rx="156" ry="25" fill="${R}" stroke="${B}" stroke-width="8"/><ellipse cy="-34" rx="92" ry="11" fill="${P}"/>`,
    back: `<path d="M104-146q76-10 64 42-14 44-88 34" fill="none" stroke="${B}" stroke-width="28"/><path d="M104-146q76-10 64 42-14 44-88 34" fill="none" stroke="${I}" stroke-width="14"/><ellipse cy="-170" rx="112" ry="18" fill="${P}" stroke="${B}" stroke-width="8"/>`,
    coffee: `<path d="M-97-166v20a97 12 0 0 0 194 0v-20z" fill="${B}"/><ellipse cy="-166" rx="97" ry="12" fill="${R2}"/><ellipse cy="-165" rx="91" ry="10" fill="${B}"/>`,
    foam: `<path d="M-82-169v12a82 9 0 0 0 164 0v-12z" fill="${R}"/><ellipse cy="-169" rx="82" ry="9.500" fill="${Y}"/><path d="M0-163c-26-5-26-11-12-11q8 0 12 3q4-3 12-3c14 0 14 6-12 11z" fill="${R2}"/>`,
    front: `<path d="M-112-170a112 18 0 0 0 224 0q-2 92-54 128h-116q-52-36-54-128z" fill="${I}" stroke="${B}" stroke-width="8" stroke-linejoin="round"/><path d="M54-43q50-34 55-110-14 6-34 9-6 66-50 101z" fill="${R}"/>`,
    steam: `<path d="M-42-200q-24-28 0-52t0-52M0-206q-24-28 0-56t0-54M42-200q-24-28 0-52t0-52" fill="none" stroke="${Y}" stroke-width="9" stroke-linecap="round"/>`,
  };
  const ICON = {
    work: '<path d="M-14-10h28v18h-28zM-19 13h38"/>', study: '<circle cx="-9" cy="-7" r="6"/><circle cx="9" cy="-7" r="6"/><path d="M-18 12q9-14 18 0q9-14 18 0"/>',
    date: '<path d="M0 12C-14 2-15-4-15-7a7.500 7.500 0 0 1 15-3a7.500 7.500 0 0 1 15 3c0 3-1 9-15 19z"/>', call: '<path d="M-13-14l8 1 3 9-5 3q4 7 9 9l4-5 9 4v8q-26 2-28-29z"/>',
    friends: '<path d="M-17-12h20v14h-11l-6 6v-6h-3zM8-6h9v13h-3v5l-6-5h-8"/>', quick: '<path d="M-12-6h19q7 0 7 6t-8 6q-2 6-8 6h-3q-7 0-7-9zM-6-11v-5M1-11v-5"/>',
  };
  const PLANS = Object.keys(C.PURPOSES), WEDGE = 360 / PLANS.length;
  const MOODS = [["quiet", "north-window"], ["cosy", "slow-tuesday"], ["lively", "loud-kettle"], ["romantic", "marigold-court"]];
  const ring = (a, b, r0, r1) => `M${pol(a, r0)}L${pol(a, r1)}A${r1} ${r1} 0 0 1 ${pol(b, r1)}L${pol(b, r0)}A${r0} ${r0} 0 0 0 ${pol(a, r0)}z`;
  const arc = (a, b, r) => `M${pol(a, r)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${pol(b, r)}`;
  const angleOf = (v) => -120 + 240 * (v - LOW) / (HIGH - LOW);

  const dial = () => `<g role="radiogroup" aria-label="Your plan" id="dial">${PLANS.map((k, i) => { const m = -90 + i * WEDGE, [x, y] = pol(m, 152);
      return `<g class="opt" role="radio" data-plan="${k}" aria-label="${esc(C.PURPOSES[k].name)}"><path class="face-of" d="${ring(m - WEDGE / 2, m + WEDGE / 2, 74, 222)}"/><g class="mark" transform="translate(${x} ${y - 12})">${ICON[k]}</g><text class="ps mid" x="${x}" y="${y + 28}" font-size="20">${esc(C.PURPOSES[k].name)}</text></g>`; }).join("")}</g>
    <g pointer-events="none"><circle r="66" fill="${R2}"/><g id="hand"><path d="M-15-52L0-92L15-52z" fill="${R2}"/><circle cy="-44" r="7" fill="${Y}"/></g><circle r="28" fill="${B}"/></g>`;
  const K = 0.86, spot = (a) => [(a.x * 100 - 385) * K, (a.y * 100 - 255) * K];
  const town = () => `<circle r="250" fill="${P}"/><g clip-path="url(#round)" aria-hidden="true"><g transform="scale(${K}) translate(-385 -255)">${root.CafeMap.TOWN}</g></g>
    <g role="radiogroup" aria-label="Your area">${Object.entries(AREAS).map(([k, a]) => { const [x, y] = spot(a); return `<g class="opt place" role="radio" data-area="${k}" aria-label="${esc(a.name)}" transform="translate(${x} ${y})"><circle class="hit" r="38" cy="10"/><circle class="face-of" r="19"/><path class="mark" d="M0 9C-8 0-8-3-8-4a8 8 0 0 1 16 0c0 1 0 4-8 13z"/><text class="ps mid" x="${x < -150 ? 22 : x > 150 ? -26 : 0}" y="42" font-size="20">${esc(a.name)}</text></g>`; }).join("")}</g>`;
  const gauge = () => `<g id="gauge" class="opt" role="slider" tabindex="0" aria-label="Your budget for each person" aria-valuemin="${LOW}" aria-valuemax="${HIGH}"><circle r="180" fill="${P}"/><path d="${arc(150, 390, 138)}" stroke="${R}" stroke-width="30" fill="none"/><path id="spent" d="${arc(150, 390, 138)}" pathLength="100" stroke="${B}" stroke-width="30" fill="none"/>${Array.from({ length: 13 }, (_, i) => `<path d="M${pol(150 + i * 20, 114)}L${pol(150 + i * 20, i % 3 ? 106 : 98)}" stroke="${B}" stroke-width="3"/>`).join("")}<g id="needle"><path d="M-8 0L0-128L8 0z" fill="${R2}"/><circle cy="-138" r="21" fill="${I}" stroke="${R2}" stroke-width="7"/></g><circle r="18" fill="${B}"/><text id="cash" class="pt mid" y="80" font-size="62" fill="${B}"></text></g>
    ${[[-1, -50, "Spend less"], [1, 50, "Spend more"]].map(([n, x, t]) => `<g class="opt round" role="button" tabindex="0" data-more="${n}" aria-label="${t}" transform="translate(${x} 122)"><circle class="face-of" r="27"/><path class="mark" d="M-9 0h18${n > 0 ? "M0-9v18" : ""}"/></g>`).join("")}`;

  /* A puddle: a wobbly blob that settles into a circle (n=2) or a rounded box (n=5). */
  const puddle = (a, b, n, k, t) => {
    const s = out(k), w = 0.22 * (1 - k), m = lerp(2, n, ease(k)); let d = "";
    for (let i = 0; i < 64; i++) { const h = i / 32 * Math.PI, c = Math.cos(h), e = Math.sin(h), r = s / (Math.abs(c) ** m + Math.abs(e) ** m) ** (1 / m) * (1 + w * Math.sin(h * 3 + t) + w * 0.7 * Math.sin(h * 5 - t * 1.3 + 1)); d += `${i ? "L" : "M"}${(c * a * r).toFixed(1)} ${(e * b * r).toFixed(1)}`; }
    return d + "z";
  };

  /* ---------- the story, in screens of scrolling ---------- */
  const T = { apart: [0.1, 0.65], join: [1.1, 1.4], flood: [1.2, 1.7], move: [1.3, 1.8], tilt: [1.65, 2.1], pour: [[2, 2.75], [3.8, 4.3], [5.4, 5.9], [7, 7.5], [8.6, 9.1]], make: [[2.65, 3.3], [4.2, 4.85], [5.8, 6.4], [7.4, 8.05]], pool: [8.8, 9.5] };
  const STOPS = [3.45, 5, 6.6, 8.25, 9.7], LEN = 9.7, CAM = [[2.4, 0], [2.95, 1], [3.8, 1], [4.4, 2], [5.4, 2], [6, 3], [7, 3], [7.6, 4], [8.6, 4], [9.3, 5], [99, 5]];
  const cam = (s) => { if (s <= CAM[0][0]) return 0; for (let i = 1; i < CAM.length; i++) if (s <= CAM[i][0]) return lerp(CAM[i - 1][1], CAM[i][1], ease(span(s, CAM[i - 1][0], CAM[i][0]))); return 5; };
  const seg = (s, a) => span(s, a[0], a[1]);
  const TEXT = [["What's the plan?", "Turn the dial, or tap a plan."], ["Where will you be?", "Tap the area you're coming from."], ["What can you spend?", "Drag the pointer. It's for one person."], ["What's the mood?", ""]];
  const LABELS = [["foam", "Your plan", -1], ["coffee", "Your area", 1], ["cup", "Your budget", -1], ["saucer", "Your mood", 1]];
  let kept = 0; // where the visitor was, so Back returns there

  root.CafePour = function (el) {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.innerHTML = `<div class="pour-view"><svg class="pour-stage" role="group" aria-label="Choose a cafe"></svg>
      <div class="pour-start"><p>Tell it your plan, your budget and your mood. It finds the cafe.</p><p class="actions"><button type="button" class="button" data-go="0">Start choosing</button><a class="button second" href="#/find">Skip to the map</a></p></div>
      <div class="served" id="served"></div>
      <nav class="pour-steps" aria-label="Your choices">${["Plan", "Area", "Budget", "Mood", "Cafes"].map((n, i) => `<button type="button" data-go="${i}"><span>${n}</span><b id="chose${i}"></b></button>`).join("")}</nav><p class="visually-hidden" id="fits" aria-live="polite"></p></div>`;
    const svg = el.querySelector("svg"), view = el.firstElementChild, start = el.querySelector(".pour-start"), served = el.querySelector(".served");
    const q = (id) => svg.getElementById(id), mv = (id, t) => q(id).setAttribute("transform", t), show = (id, on) => { q(id).style.visibility = on ? "" : "hidden"; };
    let L, found, w = 0, h = 0, cur = 0, last = 0, counted = false, shownPlan = PLANS.indexOf(query.purpose) * WEDGE, shownCash = query.budget;

    function layout() {
      const box = svg.getBoundingClientRect(), a = box.width / box.height, tall = a < 0.95;
      const W = tall ? Math.max(620, 960 * a) : Math.max(1440, 700 * a), H = W / a, mid = tall ? 310 : 720, gap = Math.max(H * 1.04, tall ? 1000 : 760), at = (i) => 400 + gap * i, top = 400 - H / 2;
      const art = H * (tall ? 0.5 : 0.56), k = Math.max(W / 1160, art / 380), up = tall ? -80 : 0;
      L = { tall, W, H, mid, at, top, art, k, px: box.width / W,
        rest: { x: mid, y: top + 232 * k + 22, s: tall ? 1.25 : 1.15 }, open: { x: tall ? 335 : mid, y: 605, s: 1 }, pose: tall ? { x: 400, y: 400, s: 1.5 } : { x: 540, y: 505, s: 1.5 },
        spots: [{ x: tall ? 310 : 400, y: at(1) + up, s: tall ? 1.18 : 1.28 }, { x: tall ? 310 : 1030, y: at(2) + up, s: 1.16 }, { x: tall ? 310 : 400, y: at(3) + up, s: tall ? 1.4 : 1.5 }],
        moods: tall ? [[158, -300], [462, -300], [158, -35], [462, -35]].map(([x, y]) => ({ x, y: at(4) + y, s: 0.92 })) : [225, 555, 885, 1215].map((x) => ({ x, y: at(4) - 120, s: 1 })) };
      if (L.H < 800 && !tall) L.spots.forEach((p) => { p.s = Math.min(p.s, 1.24); });
      if (!tall) L.spots[2].s = 1.45;
    }

    function build() {
      layout();
      const { tall, W, H, mid, at, top, art, k, spots, moods } = L, x0 = mid - W / 2;
      const words = (i) => { const c = spots[i], x = tall ? 310 : i === 1 ? 130 : 770, y = tall ? c.y + (i === 1 ? 372 : 345) : c.y - 40, m = tall ? "mid" : "";
        return `<clipPath id="tc${i}"><rect x="${tall ? x0 : x - 10}" y="${y - 74}" width="${tall ? W : 640}" height="230"/></clipPath><g clip-path="url(#tc${i})"><g id="tx${i}"><text class="pt ${m}" x="${x}" y="${y}" font-size="${tall ? 60 : 84}" fill="${B}">${TEXT[i][0]}</text><text class="ps ${m}" x="${x}" y="${y + (tall ? 40 : 52)}" font-size="${tall ? 26 : 25}" fill="${R2}">${TEXT[i][1]}</text><text class="ps strong fit ${m}" x="${x}" y="${y + (tall ? 80 : 96)}" font-size="${tall ? 27 : 26}" fill="${B}"></text></g></g>`; };
      const mw = tall ? 0 : -110, my = at(4) + (tall ? 215 : 128);
      svg.innerHTML = `<defs><clipPath id="round"><circle r="238"/></clipPath><clipPath id="frame"><rect x="-134" y="-94" width="268" height="188" rx="16"/></clipPath></defs>
        <path d="M${x0 - 50} ${top - 50}h${W + 100}v${H + 100}h-${W + 100}z" fill="${R2}"/>
        <g id="bar" aria-hidden="true"><g transform="translate(${mid - 580 * k} ${top}) scale(${k})">${Scenes.banner([R, B, R2, P, I]).replace(/^<svg[^>]*>|<\/svg>$/g, "")}</g></g>
        <g id="floor" aria-hidden="true"><path d="M${x0 - 50} ${top + art}h${W + 100}v${H}h-${W + 100}z" fill="${B}"/><text class="pt" x="${tall ? 20 : x0 + 40}" y="${tall ? top + art + 128 : top + art + (H - art) * 0.62}" font-size="${tall ? 130 : 200}" textLength="${tall ? 580 : Math.min(880, W * 0.6)}" lengthAdjust="spacingAndGlyphs" fill="${Y}">CAFE FINDER</text></g>
        <circle id="page" fill="${P}"/>
        <g aria-hidden="true">${[1, 2, 3, "4a", "4b", "4c", "4d"].map((n) => `<path id="s${n}" class="coffee"/>`).join("")}</g>
        ${spots.map((p, i) => `<g id="g${i}" transform="translate(${p.x} ${p.y}) scale(${p.s})"><path id="p${i}" fill="${B}"/><clipPath id="k${i}"><path id="kp${i}"/></clipPath><g clip-path="url(#k${i})"><g id="live${i}">${[dial, town, gauge][i]()}</g></g></g>${words(i)}`).join("")}
        <g id="live3"><g role="radiogroup" aria-label="Your mood">${MOODS.map(([m, id], i) => `<g class="opt mood" role="radio" data-mood="${m}" aria-label="${m}" transform="translate(${moods[i].x} ${moods[i].y}) scale(${moods[i].s})"><path id="mb${i}" fill="${B}"/><g id="mi${i}"><g clip-path="url(#frame)">${Scenes.draw(D.CAFES.find((c) => c.id === id)).replace("<svg ", '<svg x="-141" y="-94" width="282" height="188" ')}</g><g class="tick"><circle cx="118" cy="-80" r="25" fill="${R2}" stroke="${I}" stroke-width="5"/><path d="M107-80l8 8 15-16" fill="none" stroke="${I}" stroke-width="5"/></g></g><text id="mn${i}" class="pt mid" y="156" font-size="46">${m[0].toUpperCase() + m.slice(1)}</text></g>`).join("")}
          <g class="opt any" role="radio" data-mood="" aria-label="Any mood" transform="translate(${mid} ${my + (tall ? 108 : 94)})"><rect class="face-of" x="-86" y="-27" width="172" height="54" rx="27"/><text class="ps mid" y="8" font-size="24">Any mood</text></g></g>
          <text class="pt mid" x="${mid}" y="${my}" font-size="${tall ? 60 : 70}" fill="${B}">${TEXT[3][0]}</text><text class="ps strong fit mid" x="${mid}" y="${my + (tall ? 45 : 42)}" font-size="${tall ? 27 : 26}" fill="${B}"></text></g>
        <path id="pool" fill="${B}"/><path id="foamline" fill="none" stroke="${R2}" stroke-width="9"/>
        <g id="boat" aria-hidden="true">${CUP.back}${CUP.coffee}${CUP.front}</g><path id="s5" class="coffee"/>
        <g id="cup" aria-hidden="true">${["saucer", "back", "coffee", "foam", "front", "steam"].map((n) => `<g id="c-${n}">${CUP[n]}</g>`).join("")}</g><g id="drops" aria-hidden="true">${`<circle fill="${B}"/>`.repeat(6)}</g>
        <g id="tags" aria-hidden="true">${LABELS.map(([, t], i) => `<g id="tag${i}"><path stroke="${Y}" stroke-width="2.500"/><circle r="6" fill="${Y}"/><text class="pt" font-size="${tall ? 36 : 46}" fill="${Y}">${t}</text></g>`).join("")}</g>`;
      const A = lip(1), S2 = (a, b, sway = 0) => { const m = (a.y + b.y) / 2; return `M${a.x} ${a.y}C${a.x + sway} ${m} ${b.x + sway} ${m} ${b.x} ${b.y}`; };
      spots[0].x = tall ? spots[0].x : A.x; mv("g0", `translate(${spots[0].x} ${spots[0].y}) scale(${spots[0].s})`);
      const src = { x: mid, y: my + (tall ? 135 : 121) }; // from under the Any mood button
      const fork = (b) => `M310 ${at(4) - 300}V${b.y - 60}Q310 ${b.y} ${b.x} ${b.y}`; // between the pictures on a phone
      const route = { 1: S2(A, spots[0]), 2: S2(spots[0], spots[1], tall ? 400 : 0), 3: S2(spots[1], spots[2], tall ? -400 : 0), 5: `M${src.x} ${L.y5 = src.y}V${at(5) + H / 2 + 60}`,
        "4a": S2(spots[2], moods[0], tall ? -270 : 0), "4b": S2(spots[2], moods[1], tall ? 270 : 0), "4c": tall ? fork(moods[2]) : S2(spots[2], moods[2]), "4d": tall ? fork(moods[3]) : S2(spots[2], moods[3], 40) };
      for (const n in route) { q("s" + n).setAttribute("d", route[n]); q("s" + n).setAttribute("pathLength", 1); }
      el.style.setProperty("--len", LEN);
      choose();
    }
    const TILT = -80;
    const lip = (t) => { const { pose: p } = L, a = TILT * t * Math.PI / 180, x = -104, y = -64; return { x: p.x + (x * Math.cos(a) - y * Math.sin(a)) * p.s, y: p.y - 106 * p.s + (x * Math.sin(a) + y * Math.cos(a)) * p.s }; };

    /* ---------- choices ---------- */
    function choose() {
      const now = new Date(), origin = AREAS[query.area];
      found = C.search(S.cafes(), { ...query, origin, now });
      const n = found.results.length, plan = C.PURPOSES[query.purpose], best = found.results[0];
      const line = n ? `${n} ${n === 1 ? "cafe fits" : "cafes fit"} so far` : "No cafe fits yet";
      svg.querySelectorAll(".fit").forEach((t, i) => { t.textContent = i === 1 && best ? `Best match: ${best.cafe.name}, ${U.km(best.km)}` : line; });
      el.querySelector("#fits").textContent = `${line}.${best ? ` Best match: ${best.cafe.name}.` : ""}`;
      svg.querySelectorAll("[role=radio]").forEach((o) => { const d = o.dataset, on = "plan" in d ? d.plan === query.purpose : "area" in d ? d.area === query.area : d.mood === query.mood; o.setAttribute("aria-checked", on); o.setAttribute("tabindex", on ? 0 : -1); });
      const moodGroup = [...svg.querySelectorAll("[data-mood]")]; if (!moodGroup.some((o) => o.getAttribute("aria-checked") === "true")) moodGroup[0].setAttribute("tabindex", 0);
      const g = q("gauge"); g.setAttribute("aria-valuenow", query.budget); g.setAttribute("aria-valuetext", money(query.budget));
      const cap = (m) => m[0].toUpperCase() + m.slice(1);
      [plan.name, AREAS[query.area].name, money(query.budget), query.mood ? cap(query.mood) : "Any", n ? `${n} ${n === 1 ? "fits" : "fit"}` : "None yet"].forEach((t, i) => { el.querySelector(`#chose${i}`).textContent = t; });
      const raise = found.lowest && Math.min(HIGH, Math.ceil(found.lowest / STEP) * STEP);
      served.innerHTML = n ? `<h2>${n === 1 ? "Your cafe" : "Your cafes"}</h2><ul>${found.results.slice(0, 3).map((r) => `<li><a href="#/cafe/${esc(r.cafe.id)}"><span class="thumb">${U.picture(r.cafe)}</span><span><strong>${esc(r.cafe.name)}</strong><span>${r.cost ? `About ${money(r.cost.total)}, ` : ""}${U.km(r.km)}</span><span>${esc(U.openText(r.cafe, now))}</span></span></a></li>`).join("")}</ul><p><a class="button" href="#/find">${n > 3 ? `See all ${n} on the map` : "See on the map"}</a></p>`
        : `<h2>No cafe fits yet</h2><p>${raise ? `The nearest match costs about ${money(found.lowest)} each.` : "Try another mood or plan."}</p><p class="actions">${raise ? `<button type="button" class="button" data-raise="${raise}">Raise my budget to ${money(raise)}</button>` : ""}${query.mood ? `<button type="button" class="button second" data-anymood>Try any mood</button>` : ""}</p>`;
    }
    const pick = (o) => { const d = o.dataset; if ("plan" in d) query.purpose = d.plan; else if ("area" in d) query.area = d.area; else if ("mood" in d) query.mood = d.mood; else if ("more" in d) return spend(query.budget + d.more * STEP * 2); else return; choose(); };
    const spend = (v) => { v = clamp(Math.round(v / STEP) * STEP, LOW, HIGH); if (v !== query.budget) { query.budget = v; choose(); } };
    const jump = (i) => { const y = scrollY + (STOPS[i] - goal(true)) * h; scrollTo({ top: y, behavior: still ? "instant" : "smooth" }); };

    // Turning the dial and dragging the gauge, by angle from the middle.
    const angle = (e, i) => { const m = q("g" + i).getScreenCTM(), x = e.clientX - m.e, y = e.clientY - m.f; return { r: Math.hypot(x, y) / m.a, a: Math.atan2(x, -y) * 180 / Math.PI }; };
    const turn = (e, i) => { const { r, a } = angle(e, i); if (r < 20) return; if (i === 0) { const k = PLANS[(Math.round(a / WEDGE) + PLANS.length) % PLANS.length]; if (k !== query.purpose) { query.purpose = k; choose(); } } else spend(LOW + (clamp(a, -120, 120) + 120) / 240 * (HIGH - LOW)); };
    let drag = null, dragged = false;
    svg.addEventListener("pointerdown", (e) => { dragged = false; const i = e.target.closest("#dial") || e.target.closest("#live0") ? 0 : e.target.closest("#gauge") ? 2 : -1; drag = i < 0 ? null : { i, x: e.clientX, y: e.clientY, id: e.pointerId }; });
    svg.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = Math.abs(e.clientX - drag.x), dy = Math.abs(e.clientY - drag.y);
      if (!dragged) { if (Math.hypot(dx, dy) < 8 || (e.pointerType === "touch" && dy > dx)) return; dragged = true; svg.setPointerCapture(e.pointerId); }
      turn(e, drag.i);
    });
    for (const n of ["pointerup", "pointercancel"]) svg.addEventListener(n, () => { drag = null; });
    svg.addEventListener("click", (e) => { if (dragged) { dragged = false; return; } const o = e.target.closest(".opt"); if (!o) return; if (o.id === "gauge") { if (angle(e, 2).r > 90) turn(e, 2); } else pick(o); });
    svg.addEventListener("keydown", (e) => {
      const o = e.target.closest(".opt"), d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!o) return;
      if (o.id === "gauge") { const v = { ArrowRight: STEP, ArrowUp: STEP, ArrowLeft: -STEP, ArrowDown: -STEP, PageUp: STEP * 5, PageDown: -STEP * 5, Home: LOW - query.budget, End: HIGH - query.budget }[e.key]; if (v != null) { e.preventDefault(); spend(query.budget + v); } return; }
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); return pick(o); }
      if (d && o.getAttribute("role") === "radio") { e.preventDefault(); const all = [...o.closest("[role=radiogroup]").querySelectorAll("[role=radio]")], next = all[(all.indexOf(o) + d + all.length) % all.length]; pick(next); next.focus({ preventScroll: true }); }
    });
    el.addEventListener("click", (e) => {
      const go = e.target.closest("[data-go]"), raise = e.target.closest("[data-raise]");
      if (go) jump(Number(go.dataset.go)); else if (raise) { spend(Number(raise.dataset.raise)); served.querySelector("a")?.focus({ preventScroll: true }); } else if (e.target.closest("[data-anymood]")) { query.mood = ""; choose(); served.querySelector("a, button")?.focus({ preventScroll: true }); }
    });

    /* ---------- one frame ---------- */
    function frame(s, t, dt) {
      const { W, H, mid, at, tall, rest, open, pose, spots, moods, top } = L, cy = at(cam(s)), x0 = mid - W / 2, near = (i) => Math.abs(cy - at(i)) < H;
      svg.setAttribute("viewBox", `${x0} ${cy - H / 2} ${W} ${H}`);
      const one = ease(seg(s, T.apart)), e = one * (1 - ease(seg(s, T.join))), flood = ease(seg(s, T.flood)), move = ease(seg(s, T.move)), tilt = ease(seg(s, T.tilt));
      const early = s < 1.75; show("bar", early); show("floor", early); show("tags", s > 0.3 && s < 1.35);
      mv("bar", `translate(0 ${-one * H * 0.75})`); mv("floor", `translate(0 ${one * H * 0.6})`);
      start.style.transform = `translateY(${one * 130}%)`; start.style.visibility = one > 0.95 ? "hidden" : "";
      const page = q("page"); page.setAttribute("cx", mid); page.setAttribute("cy", cy); page.setAttribute("r", flood * Math.hypot(W, H) * 0.52);
      const mix = (k) => lerp(lerp(rest[k], open[k], one), pose[k], move), c = { x: mix("x"), y: mix("y"), s: mix("s") };
      show("cup", near(0));
      if (near(0)) {
        mv("cup", `translate(${c.x} ${c.y}) scale(${c.s}) rotate(${TILT * tilt} 0 -106)`);
        const off = { saucer: 104 * e + move * H, back: 22 * e, front: 22 * e, coffee: -72 * e, foam: -142 * e, steam: -168 * e };
        for (const n in off) mv("c-" + n, `translate(0 ${off[n]})${n === "foam" || n === "steam" ? ` translate(0 -169) scale(${1 - seg(s, [1.45, 1.75])}) translate(0 169)` : ""}`);
        LABELS.forEach(([part, , side], i) => {
          const n = out(span(s, 0.55 + i * 0.06, 0.75 + i * 0.06)) * (1 - span(s, 1.1, 1.25)), g = q("tag" + i), [line, dot, text] = g.children;
          const y = c.y + ({ foam: -305, coffee: -228, cup: -84, saucer: 76 }[part]) * c.s, x = c.x + side * ({ foam: 84, coffee: 99, cup: 104, saucer: 158 }[part]) * c.s, reach = tall ? 22 : 330 - Math.abs(x - c.x), bx = x + side * (14 + reach * n);
          g.style.visibility = n > 0 && s < 1.3 ? "" : "hidden"; line.setAttribute("d", `M${x + side * 12} ${y}H${bx}`); dot.setAttribute("cx", x + side * 12); dot.setAttribute("cy", y);
          if (tall && part === "saucer") { text.style.textAnchor = "middle"; text.setAttribute("transform", `translate(${mid} ${y + 82}) scale(${n})`); line.setAttribute("d", ""); dot.setAttribute("r", 0); } else { text.style.textAnchor = side > 0 ? "start" : "end"; text.setAttribute("transform", `translate(${bx + side * 12} ${y + 13}) scale(${n})`); }
        });
      }
      // streams
      const p = T.pour.map((a) => seg(s, a)), pf = ease(seg(s, T.pool)), level0 = at(5) + H / 2 + 90, level1 = at(5) - H / 2 + H * (tall ? 0.29 : 0.4), level = lerp(level0, level1, pf), cupS = tall ? 0.95 : 0.8;
      const run = (n, k) => { const o = q("s" + n); o.style.visibility = k > 0 ? "" : "hidden"; o.setAttribute("stroke-dasharray", `${k} 2`); };
      run(1, p[0]); run(2, p[1]); run(3, p[2]); run("4a", p[3]); run("4b", p[3]);
      const p4 = tall ? seg(s, [7.6, 7.9]) : p[3]; run("4c", p4); run("4d", p4);
      const end5 = at(5) + H / 2 + 60, p5 = Math.min(p[4], (level + 58 * cupS - 166 * cupS - L.y5) / (end5 - L.y5)); run(5, p5);
      const live = [[1, p[0]], [2, p[1]], [3, p[2]], [tall ? "4a" : "4b", p[3]], [5, p[4]]].find(([, k]) => k > 0.02 && k < 1);
      [...q("drops").children].forEach((o, i) => { if (!live) return o.setAttribute("r", 0); const z = q("s" + live[0]), pt = z.getPointAtLength(z.getTotalLength() * live[1]), a = i * 2.4 + live[1] * 9; o.setAttribute("cx", pt.x + Math.cos(a) * (24 + i * 7)); o.setAttribute("cy", pt.y + 18 + Math.abs(Math.sin(a)) * (20 + i * 9)); o.setAttribute("r", 4 + i * 5 % 9); });
      // controls made of coffee
      const m = T.make.map((a) => seg(s, a)), size = [236, 262, 194];
      for (let i = 0; i < 3; i++) {
        const on = near(i + 1) && m[i] > 0; show("g" + i, on); show("tx" + i, on && m[i] > 0.4); show("live" + i, on && m[i] > 0.45);
        if (!on) continue;
        q("p" + i).setAttribute("d", puddle(size[i], size[i], 2, Math.max(0.01, span(m[i], 0, 0.55)), still ? 0 : t * 2));
        q("kp" + i).setAttribute("d", puddle(size[i] + 12, size[i] + 12, 2, Math.max(0.01, span(m[i], 0.4, 0.9)), still ? 0 : t * 2 + 1));
        mv("tx" + i, `translate(0 ${(1 - out(span(m[i], 0.4, 0.9))) * 230})`);
      }
      const glide = still ? 1 : 1 - Math.exp(-dt * 12), want = PLANS.indexOf(query.purpose) * WEDGE, turnBy = ((want - shownPlan) % 360 + 540) % 360 - 180;
      shownPlan += turnBy * glide; mv("hand", `rotate(${shownPlan})`);
      shownCash += (query.budget - shownCash) * glide; if (Math.abs(query.budget - shownCash) < 1) shownCash = query.budget;
      const cash = LOW + (shownCash - LOW) * ease(span(m[2], 0.45, 1)); mv("needle", `rotate(${angleOf(cash)})`); q("spent").setAttribute("stroke-dasharray", `${(cash - LOW) / (HIGH - LOW) * 100} 200`); q("cash").textContent = money(Math.round(cash / STEP) * STEP);
      const moodOn = near(4) && m[3] > 0; show("live3", moodOn && m[3] > 0.02);
      if (moodOn) MOODS.forEach((_, i) => { const z = clamp((m[3] - i * 0.07) / 0.79), up = out(span(z, 0.5, 0.85)); q("mb" + i).setAttribute("d", z ? puddle(150, 110, 6, Math.max(0.01, span(z, 0, 0.55)), still ? 0 : t * 2 + i) : ""); q("mi" + i).style.visibility = z > 0.5 ? "" : "hidden"; mv("mi" + i, `scale(1 ${Math.max(0.02, up)})`); mv("mn" + i, `translate(0 156) scale(${up}) translate(0 -156)`); });
      // the last pour, and the cafes that fit
      const last5 = s > 8.7; for (const n of ["pool", "foamline", "boat"]) show(n, last5);
      if (last5) {
        const wave = (x) => level + Math.sin(x / 130 + (still ? 0 : t * 1.4)) * 9 + Math.sin(x / 61 - (still ? 0 : t)) * 4; let d = ""; for (let x = x0 - 20; x <= x0 + W + 20; x += 24) d += `${d ? "L" : "M"}${x.toFixed(0)} ${wave(x).toFixed(1)}`;
        q("foamline").setAttribute("d", d); q("pool").setAttribute("d", `${d}V${at(5) + H}H${x0 - 20}z`); mv("boat", `translate(${mid} ${level + 58 * cupS}) scale(${cupS}) rotate(${still ? 0 : Math.sin(t * 1.2) * 2} 0 -106)`);
      }
      const up = out(span(s, 9.05, 9.5)); served.style.visibility = up > 0.02 ? "visible" : "hidden"; served.style.transform = `translateY(${(1 - up) * 110}%)`;
      if (up > 0.9 && !counted && found.results.slice(0, 3).some((r) => r.cafe.mine)) { counted = true; S.count("shown", query.purpose); }
      const step = s < 2.6 ? -1 : s < 4.1 ? 0 : s < 5.7 ? 1 : s < 7.3 ? 2 : s < 9 ? 3 : 4;
      el.querySelectorAll(".pour-steps button").forEach((b, i) => i === step ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current"));
    }

    /* ---------- running it ---------- */
    const goal = (raw) => { const g = (document.querySelector(".top").offsetHeight - el.getBoundingClientRect().top) / h; return raw ? g : clamp(g, 0, LEN); };
    const size = () => { const b = view.getBoundingClientRect(); if (b.width === w && Math.abs(b.height - h) < 120) return; w = b.width; h = view.offsetHeight; build(); };
    const tick = (ms) => {
      if (!el.isConnected) return removeEventListener("resize", size);
      const dt = Math.min(0.05, (ms - last) / 1000), to = goal(); last = ms; kept = to;
      cur = still || Math.abs(to - cur) < 0.0005 ? to : cur + (to - cur) * (1 - Math.exp(-dt * 10));
      if (el.getBoundingClientRect().bottom > 0) frame(cur, still ? 0 : ms / 1000, dt);
      requestAnimationFrame(tick);
    };
    addEventListener("resize", size); size();
    const back = kept; cur = back > 2.6 ? back : 0;
    requestAnimationFrame((ms) => { if (back > 2.6) scrollTo({ top: scrollY + (back - goal(true)) * h, behavior: "instant" }); last = ms; tick(ms); });
  };
  // The site name always starts the pour from the top.
  document.querySelector(".brand").addEventListener("click", () => { kept = 0; if (document.body.dataset.page === "home") scrollTo({ top: 0, behavior: "instant" }); });
})(this);
