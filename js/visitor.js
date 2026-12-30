/* Pages for people looking for a cafe. */
(function (root) {
  const D = root.CafeData, C = root.CafeCore, S = root.CafeStore, Scenes = root.CafeScenes;
  const { SETTINGS, AREAS } = D;

  /* ---------- shared pieces ---------- */
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const money = (n) => SETTINGS.currency + Math.round(n).toLocaleString();
  const clock = (t) => { const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}${m ? ":" + String(m).padStart(2, "0") : ""} ${h < 12 ? "am" : "pm"}`; };
  const km = (n) => (n < 0.95 ? `${Math.max(50, Math.round(n * 20) * 50)} m` : `${n.toFixed(1)} km`);
  const list = (a) => a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a.at(-1)}`;
  const options = (pairs, chosen) => pairs.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(chosen) ? " selected" : ""}>${esc(t)}</option>`).join("");
  const areaOptions = (chosen) => options(Object.entries(AREAS).map(([k, a]) => [k, a.name]), chosen);
  const picture = (cafe, label = "") => cafe.photo ? `<img src="${esc(cafe.photo)}" alt="${esc(label)}">` : Scenes.draw(cafe, esc(label));
  const dayName = (o) => o.inDays === 0 ? "Today" : o.inDays === 1 ? "Tomorrow" : o.start.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" });
  const hours = (cafe) => cafe.open === "00:00" && cafe.close === "23:59" ? "Open all day and night" : `${clock(cafe.open)} to ${cafe.close === "23:59" ? "midnight" : clock(cafe.close)}`;
  const openText = (cafe, now = new Date()) => C.isOpen(cafe, now) ? "Open now" : `Closed, opens at ${clock(cafe.open)}`;
  const toast = (text) => { const t = document.getElementById("toast"); t.textContent = text; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 3500); };
  // Redraws part of a page without losing the keyboard position.
  const redraw = (el, html) => { const id = el.contains(document.activeElement) && document.activeElement.id; el.innerHTML = html; if (id) document.getElementById(id)?.focus(); };

  function map(pins, { origin, people = [], pick } = {}) {
    const p = (a) => [Math.round(a.x * 100), Math.round(a.y * 100)];
    const seen = [];
    const marks = pins.map(({ cafe, text, strong }) => {
      let [x, y] = p(cafe);
      if (seen.some(([a, b]) => Math.hypot(a - x, b - y) < 26)) x += 26;
      seen.push([x, y]);
      return `<a href="#/cafe/${esc(cafe.id)}" tabindex="-1"><title>${esc(cafe.name)}</title><path class="pin${strong ? " strong" : ""}" d="M${x} ${y}c-22-20-22-46 0-46s22 26 0 46z"/><text class="pin-text" x="${x}" y="${y - 23}">${esc(text)}</text></a>`;
    }).join("");
    return `<svg class="map${pick ? " pickable" : ""}" viewBox="0 0 740 500" role="img" aria-label="Map of the sample town with ${pins.length} ${pins.length === 1 ? "cafe" : "cafes"} marked">
      <path class="land" d="M0 0h740v500h-740z"/><path class="water" d="M0 0h96q30 60 10 110t-44 120t-62 40z"/><path class="green" d="M470 402q50-34 100-6t54 70l-20 34h-140q-30-60 6-98z"/><path class="green" d="M640 180q50-30 100-10v120q-70 10-100-30z"/>
      <path class="road wide" d="M80 330q160-60 300-90t360-150M190 500q0-160 140-260t60-240M330 240q90 120 180 150t230 20"/><path class="road" d="M140 60q120 60 190 180M430 0q80 90 200 160t110 160M190 400l260-20M530 100l-70 270"/><path class="rail" d="M0 440q180-60 330-20t410 60"/>
      ${Object.values(AREAS).map((a) => `<text class="area" x="${a.x * 100}" y="${a.y * 100 + 34}">${esc(a.name)}</text>`).join("")}
      ${origin ? `<circle class="origin" cx="${p(origin)[0]}" cy="${p(origin)[1]}" r="10"/>` : ""}
      ${people.map((q) => `<circle class="person" cx="${p(q.from)[0]}" cy="${p(q.from)[1]}" r="9"/>`).join("")}${marks}</svg>`;
  }

  /* ---------- find ---------- */
  const query = { purpose: "work", area: "college", budget: SETTINGS.budget.start, diet: "", openNow: false, within: 0 };

  function find(main) {
    main.innerHTML = `<form class="ask" id="ask">
        <h1 class="visually-hidden">Find a cafe that fits your plan</h1>
        <p class="sentence">I want to <label><span class="visually-hidden">What you are doing</span><select name="purpose">${options(Object.entries(C.PURPOSES).map(([k, p]) => [k, p.phrase]), query.purpose)}</select></label>
          near <label><span class="visually-hidden">Area</span><select name="area">${areaOptions(query.area)}</select></label>
          and spend up to <output id="budget-out" for="budget">${money(query.budget)}</output>.</p>
        <div class="slider"><label for="budget">Most you want to spend, per person for the whole visit</label>
          <input type="range" id="budget" name="budget" min="${SETTINGS.budget.min}" max="${SETTINGS.budget.max}" step="${SETTINGS.budget.step}" value="${query.budget}">
          <div class="ends" aria-hidden="true"><span>${money(SETTINGS.budget.min)}</span><span>${money(SETTINGS.budget.max)}</span></div></div>
      </form>
      <div class="narrow" id="narrow">
        <label class="check"><input type="checkbox" name="openNow"${query.openNow ? " checked" : ""}> Open now</label>
        <label>Distance <select name="within">${options([[0, "Any"], [1, "Within 1 km"], [2, "Within 2 km"], [4, "Within 4 km"]], query.within)}</select></label>
        <label>Food <select name="diet">${options([["", "Anything"], ["vegetarian", "Vegetarian choices"], ["vegan", "Vegan choices"]], query.diet)}</select></label>
      </div>
      <div class="split"><section id="results" aria-label="Results"></section><aside id="map"></aside></div>`;
    const update = () => {
      const now = new Date(), origin = AREAS[query.area];
      const { results, hidden, lowest } = C.search(S.cafes(), { ...query, origin, now });
      if (results.some((r) => r.cafe.mine)) S.count("shown");
      const today = new Map(C.whatsOn(S.posts(now), S.cafes(), { origin, when: "today", now }).filter((o) => !o.post.cancelled).reverse().map((o) => [o.cafe.id, o]));
      const loud = C.PURPOSES[query.purpose].weights.quiet >= 3;
      const over = hidden ? `<p class="hidden-note">${hidden} ${hidden === 1 ? "cafe costs" : "cafes cost"} more than ${money(query.budget)} and ${hidden === 1 ? "is" : "are"} hidden.</p>` : "";
      document.getElementById("budget-out").textContent = money(query.budget);
      redraw(document.getElementById("results"), results.length ? `<h2 role="status">${results.length} ${results.length === 1 ? "cafe fits" : "cafes fit"}</h2>${over}<ol class="results">${results.map((r, i) => {
        const o = today.get(r.cafe.id);
        return `<li class="${i ? "" : "first"}"><a class="thumb" href="#/cafe/${esc(r.cafe.id)}" tabindex="-1" aria-hidden="true">${picture(r.cafe)}</a><div>
          <h3><span class="rank">${i + 1}</span><a href="#/cafe/${esc(r.cafe.id)}">${esc(r.cafe.name)}</a></h3>
          <p class="reasons">${r.reasons.length ? esc(r.reasons.join(", ")) : "Not an ideal match, but it is within your budget"}</p>
          ${r.unknown.length ? `<p class="unknown">${esc(list(r.unknown))} not known yet</p>` : ""}
          <p class="facts"><strong>${r.cost ? `About ${money(r.cost.total)}` : "Cost not known yet"}</strong><span>${km(r.km)} away</span><span>${esc(openText(r.cafe, now))}</span></p>
          ${o ? `<p class="today ${o.post.type}">${o.on ? "On now" : `Today at ${clock(o.post.start)}`}: ${esc(o.post.title)}${loud && o.post.loud ? ". It may be loud then." : ""}</p>` : ""}</div></li>`;
      }).join("")}</ol>` : `<h2 role="status">No cafe fits yet</h2><p>${lowest ? `The nearest match costs about ${money(lowest)} per person.` : "Try a longer distance, or remove a filter."}</p>${lowest ? `<button class="button" id="raise" type="button">Raise my budget to ${money(Math.ceil(lowest / SETTINGS.budget.step) * SETTINGS.budget.step)}</button>` : ""}`);
      document.getElementById("map").innerHTML = map(results.map((r, i) => ({ cafe: r.cafe, text: i + 1, strong: !i })).reverse(), { origin });
      document.getElementById("raise")?.addEventListener("click", () => {
        query.budget = Math.ceil(lowest / SETTINGS.budget.step) * SETTINGS.budget.step;
        document.getElementById("budget").value = query.budget; update();
      });
    };
    const change = (e) => { const t = e.target; query[t.name] = t.type === "checkbox" ? t.checked : ["budget", "within"].includes(t.name) ? Number(t.value) : t.value; update(); };
    document.getElementById("ask").addEventListener("input", change);
    document.getElementById("ask").addEventListener("submit", (e) => e.preventDefault());
    document.getElementById("narrow").addEventListener("input", change);
    update();
  }

  /* ---------- one cafe ---------- */
  const postLine = (o, withCafe) => {
    const p = o.post;
    return `<li class="post ${p.type}${p.cancelled ? " cancelled" : ""}"><div class="when"><strong>${o.on && !p.cancelled ? "On now" : esc(dayName(o))}</strong><span>${clock(p.start)} to ${clock(p.end)}</span></div>
      <div><h3>${esc(p.title)}</h3>${withCafe ? `<p class="at"><a href="#/cafe/${esc(o.cafe.id)}">${esc(o.cafe.name)}</a>, ${km(o.km)} away</p>` : ""}
      ${p.cancelled ? `<p class="flag">This event is cancelled.</p>` : `<p>${esc(p.text)}</p><p class="terms">${p.type === "event" ? `${p.price ? `${money(p.price)} entry` : "Free entry"}. ${esc(p.join || "")}` : `${esc(p.conditions || "")} Show this page at the counter.${p.until ? ` Ends ${new Date(p.until + "T00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long" })}.` : ""}`}</p>`}</div></li>`;
  };

  function cafe(main, id) {
    const c = S.cafe(id), now = new Date();
    if (!c) return missing(main);
    if (c.mine) S.count("opened");
    const purpose = query.purpose, cost = C.visitCost(c, purpose);
    const posts = C.whatsOn(S.posts(now), [c], { origin: AREAS[query.area], now });
    const checked = new Date(C.addDays(now, -c.updated)).toLocaleDateString("en-GB", { day: "numeric", month: "long" });
    main.innerHTML = `<article class="cafe"><div class="cafe-head"><div class="cafe-pic">${picture(c, `${c.name}: ${list(c.moods)}`)}</div>
        <div><h1>${esc(c.name)}</h1><p class="lead">${esc(c.best)}</p>
        <p class="moods">${c.moods.map((m) => `<a href="#/postcards?mood=${esc(m)}">${esc(m)}</a>`).join("")}</p>
        <dl class="plain"><div><dt>Where</dt><dd>${esc(c.address ? `${c.address}, ` : "")}${esc(AREAS[c.area].name)}</dd></div><div><dt>Hours</dt><dd>${esc(hours(c))}. ${esc(openText(c, now))}.</dd></div></dl>
        <a class="button" href="#/postcards/${esc(c.id)}">Send a postcard</a></div></div>
      <div class="cafe-body"><section><h2>Menu</h2><p class="note">Prices last updated ${esc(checked)}.</p>
        ${["Drinks", "Snacks", "Meals", "Desserts"].map((k) => { const items = c.menu.filter((i) => i.category === k); return items.length ? `<h3>${k}</h3><ul class="menu">${items.map((i) => `<li class="${i.available ? "" : "off"}"><span>${esc(i.name)}${i.vegan ? ` <em>vegan</em>` : i.vegetarian ? ` <em>vegetarian</em>` : ""}${i.allergens ? ` <small>Contains ${esc(i.allergens)}</small>` : ""}</span><span>${i.available ? money(i.price) : "Not available"}</span></li>`).join("")}</ul>` : ""; }).join("") || "<p>This cafe's menu is being typed up.</p>"}</section>
      <section><h2>What a visit costs</h2>${cost ? `<p class="price">${money(cost.total)}</p><p>A typical visit to ${esc(C.PURPOSES[purpose].phrase)}: ${esc(list(cost.parts.map((p) => `${p.count} ${p.category.toLowerCase().slice(0, p.count > 1 ? undefined : -1)} at about ${money(p.each)}`)))}.${cost.usesMinimum ? ` The cafe has a minimum spend of ${money(c.minSpend)}, so that is used.` : ""}</p>` : "<p>Not known yet, because there are no menu prices.</p>"}
        <h2>Good to know</h2><dl class="plain">${Object.entries(C.FACTS).map(([k, f]) => `<div><dt>${f.name}</dt><dd>${c.facts[k] == null ? "Not known yet" : f.levels[c.facts[k] - 1]}</dd></div>`).join("")}</dl></section></div>
      <section><h2>On this week</h2>${posts.length ? `<ul class="posts">${posts.map((o) => postLine(o)).join("")}</ul>` : "<p>Nothing is planned this week.</p>"}</section></article>`;
  }

  const missing = (main) => { main.innerHTML = `<h1>We can't find that page</h1><p>The cafe may have been removed, or the link may be incomplete.</p><a class="button" href="#/">Find a cafe</a>`; };

  /* ---------- what's on ---------- */
  const onQuery = { type: "", when: "week", within: 0 };
  const segments = (name, pairs, chosen, legend) => `<fieldset class="segments"><legend>${legend}</legend>${pairs.map(([v, t]) => `<label><input type="radio" name="${name}" value="${v}"${v === chosen ? " checked" : ""}><span>${t}</span></label>`).join("")}</fieldset>`;

  function whatsOn(main) {
    main.innerHTML = `<h1>What's on near you</h1><form class="narrow" id="on-form">
        <label>Around <select name="area">${areaOptions(query.area)}</select></label>
        <label>Distance <select name="within">${options([[0, "Any"], [1, "Within 1 km"], [2, "Within 2 km"], [4, "Within 4 km"]], onQuery.within)}</select></label>
        ${segments("type", [["", "Everything"], ["event", "Events"], ["offer", "Offers"]], onQuery.type, "Show")}
        ${segments("when", [["today", "Today"], ["week", "This week"], ["weekend", "Weekend"]], onQuery.when, "When")}</form>
      <div class="split"><section id="on-list" aria-label="Events and offers"></section><aside id="map"></aside></div>`;
    const update = () => {
      const now = new Date(), origin = AREAS[query.area], found = C.whatsOn(S.posts(now), S.cafes(), { ...onQuery, origin, now });
      if (found.some((o) => o.cafe.mine)) S.count("posts");
      const what = onQuery.type === "event" ? "events" : onQuery.type === "offer" ? "offers" : "events and offers";
      document.getElementById("on-list").innerHTML = found.length ? `<ul class="posts">${found.map((o) => postLine(o, true)).join("")}</ul>` : `<h2>No ${what} here</h2><p>Try a longer distance or a different day.</p>`;
      const count = new Map();
      found.filter((o) => !o.post.cancelled).forEach((o) => count.set(o.cafe, (count.get(o.cafe) || 0) + 1));
      document.getElementById("map").innerHTML = map([...count].map(([c, n]) => ({ cafe: c, text: n })), { origin }) + `<p class="note">Each pin shows how many events and offers a cafe has.</p>`;
    };
    const form = document.getElementById("on-form");
    form.addEventListener("submit", (e) => e.preventDefault());
    form.addEventListener("input", (e) => { const t = e.target; if (t.name === "area") query.area = t.value; else onQuery[t.name] = t.name === "within" ? Number(t.value) : t.value; update(); });
    update();
  }

  /* ---------- meet in the middle ---------- */
  const group = { purpose: "friends", budget: 400, people: [{ name: "You", area: "college", mode: "transit" }, { name: "Friend 1", area: "station", mode: "walk" }], votes: {}, chosen: "" };

  function meet(main) {
    main.innerHTML = `<h1>Meet in the middle</h1><p class="lead">Add where everyone starts. The fairest cafe is the one where the longest trip is as short as possible.</p>
      <form id="meet-form" class="meet-form"><div id="people"></div><div class="narrow"><label>Plan <select name="purpose">${options(Object.entries(C.PURPOSES).map(([k, p]) => [k, p.name]), group.purpose)}</select></label>
        <label>Lowest budget in the group <input type="number" name="budget" min="0" step="10" value="${group.budget}"></label></div></form>
      <div class="split"><section id="meet-results" aria-label="Suggested cafes" aria-live="polite"></section><aside id="map"></aside></div>`;
    const people = document.getElementById("people");
    const drawPeople = () => redraw(people, `<ul class="people">${group.people.map((p, i) => `<li><label>Name <input id="n${i}" data-i="${i}" name="name" maxlength="20" value="${esc(p.name)}"></label>
        <label>Starts from <select id="a${i}" data-i="${i}" name="area">${areaOptions(p.area)}</select></label>
        <label>Travels by <select id="m${i}" data-i="${i}" name="mode">${options(Object.entries(C.TRAVEL).map(([k, t]) => [k, t.name.toLowerCase()]), p.mode)}</select></label>
        ${group.people.length > 2 ? `<button type="button" class="quiet" data-remove="${i}" aria-label="Remove ${esc(p.name)}">Remove</button>` : ""}</li>`).join("")}</ul>
        ${group.people.length < 6 ? `<button type="button" class="button second" id="add-person">Add a person</button>` : `<p class="note">Six people is the most a group can have.</p>`}`);
    const update = () => {
      const ps = group.people.map((p) => ({ ...p, from: AREAS[p.area] }));
      const { results, lowest } = C.meet(S.cafes(), ps, { purpose: group.purpose, budget: group.budget, now: new Date() });
      const top = results.slice(0, 5), votes = (id) => group.people.filter((_, i) => group.votes[i] === id).length;
      const chosen = group.chosen && S.cafe(group.chosen), pick = chosen && results.find((r) => r.cafe.id === chosen.id);
      redraw(document.getElementById("meet-results"), pick ? `<div class="chosen"><h2>You're meeting at ${esc(chosen.name)}</h2><p>${esc(AREAS[chosen.area].name)}. ${esc(hours(chosen))}.</p>
          <ul class="trips">${group.people.map((p, i) => `<li><span>${esc(p.name)}</span><span>${pick.trips[i]} min ${esc(C.TRAVEL[p.mode].name.toLowerCase())}</span></li>`).join("")}</ul>
          <p><a class="button" href="#/postcards/${esc(chosen.id)}">Send a postcard invitation</a> <button type="button" class="quiet" id="unchoose">Choose again</button></p></div>`
        : top.length ? `<ol class="results meet">${top.map((r, i) => `<li><div><h3><span class="rank">${i + 1}</span><a href="#/cafe/${esc(r.cafe.id)}">${esc(r.cafe.name)}</a></h3>
          <p class="facts"><strong>Longest trip ${r.longest} min</strong><span>shortest ${Math.min(...r.trips)} min</span><span>${r.cost ? `about ${money(r.cost.total)} each` : "cost not known yet"}</span></p>
          <div class="votes" role="group" aria-label="Votes for ${esc(r.cafe.name)}">${group.people.map((p, k) => `<button type="button" id="v${i}-${k}" data-vote="${k}" data-cafe="${esc(r.cafe.id)}" aria-pressed="${group.votes[k] === r.cafe.id}">${esc(p.name)}</button>`).join("")}</div>
          <button type="button" class="button second" data-choose="${esc(r.cafe.id)}">Choose this cafe${votes(r.cafe.id) ? ` (${votes(r.cafe.id)} ${votes(r.cafe.id) === 1 ? "vote" : "votes"})` : ""}</button></div></li>`).join("")}</ol><p class="note">Tap a name to record that person's vote. Trip times are estimates.</p>`
        : `<h2>No cafe suits everyone yet</h2><p>${lowest ? `The cheapest match costs about ${money(lowest)} each. Raise the budget or change the plan.` : "Change the plan to see more cafes."}</p>`);
      document.getElementById("map").innerHTML = map((pick ? [pick] : top).map((r, i) => ({ cafe: r.cafe, text: i + 1, strong: !i })).reverse(), { people: ps });
    };
    const form = document.getElementById("meet-form");
    form.addEventListener("submit", (e) => e.preventDefault());
    form.addEventListener("input", (e) => { const t = e.target; if (t.dataset.i) group.people[t.dataset.i][t.name] = t.value; else group[t.name] = t.name === "budget" ? Number(t.value) : t.value; group.chosen = ""; update(); });
    form.addEventListener("click", (e) => {
      const gone = e.target.dataset.remove;
      if (gone != null) group.people.splice(Number(gone), 1);
      else if (e.target.id === "add-person") group.people.push({ name: `Friend ${group.people.length}`, area: "market", mode: "transit" });
      else return;
      group.votes = {}; group.chosen = ""; drawPeople(); update();
      if (gone != null) document.getElementById("n0").focus(); else document.getElementById(`n${group.people.length - 1}`).focus();
    });
    document.getElementById("meet-results").addEventListener("click", (e) => {
      const d = e.target.dataset;
      if (d.vote) group.votes[d.vote] = group.votes[d.vote] === d.cafe ? undefined : d.cafe;
      else if (d.choose) group.chosen = d.choose; else if (e.target.id === "unchoose") group.chosen = ""; else return;
      update();
    });
    drawPeople(); update();
  }

  /* ---------- postcards ---------- */
  function postcards(main, _, params) {
    const all = S.cafes(), moods = [...new Set(all.flatMap((c) => c.moods))].sort();
    let mood = moods.includes(params.get("mood")) ? params.get("mood") : "";
    main.innerHTML = `<h1>Pick a mood</h1><div class="mood-pick" id="moods" role="group" aria-label="Moods"></div><ul class="cards" id="cards" aria-live="polite"></ul>`;
    const update = () => {
      redraw(document.getElementById("moods"), ["", ...moods].map((m, i) => `<button type="button" id="mood${i}" data-mood="${esc(m)}" aria-pressed="${m === mood}">${esc(m || "every mood")}</button>`).join(""));
      document.getElementById("cards").innerHTML = all.filter((c) => !mood || c.moods.includes(mood)).map((c) => `<li><a class="postcard" href="#/postcards/${esc(c.id)}"><span class="art">${picture(c)}</span><span class="caption"><strong>${esc(c.name)}</strong><span>${esc(list(c.moods))}</span></span></a></li>`).join("");
    };
    document.getElementById("moods").addEventListener("click", (e) => { if (e.target.dataset.mood != null) { mood = e.target.dataset.mood; update(); } });
    update();
  }

  const MAX_MESSAGE = 140;
  function postcard(main, id, params) {
    const c = S.cafe(id);
    if (!c) return missing(main);
    const received = (params.get("m") || "").slice(0, MAX_MESSAGE);
    const back = (text) => `<p class="message">${esc(text)}</p><div class="address"><span class="stamp">${picture(c)}</span><p>${esc(c.name)}<br>${esc(AREAS[c.area].name)}<br>${esc(hours(c))}</p></div>`;
    main.innerHTML = `<h1>${received ? "Someone sent you a postcard" : `A postcard from ${esc(c.name)}`}</h1>
      <div class="pair"><div class="postcard big"><span class="art">${picture(c, `Postcard of ${c.name}`)}</span><span class="caption"><strong>${esc(c.name)}</strong><span>${esc(list(c.moods))}</span></span></div><div class="back" id="back">${back(received || "Your message goes here.")}</div></div>
      ${received ? `<p><a class="button" href="#/cafe/${esc(c.id)}">See this cafe</a> <a class="button second" href="#/postcards/${esc(c.id)}">Write one back</a></p>` : `<form id="write" class="write"><label for="msg">Your message</label><textarea id="msg" maxlength="${MAX_MESSAGE}" rows="3" placeholder="Saturday at four? I'll get the corner table."></textarea>
        <p><button class="button" type="submit">Copy link</button> <button class="button second" type="button" id="download">Download image</button></p>${c.mine ? `<p class="note">The link opens only in this browser until the site has a server. The image can be sent to anyone.</p>` : ""}</form>`}`;
    if (received) return;
    const msg = document.getElementById("msg");
    msg.addEventListener("input", () => { document.getElementById("back").innerHTML = back(msg.value || "Your message goes here."); });
    document.getElementById("write").addEventListener("submit", async (e) => {
      e.preventDefault();
      const link = `${location.href.split("#")[0]}#/postcards/${encodeURIComponent(c.id)}?m=${encodeURIComponent(msg.value.trim() || "Meet me here?")}`;
      try { await navigator.clipboard.writeText(link); toast("Link copied"); } catch {
        let box = document.getElementById("link-box");
        if (!box) { box = Object.assign(document.createElement("input"), { id: "link-box", readOnly: true }); box.setAttribute("aria-label", "Link to copy"); e.target.append(box); }
        box.value = link; box.focus(); box.select();
      }
    });
    document.getElementById("download").addEventListener("click", () => download(c, msg.value.trim()));
  }

  async function download(c, message) {
    await Promise.all([document.fonts.load("60px 'Yatra One'"), document.fonts.load("34px Mukta")]);
    const canvas = Object.assign(document.createElement("canvas"), { width: 1200, height: message ? 1190 : 1010 }), g = canvas.getContext("2d");
    const img = new Image();
    img.src = c.photo || "data:image/svg+xml;charset=utf-8," + encodeURIComponent(Scenes.draw(c).replace("<svg ", '<svg width="1200" height="800" '));
    try { await img.decode(); } catch { return toast("The picture could not be made. Try copying the link."); }
    g.fillStyle = "#fff"; g.fillRect(0, 0, 1200, canvas.height);
    const s = Math.max(1140 / img.width, 760 / img.height), w = 1140 / s, h = 760 / s;
    g.drawImage(img, (img.width - w) / 2, (img.height - h) / 2, w, h, 30, 30, 1140, 760);
    g.fillStyle = "#2B1230"; g.font = "72px 'Yatra One'"; g.fillText(c.name, 40, 890, 1120);
    g.font = "36px Mukta"; g.fillText(`${list(c.moods)}. ${AREAS[c.area].name}.`, 40, 950, 1120);
    if (message) { let line = "", y = 1020; for (const word of message.split(/\s+/)) { if (g.measureText(line + word).width > 1100) { g.fillText(line, 40, y, 1120); y += 46; line = ""; } line += word + " "; } g.fillText(line, 40, y, 1120); }
    canvas.toBlob((blob) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${c.id}-postcard.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); toast("Image downloaded"); });
  }

  root.CafeUI = { esc, money, clock, list, options, areaOptions, picture, dayName, hours, toast, redraw, map, missing, segments };
  root.CafePages = { find, cafe, "whats-on": whatsOn, meet, postcards, postcard };
})(this);
