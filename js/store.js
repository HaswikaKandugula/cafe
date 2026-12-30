/* Everything saved by this version stays in this browser. A server would replace this file. */
(function (root) {
  const D = root.CafeData, C = root.CafeCore, KEY = "cafe-finder-v1";
  const blank = () => ({ registration: null, posts: [], days: {}, plans: {}, users: [], session: "", reviews: [] });
  let state;
  try { state = { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { state = blank(); }

  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; } };

  const factLevel = { "": null, low: 1, some: 3, high: 5 };
  // Turns the registration form into the same shape as the sample cafes.
  function toCafe(reg) {
    const f = reg.details, area = D.AREAS[f.area];
    const menu = reg.menu.map((i) => ({ ...i, price: Number(i.price) || 0, vegetarian: i.vegetarian || i.vegan }));
    const meals = menu.filter((i) => i.category === "Meals" || i.category === "Snacks").length;
    return {
      id: reg.claimOf || "my-cafe", name: f.name, area: f.area, address: f.address, x: f.x ?? area.x, y: f.y ?? area.y,
      open: f.open, close: f.close, minSpend: Number(f.minSpend) || 0, phone: f.phone,
      scene: f.scene, colors: SCHEMES[f.scheme].colors, photo: f.photo || "", moods: f.moods, best: f.best,
      facts: { quiet: factLevel[f.quiet], wifi: factLevel[f.wifi], plugs: factLevel[f.plugs], stay: factLevel[f.stay], seating: factLevel[f.seating],
        mood: f.moods.some((m) => ["romantic", "cosy", "leafy", "starlit"].includes(m)) ? 4 : null, food: menu.length ? Math.min(5, 1 + meals) : null, speed: f.moods.includes("quick") ? 4 : null },
      menu, rules: (f.rules || "").split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 5), updated: 0, updatedOn: reg.menuUpdated, mine: true,
    };
  }
  const SCHEMES = {
    marigold: { name: "Peach", colors: ["#fff3c6", "#80002a", "#d96076", "#fcffe3", "#b32b48"] },
    plum: { name: "Crimson", colors: ["#b32b48", "#80002a", "#fff3c6", "#fcffe3", "#d96076"] },
    lake: { name: "Rose", colors: ["#d96076", "#80002a", "#b32b48", "#fcffe3", "#fff3c6"] },
    leaf: { name: "Ivory", colors: ["#fcffe3", "#80002a", "#b32b48", "#fff3c6", "#d96076"] },
  };

  root.CafeStore = {
    SCHEMES, toCafe,
    get state() { return state; },
    save,
    reset() { // forgets the owner's cafe, and keeps profiles and other reviews
      const gone = (id) => id !== "my-cafe";
      const users = state.users.map((u) => ({ ...u, favourites: u.favourites.filter(gone), visits: Object.fromEntries(Object.entries(u.visits).filter(([id]) => gone(id))) }));
      state = { ...blank(), users, session: state.session, reviews: state.reviews.filter((r) => gone(r.cafe)) }; save();
    },
    cafes() {
      const reg = state.registration;
      if (!reg?.published) return D.CAFES; // the approved version stays up while edits are in review
      const mine = toCafe(reg.published);
      return [...D.CAFES.filter((c) => c.id !== mine.id), mine];
    },
    cafe(id) { return this.cafes().find((c) => c.id === id); },
    posts(now) { return [...C.datePosts(D.POSTS, now), ...state.posts]; },
    // Adds one to today's reach for the owner's cafe.
    count(what, plan) {
      if (!state.registration?.published) return;
      const key = C.isoDay(new Date()), day = state.days[key] || (state.days[key] = {});
      day[what] = (day[what] || 0) + 1;
      if (plan) state.plans[plan] = (state.plans[plan] || 0) + 1;
      save();
    },
  };
})(this);
