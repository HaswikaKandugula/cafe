/* The opening page and the map search. */
(function (root) {
  const D = root.CafeData, C = root.CafeCore, S = root.CafeStore, U = root.CafeUI, Pages = root.CafePages, Scenes = root.CafeScenes;
  const { esc, money, options, areaOptions, picture, redraw, query, km, openText, postRow } = U, { SETTINGS, AREAS } = D;

  function home(main) {
    const now = new Date(), cafes = S.cafes(), origin = AREAS[query.area];
    const on = C.whatsOn(S.posts(now), cafes, { origin, now }).filter((o) => !o.post.cancelled).slice(0, 5);
    main.innerHTML = `<section class="hero"><div class="hero-art">${Scenes.draw({ scene: "counter", colors: ["#5d3a2e", "#2a1610", "#f0e89f", "#6e5140"] })}</div>
        <div class="hero-text"><p>Tell it your plan, your budget and who's coming.<br>It finds the cafe.</p><a class="button butter" href="#/find">Open the map</a></div>
        <h1 aria-label="Cafe finder"><svg viewBox="0 0 1000 190" aria-hidden="true"><text x="500" y="172" text-anchor="middle" textLength="992" lengthAdjust="spacingAndGlyphs">CAFE FINDER</text></svg></h1></section>
      <section class="wide on-sky"><h2>What are you going out for?</h2><ul class="plans">${Object.entries(C.PURPOSES).map(([k, p]) => {
        const best = C.search(cafes, { purpose: k, origin, budget: SETTINGS.budget.max, now }).results[0];
        return `<li><a href="#/find?plan=${k}"><strong>${esc(p.name)}</strong>${best ? `<span>${esc(best.cafe.name)}, ${esc(AREAS[best.cafe.area].name)}</span><span>${best.cost ? `about ${money(best.cost.total)}` : ""}</span>` : ""}</a></li>`;
      }).join("")}</ul></section>
      <section class="on-butter wide quote"><p>Two friends across town from each other should both have an easy trip.</p><a class="button" href="#/meet">Meet in the middle</a></section>
      <section class="wide on-sand"><div class="section-head"><h2>On this week</h2><a href="#/whats-on">See everything that's on</a></div><ul class="posts">${on.map((o) => postRow(o, true)).join("")}</ul></section>
      <section class="dark strip-band"><div class="section-head"><h2>Postcards</h2><a href="#/postcards">Browse by mood</a></div>
      <div class="strip" tabindex="0" role="region" aria-label="Cafe postcards">${cafes.slice(0, 8).map((c) => `<a class="postcard" href="#/postcards/${esc(c.id)}"><span class="art">${picture(c)}</span><span class="caption"><strong>${esc(c.name)}</strong><span>${esc(U.list(c.moods))}</span></span></a>`).join("")}</div></section>
      <section class="on-sky wide owners"><h2>Run a cafe?</h2><p>Add your cafe and menu, then post your own events and offers.</p><p><a class="button" href="#/join">Register your cafe</a> <a class="button second" href="#/dashboard/sample">See a sample dashboard</a></p></section>`;
  }

  /* ---------- map search ---------- */
  const view = { tab: "cafes", text: "", route: "" };
  const cup = `<svg class="cup" viewBox="-12 -13 24 24" aria-hidden="true"><path d="M-8-5h12.500q4.500 0 4.500 4t-5 4.500q-1.500 3.500-5 3.500h-2q-5 0-5-6z M-4-8v-3 M0-8v-3"/></svg>`;

  function find(main, _, params) {
    if (C.PURPOSES[params.get("plan")]) query.purpose = params.get("plan");
    main.innerHTML = `<h1 class="visually-hidden">Find a cafe</h1><form class="searchbar" id="ask" role="search">
        <div class="search-field"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6.500"/><path d="m15.500 15.500 5 5"/></svg><input type="text" id="text" name="text" list="ideas" autocomplete="off" aria-label="Search by cafe, area, mood or menu item" placeholder="Try kulfi, quiet or Lakeside" value="${esc(view.text)}"><datalist id="ideas">${[...Object.values(AREAS).map((a) => a.name), ...S.cafes().map((c) => c.name), ...D.MOODS].map((x) => `<option value="${esc(x)}">`).join("")}</datalist>
          <button type="button" class="clear" id="clear" aria-label="Clear search"${view.text ? "" : " hidden"}>×</button><button class="button">Search</button></div>
        <select name="purpose" aria-label="Plan">${options(Object.entries(C.PURPOSES).map(([k, p]) => [k, p.name]), query.purpose)}</select>
        <select name="within" aria-label="Distance">${options([[0, "Any distance"], [1, "Within 1 km"], [2, "Within 2 km"], [4, "Within 4 km"]], query.within)}</select>
        <select name="diet" aria-label="Food">${options([["", "Any food"], ["eggless", "Vegetarian, no egg"], ["vegetarian", "Vegetarian, egg is fine"], ["vegan", "Vegan"]], query.diet)}</select></form>
      <div class="finder"><section class="panel"><div class="tabs" role="tablist"><button type="button" role="tab" id="tab-cafes" aria-controls="results"></button><button type="button" role="tab" id="tab-today" aria-controls="results"></button></div>
        <div class="under"><label>Near <select name="area" id="area">${areaOptions(query.area)}</select></label><label class="check"><input type="checkbox" id="open"${query.openNow ? " checked" : ""}> Open now</label>
          <label class="budget" for="budget">Up to <output id="budget-out">${money(query.budget)}</output> each<input type="range" id="budget" min="${SETTINGS.budget.min}" max="${SETTINGS.budget.max}" step="${SETTINGS.budget.step}" value="${query.budget}"></label></div>
        <div id="results" role="tabpanel" tabindex="-1"></div></section><div id="map"></div></div>`;
    const $ = (id) => document.getElementById(id), counted = new Set();

    const update = () => {
      const now = new Date(), origin = AREAS[query.area];
      const pool = S.cafes().filter((c) => C.matchesText(c, view.text, AREAS[c.area].name));
      const { results, hidden, lowest } = C.search(pool, { ...query, origin, now });
      const today = C.whatsOn(S.posts(now), pool, { origin, when: "today", within: query.within, now }).filter((o) => !o.post.cancelled);
      const first = new Map([...today].reverse().map((o) => [o.cafe.id, o])), quietPlan = C.PURPOSES[query.purpose].weights.quiet >= 3;
      if (results.some((r) => r.cafe.mine) && !counted.has(query.purpose)) { counted.add(query.purpose); S.count("shown", query.purpose); }
      const cafesTab = view.tab === "cafes";
      if (!results.some((r) => r.cafe.id === view.route)) view.route = "";
      $("tab-cafes").innerHTML = `${cup} Cafes (${results.length})`; $("tab-today").textContent = `On today (${today.length})`;
      $("tab-cafes").setAttribute("aria-selected", cafesTab); $("tab-today").setAttribute("aria-selected", !cafesTab);
      $("results").setAttribute("aria-labelledby", cafesTab ? "tab-cafes" : "tab-today");
      $("budget-out").textContent = money(query.budget); $("clear").hidden = !view.text;
      const raise = lowest && Math.ceil(lowest / SETTINGS.budget.step) * SETTINGS.budget.step;
      const list = results.map((r) => {
        const o = first.get(r.cafe.id), c = r.cafe, open = view.route === c.id;
        return `<li data-cafe="${esc(c.id)}"><a class="thumb" href="#/cafe/${esc(c.id)}" tabindex="-1" aria-hidden="true">${picture(c)}</a><div><div class="title-row"><h2><a href="#/cafe/${esc(c.id)}">${esc(c.name)}</a></h2>${root.CafeProfile.heart(c)}</div>
          <p class="chips">${r.reasons.map((x) => `<span class="chip">${esc(x)}</span>`).join("")}${o ? `<span class="chip ${o.post.type}">${o.on ? "On now" : `Today ${U.clock(o.post.start)}`}: ${esc(o.post.title)}${quietPlan && o.post.loud ? ", may be loud" : ""}</span>` : ""}</p>
          ${query.diet ? `<p class="dishes">Suits you: ${esc(U.list(C.dishesFor(c, query.diet)))}</p>` : ""}
          ${r.unknown.length ? `<p class="unknown">${esc(U.list(r.unknown))} not known yet</p>` : ""}
          <p class="facts"><strong>${r.cost ? `About ${money(r.cost.total)}` : "Cost not known yet"}</strong>${root.CafeProfile.ratingText(c.id)}<span>${esc(AREAS[c.area].name)}</span><span>${esc(openText(c, now))}</span></p>
          <p class="go"><button type="button" class="button" id="go-${esc(c.id)}" data-route="${esc(c.id)}" aria-expanded="${open}">Directions</button><span>${km(r.km)}</span></p>
          ${open ? `<p class="trip">From ${esc(origin.name)}: ${Object.entries(C.TRAVEL).map(([k, t]) => `${C.travelMinutes(origin, c, k)} min ${t.name.toLowerCase()}`).join(", ")}. These are estimates.</p>` : ""}</div></li>`;
      }).join("");
      redraw($("results"), cafesTab
        ? (results.length ? `<ol class="finds">${list}</ol>${hidden ? `<p class="note pad">${hidden} more ${hidden === 1 ? "costs" : "cost"} over ${money(query.budget)}.</p>` : ""}`
          : `<div class="pad"><h2>No cafe fits yet</h2><p>${lowest ? `The nearest match costs about ${money(lowest)} each.` : view.text ? `Nothing matches "${esc(view.text)}" with these filters. Clear the search or try a menu item.` : "Try a longer distance, or remove a filter."}</p>${lowest ? `<button class="button" id="raise" type="button">Raise my budget to ${money(raise)}</button>` : ""}</div>`)
        : today.length ? `<ul class="posts pad">${today.map((o) => postRow(o, true)).join("")}</ul>` : `<div class="pad"><h2>Nothing more on today</h2><p><a href="#/whats-on">See the rest of the week</a></p></div>`);
      const route = results.find((r) => r.cafe.id === view.route)?.cafe;
      root.CafeMap($("map"), (cafesTab ? results.map((r) => ({ cafe: r.cafe, strong: r.cafe.id === view.route })) : [...first.values()].map((o) => ({ cafe: o.cafe }))).reverse(), { origin, route });
    };

    const useText = () => { // an area name moves the search there instead of filtering
      const typed = $("text").value.trim(), area = Object.entries(AREAS).find(([, a]) => a.name.toLowerCase() === typed.toLowerCase());
      if (area) { query.area = area[0]; $("area").value = area[0]; $("text").value = ""; view.text = ""; } else view.text = typed;
      update();
    };
    $("ask").addEventListener("submit", (e) => { e.preventDefault(); useText(); });
    $("ask").addEventListener("change", (e) => { const t = e.target; if (t.name === "text") return useText(); query[t.name] = t.name === "within" ? Number(t.value) : t.value; update(); });
    $("clear").addEventListener("click", () => { $("text").value = view.text = ""; update(); $("text").focus(); });
    $("area").addEventListener("change", (e) => { query.area = e.target.value; update(); });
    $("open").addEventListener("change", (e) => { query.openNow = e.target.checked; update(); });
    $("budget").addEventListener("input", (e) => { query.budget = Number(e.target.value); update(); });
    const tab = (t) => { view.tab = t; update(); };
    $("tab-cafes").addEventListener("click", () => tab("cafes")); $("tab-today").addEventListener("click", () => tab("today"));
    main.querySelector(".tabs").addEventListener("keydown", (e) => { if (/Arrow(Left|Right)/.test(e.key)) { tab(view.tab === "cafes" ? "today" : "cafes"); $(`tab-${view.tab}`).focus(); } });
    $("results").addEventListener("click", (e) => {
      if (e.target.id === "raise") { const n = Number(e.target.textContent.replace(/\D/g, "")); query.budget = n; $("budget").value = n; update(); }
      const id = e.target.dataset.route; if (id) { view.route = view.route === id ? "" : id; update(); }
    });
    // Pointing at a cafe in the list lights up its pin.
    const light = (e) => { const id = e.type === "mouseover" || e.type === "focusin" ? e.target.closest("[data-cafe]")?.dataset.cafe : ""; $("map").querySelectorAll("[data-pin]").forEach((p) => p.classList.toggle("lit", p.dataset.pin === id)); };
    for (const t of ["mouseover", "mouseleave", "focusin", "focusout"]) $("results").addEventListener(t, light);
    update();
  }

  Pages.home = home;
  Pages.find = find;
})(this);
