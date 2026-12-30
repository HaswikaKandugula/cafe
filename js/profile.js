/* Profiles, favourites, visits and reviews. Everything stays in this browser until there is a server. */
(function (root) {
  const D = root.CafeData, C = root.CafeCore, S = root.CafeStore, U = root.CafeUI, Pages = root.CafePages;
  const { esc, toast, picture, money, query, openText } = U, $ = (id) => document.getElementById(id);
  const HERE = "Profiles are saved only in this browser for now, so you can't log in from another device or reset a password.";
  const STAR = "M12 2.600l2.900 6 6.500.9-4.700 4.600 1.100 6.500L12 17.500l-5.800 3.100 1.100-6.500L2.600 9.500l6.500-.9z";
  const HEART = "M12 20.500C5 15.500 2.500 12 2.500 8.300A4.800 4.800 0 0 1 12 6.800a4.800 4.800 0 0 1 9.500 1.500c0 3.700-2.500 7.200-9.500 12.200z";
  const star = (on = true) => `<svg class="star${on ? " on" : ""}" viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR}"/></svg>`;
  const stars = (n) => `<span class="stars-row" role="img" aria-label="${n} out of 5 stars">${[1, 2, 3, 4, 5].map((i) => star(i <= n)).join("")}</span>`;
  const day = (iso) => new Date(iso + "T00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const times = (n) => n === 1 ? "once" : n === 2 ? "twice" : `${n} times`;
  const here = () => location.hash.replace(/^#\/?/, "");

  const user = () => S.state.users.find((u) => u.id === S.state.session) || null;
  const visits = (u, id) => u.visits[id] || [];
  const addVisit = (u, id, date) => { if (!visits(u, id).includes(date)) u.visits[id] = [...visits(u, id), date].sort(); };

  // The password itself is never stored, only a salted hash of it.
  async function hash(password, salt) {
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 210000 }, key, 256);
    return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  /* ---------- small pieces used on other pages ---------- */
  const rating = (id) => C.ratingOf(S.state.reviews, id);
  const ratingText = (id) => { const r = rating(id); return r.count ? `<span class="rating">${star()}<b>${r.average.toFixed(1)}</b> (${r.count} ${r.count === 1 ? "review" : "reviews"})</span>` : `<span class="rating none">No reviews yet</span>`; };
  const saved = (id) => !!user()?.favourites.includes(id);
  const heart = (c, long) => `<button type="button" class="heart${long ? " long" : ""}" id="fav-${esc(c.id)}" data-fav="${esc(c.id)}" aria-pressed="${saved(c.id)}" aria-label="${esc(c.name)} in my favourites"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${HEART}"/></svg>${long ? `<span>${saved(c.id) ? "In my favourites" : "Add to favourites"}</span>` : ""}</button>`;

  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("[data-fav]"); if (!b) return;
    const id = b.dataset.fav, u = user();
    if (!u) { location.hash = `#/login?next=${encodeURIComponent(here())}&save=${encodeURIComponent(id)}`; return; }
    const on = !u.favourites.includes(id);
    u.favourites = on ? [...u.favourites, id] : u.favourites.filter((x) => x !== id);
    S.save(); toast(on ? "Added to your favourites" : "Removed from your favourites");
    if (document.body.dataset.page === "favourites") return root.CafeApp.show(false);
    b.setAttribute("aria-pressed", on); if (b.lastElementChild.tagName === "SPAN") b.lastElementChild.textContent = on ? "In my favourites" : "Add to favourites";
  });

  function header() {
    const u = user(), a = $("account");
    a.href = u ? "#/profile" : "#/login"; a.dataset.nav = u ? "profile" : "login";
    a.innerHTML = u ? `<span class="face" aria-hidden="true">${esc([...u.name][0].toUpperCase())}</span><span class="who">${esc(u.name)}</span>` : "Log in";
    if (u) a.setAttribute("aria-label", `${u.name}, my profile`); else a.removeAttribute("aria-label");
  }

  /* ---------- log in and sign up ---------- */
  const account = (isNew) => (main, _, params) => {
    const next = params.get("next") || "", waiting = S.cafe(params.get("save")), also = params.size ? `?${params}` : "";
    main.innerHTML = `<div class="account"><div><h1>${isNew ? "Create your profile" : "Welcome back"}</h1><p class="lead">${waiting ? `${isNew ? "Create a profile" : "Log in"} to add ${esc(waiting.name)} to your favourites.` : "Keep your favourite cafes, count your visits and leave reviews."}</p></div>
      <form id="account-form" class="card-form" novalidate><div id="account-error" role="alert"></div>
        <label class="field"><span>Name</span><input name="name" maxlength="30" autocomplete="username" required>${isNew ? "<small>Shown next to your reviews</small>" : ""}</label>
        <label class="field"><span>Password</span><input name="password" type="password" maxlength="100" autocomplete="${isNew ? "new-password" : "current-password"}" required>${isNew ? "<small>At least 8 characters. Don't reuse one from another website.</small>" : ""}</label>
        <button class="button">${isNew ? "Create profile" : "Log in"}</button>
        <p>${isNew ? `Already have a profile? <a href="#/login${esc(also)}">Log in</a>` : `New here? <a href="#/signup${esc(also)}">Create a profile</a>`}</p><p class="note">${HERE}</p></form></div>`;
    $("account-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target, name = f.elements.name.value.trim(), password = f.elements.password.value, button = f.querySelector("button");
      const fail = (t) => { $("account-error").innerHTML = `<p class="notice bad">${esc(t)}</p>`; button.disabled = false; };
      const same = S.state.users.find((u) => u.name.toLowerCase() === name.toLowerCase());
      if (!name) return fail("Enter your name.");
      if (isNew && same) return fail("That name is taken in this browser. Choose another, or log in.");
      if (isNew && password.length < 8) return fail("Use a password with at least 8 characters.");
      if (!root.crypto?.subtle) return fail("This browser can't protect a password on this address. Open the site over https, or from the file on your computer.");
      button.disabled = true;
      let u = same;
      if (isNew) {
        const id = crypto.randomUUID(), salt = crypto.randomUUID();
        u = { id, name, salt, hash: await hash(password, salt), joined: C.isoDay(new Date()), favourites: [], visits: {} };
        S.state.users.push(u);
      } else if (!u || await hash(password, u.salt) !== u.hash) return fail("That name and password don't match a profile in this browser.");
      S.state.session = u.id;
      if (waiting && !u.favourites.includes(waiting.id)) u.favourites.push(waiting.id);
      if (!S.save()) { if (isNew) S.state.users.pop(); S.state.session = ""; return fail("This browser is blocking storage, so the profile can't be saved."); }
      header(); toast(waiting ? `${waiting.name} is in your favourites` : isNew ? "Profile created" : `Logged in as ${u.name}`);
      location.hash = `#/${next || "profile"}`;
    });
  };

  const askLogin = (main, title, text) => { main.innerHTML = `<h1>${title}</h1><p class="lead">${text}</p><p class="actions"><a class="button" href="#/login?next=${encodeURIComponent(here())}">Log in</a> <a class="button second" href="#/signup?next=${encodeURIComponent(here())}">Create a profile</a></p>`; };

  /* ---------- favourites ---------- */
  function favourites(main) {
    const u = user(), now = new Date(), today = C.isoDay(now);
    if (!u) return askLogin(main, "My favourites", "Log in to keep the cafes you go back to in one place.");
    const cafes = u.favourites.map((id) => S.cafe(id)).filter(Boolean).sort((a, b) => visits(u, b.id).length - visits(u, a.id).length || a.name.localeCompare(b.name));
    if (!cafes.length) { main.innerHTML = `<h1>My favourites</h1><p class="lead">Nothing here yet. Tap the heart on any cafe to keep it here.</p><p><a class="button" href="#/find">Find a cafe</a></p>`; return; }
    main.innerHTML = `<h1>My favourites</h1><p class="lead">The ones you visit most come first.</p><ul class="favs">${cafes.map((c) => {
      const n = visits(u, c.id).length, been = visits(u, c.id).includes(today), cost = C.visitCost(c, query.purpose), on = C.whatsOn(S.posts(now), [c], { origin: c, when: "today", now }).find((o) => !o.post.cancelled);
      return `<li><a class="thumb" href="#/cafe/${esc(c.id)}" tabindex="-1" aria-hidden="true">${picture(c)}</a><div class="fav-text"><div class="title-row"><h2><a href="#/cafe/${esc(c.id)}">${esc(c.name)}</a></h2>${heart(c)}</div>
        <p class="facts">${ratingText(c.id)}<span>${esc(D.AREAS[c.area].name)}</span>${cost ? `<span>about ${money(cost.total)}</span>` : ""}<span>${esc(openText(c, now))}</span></p>
        ${on ? `<p class="chips"><span class="chip ${on.post.type}">${on.on ? "On now" : "Today"}: ${esc(on.post.title)}</span></p>` : ""}
        <p class="go"><button type="button" class="button" id="went-${esc(c.id)}" data-went="${esc(c.id)}" aria-pressed="${been}">${been ? "Visited today" : "I went today"}</button><span>${n ? `Visited ${times(n)}` : "No visits counted yet"}</span></p></div></li>`;
    }).join("")}</ul>`;
    main.querySelector(".favs").addEventListener("click", (e) => {
      const id = e.target.dataset.went; if (!id) return;
      if (visits(u, id).includes(today)) u.visits[id] = visits(u, id).filter((d) => d !== today); else addVisit(u, id, today);
      S.save(); favourites(main); $(`went-${id}`)?.focus();
    });
  }

  /* ---------- profile ---------- */
  function profile(main) {
    const u = user();
    if (!u) return askLogin(main, "My profile", "Log in to see your visits and reviews.");
    const mine = S.state.reviews.filter((r) => r.user === u.id && S.cafe(r.cafe)).sort((a, b) => b.visited.localeCompare(a.visited));
    const been = Object.entries(u.visits).filter(([id, d]) => d.length && S.cafe(id)).sort((a, b) => b[1].length - a[1].length);
    main.innerHTML = `<div class="section-head"><h1>${esc(u.name)}</h1><button type="button" class="button second" id="logout">Log out</button></div>
      <p class="lead">Profile created ${day(u.joined)}. <a href="#/favourites">See my favourites (${u.favourites.filter((id) => S.cafe(id)).length})</a></p>
      <div class="cafe-body"><section class="cost dark"><h2>My visits</h2>${been.length ? `<ul class="rules">${been.map(([id, d]) => `<li><a href="#/cafe/${esc(id)}">${esc(S.cafe(id).name)}</a>, ${times(d.length)}</li>`).join("")}</ul>` : "<p>Visits you mark or review show up here.</p>"}</section>
      <section class="panel-dark dark"><h2>My reviews</h2>${mine.length ? `<ul class="rules">${mine.map((r) => `<li><a href="#/cafe/${esc(r.cafe)}">${esc(S.cafe(r.cafe).name)}</a> ${stars(r.stars)}${r.text ? `<br>${esc(r.text)}` : ""}</li>`).join("")}</ul>` : "<p>After a visit, open the cafe's page to leave a review.</p>"}</section></div>
      <p class="note">${HERE}</p><p><button type="button" class="quiet" id="remove-profile">Delete my profile</button></p><div id="sure" aria-live="polite"></div>`;
    const leave = (text) => { S.state.session = ""; S.save(); header(); location.hash = "#/"; toast(text); };
    $("logout").addEventListener("click", () => leave("Logged out"));
    $("remove-profile").addEventListener("click", () => {
      $("sure").innerHTML = `<div class="notice bad"><p>This removes your profile, favourites, visits and reviews. It can't be undone.</p><p class="actions"><button type="button" class="button" id="remove-yes">Delete my profile</button> <button type="button" class="quiet" id="remove-no">Keep it</button></p></div>`;
      $("remove-no").addEventListener("click", () => { $("sure").innerHTML = ""; });
      $("remove-yes").addEventListener("click", () => { S.state.users = S.state.users.filter((x) => x.id !== u.id); S.state.reviews = S.state.reviews.filter((r) => r.user !== u.id); leave("Profile deleted"); });
    });
  }

  /* ---------- reviews on a cafe page ---------- */
  function reviews(el, c, changed) {
    const u = user(), all = S.state.reviews.filter((r) => r.cafe === c.id).sort((a, b) => b.visited.localeCompare(a.visited)), own = u && all.find((r) => r.user === u.id), r = rating(c.id);
    const nameOf = (id) => S.state.users.find((x) => x.id === id)?.name || "A visitor";
    const count = [5, 4, 3, 2, 1].map((n) => [n, all.filter((x) => x.stars === n).length]);
    let editing = false;
    const draw = () => {
      const today = C.isoDay(new Date()), last = u && visits(u, c.id).at(-1);
      el.innerHTML = `<h2>Reviews</h2>${r.count ? `<div class="score"><p class="price">${r.average.toFixed(1)}</p><p>${stars(Math.round(r.average))}<br>${r.count} ${r.count === 1 ? "review" : "reviews"}</p><ul class="spread">${count.map(([n, k]) => `<li><span>${n} ${n === 1 ? "star" : "stars"}</span><span class="bar"><i style="width:${k / r.count * 100}%"></i></span><span>${k}</span></li>`).join("")}</ul></div>` : "<p>Nobody has reviewed this cafe yet.</p>"}
        ${all.length ? `<ul class="review-list">${all.filter((x) => !(editing && x === own)).map((x) => `<li><p class="by"><strong>${esc(nameOf(x.user))}</strong>${stars(x.stars)}<span>Visited ${day(x.visited)}</span></p>${x.text ? `<p>${esc(x.text)}</p>` : ""}${x === own ? `<p><button type="button" class="quiet" id="edit-review">Edit</button><button type="button" class="quiet" id="drop-review">Delete</button></p>` : ""}</li>`).join("")}</ul>` : ""}
        ${c.mine ? `<p class="note">You registered this cafe, so you can't review it.</p>` : !u ? `<p>Been here? Log in to leave an honest review.</p><p class="actions"><a class="button" href="#/login?next=${encodeURIComponent(here())}">Log in to review</a></p>` : own && !editing ? "" : `<form id="review-form" novalidate><h3>${own ? "Edit your review" : "Been here? Leave an honest review"}</h3><div id="review-error" role="alert"></div>
          <fieldset class="star-pick"><legend>Your rating</legend><div>${[1, 2, 3, 4, 5].map((n) => `<label><input type="radio" name="stars" value="${n}"${own?.stars === n ? " checked" : ""}>${star(false)}<span class="visually-hidden">${n} ${n === 1 ? "star" : "stars"}</span></label>`).join("")}</div></fieldset>
          <label class="field"><span>When did you visit?</span><input type="date" name="visited" max="${today}" value="${esc(own?.visited || last || "")}"></label>
          <label class="field"><span>What was it like? (optional)</span><textarea name="text" rows="4" maxlength="500" placeholder="Seats, noise, coffee, service">${esc(own?.text || "")}</textarea></label>
          <p class="actions"><button class="button">${own ? "Save review" : "Post review"}</button>${own ? `<button type="button" class="quiet" id="stop-edit">Cancel</button>` : ""}</p></form>`}`;
      $("edit-review")?.addEventListener("click", () => { editing = true; draw(); el.querySelector("[name=stars]:checked").focus(); });
      $("stop-edit")?.addEventListener("click", () => { editing = false; draw(); });
      $("drop-review")?.addEventListener("click", () => { S.state.reviews = S.state.reviews.filter((x) => x !== own); S.save(); toast("Review deleted"); changed(); });
      $("review-form")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const f = new FormData(e.target), n = Number(f.get("stars")), visited = f.get("visited");
        const problem = !n ? "Choose a rating from 1 to 5 stars." : !visited ? "Add the date you visited. Reviews are for cafes you have been to." : visited > today ? "The visit date can't be in the future." : "";
        if (problem) { $("review-error").innerHTML = `<p class="notice bad">${problem}</p>`; return; }
        const entry = { cafe: c.id, user: u.id, stars: n, visited, text: f.get("text").trim() };
        if (own) Object.assign(own, entry); else S.state.reviews.push(entry);
        addVisit(u, c.id, visited); S.save(); toast(own ? "Review saved" : "Review posted"); changed();
      });
    };
    draw();
  }

  root.CafeProfile = { user, heart, ratingText, reviews, header };
  Object.assign(Pages, { login: account(false), signup: account(true), profile, favourites });
  header();
})(this);
