# Cafe finder

A website that finds a cafe to fit your plan, your budget and your friends.

## Open it

Download the project and open `index.html` in a browser. There is nothing to install.

## What it does

- **Find:** search a map by plan, budget, distance and food. Cafes are ranked for the plan, with reasons, and Directions draws a line to the cafe with trip times.
- **Cafe pages:** a menu you can filter and print, house rules, what a visit costs, and a sound that suggests how loud the room is.
- **What's on:** events and offers at nearby cafes, today, this week or this weekend.
- **Meet up:** two to six people add where they start, and the site suggests the fairest cafe.
- **Postcards:** browse cafes by mood, then send one as a link or an image.
- **Register your cafe:** owners add their details and menu, submit for review, and post events and offers.
- **Owner dashboard:** reach over 7 or 30 days, what visitors had planned, posts, and menu items to mark as not available. Open `index.html#/dashboard/sample` to see one filled in.

## What is a sample, and what is missing

This version has no server.

- The cafes, prices, events and town are made up. They are in `js/data.js`.
- A registered cafe is saved only in the browser that added it. Nothing is sent anywhere.
- The figures on the sample dashboard are made up. A registered cafe's own dashboard counts only visits in the same browser.
- The room sound is generated from the cafe's noise rating. It is not a recording.
- The map is a drawing of the made-up town, and Directions is not turn by turn.
- There is no sign-in, no check that an owner represents the cafe, and no real review team. The dashboard lets you make the review decision yourself to try the flow.
- An uploaded menu file is not stored, only its name.
- A group plans on one device. Friends cannot join from their own phones yet.
- Trip times are estimates from distance, not from a maps service.

## Change the basics

| To change | Edit |
| --- | --- |
| Cafes, areas, events, currency and budget range | `js/data.js` |
| How each plan ranks cafes | `PURPOSES` in `js/core.js` |
| Colours and type | the top of `css/style.css` |
| Where data is saved | `js/store.js` |

## Run the tests

With Node.js 20 or later: `node --test tests/core.test.js`

The fonts are Instrument Serif, Instrument Sans and Mukta (for the rupee sign only), under the SIL Open Font License (see `fonts/`).
