/* Sample content. Every cafe, place and price here is made up.
   Replace this file with real cafes for your launch area. */
(function (root) {
  const SETTINGS = {
    siteName: "Cafe finder",
    currency: "₹",
    budget: { min: 50, max: 800, step: 10, start: 350 },
  };

  // Positions are kilometres across a 7 x 5 km sample town.
  const AREAS = {
    college: { name: "College Road", x: 5.3, y: 1.2 },
    market: { name: "Old Market", x: 3.3, y: 2.4 },
    lake: { name: "Lakeside", x: 1.5, y: 1.3 },
    station: { name: "Station", x: 1.9, y: 3.9 },
    gardens: { name: "Garden Street", x: 4.5, y: 3.8 },
    hill: { name: "Hill View", x: 6.2, y: 2.9 },
  };

  // Menu shorthand: [name, category, price, labels]. v = vegetarian without egg, ve = vegetarian with egg, vg = vegan.
  const menu = (rows) => rows.map(([name, category, price, labels = ""]) => ({
    name, category, price, available: true,
    vegetarian: !!labels, egg: labels === "ve" || name === "Egg roll", vegan: labels === "vg", allergens: "",
  }));

  // Facts run from 1 (poor) to 5 (great). null means nobody has checked yet.
  const CAFES = [
    { id: "slow-tuesday", name: "Slow Tuesday", area: "college", x: 5.05, y: 0.95, open: "08:00", close: "22:00", minSpend: 150,
      scene: "books", colors: ["#b32b48", "#80002a", "#fff3c6", "#fcffe3", "#d96076"], moods: ["quiet", "cosy", "bookish"], best: "Best before noon, when the reading tables are empty.",
      facts: { quiet: 5, plugs: 5, wifi: 4, stay: 5, seating: 3, mood: 4, food: 2, speed: 2 }, rules: ["Laptops are welcome all day", "Take calls outside", "Share the big table when it is busy"], updated: 6,
      menu: menu([["Filter coffee", "Drinks", 70, "v"], ["Pour-over", "Drinks", 160, "vg"], ["Masala chai", "Drinks", 50, "v"], ["Banana bread", "Snacks", 110, "ve"], ["Hummus toast", "Snacks", 150, "vg"], ["Lemon tart", "Desserts", 140, "ve"]]) },
    { id: "platform-9", name: "Platform Nine", area: "station", x: 2.15, y: 3.7, open: "06:00", close: "23:00", minSpend: 0,
      scene: "counter", colors: ["#d96076", "#80002a", "#b32b48", "#fcffe3", "#fff3c6"], moods: ["lively", "quick", "classic"], best: "Best when you have ten minutes and a train to catch.",
      facts: { quiet: 1, plugs: 2, wifi: 2, stay: 1, seating: 2, mood: 2, food: 4, speed: 5 }, rules: ["Order and pay at the counter", "No laptops before 10 am"], updated: 2,
      menu: menu([["Cutting chai", "Drinks", 20, "v"], ["Filter coffee", "Drinks", 35, "v"], ["Bun butter", "Snacks", 40, "v"], ["Poha", "Snacks", 50, "vg"], ["Egg roll", "Meals", 90], ["Veg thali", "Meals", 140, "v"]]) },
    { id: "marigold-court", name: "Marigold Court", area: "gardens", x: 4.75, y: 3.55, open: "09:00", close: "23:00", minSpend: 200,
      scene: "garden", colors: ["#fff3c6", "#80002a", "#d96076", "#fcffe3", "#b32b48"], moods: ["romantic", "sunny", "leafy"], best: "Best in the hour before sunset, under the big tree.",
      facts: { quiet: 4, plugs: 1, wifi: 2, stay: 4, seating: 4, mood: 5, food: 4, speed: 2 }, rules: ["Dogs are welcome in the garden", "Close the gate behind you"], updated: 11,
      menu: menu([["Rose latte", "Drinks", 180, "v"], ["Cold brew", "Drinks", 170, "vg"], ["Mushroom crostini", "Snacks", 220, "v"], ["Pesto pasta", "Meals", 340, "v"], ["Roast chicken", "Meals", 390], ["Saffron cheesecake", "Desserts", 230, "ve"]]) },
    { id: "loud-kettle", name: "The Loud Kettle", area: "market", x: 3.5, y: 2.15, open: "10:00", close: "23:30", minSpend: 0,
      scene: "street", colors: ["#fff3c6", "#80002a", "#d96076", "#fcffe3", "#b32b48"], moods: ["lively", "artsy", "colourful"], best: "Best on a Friday evening with four friends and one big table.",
      facts: { quiet: 1, plugs: 2, wifi: 3, stay: 3, seating: 5, mood: 4, food: 5, speed: 3 }, rules: ["Groups of six or more, call ahead", "No laptops after 6 pm"], updated: 4,
      menu: menu([["Ginger chai", "Drinks", 60, "v"], ["Mango cooler", "Drinks", 120, "vg"], ["Loaded fries", "Snacks", 160, "v"], ["Pav bhaji", "Meals", 170, "v"], ["Chicken kathi roll", "Meals", 190], ["Kulfi", "Desserts", 90, "v"]]) },
    { id: "north-window", name: "North Window", area: "lake", x: 1.3, y: 1.6, open: "07:30", close: "21:00", minSpend: 100,
      scene: "window", colors: ["#fcffe3", "#80002a", "#b32b48", "#fff3c6", "#d96076"], moods: ["quiet", "airy", "minimal"], best: "Best on a grey morning, facing the water.",
      facts: { quiet: 5, plugs: 3, wifi: 5, stay: 4, seating: 2, mood: 4, food: 2, speed: 3 }, rules: ["Keep voices low by the window", "Laptops are welcome"], updated: 9,
      menu: menu([["Americano", "Drinks", 120, "vg"], ["Oat flat white", "Drinks", 190, "vg"], ["Almond croissant", "Snacks", 160, "ve"], ["Seed crackers", "Snacks", 120, "vg"], ["Dark chocolate pot", "Desserts", 170, "v"]]) },
    { id: "terrace-club", name: "Terrace Tea Club", area: "hill", x: 6.35, y: 2.6, open: "15:00", close: "23:59", minSpend: 250,
      scene: "rooftop", colors: ["#80002a", "#b32b48", "#fff3c6", "#fcffe3", "#d96076"], moods: ["romantic", "breezy", "starlit"], best: "Best after dark, when the town lights come on.",
      facts: { quiet: 3, plugs: 1, wifi: null, stay: 4, seating: 4, mood: 5, food: 3, speed: 2 }, rules: ["The roof closes when it rains", "No laptops after dark"], updated: 20,
      menu: menu([["Kashmiri kahwa", "Drinks", 150, "vg"], ["Iced hibiscus", "Drinks", 160, "vg"], ["Paneer skewers", "Snacks", 260, "v"], ["Flatbread", "Meals", 320, "v"], ["Honey cake", "Desserts", 210, "ve"]]) },
    { id: "third-shift", name: "Third Shift", area: "college", x: 5.6, y: 1.5, open: "00:00", close: "23:59", minSpend: 80,
      scene: "counter", colors: ["#b32b48", "#80002a", "#d96076", "#fffcd0", "#fff3c6"], moods: ["studious", "bright", "late-night"], best: "Best the night before an exam.",
      facts: { quiet: 3, plugs: 5, wifi: 5, stay: 5, seating: 5, mood: 2, food: 3, speed: 4 }, rules: ["Stay as long as you like", "Order something every three hours"], updated: 3,
      menu: menu([["Double espresso", "Drinks", 80, "vg"], ["Bottomless filter coffee", "Drinks", 120, "v"], ["Maggi", "Snacks", 70, "v"], ["Grilled sandwich", "Snacks", 100, "v"], ["Rajma bowl", "Meals", 150, "vg"], ["Brownie", "Desserts", 90, "ve"]]) },
    { id: "paper-boat", name: "Paper Boat Rooms", area: "lake", x: 1.75, y: 0.95, open: "09:00", close: "20:00", minSpend: 120,
      scene: "window", colors: ["#d96076", "#80002a", "#b32b48", "#fffcd0", "#d96076"], moods: ["cosy", "artsy", "quiet"], best: "Best on a slow Sunday with a sketchbook.",
      facts: { quiet: 4, plugs: 2, wifi: null, stay: 5, seating: 3, mood: 5, food: 3, speed: 2 }, rules: ["Take a book, leave a book", "No laptops on weekends"], updated: 15,
      menu: menu([["Cocoa", "Drinks", 140, "v"], ["Lemongrass tea", "Drinks", 90, "vg"], ["Cheese scone", "Snacks", 120, "v"], ["Soup and bread", "Meals", 220, "v"], ["Plum cake", "Desserts", 130, "ve"], ["Berry waffle", "Desserts", 160, "ve"]]) },
    { id: "brass-tumbler", name: "Brass Tumbler", area: "market", x: 3.0, y: 2.65, open: "06:30", close: "21:30", minSpend: 0,
      scene: "street", colors: ["#b32b48", "#80002a", "#d96076", "#fcffe3", "#d96076"], moods: ["classic", "quick", "sunny"], best: "Best at seven in the morning, standing at the counter.",
      facts: { quiet: 2, plugs: 1, wifi: 1, stay: 2, seating: 3, mood: 3, food: 5, speed: 5 }, rules: ["Stand at the counter for the fastest service", "Cash or phone payment"], updated: 5,
      menu: menu([["Filter coffee", "Drinks", 40, "v"], ["Buttermilk", "Drinks", 35, "v"], ["Medu vada", "Snacks", 60, "vg"], ["Masala dosa", "Meals", 95, "v"], ["Idli plate", "Meals", 65, "vg"], ["Kesari", "Desserts", 50, "v"]]) },
    { id: "fern-and-ledger", name: "Fern & Ledger", area: "gardens", x: 4.2, y: 4.05, open: "08:00", close: "20:00", minSpend: 200,
      scene: "garden", colors: ["#d96076", "#80002a", "#fff3c6", "#fcffe3", "#b32b48"], moods: ["leafy", "quiet", "airy"], best: "Best for a call from the glass room at the back.",
      facts: { quiet: 5, plugs: 4, wifi: 5, stay: 3, seating: 3, mood: 3, food: 3, speed: 4 }, rules: ["Take calls in the glass room", "Laptops are welcome on weekdays"], updated: 8,
      menu: menu([["Cappuccino", "Drinks", 170, "v"], ["Green juice", "Drinks", 190, "vg"], ["Avocado toast", "Snacks", 260, "vg"], ["Grain bowl", "Meals", 320, "vg"], ["Carrot cake", "Desserts", 190, "ve"]]) },
    { id: "last-page", name: "The Last Page", area: "hill", x: 6.0, y: 3.25, open: "10:00", close: "22:00", minSpend: 100,
      scene: "books", colors: ["#80002a", "#b32b48", "#d96076", "#fff3c6", "#b32b48"], moods: ["bookish", "cosy", "romantic"], best: "Best in the rain, in the corner by the lamp.",
      facts: { quiet: 4, plugs: 3, wifi: 3, stay: 5, seating: 2, mood: 5, food: 2, speed: 2 }, rules: ["Read anything on the shelves", "Phones on silent"], updated: 12,
      menu: menu([["Cinnamon latte", "Drinks", 150, "v"], ["Assam tea", "Drinks", 80, "v"], ["Garlic toast", "Snacks", 110, "v"], ["Tomato tartine", "Snacks", 140, "vg"], ["Sticky pudding", "Desserts", 160, "ve"]]) },
    { id: "signal-house", name: "Signal House", area: "station", x: 1.6, y: 4.2, open: "08:00", close: "22:30", minSpend: 0,
      scene: "rooftop", colors: ["#d96076", "#80002a", "#fff3c6", "#fcffe3", "#b32b48"], moods: ["breezy", "lively", "colourful"], best: "Best for watching the evening trains go by.",
      facts: { quiet: 2, plugs: 3, wifi: 4, stay: 4, seating: 5, mood: 4, food: 4, speed: 3 }, rules: ["Children are welcome", "Groups can push tables together"], updated: 7,
      menu: menu([["Cold coffee", "Drinks", 110, "v"], ["Lime soda", "Drinks", 60, "vg"], ["Corn chaat", "Snacks", 90, "vg"], ["Paneer burger", "Meals", 180, "v"], ["Fish burger", "Meals", 210], ["Jalebi", "Desserts", 70, "v"], ["Eggless waffle", "Desserts", 130, "v"]]) },
  ];

  // days: 0 = Sunday. inDays: a one-off date counted from today. untilInDays: last day of an offer.
  const POSTS = [
    { id: "p1", cafe: "loud-kettle", type: "event", title: "Open mic night", text: "Songs, poems and five-minute stand-up sets.", days: [5], start: "19:00", end: "22:00", price: 0, join: "Walk in. Sign up at the counter to perform.", loud: true },
    { id: "p2", cafe: "terrace-club", type: "event", title: "Acoustic covers on the roof", text: "A guitar, a singer and requests after nine.", days: [6], start: "20:00", end: "22:30", price: 150, join: "Pay at the door.", loud: true },
    { id: "p3", cafe: "slow-tuesday", type: "event", title: "Silent reading hour", text: "Bring any book. Phones go in the basket.", days: [2, 0], start: "10:00", end: "11:00", price: 0, join: "Walk in." },
    { id: "p4", cafe: "paper-boat", type: "event", title: "Watercolour for beginners", text: "Paint the lake. Paper and brushes are included.", inDays: 2, start: "11:00", end: "13:00", price: 400, join: "Call the cafe to save a seat." },
    { id: "p5", cafe: "signal-house", type: "event", title: "Board game evening", text: "Forty games on the shelf and someone to teach the rules.", days: [3, 4], start: "18:00", end: "21:30", price: 0, join: "Walk in, alone or with friends.", loud: true },
    { id: "p6", cafe: "marigold-court", type: "event", title: "Garden film screening", text: "An old favourite on the big sheet.", inDays: 4, start: "19:30", end: "22:00", price: 200, join: "Pay at the door.", cancelled: true },
    { id: "p7", cafe: "third-shift", type: "offer", title: "20% off for students", text: "20% off food and drinks.", days: [1, 2, 3, 4, 5], start: "09:00", end: "17:00", conditions: "Show a student ID.", untilInDays: 45 },
    { id: "p8", cafe: "platform-9", type: "offer", title: "Chai and bun for ₹50", text: "A cutting chai and a bun butter.", days: [0, 1, 2, 3, 4, 5, 6], start: "06:00", end: "11:00", conditions: "One per person.", untilInDays: 30 },
    { id: "p9", cafe: "loud-kettle", type: "offer", title: "Happy hour coolers", text: "Buy one mango cooler, get one free.", days: [0, 1, 2, 3, 4, 5, 6], start: "15:00", end: "18:00", conditions: "Dine-in only.", untilInDays: 21 },
    { id: "p10", cafe: "north-window", type: "offer", title: "Free refill before ten", text: "A second Americano on the house.", days: [1, 2, 3, 4, 5], start: "07:30", end: "10:00", conditions: "With any snack.", untilInDays: 60 },
    { id: "p11", cafe: "last-page", type: "offer", title: "Bring a book, get 15% off", text: "Leave a book on the swap shelf and take 15% off your bill.", days: [0, 6], start: "10:00", end: "22:00", conditions: "One book per bill.", untilInDays: 40 },
    { id: "p12", cafe: "marigold-court", type: "offer", title: "Dessert for two at the price of one", text: "Order one saffron cheesecake and get another free.", days: [0, 1, 2, 3, 4, 5, 6], start: "16:00", end: "22:00", conditions: "With two drinks.", untilInDays: 14 },
  ];

  const MOODS = ["airy", "artsy", "bookish", "breezy", "bright", "classic", "colourful", "cosy", "late-night", "leafy", "lively", "minimal", "quick", "quiet", "romantic", "starlit", "studious", "sunny"];

  const api = { SETTINGS, AREAS, CAFES, POSTS, MOODS };
  if (typeof module !== "undefined") module.exports = api; else root.CafeData = api;
})(this);
