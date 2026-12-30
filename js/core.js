/* The rules behind search, budget, group travel and events. No page code here, so it can be tested. */
(function (root) {
  const PURPOSES = {
    work: { name: "Deep work", phrase: "get deep work done", weights: { quiet: 4, wifi: 4, plugs: 3, stay: 3 }, order: { Drinks: 2, Snacks: 1 } },
    study: { name: "Group study", phrase: "study with a group", weights: { seating: 4, wifi: 3, plugs: 3, stay: 3 }, order: { Drinks: 1, Snacks: 1 } },
    date: { name: "Date", phrase: "go on a date", weights: { mood: 6, quiet: 3, seating: 1 }, order: { Drinks: 1, Desserts: 1 } },
    call: { name: "Client call", phrase: "take a client call", weights: { quiet: 6, wifi: 5, plugs: 1 }, order: { Drinks: 1 } },
    friends: { name: "Catching up", phrase: "catch up with friends", weights: { seating: 4, food: 4, mood: 2 }, order: { Drinks: 1, Snacks: 1 } },
    quick: { name: "Quick coffee", phrase: "grab a quick coffee", weights: { speed: 6 }, order: { Drinks: 1 } },
  };
  const FACTS = {
    quiet: { name: "Noise", good: "Usually quiet", levels: ["Loud", "Often loud", "Some noise", "Mostly quiet", "Very quiet"] },
    wifi: { name: "Wi-Fi", good: "Fast Wi-Fi", levels: ["None", "Weak", "Fine for browsing", "Fast", "Very fast"] },
    plugs: { name: "Plugs", good: "Plugs at most tables", levels: ["None", "A few", "Some tables", "Most tables", "Every table"] },
    stay: { name: "Long stays", good: "Long stays welcome", levels: ["Not suited", "Short visits", "Fine off-peak", "Welcome", "Stay all day"] },
    seating: { name: "Group seating", good: "Room for a group", levels: ["Tiny", "Pairs only", "Up to four", "Big tables", "Plenty of big tables"] },
    mood: { name: "Setting", good: "A lovely setting", levels: ["Plain", "Simple", "Pleasant", "Charming", "Worth the trip"] },
    food: { name: "Food", good: "A proper food menu", levels: ["Drinks only", "Light bites", "Some choice", "Good choice", "Full menu"] },
    speed: { name: "Service", good: "Quick service", levels: ["Slow", "Unhurried", "Average", "Quick", "Very quick"] },
  };
  const TRAVEL = {
    walk: { name: "Walking", perKm: 12.5, extra: 0 },
    drive: { name: "Driving", perKm: 3, extra: 4 },
    transit: { name: "Public transport", perKm: 4.5, extra: 7 },
  };

  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) * 1.25; // streets are longer than a straight line
  const travelMinutes = (from, to, mode) => Math.max(1, Math.round(distance(from, to) * TRAVEL[mode].perKm + TRAVEL[mode].extra));

  const median = (n) => { const s = [...n].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

  // A typical order for the purpose, or the minimum spend if that is higher. A course the
  // cafe does not serve is left out. null = no usable prices at all.
  function visitCost(cafe, purpose) {
    const items = (cafe.menu || []).filter((i) => i.available && i.price > 0);
    const parts = [];
    for (const [category, count] of Object.entries(PURPOSES[purpose].order)) {
      const prices = items.filter((i) => i.category === category).map((i) => i.price);
      if (!prices.length) continue;
      parts.push({ category, count, each: Math.round(median(prices)) });
    }
    if (!parts.length) return null;
    const order = parts.reduce((t, p) => t + p.count * p.each, 0);
    return { total: Math.max(order, cafe.minSpend || 0), order, parts, usesMinimum: (cafe.minSpend || 0) > order };
  }

  // Unknown facts add nothing to the score, so they never help a cafe.
  function scoreCafe(cafe, purpose) {
    const weights = Object.entries(PURPOSES[purpose].weights);
    const total = weights.reduce((t, [, w]) => t + w * 5, 0);
    const score = weights.reduce((t, [f, w]) => t + w * (cafe.facts[f] || 0), 0) / total;
    const reasons = weights.filter(([f]) => cafe.facts[f] >= 4)
      .sort((a, b) => b[1] * cafe.facts[b[0]] - a[1] * cafe.facts[a[0]]).slice(0, 3).map(([f]) => FACTS[f].good);
    const unknown = weights.filter(([f]) => cafe.facts[f] == null).map(([f]) => FACTS[f].name);
    return { score, reasons, unknown };
  }

  const minutesOf = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
  function isOpen(cafe, now) {
    const t = now.getHours() * 60 + now.getMinutes(), a = minutesOf(cafe.open), b = minutesOf(cafe.close);
    return a <= b ? t >= a && t <= b : t >= a || t <= b;
  }
  // Egg counts as unknown unless the cafe says so, and unknown never passes the "no egg" filter.
  const DIETS = { "": "Not vegetarian", egg: "Vegetarian, has egg", veg: "Vegetarian, no egg", vegan: "Vegan", unsure: "Vegetarian, ask about egg" };
  const dietOf = (i) => i.vegan ? "vegan" : !i.vegetarian ? "" : i.egg === true ? "egg" : i.egg === false ? "veg" : "unsure";
  const fitsDiet = (i, diet) => diet === "vegan" ? !!i.vegan : diet === "eggless" ? ["veg", "vegan"].includes(dietOf(i)) : !!(i.vegetarian || i.vegan);
  const suitsDiet = (cafe, diet) => !diet || (cafe.menu || []).some((i) => i.available && i.category !== "Drinks" && fitsDiet(i, diet));
  const dishesFor = (cafe, diet) => cafe.menu.filter((i) => i.available && i.category !== "Drinks" && fitsDiet(i, diet)).map((i) => i.name);

  // Looks in the name, area, mood words and menu, so "kulfi" or "quiet" both work.
  function matchesText(cafe, text, areaName = "") {
    const hay = [cafe.name, areaName, ...(cafe.moods || []), ...(cafe.menu || []).filter((i) => i.available).map((i) => i.name)].join(" ").toLowerCase();
    return text.toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w));
  }

  function search(cafes, { purpose, origin, budget, mood = "", diet = "", openNow = false, within = 0, now = new Date() }) {
    const matching = cafes.map((cafe) => ({ cafe, cost: visitCost(cafe, purpose), km: distance(origin, cafe), ...scoreCafe(cafe, purpose) }))
      .filter((r) => (!within || r.km <= within) && (!mood || r.cafe.moods.includes(mood)) && (!openNow || isOpen(r.cafe, now)) && suitsDiet(r.cafe, diet));
    const results = matching.filter((r) => !r.cost || r.cost.total <= budget)
      .sort((a, b) => (b.score - b.km * 0.02) - (a.score - a.km * 0.02));
    const over = matching.filter((r) => r.cost && r.cost.total > budget);
    return { results, hidden: over.length, lowest: over.length ? Math.min(...over.map((r) => r.cost.total)) : null };
  }

  // Fair = the longest trip is as short as possible, then the trips are as even as possible.
  function meet(cafes, people, opts) {
    const mid = { x: people.reduce((t, p) => t + p.from.x, 0) / people.length, y: people.reduce((t, p) => t + p.from.y, 0) / people.length };
    const found = search(cafes, { ...opts, origin: mid });
    const results = found.results.sort((a, b) => a.km - b.km).slice(0, 15).map((r) => {
      const trips = people.map((p) => travelMinutes(p.from, r.cafe, p.mode));
      return { ...r, trips, longest: Math.max(...trips), gap: Math.max(...trips) - Math.min(...trips) };
    }).sort((a, b) => a.longest - b.longest || a.gap - b.gap || b.score - a.score);
    return { ...found, results };
  }

  const isoDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

  // Every showing of a post in the next seven days that has not finished yet.
  function occurrences(post, now, span = 7) {
    const out = [];
    for (let i = 0; i < span; i++) {
      const day = addDays(now, i), key = isoDay(day);
      if (post.until && key > post.until) break;
      if (!(post.date ? post.date === key : (post.days || []).includes(day.getDay()))) continue;
      const at = (t) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), ...t.split(":").map(Number));
      const start = at(post.start), end = at(post.end);
      if (end <= now) continue;
      out.push({ post, start, end, inDays: i, on: start <= now });
    }
    return out;
  }

  function whatsOn(posts, cafes, { origin, type = "", when = "week", within = 0, now = new Date() }) {
    const byId = new Map(cafes.map((c) => [c.id, c]));
    return posts.flatMap((post) => {
      const cafe = byId.get(post.cafe);
      if (!cafe || (type && post.type !== type)) return [];
      const km = distance(origin, cafe);
      if (within && km > within) return [];
      const next = occurrences(post, now).find((o) => when === "today" ? o.inDays === 0 : when === "weekend" ? [0, 6].includes(o.start.getDay()) : true);
      return next ? [{ ...next, cafe, km }] : [];
    }).sort((a, b) => a.inDays - b.inDays || (b.on - a.on) || a.start - b.start || a.km - b.km);
  }

  // Turns sample dates such as "in 2 days" into real ones.
  const datePosts = (posts, now) => posts.map((p) => ({
    ...p,
    date: p.inDays != null ? isoDay(addDays(now, p.inDays)) : p.date,
    until: p.untilInDays != null ? isoDay(addDays(now, p.untilInDays)) : p.until,
  }));

  // Daily totals for the last n days, next to the n days before them.
  function reachSeries(days, now, n) {
    const sum = (d) => { const r = days[isoDay(d)] || {}; return (r.shown || 0) + (r.opened || 0) + (r.posts || 0) + (r.cards || 0); };
    const row = (back) => Array.from({ length: n }, (_, i) => { const date = addDays(now, i - n + 1 - back); return { date, value: sum(date) }; });
    return { current: row(0), previous: row(n) };
  }
  const reachTotal = (days, now, n, what, back = 0) => Array.from({ length: n }, (_, i) => (days[isoDay(addDays(now, -i - back))] || {})[what] || 0).reduce((a, b) => a + b, 0);

  function ratingOf(reviews, cafe) {
    const own = reviews.filter((r) => r.cafe === cafe);
    return { count: own.length, average: own.length ? own.reduce((t, r) => t + r.stars, 0) / own.length : null };
  }

  const sameName = (a, b) => { const k = (s) => s.toLowerCase().replace(/^the /, "").replace(/[^\p{L}\p{N}]/gu, ""); return k(a) !== "" && k(a) === k(b); };

  const api = { PURPOSES, FACTS, TRAVEL, distance, travelMinutes, visitCost, scoreCafe, isOpen, suitsDiet, DIETS, dietOf, dishesFor, ratingOf, matchesText, reachSeries, reachTotal, search, meet, isoDay, addDays, occurrences, whatsOn, datePosts, sameName };
  if (typeof module !== "undefined") module.exports = api; else root.CafeCore = api;
})(this);
