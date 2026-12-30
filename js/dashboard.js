/* The cafe owner's dashboard: reach, plans, events and offers, and the menu. */
(function (root) {
  const D = root.CafeData, C = root.CafeCore, S = root.CafeStore, U = root.CafeUI, O = root.CafeOwner, Scenes = root.CafeScenes;
  const { esc, money, clock, toast } = U, $ = (id) => document.getElementById(id);
  let range = 7;

  const ICON = {
    overview: "M4 4h6v6H4zM14 4h6v4h-6zM14 12h6v8h-6zM4 14h6v6H4z", posts: "M5 6h14v14H5zM5 10h14M9 3v4M15 3v4", menu: "M6 3h12v18H6zM9 8h6M9 12h6M9 16h4",
    edit: "M4 20l1-5L16 4l4 4L9 19zM13 7l4 4", page: "M9 5H5v14h14v-4M13 4h7v7M20 4l-9 9",
  };
  const icon = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;
  const STATUS = {
    draft: ["Draft", "Finish your registration and submit it for review."],
    "in review": ["In review", "The team checks that you represent the cafe and that the details are right."],
    "changes needed": ["Changes needed", "Fix the points below, then submit again. Everything you entered is still here."],
    live: ["Live", "Visitors can find your cafe."],
  };

  // Invented figures for the sample dashboard, the same on every visit that day.
  function sampleReach(now) {
    const days = {}, wave = (i, k) => (Math.sin(i * 1.7 * k) + Math.sin(i * 0.61 * k + 2)) / 2;
    for (let i = 0; i < 60; i++) {
      const d = C.addDays(now, -i), busy = [0, 5, 6].includes(d.getDay()) ? 1.35 : 1, trend = 1.25 - i * 0.008;
      const shown = Math.round((64 + 14 * wave(i, 1)) * busy * trend);
      days[C.isoDay(d)] = { shown, opened: Math.round(shown * (0.34 + 0.05 * wave(i, 2))), posts: Math.round(shown * (0.22 + 0.06 * wave(i, 3))), cards: Math.max(0, Math.round(3 + 2.5 * wave(i, 5))) };
    }
    return days;
  }

  function context(sample) {
    const now = new Date();
    if (sample) return { sample, now, id: "loud-kettle", cafe: S.cafe("loud-kettle"), name: "The Loud Kettle", posts: C.datePosts(D.POSTS, now).filter((p) => p.cafe === "loud-kettle"), days: sampleReach(now), plans: { friends: 58, date: 21, study: 13, quick: 8 } };
    const reg = S.state.registration;
    if (!reg) return null;
    const id = reg.claimOf || "my-cafe";
    return { reg, now, id, cafe: S.cafe(id), name: reg.details.name || "Your cafe", posts: S.posts(now).filter((p) => p.cafe === id), days: S.state.days, plans: S.state.plans };
  }

  function dashboard(main, tab) {
    const sample = location.hash.startsWith("#/dashboard/sample"), x = context(sample);
    if (sample) tab = location.hash.split("/")[3] || "";
    if (!x) {
      main.innerHTML = `<div class="page"><h1>Owner dashboard</h1><p class="lead">You haven't registered a cafe in this browser yet.</p><p class="actions"><a class="button" href="#/join">Register your cafe</a> <a class="button second" href="#/dashboard/sample">See a sample dashboard</a></p></div>`;
      return;
    }
    if (!sample && !x.reg.published) return waiting(main, x);
    const view = ["posts", "menu"].includes(tab) ? tab : "overview", base = sample ? "#/dashboard/sample" : "#/dashboard";
    const link = (k, href, text) => `<a href="${href}"${k === view ? ' aria-current="page"' : ""}>${icon(k)}${text}</a>`;
    const unknown = Object.entries(C.FACTS).filter(([k]) => x.cafe.facts[k] == null).map(([, f]) => f.name.toLowerCase());
    main.innerHTML = `<div class="desk"><aside class="side"><p class="side-name">${esc(x.name)}</p><nav aria-label="Dashboard">${link("overview", base, "Overview")}${link("posts", base + "/posts", "Events and offers")}${link("menu", base + "/menu", "Menu")}${sample ? "" : link("edit", "#/join/details", "Cafe details")}${link("page", `#/cafe/${esc(x.id)}`, "See your page")}</nav>
        <div class="side-card"><h2>${sample ? "Is this your kind of place?" : unknown.length ? "Finish your page" : "Your page is complete"}</h2><p>${sample ? "Register your cafe to get a dashboard like this one." : unknown.length ? `Visitors can't see your ${esc(U.list(unknown))} yet.` : "Post an event to give people a reason to visit this week."}</p>${sample ? `<a href="#/join">Register your cafe</a>` : unknown.length ? `<a href="#/join/details">Add what's missing</a>` : `<a href="#/dashboard/posts">Post an event</a>`}</div></aside>
      <div class="desk-main">${sample ? `<p class="banner">This is a sample. The cafe and every number are made up.</p>` : x.reg.status !== "live" ? reviewBox(x.reg) : ""}<div id="desk"></div></div></div>`;
    ({ overview, posts: postsView, menu: menuView })[view]($("desk"), x, base);
    if (!sample) wireReview(main, x.reg);
  }

  /* ---------- review ---------- */
  const reviewBox = (r) => `<div class="status"><h2>${STATUS[r.status][0]}</h2><p>${STATUS[r.status][1]}${r.published && r.status !== "live" ? " Your approved page stays up meanwhile." : ""}</p>${r.note ? `<p><strong>${esc(r.note)}</strong></p>` : ""}
      ${r.status === "in review" ? `<div class="notice"><p>There is no review team in this preview version, so you can make the team's decision here to see what happens next.</p><p class="actions"><button class="button" id="approve">Approve the cafe</button> <button class="button second" id="reject">Ask for changes</button></p></div>` : `<p><a class="button" href="#/join/details">Continue</a></p>`}</div>`;
  const removeBox = `<p><button class="quiet" id="delete" type="button">Delete my cafe from this browser</button></p><div id="confirm" aria-live="polite"></div>`;
  function waiting(main, x) { main.innerHTML = `<div class="page"><h1>${esc(x.name)}</h1>${reviewBox(x.reg)}${removeBox}</div>`; wireReview(main, x.reg); }
  function wireReview(main, r) {
    const on = (id, fn) => $(id)?.addEventListener("click", fn), again = () => root.CafeApp.show(false);
    on("approve", () => { r.status = "live"; r.note = ""; r.published = structuredClone({ details: r.details, menu: O.filled(r), claimOf: r.claimOf, menuUpdated: r.menuUpdated }); O.save(); again(); toast("Your cafe is live"); });
    on("reject", () => { r.status = "changes needed"; r.note = "The opening hours don't match the sign on your door. Check them and submit again."; O.save(); again(); });
    on("delete", () => { $("confirm").innerHTML = `<div class="notice bad"><p>This removes the cafe, its menu and its posts. It can't be undone.</p><p class="actions"><button class="button" id="really">Delete everything</button> <button class="quiet" id="keep">Keep it</button></p></div>`; on("really", () => { S.reset(); location.hash = "#/dashboard"; again(); toast("Cafe deleted"); }); on("keep", () => { $("confirm").innerHTML = ""; }); });
  }

  /* ---------- overview ---------- */
  function overview(el, x, base) {
    const total = (k, back = 0) => C.reachTotal(x.days, x.now, range, k, back), before = range === 7 ? "the week before" : "the 30 days before";
    const card = (k, name) => { const n = total(k), was = total(k, range), pct = was ? Math.round((n - was) / was * 100) : null; return `<div class="kpi dark"><h2>${name}</h2><p class="figure">${n.toLocaleString()}</p><p class="change">${pct == null ? "Nothing to compare yet" : pct === 0 ? `Same as ${before}` : `<strong>${pct > 0 ? "Up" : "Down"} ${Math.abs(pct)}%</strong> on ${before}`}</p></div>`; };
    const plans = Object.entries(x.plans).sort((a, b) => b[1] - a[1]).slice(0, 4), all = Object.values(x.plans).reduce((a, b) => a + b, 0);
    const rows = upcoming(x).slice(0, 4);
    el.innerHTML = `<div class="desk-head"><h1>Overview</h1><div class="actions">${U.segments("range", [["7", "Last 7 days"], ["30", "Last 30 days"]], String(range), "Period")}<a class="button" href="${base}/posts">Post something</a></div></div>
      ${x.sample ? "" : `<p class="note">Counted in this browser only, until the site has a server.</p>`}
      <div class="kpis">${card("shown", "Shown in search")}${card("opened", "Page opened")}${card("posts", "Events and offers seen")}${card("cards", "Postcards sent")}</div>
      <div class="cards2"><section class="box"><div class="box-head"><h2>Reach each day</h2><p class="legend"><span class="now">This period</span><span class="then">${before[0].toUpperCase() + before.slice(1)}</span></p></div><div id="chart"></div></section>
        <section class="box"><h2>What visitors had planned</h2><p class="note">Plans people had picked when your cafe came up, ${x.sample ? "all time" : "since you registered"}.</p>${plans.length ? `<ul class="bars">${plans.map(([k, n]) => `<li><span>${esc(C.PURPOSES[k].name)}</span><span class="bar"><i style="width:${n / plans[0][1] * 100}%"></i></span><strong>${Math.round(n / all * 100)}%</strong></li>`).join("")}</ul>` : "<p>Nobody has come across your cafe yet. Search for it on the Find page to see this fill in.</p>"}</section></div>
      <div class="cards2"><section class="box"><div class="box-head"><h2>Coming up</h2><a href="${base}/posts">All events and offers</a></div>${postTable(rows, false)}</section>
        <section class="box"><div class="box-head"><h2>Menu today</h2><a href="${base}/menu">Edit menu</a></div>${x.cafe.menu.length ? `<ul class="stock">${x.cafe.menu.slice(0, 6).map((i, n) => `<li><span>${esc(i.name)}</span><span>${money(i.price)}</span><label class="check"><input type="checkbox" data-stock="${n}"${i.available ? " checked" : ""}> Available</label></li>`).join("")}</ul>` : "<p>Your menu is being typed up.</p>"}</section></div>${x.sample ? "" : removeBox}`;
    el.querySelector(".desk-head").addEventListener("change", (e) => { range = Number(e.target.value); overview(el, x, base); el.querySelector(`[value="${range}"]`).focus(); if (!x.sample) wireReview(null, x.reg); });
    el.querySelector(".stock")?.addEventListener("change", (e) => {
      const item = x.cafe.menu[e.target.dataset.stock];
      if (x.sample) return toast("This is a sample, so nothing is saved");
      for (const m of [x.reg.menu, x.reg.published.menu]) { const same = m.find((i) => i.name === item.name && i.category === item.category); if (same) same.available = e.target.checked; }
      O.save(); toast(`${item.name} is ${e.target.checked ? "available" : "marked not available"}`);
    });
    drawChart($("chart"), C.reachSeries(x.days, x.now, range));
  }

  /* A line for this period over a quieter line for the one before. */
  function drawChart(el, { current, previous }) {
    const max = Math.max(...current.map((d) => d.value), ...previous.map((d) => d.value)), n = current.length;
    if (!max) { el.innerHTML = "<p>No visits counted in this period yet.</p>"; return; }
    const unit = 10 ** Math.floor(Math.log10(max)), step = [0.25, 0.5, 1, 2, 5].map((k) => k * unit).find((k) => k >= 1 && k % 1 === 0 && max / k <= 4) || Math.ceil(max / 4), cap = Math.ceil(max / step) * step;
    const day = (d, long) => d.toLocaleDateString("en-GB", long ? { weekday: "long", day: "numeric", month: "long" } : n > 7 ? { day: "numeric", month: "short" } : { weekday: "short" });
    el.innerHTML = `<div class="plot" tabindex="0" role="img" aria-label="Line chart of daily reach. This period totals ${current.reduce((t, d) => t + d.value, 0)}, the period before ${previous.reduce((t, d) => t + d.value, 0)}. Use the arrow keys to read each day."><svg aria-hidden="true"></svg><div class="tip" hidden></div></div>
      <details><summary>Show as a table</summary><div class="table-wrap"><table><thead><tr><th>Day</th><th class="num">This period</th><th class="num">Before</th></tr></thead><tbody>${current.map((d, i) => `<tr><th scope="row">${day(d.date, true)}</th><td class="num">${d.value}</td><td class="num">${previous[i].value}</td></tr>`).join("")}</tbody></table></div></details>`;
    const plot = el.querySelector(".plot"), svg = plot.querySelector("svg"), tip = plot.querySelector(".tip"), H = 240, L = 40, B = 28, T = 12;
    let W = 0, at = -1;
    const X = (i) => L + 8 + i / (n - 1) * (W - L - 22), Y = (v) => H - B - v / cap * (H - B - T);
    const line = (s) => s.map((d, i) => `${i ? "L" : "M"}${X(i).toFixed(1)} ${Y(d.value).toFixed(1)}`).join("");
    const draw = () => {
      W = plot.clientWidth; if (!W) return;
      const every = n > 7 ? Math.ceil(n / Math.max(3, Math.floor(W / 90))) : 1;
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      svg.innerHTML = Array.from({ length: cap / step + 1 }, (_, i) => `<path class="grid" d="M${L} ${Y(i * step)}H${W}"/><text class="tick" x="${L - 8}" y="${Y(i * step) + 4}" text-anchor="end">${(i * step).toLocaleString()}</text>`).join("")
        + current.map((d, i) => (n - 1 - i) % every ? "" : `<text class="tick" x="${X(i)}" y="${H - 6}" text-anchor="${i === n - 1 ? "end" : "middle"}">${day(d.date)}</text>`).join("")
        + `<path class="line then" d="${line(previous)}"/><path class="line now" d="${line(current)}"/><circle class="dot" cx="${X(n - 1)}" cy="${Y(current[n - 1].value)}" r="4.500"/>`
        + (at >= 0 ? `<path class="hair" d="M${X(at)} ${T}V${H - B}"/><circle class="dot then" cx="${X(at)}" cy="${Y(previous[at].value)}" r="4.500"/><circle class="dot" cx="${X(at)}" cy="${Y(current[at].value)}" r="4.500"/>` : "");
      tip.hidden = at < 0;
      if (at >= 0) { tip.innerHTML = `<p>${day(current[at].date, true)}</p><p class="now"><strong>${current[at].value}</strong> this period</p><p class="then"><strong>${previous[at].value}</strong> before</p>`; const w = tip.offsetWidth; tip.style.left = `${X(at) + w + 20 > W ? X(at) - w - 12 : X(at) + 12}px`; }
    };
    plot.addEventListener("pointermove", (e) => { const b = plot.getBoundingClientRect(); at = Math.min(n - 1, Math.max(0, Math.round((e.clientX - b.left - L - 8) / (W - L - 22) * (n - 1)))); draw(); });
    plot.addEventListener("pointerleave", () => { at = -1; draw(); }); plot.addEventListener("blur", () => { at = -1; draw(); });
    plot.addEventListener("keydown", (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return; e.preventDefault(); at = Math.min(n - 1, Math.max(0, (at < 0 ? n - 1 : at + d))); draw(); });
    new ResizeObserver(draw).observe(plot);
  }

  /* ---------- events and offers ---------- */
  function upcoming(x) {
    return x.posts.map((p) => {
      const next = C.occurrences(p, x.now, 60)[0], status = p.cancelled ? "Cancelled" : !next ? "Ended" : next.on ? "On now" : "Coming up";
      return { p, next, status };
    }).sort((a, b) => (a.next?.start ?? Infinity) - (b.next?.start ?? Infinity));
  }
  const postTable = (rows, act) => rows.length ? `<div class="table-wrap"><table class="own"><thead><tr><th>Title</th><th>When</th><th>Status</th>${act ? "<th>Change</th>" : ""}</tr></thead><tbody>${rows.map(({ p, next, status }) => `<tr><th scope="row">${esc(p.title)}<small>${p.type === "event" ? "Event" : "Offer"}</small></th><td>${next ? `${esc(U.dayName(next))}<small>${clock(p.start)} to ${clock(p.end)}${p.days ? `, repeats ${p.days.length === 7 ? "daily" : "weekly"}` : ""}</small>` : ""}</td><td><span class="state ${status.toLowerCase().replace(" ", "-")}">${status}</span></td>${act ? `<td>${p.type === "event" && !p.cancelled ? `<button type="button" class="quiet" data-cancel="${esc(p.id)}">Cancel</button>` : ""}<button type="button" class="quiet" data-del="${esc(p.id)}">Delete</button></td>` : ""}</tr>`).join("")}</tbody></table></div>` : `<p>Nothing is planned. Post an event or offer to appear on the What's on page.</p>`;

  function postsView(el, x) {
    el.innerHTML = `<div class="desk-head"><h1>Events and offers</h1></div><section class="box" id="mine">${postTable(upcoming(x), !x.sample)}</section>${x.sample ? "" : `<section class="box"><h2>Post something new</h2>${O.postForm()}</section>`}`;
    if (x.sample) return;
    const again = () => { x.posts = S.posts(x.now).filter((p) => p.cafe === x.id); $("mine").innerHTML = postTable(upcoming(x), true); };
    $("mine").addEventListener("click", (e) => {
      const { cancel, del } = e.target.dataset, own = (id) => S.state.posts.find((p) => p.id === id);
      if (!cancel && !del) return;
      if (!own(cancel || del)) return toast("This post came with the sample listing, so it can't be changed here");
      if (cancel) own(cancel).cancelled = true; else S.state.posts = S.state.posts.filter((p) => p.id !== del);
      O.save(); again(); toast(cancel ? "Event cancelled" : "Post deleted");
    });
    O.wirePostForm(x.id, again);
  }

  /* ---------- menu ---------- */
  function menuView(el, x) {
    if (x.sample) { el.innerHTML = `<div class="desk-head"><h1>Menu</h1></div><section class="box"><div class="table-wrap"><table><thead><tr><th>Item</th><th>Section</th><th class="num">Price</th></tr></thead><tbody>${x.cafe.menu.map((i) => `<tr><th scope="row">${esc(i.name)}</th><td>${i.category}</td><td class="num">${money(i.price)}</td></tr>`).join("")}</tbody></table></div></section>`; return; }
    const r = x.reg, editing = { menu: structuredClone(r.menu) };
    el.innerHTML = `<div class="desk-head"><h1>Menu</h1><button class="button" id="save-menu">Save menu</button></div><section class="box"><div id="editor"></div></section>`;
    O.menuEditor($("editor"), editing, () => {});
    $("save-menu").addEventListener("click", () => { const p = O.menuProblems({ menu: editing.menu, menuFile: r.menuFile }); if (p.length) return toast(p[0]); r.menu = O.filled(editing).length ? O.filled(editing) : [O.newItem()]; r.menuUpdated = C.isoDay(new Date()); r.published.menu = structuredClone(O.filled(r)); r.published.menuUpdated = r.menuUpdated; O.save(); toast("Menu saved"); });
  }

  root.CafePages.dashboard = dashboard;
})(this);
