/* Pages for cafe owners: registration, menu, preview and dashboard. */
(function (root) {
  const D = root.CafeData, C = root.CafeCore, S = root.CafeStore, U = root.CafeUI, Pages = root.CafePages;
  const { esc, options, money, clock, toast, redraw } = U;
  const CATEGORIES = ["Drinks", "Snacks", "Meals", "Desserts"], DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  const newItem = () => ({ name: "", category: "Drinks", price: "", vegetarian: false, vegan: false, allergens: "", available: true });
  const newRegistration = () => ({ status: "draft", claimOf: "", menu: [newItem()], menuFile: "", menuUpdated: "", details: { name: "", address: "", area: "college", x: null, y: null, open: "08:00", close: "21:00", minSpend: "", contact: "", phone: "", quiet: "", wifi: "", plugs: "", stay: "", seating: "", moods: [], best: "", scene: "window", scheme: "marigold", photo: "" } });
  const reg = () => S.state.registration || (S.state.registration = newRegistration());
  const save = () => { if (!S.save()) toast("This browser is out of space, so the last change was not saved. Try a smaller photo."); };

  const steps = (at) => `<ol class="steps">${[["details", "Cafe details"], ["menu", "Menu"], ["preview", "Preview and submit"]].map(([k, t]) => `<li${k === at ? ' aria-current="step"' : ""}><a href="#/join/${k}">${t}</a></li>`).join("")}</ol>`;

  function join(main, step) {
    const r = S.state.registration;
    if (r && r.status === "in review" && step) { location.hash = "#/dashboard"; return; }
    if (step === "details") return details(main);
    if (step === "menu") return menu(main);
    if (step === "preview") return preview(main);
    main.innerHTML = `<div class="join"><div><h1>Get found by people whose plans fit your cafe</h1>
        <p class="lead">Add your cafe and its menu. You can then appear in searches, group plans and postcards, and post your own events and offers.</p>
        <p><a class="button" href="#/${r ? (r.status === "draft" ? "join/details" : "dashboard") : "join/details"}">${r ? (r.status === "draft" ? "Continue your registration" : "Go to your dashboard") : "Register your cafe"}</a></p></div>
      <div><h2>What you'll need</h2><ul class="ticks"><li>Address, opening hours and a phone number</li><li>Your menu, typed in or as a photo or PDF</li><li>One photo, or use one of our drawings</li></ul>
        <p>Registering makes your cafe eligible to appear. Cafes are still ordered by how well they fit each visitor's plan.</p>
        <p class="note">This is a preview version. What you enter is saved only in this browser and is not sent to anyone.</p></div></div>`;
  }

  const FACTS = [
    ["quiet", "How noisy is it?", [["", "Not sure"], ["low", "Loud"], ["some", "Some noise"], ["high", "Quiet"]]],
    ["wifi", "Wi-Fi for guests", [["", "Not sure"], ["low", "None"], ["some", "Fine for browsing"], ["high", "Fast"]]],
    ["plugs", "Plug points", [["", "Not sure"], ["low", "None"], ["some", "At some tables"], ["high", "At most tables"]]],
    ["stay", "Staying for hours", [["", "Not sure"], ["low", "Short visits only"], ["some", "Fine off-peak"], ["high", "Welcome"]]],
    ["seating", "Group seating", [["", "Not sure"], ["low", "Pairs only"], ["some", "Up to four"], ["high", "Big tables"]]],
  ];

  // Shrinks a photo so it fits in browser storage.
  async function shrink(file, size = 900) {
    const url = URL.createObjectURL(file), img = new Image();
    try { img.src = url; await img.decode(); const k = Math.min(1, size / Math.max(img.width, img.height)); const c = Object.assign(document.createElement("canvas"), { width: img.width * k, height: img.height * k }); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", 0.8); }
    finally { URL.revokeObjectURL(url); }
  }

  const field = (label, control, hint = "") => `<label class="field"><span>${label}</span>${control}${hint ? `<small>${hint}</small>` : ""}</label>`;

  function details(main) {
    const r = reg(), f = r.details;
    main.innerHTML = `<h1>Cafe details</h1>${steps("details")}<form id="details" class="form" novalidate><div id="errors" role="alert"></div>
      <fieldset><legend>The cafe</legend><div class="grid">
        ${field("Cafe name", `<input name="name" required maxlength="40" value="${esc(f.name)}">`)}
        ${field("Street address", `<input name="address" required maxlength="80" value="${esc(f.address)}">`)}
        ${field("Area", `<select name="area">${U.areaOptions(f.area)}</select>`)}
        ${field("Opens", `<input type="time" name="open" required value="${esc(f.open)}">`)}${field("Closes", `<input type="time" name="close" required value="${esc(f.close)}">`)}
        ${field(`Minimum spend per person (${D.SETTINGS.currency})`, `<input type="number" name="minSpend" min="0" value="${esc(f.minSpend)}">`, "Leave empty if there is none")}</div>
        <div id="duplicate" aria-live="polite"></div>
        <p class="note" id="pin-help">Tap the map to place your pin, or leave it at the centre of the area.</p><div id="pin-map" aria-describedby="pin-help"></div></fieldset>
      <fieldset><legend>Your contact</legend><div class="grid">${field("Your name and role", `<input name="contact" required maxlength="60" value="${esc(f.contact)}">`)}${field("Cafe's public phone number", `<input type="tel" name="phone" required maxlength="20" value="${esc(f.phone)}">`, "Used to check that you represent the cafe")}</div></fieldset>
      <fieldset><legend>What it's like</legend><div class="grid">${FACTS.map(([k, t, o]) => field(t, `<select name="${k}">${options(o, f[k])}</select>`)).join("")}</div>
        <p class="group-label" id="mood-label">Choose up to three mood words</p><div class="mood-pick" role="group" aria-labelledby="mood-label" id="mood-words">${D.MOODS.map((m) => `<button type="button" data-mood="${m}" aria-pressed="${f.moods.includes(m)}">${m}</button>`).join("")}</div>
        ${field("When is it at its best?", `<input name="best" required maxlength="90" placeholder="Best on a rainy afternoon, by the window." value="${esc(f.best)}">`)}</fieldset>
      <fieldset><legend>Postcard picture</legend><div class="picture-pick"><div class="cafe-pic" id="pic"></div><div>
        ${field("Drawing", `<select name="scene">${options([["window", "Window seat"], ["books", "Bookshelves"], ["counter", "Counter"], ["street", "Street front"], ["garden", "Garden"], ["rooftop", "Rooftop"]], f.scene)}</select>`)}
        ${field("Colours", `<select name="scheme">${options(Object.entries(S.SCHEMES).map(([k, s]) => [k, s.name]), f.scheme)}</select>`)}
        ${field("Or use your own photo", `<input type="file" id="photo" accept="image/*">`)}<button type="button" class="quiet" id="no-photo">Remove photo</button></div></div></fieldset>
      <p><button class="button">Save and continue to menu</button> <span class="note">Your answers are saved as you type.</span></p></form>`;
    const form = document.getElementById("details");
    const drawPic = () => { document.getElementById("pic").innerHTML = U.picture({ scene: f.scene, colors: S.SCHEMES[f.scheme].colors, photo: f.photo }); document.getElementById("no-photo").hidden = !f.photo; };
    const drawPin = () => { const a = D.AREAS[f.area]; document.getElementById("pin-map").innerHTML = U.map([{ cafe: { id: "", name: "Your cafe", x: f.x ?? a.x, y: f.y ?? a.y }, text: "", strong: true }], { pick: true }); };
    const twin = () => D.CAFES.find((c) => C.sameName(c.name, f.name));
    const drawTwin = () => { const t = twin(); document.getElementById("duplicate").innerHTML = t && r.claimOf !== t.id ? `<div class="notice"><p>${esc(t.name)} on ${esc(D.AREAS[t.area].name)} is already listed. If it's yours, claim it instead of adding it twice.</p><button type="button" class="button second" id="claim">Claim this listing</button></div>` : r.claimOf ? `<div class="notice"><p>You're claiming the existing listing for ${esc(S.cafe(r.claimOf)?.name || f.name)}.</p></div>` : ""; };
    form.addEventListener("input", (e) => {
      const n = e.target.name; if (!n) return;
      f[n] = e.target.value;
      if (n === "area") { f.x = f.y = null; drawPin(); }
      if (n === "name") { if (r.claimOf && twin()?.id !== r.claimOf) r.claimOf = ""; drawTwin(); }
      if (n === "scene" || n === "scheme") drawPic();
      save();
    });
    form.addEventListener("click", (e) => {
      const m = e.target.dataset.mood;
      if (m) { if (f.moods.includes(m)) f.moods = f.moods.filter((x) => x !== m); else if (f.moods.length < 3) f.moods.push(m); else return toast("Three is the most. Tap one to remove it first."); e.target.setAttribute("aria-pressed", f.moods.includes(m)); save(); }
      if (e.target.id === "no-photo") { f.photo = ""; document.getElementById("photo").value = ""; drawPic(); save(); }
      if (e.target.id === "claim") {
        const t = twin(), near = (v) => v == null ? "" : v >= 4 ? "high" : v === 3 ? "some" : "low";
        r.claimOf = t.id; Object.assign(f, { name: t.name, area: t.area, x: t.x, y: t.y, open: t.open, close: t.close, minSpend: t.minSpend || "", moods: [...t.moods], best: t.best, scene: t.scene });
        for (const [k] of FACTS) f[k] = near(t.facts[k]);
        r.menu = t.menu.map((i) => ({ ...i })); save(); details(main); toast("Listing details filled in");
      }
    });
    document.getElementById("pin-map").addEventListener("click", (e) => {
      e.preventDefault(); const svg = e.currentTarget.querySelector("svg"), b = svg.getBoundingClientRect();
      f.x = Math.round((e.clientX - b.left) / b.width * 740) / 100; f.y = Math.round((e.clientY - b.top) / b.height * 500) / 100; drawPin(); save();
    });
    document.getElementById("photo").addEventListener("change", async (e) => { const file = e.target.files[0]; if (!file) return; try { f.photo = await shrink(file); drawPic(); save(); } catch { toast("That file could not be read as a photo. Try a JPG or PNG."); } });
    form.addEventListener("submit", (e) => { e.preventDefault(); const p = detailProblems(f); if (p.length) return showProblems(p); location.hash = "#/join/menu"; });
    drawPic(); drawPin(); drawTwin();
  }

  const detailProblems = (f) => [[!f.name.trim(), "Add the cafe's name"], [!f.address.trim(), "Add the street address"], [!f.open || !f.close, "Add opening and closing times"], [!f.contact.trim(), "Add your name and role"], [!/\d{6,}/.test(f.phone.replace(/\D/g, "")), "Add a phone number with at least six digits"], [!f.moods.length, "Choose at least one mood word"], [!f.best.trim(), "Say when the cafe is at its best"]].filter((x) => x[0]).map((x) => x[1]);
  const filled = (r) => r.menu.filter((i) => i.name.trim());
  const menuProblems = (r) => { const items = filled(r); return [[!items.length && !r.menuFile, "Add at least one menu item, or upload your menu"], [items.some((i) => !(Number(i.price) > 0)), "Give every menu item a price"]].filter((x) => x[0]).map((x) => x[1]); };
  const showProblems = (p) => { const e = document.getElementById("errors"); e.innerHTML = `<div class="notice bad"><p>Before you continue:</p><ul>${p.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`; e.scrollIntoView({ block: "center" }); };

  /* The same editor is used while registering and later from the dashboard. */
  function menuEditor(box, r, changed) {
    const draw = () => redraw(box, `<ul class="items">${r.menu.map((i, n) => `<li><label>Item <input id="i${n}" data-n="${n}" name="name" maxlength="50" value="${esc(i.name)}"></label>
        <label>Category <select data-n="${n}" id="c${n}" name="category">${options(CATEGORIES.map((c) => [c, c]), i.category)}</select></label>
        <label>Price (${D.SETTINGS.currency}) <input type="number" min="1" data-n="${n}" id="p${n}" name="price" value="${esc(i.price)}"></label>
        <label>Allergens <input data-n="${n}" id="g${n}" name="allergens" maxlength="60" placeholder="nuts, milk" value="${esc(i.allergens)}"></label>
        <span class="checks"><label><input type="checkbox" data-n="${n}" name="vegetarian"${i.vegetarian ? " checked" : ""}> Vegetarian</label><label><input type="checkbox" data-n="${n}" name="vegan"${i.vegan ? " checked" : ""}> Vegan</label><label><input type="checkbox" data-n="${n}" name="available"${i.available ? " checked" : ""}> Available</label></span>
        <button type="button" class="quiet" data-drop="${n}" aria-label="Remove ${esc(i.name || "this item")}">Remove</button></li>`).join("")}</ul><button type="button" class="button second" id="add-item">Add an item</button>`);
    box.oninput = (e) => { const t = e.target, i = r.menu[t.dataset.n]; if (!i) return; i[t.name] = t.type === "checkbox" ? t.checked : t.value; if (t.name === "vegan" && t.checked) { i.vegetarian = true; box.querySelector(`[data-n="${t.dataset.n}"][name=vegetarian]`).checked = true; } changed(); };
    box.onclick = (e) => { if (e.target.id === "add-item") { r.menu.push(newItem()); draw(); document.getElementById(`i${r.menu.length - 1}`).focus(); changed(); } else if (e.target.dataset.drop) { r.menu.splice(Number(e.target.dataset.drop), 1); if (!r.menu.length) r.menu.push(newItem()); draw(); changed(); } };
    draw();
  }

  function menu(main) {
    const r = reg();
    main.innerHTML = `<h1>Your menu</h1>${steps("menu")}<form id="menu" class="form" novalidate><div id="errors" role="alert"></div>
      <p>Visitors see these prices, and the budget slider uses them. A few popular items in each category are enough to start.</p>
      <div id="editor"></div><fieldset><legend>Or upload the menu</legend>${field("Photo or PDF", `<input type="file" id="menu-file" accept="image/*,application/pdf">`, "The team types it up, and you approve it before visitors see it")}<p id="menu-file-name" class="note">${r.menuFile ? `Chosen: ${esc(r.menuFile)}` : ""}</p></fieldset>
      <p><button class="button">Save and preview</button></p></form>`;
    menuEditor(document.getElementById("editor"), r, save);
    document.getElementById("menu-file").addEventListener("change", (e) => { r.menuFile = e.target.files[0]?.name || ""; document.getElementById("menu-file-name").textContent = r.menuFile ? `Chosen: ${r.menuFile}. This preview version saves only the file's name.` : ""; save(); });
    document.getElementById("menu").addEventListener("submit", (e) => { e.preventDefault(); const p = menuProblems(r); if (p.length) return showProblems(p); location.hash = "#/join/preview"; });
  }

  function preview(main) {
    const r = reg(), f = r.details, problems = [...detailProblems(f), ...menuProblems(r)], items = filled(r);
    main.innerHTML = `<h1>Preview and submit</h1>${steps("preview")}<div id="errors" role="alert">${problems.length ? `<div class="notice bad"><p>Still missing:</p><ul>${problems.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}</div>
      <div class="cafe-head"><div class="cafe-pic">${U.picture({ scene: f.scene, colors: S.SCHEMES[f.scheme].colors, photo: f.photo }, "Your postcard picture")}</div><div><h2 class="as-title">${esc(f.name || "Your cafe")}</h2><p class="lead">${esc(f.best)}</p><p class="moods">${f.moods.map((m) => `<span>${esc(m)}</span>`).join("")}</p>
        <dl class="plain"><div><dt>Where</dt><dd>${esc(f.address)}, ${esc(D.AREAS[f.area].name)}</dd></div><div><dt>Hours</dt><dd>${f.open && f.close ? esc(U.hours(f)) : ""}</dd></div><div><dt>Phone</dt><dd>${esc(f.phone)}</dd></div></dl></div></div>
      <h2>Menu</h2>${items.length ? `<ul class="menu">${items.map((i) => `<li><span>${esc(i.name)}</span><span>${money(i.price || 0)}</span></li>`).join("")}</ul>` : ""}${r.menuFile ? `<p>Uploaded: ${esc(r.menuFile)}</p>` : ""}
      <p><button class="button" id="submit"${problems.length ? " disabled" : ""}>Submit for review</button> <a class="button second" href="#/join/details">Edit details</a></p>`;
    document.getElementById("submit").addEventListener("click", () => { r.menu = items.length ? items : [newItem()]; r.status = "in review"; r.menuUpdated = C.isoDay(new Date()); r.note = ""; save(); toast("Submitted for review"); location.hash = "#/dashboard"; });
  }

  const STATUS = {
    draft: ["Draft", "Finish your registration and submit it for review."],
    "in review": ["In review", "The team checks that you represent the cafe and that the details are right."],
    "changes needed": ["Changes needed", "Fix the points below, then submit again. Everything you entered is still here."],
    live: ["Live", "Visitors can find your cafe."],
  };

  function dashboard(main) {
    const r = S.state.registration;
    if (!r) { main.innerHTML = `<h1>Cafe owner dashboard</h1><p class="lead">You haven't registered a cafe in this browser yet.</p><a class="button" href="#/join">Register your cafe</a>`; return; }
    const [label, text] = STATUS[r.status], live = r.status === "live", id = r.claimOf || "my-cafe", reach = S.state.reach;
    main.innerHTML = `<h1>${esc(r.details.name || "Your cafe")}</h1><div class="status ${r.status.replace(" ", "-")}"><h2>${label}</h2><p>${text}</p>${r.note ? `<p><strong>${esc(r.note)}</strong></p>` : ""}
        <p>${r.status === "in review" ? "" : `<a class="button${live ? " second" : ""}" href="#/join/details">${live ? "Edit cafe details" : "Continue"}</a> `}${live ? `<a class="button second" href="#/cafe/${esc(id)}">See your page</a>` : ""}</p>
        ${r.status === "in review" ? `<div class="notice"><p>There is no review team in this preview version, so you can make the team's decision here to see what happens next.</p><p><button class="button" id="approve">Approve the cafe</button> <button class="button second" id="reject">Ask for changes</button></p></div>` : ""}</div>
      ${live ? `<section><h2>Reach</h2><p class="note">Counted in this browser only.</p><dl class="reach"><div><dt>Times shown in search</dt><dd>${reach.shown}</dd></div><div><dt>Cafe page opened</dt><dd>${reach.opened}</dd></div><div><dt>Events and offers shown</dt><dd>${reach.posts}</dd></div></dl></section>
      <section><h2>Events and offers</h2><div id="mine"></div><details id="new-post"><summary>Post an event or offer</summary>${postForm()}</details></section>
      <section><details id="edit-menu"><summary>Update the menu</summary><div id="editor"></div><p><button class="button" id="save-menu">Save menu</button></p></details></section>` : ""}
      <p><button class="quiet" id="delete" type="button">Delete my cafe from this browser</button></p><div id="confirm" aria-live="polite"></div>`;
    const on = (i, fn) => document.getElementById(i)?.addEventListener("click", fn);
    on("approve", () => { r.status = "live"; r.published = structuredClone({ details: r.details, menu: filled(r), claimOf: r.claimOf, menuUpdated: r.menuUpdated }); save(); dashboard(main); toast("Your cafe is live"); });
    on("reject", () => { r.status = "changes needed"; r.note = "The opening hours don't match the sign on your door. Check them and submit again."; save(); dashboard(main); });
    on("delete", () => { document.getElementById("confirm").innerHTML = `<div class="notice bad"><p>This removes the cafe, its menu and its posts. It can't be undone.</p><button class="button" id="really">Delete everything</button> <button class="quiet" id="keep">Keep it</button></div>`; on("really", () => { S.reset(); dashboard(main); toast("Cafe deleted"); }); on("keep", () => { document.getElementById("confirm").innerHTML = ""; }); });
    if (!live) return;

    const editing = { menu: structuredClone(r.menu) };
    menuEditor(document.getElementById("editor"), editing, () => {});
    on("save-menu", () => { const p = menuProblems({ menu: editing.menu, menuFile: r.menuFile }); if (p.length) return toast(p[0]); r.menu = filled(editing).length ? filled(editing) : [newItem()]; r.menuUpdated = C.isoDay(new Date()); r.published.menu = structuredClone(filled(r)); r.published.menuUpdated = r.menuUpdated; save(); toast("Menu saved"); });

    const drawPosts = () => { const own = S.state.posts.filter((p) => p.cafe === id); document.getElementById("mine").innerHTML = own.length ? `<ul class="own">${own.map((p) => `<li><div><strong>${esc(p.title)}</strong>${p.cancelled ? " (cancelled)" : ""}<br><span>${p.date ? esc(new Date(p.date + "T00:00").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })) : `Every ${esc(U.list(p.days.map((d) => DAY_NAMES[d])))}`}, ${clock(p.start)} to ${clock(p.end)}</span></div><span>${p.type === "event" && !p.cancelled ? `<button type="button" class="quiet" data-cancel="${p.id}">Cancel event</button>` : ""}<button type="button" class="quiet" data-del="${p.id}">Delete</button></span></li>`).join("")}</ul>` : "<p>You haven't posted anything yet.</p>"; };
    document.getElementById("mine").addEventListener("click", (e) => { const { cancel, del } = e.target.dataset; if (cancel) S.state.posts.find((p) => p.id === cancel).cancelled = true; else if (del) S.state.posts = S.state.posts.filter((p) => p.id !== del); else return; save(); drawPosts(); toast(cancel ? "Event cancelled" : "Post deleted"); });
    wirePostForm(id, drawPosts); drawPosts();
  }

  const postForm = () => `<form id="post" class="form" novalidate><div id="post-errors" role="alert"></div>
      ${U.segments("type", [["event", "Event"], ["offer", "Offer"]], "event", "What is it?")}
      <div class="grid">${field("Title", `<input name="title" maxlength="50">`)}${field("Description", `<input name="text" maxlength="140">`)}
      ${field("Starts", `<input type="time" name="start" value="18:00">`)}${field("Ends", `<input type="time" name="end" value="20:00">`)}</div>
      ${U.segments("repeat", [["once", "One day"], ["weekly", "Every week"]], "once", "How often?")}
      <div data-for="once" class="grid">${field("Date", `<input type="date" name="date" min="${C.isoDay(new Date())}">`)}</div>
      <fieldset data-for="weekly" class="days" hidden><legend>Days</legend>${DAYS.map((d, i) => `<label class="check"><input type="checkbox" name="day" value="${i}"> ${d}</label>`).join("")}</fieldset>
      <div data-for="event" class="grid">${field(`Entry price (${D.SETTINGS.currency})`, `<input type="number" name="price" min="0" placeholder="0">`, "Leave empty if entry is free")}${field("How to join", `<input name="join" maxlength="80" placeholder="Walk in.">`)}<label class="check"><input type="checkbox" name="loud"> It will be loud</label></div>
      <div data-for="offer" class="grid" hidden>${field("Conditions", `<input name="conditions" maxlength="80" placeholder="Dine-in only.">`)}${field("Last day", `<input type="date" name="until" min="${C.isoDay(new Date())}">`)}</div>
      <button class="button">Post it</button></form>`;

  function wirePostForm(cafe, done) {
    const form = document.getElementById("post");
    const swap = () => { const v = new FormData(form); form.querySelectorAll("[data-for]").forEach((x) => { x.hidden = ![v.get("type"), v.get("repeat")].includes(x.dataset.for); }); };
    form.addEventListener("input", swap);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const v = new FormData(form), g = (k) => String(v.get(k) || "").trim(), offer = g("type") === "offer", weekly = g("repeat") === "weekly", today = C.isoDay(new Date());
      const problems = [[!g("title"), "Add a title"], [!g("text"), "Add a description"], [!g("start") || !g("end") || g("end") <= g("start"), "The end time must be after the start time"], [!weekly && (!g("date") || g("date") < today), "Choose a date from today onwards"], [weekly && !v.getAll("day").length, "Choose at least one day"], [offer && !g("conditions"), "Say who can use the offer, or write \"For everyone.\""], [offer && weekly && (!g("until") || g("until") < today), "Choose the offer's last day"]].filter((x) => x[0]).map((x) => x[1]);
      const box = document.getElementById("post-errors");
      box.innerHTML = problems.length ? `<div class="notice bad"><ul>${problems.map((p) => `<li>${esc(p)}</li>`).join("")}</ul></div>` : "";
      if (problems.length) return box.scrollIntoView({ block: "center" });
      const post = { id: "own-" + Date.now(), cafe, type: g("type"), title: g("title"), text: g("text"), start: g("start"), end: g("end"), ...(weekly ? { days: v.getAll("day").map(Number) } : { date: g("date") }), ...(offer ? { conditions: g("conditions"), until: weekly ? g("until") : g("date") } : { price: Number(g("price")) || 0, join: g("join"), loud: v.has("loud") }) };
      S.state.posts.push(post); save(); form.reset(); swap(); document.getElementById("new-post").open = false; done(); toast(offer ? "Offer posted" : "Event posted");
    });
  }

  Pages.join = join;
  Pages.dashboard = dashboard;
})(this);
