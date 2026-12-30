/* Everything saved by this version stays in this browser. A server would replace this file. */
(function (root) {
  const D = root.CafeData, C = root.CafeCore, KEY = "cafe-finder-v1";
  const blank = () => ({ registration: null, posts: [], reach: { shown: 0, opened: 0, posts: 0 } });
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
      menu, updated: 0, updatedOn: reg.menuUpdated, mine: true,
    };
  }
  const SCHEMES = {
    marigold: { name: "Marigold", colors: ["#F5D06A", "#2F5D3A", "#C9472F", "#FFF6DC"] },
    plum: { name: "Plum", colors: ["#F0B7A4", "#5B1A4A", "#F5A800", "#FFF4DF"] },
    lake: { name: "Lake", colors: ["#DCE3E6", "#24476B", "#E0452B", "#9CC9DE"] },
    leaf: { name: "Leaf", colors: ["#9CC9DE", "#2F5D3A", "#F5A800", "#F8EFD8"] },
  };

  root.CafeStore = {
    SCHEMES, toCafe,
    get state() { return state; },
    save,
    reset() { state = blank(); save(); },
    cafes() {
      const reg = state.registration;
      if (!reg?.published) return D.CAFES; // the approved version stays up while edits are in review
      const mine = toCafe(reg.published);
      return [...D.CAFES.filter((c) => c.id !== mine.id), mine];
    },
    cafe(id) { return this.cafes().find((c) => c.id === id); },
    posts(now) { return [...C.datePosts(D.POSTS, now), ...state.posts]; },
    count(what) { if (state.registration?.published) { state.reach[what]++; save(); } },
  };
})(this);
