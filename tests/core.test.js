const test = require("node:test");
const assert = require("node:assert/strict");
const { AREAS, CAFES, POSTS } = require("../js/data.js");
const C = require("../js/core.js");

const now = new Date(2026, 11, 30, 11, 15); // a Wednesday
const base = { origin: AREAS.college, budget: 800, now };

test("deep work and a date rank cafes differently", () => {
  const top = (purpose) => C.search(CAFES, { ...base, purpose }).results.slice(0, 5).map((r) => r.cafe.id);
  assert.notDeepEqual(top("work"), top("date"));
});

test("no result costs more than the budget, and the hidden count is right", () => {
  for (const budget of [50, 150, 300, 500]) {
    const r = C.search(CAFES, { ...base, purpose: "date", budget });
    assert.ok(r.results.every((x) => x.cost.total <= budget));
    assert.equal(r.results.length + r.hidden, CAFES.length);
  }
});

test("the lowest budget offered does give a result", () => {
  const none = C.search(CAFES, { ...base, purpose: "work", budget: 50 });
  assert.equal(none.results.length, 0);
  assert.ok(C.search(CAFES, { ...base, purpose: "work", budget: none.lowest }).results.length > 0);
});

test("minimum spend is used when it is higher than the order", () => {
  const cafe = { minSpend: 500, menu: [{ category: "Drinks", price: 100, available: true }] };
  assert.equal(C.visitCost(cafe, "quick").total, 500);
  assert.equal(C.visitCost({ minSpend: 0, menu: [] }, "quick"), null);
});

test("an unknown fact never raises a score", () => {
  const facts = { quiet: 5, wifi: null, plugs: 5, stay: 5 };
  const unknown = C.scoreCafe({ facts }, "work");
  assert.ok(unknown.score < C.scoreCafe({ facts: { ...facts, wifi: 1 } }, "work").score);
  assert.deepEqual(unknown.unknown, ["Wi-Fi"]);
});

test("group results put the shortest longest trip first", () => {
  const people = [{ from: AREAS.lake, mode: "transit" }, { from: AREAS.hill, mode: "drive" }, { from: AREAS.station, mode: "walk" }];
  const { results } = C.meet(CAFES, people, { ...base, purpose: "friends" });
  for (let i = 1; i < results.length; i++) assert.ok(results[i - 1].longest <= results[i].longest);
});

test("finished and expired posts are not shown", () => {
  const post = { days: [3], start: "09:00", end: "11:00" };
  assert.equal(C.occurrences(post, now).length, 0);
  assert.equal(C.occurrences({ ...post, end: "12:00" }, now)[0].on, true);
  assert.equal(C.occurrences({ days: [5], start: "09:00", end: "11:00", until: "2026-12-31" }, now).length, 0);
});

test("weekend and type filters hold", () => {
  const posts = C.datePosts(POSTS, now);
  const list = C.whatsOn(posts, CAFES, { origin: AREAS.market, when: "weekend", type: "offer", now });
  assert.ok(list.length && list.every((o) => o.post.type === "offer" && [0, 6].includes(o.start.getDay())));
});

test("opening hours can run past midnight", () => {
  const late = { open: "18:00", close: "02:00" };
  assert.equal(C.isOpen(late, new Date(2026, 0, 1, 1, 0)), true);
  assert.equal(C.isOpen(late, new Date(2026, 0, 1, 12, 0)), false);
});

test("duplicate names are caught", () => {
  assert.ok(C.sameName("the loud kettle", "The Loud  Kettle!"));
  assert.ok(!C.sameName("Slow Tuesday", "Slow Monday"));
});

test("text search covers menus, moods and areas", () => {
  const find = (t) => CAFES.filter((c) => C.matchesText(c, t, AREAS[c.area].name)).map((c) => c.id);
  assert.deepEqual(find("kulfi"), ["loud-kettle"]);
  assert.ok(find("quiet lakeside").includes("north-window"));
  assert.equal(find("zzz").length, 0);
});

test("reach compares this period with the one before", () => {
  const days = { "2026-12-30": { shown: 3, opened: 1 }, "2026-12-23": { shown: 5 } };
  const s = C.reachSeries(days, now, 7);
  assert.equal(s.current.at(-1).value, 4);
  assert.equal(s.previous.at(-1).value, 5);
  assert.equal(C.reachTotal(days, now, 7, "shown"), 3);
  assert.equal(C.reachTotal(days, now, 7, "shown", 7), 5);
});

test("the no-egg filter leaves out egg and anything uncertain", () => {
  const dish = (o) => ({ menu: [{ name: "x", category: "Desserts", available: true, ...o }] });
  assert.ok(C.suitsDiet(dish({ vegetarian: true, egg: false }), "eggless"));
  assert.ok(C.suitsDiet(dish({ vegetarian: true, vegan: true }), "eggless"));
  assert.ok(!C.suitsDiet(dish({ vegetarian: true, egg: true }), "eggless"));
  assert.ok(!C.suitsDiet(dish({ vegetarian: true }), "eggless")); // saved before egg was asked about
  assert.ok(C.suitsDiet(dish({ vegetarian: true, egg: true }), "vegetarian"));
  const waffles = CAFES.flatMap((c) => C.dishesFor(c, "eggless")).filter((n) => /waffle/i.test(n));
  assert.deepEqual(waffles, ["Eggless waffle"]);
});

test("a cafe's rating is the average of its own reviews", () => {
  const reviews = [{ cafe: "a", stars: 5 }, { cafe: "a", stars: 2 }, { cafe: "b", stars: 1 }];
  assert.deepEqual(C.ratingOf(reviews, "a"), { count: 2, average: 3.5 });
  assert.deepEqual(C.ratingOf(reviews, "c"), { count: 0, average: null });
});

test("the mood filter keeps only cafes with that mood", () => {
  const quiet = C.search(CAFES, { ...base, purpose: "work", mood: "quiet" }).results;
  assert.ok(quiet.length > 0 && quiet.length < CAFES.length);
  assert.ok(quiet.every((r) => r.cafe.moods.includes("quiet")));
});
