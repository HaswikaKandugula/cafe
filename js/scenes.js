/* Draws each cafe's postcard picture from its scene name and five colours: wall, dark, accent, light, mid. */
(function (root) {
  const cup = (x, y, c, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-22-30h44l-5 30h-34z" fill="${c}"/><path d="M20-24q18 0 12 12q-4 7-15 6" fill="none" stroke="${c}" stroke-width="5"/><path d="M-34 0h68l-8 7h-52z" fill="${c}"/></g>`;
  const table = (x, y, w, c) => `<path d="M${x - w / 2} ${y}h${w}v10h-${w}z" fill="${c}"/><path d="M${x - 5} ${y + 10}h10v80h-10zM${x - 36} ${y + 86}h72v8h-72z" fill="${c}"/>`;
  const chair = (x, y, c, f = 1) => `<g transform="translate(${x} ${y}) scale(${f} 1)" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round"><path d="M0 0q-6-70 14-74q20 4 14 74M2-6h48M4 0v52M46-4v56"/></g>`;
  const lamp = (x, len, c, glow) => `<path d="M${x} 0v${len}" stroke="${c}" stroke-width="3"/><path d="M${x - 34} ${len + 28}q4-30 34-30t34 30z" fill="${c}"/><circle cx="${x}" cy="${len + 32}" r="10" fill="${glow}"/>`;
  const tiles = (y, a, b) => { let s = `<path d="M0 ${y}h600v${400 - y}h-600z" fill="${a}"/>`; for (let r = 0; r * 26 + y < 400; r++) for (let i = r % 2; i < 16; i += 2) s += `<path d="M${i * 40} ${y + r * 26}h40v26h-40z" fill="${b}"/>`; return s; };
  const plant = (x, y, leaf, pot, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0q-44-22-46-70q40 12 46 70q-10-60 8-96q26 40-8 96q14-52 50-62q2 44-50 62" fill="${leaf}"/><path d="M-22 0h44l-6 40h-32z" fill="${pot}"/></g>`;

  const SCENES = {
    window: ([wall, dark, accent, light, mid]) => `<path d="M0 0h600v400h-600z" fill="${wall}"/>
      <path d="M90 40h420v220h-420z" fill="${light}"/><circle cx="410" cy="110" r="34" fill="${accent}"/>
      <path d="M90 190q70-60 150-14t150-20t120 18v86h-420z" fill="${mid}"/><path d="M90 214h420v46h-420z" fill="${dark}"/>
      <path d="M250 232l54 0l-10 14h-34zM276 230v-34l24 30z" fill="${wall}"/>
      <path d="M90 40h420v220h-420zM300 40v220M90 120h420" fill="none" stroke="${dark}" stroke-width="10"/><path d="M70 260h460v14h-460z" fill="${dark}"/>
      ${table(300, 318, 250, dark)}${cup(250, 311, accent)}${chair(120, 340, dark)}${chair(480, 340, dark, -1)}${plant(356, 280, dark, accent, .8)}`,
    books: ([wall, dark, accent, light, mid]) => {
      let s = `<path d="M0 0h600v400h-600z" fill="${wall}"/>`;
      const c = [accent, light, dark];
      for (let r = 0; r < 3; r++) { let x = 24, i = r * 5; while (x < 366) { const w = 14 + (i * 7) % 15, h = 58 + (i * 13) % 24; s += `<path d="M${x} ${96 + r * 96 - h}h${w}v${h}h-${w}z" fill="${c[(i * 2 + r) % 3]}"/>`; x += w + (i % 6 === 5 ? 22 : 3); i++; } s += `<path d="M12 ${96 + r * 96}h376v9h-376z" fill="${dark}"/>`; }
      return s + `<path d="M0 340h600v60h-600z" fill="${dark}"/>${lamp(500, 70, dark, accent)}<path d="M466 100l-60 200h188l-60-200z" fill="${mid}"/>
        <path d="M424 226q0-26 26-26h84q26 0 26 26v54h-136z" fill="${light}"/><path d="M404 262q0-16 16-16t16 16v22h112v-22q0-16 16-16t16 16v72h-176z" fill="${accent}"/><path d="M414 334h12v18h-12zM558 334h12v18h-12z" fill="${light}"/>${table(330, 300, 90, light)}${cup(330, 293, accent, .8)}`; },
    counter: ([wall, dark, accent, light, mid]) => `<path d="M0 0h600v400h-600z" fill="${light}"/><path d="M0 0h600v150h-600z" fill="${wall}"/>
      <path d="M36 34h190v88h-190z" fill="${dark}"/><path d="M54 56h90M54 76h120M54 96h70M176 56h30M190 76h16M176 96h30" stroke="${light}" stroke-width="5"/>
      ${lamp(320, 40, dark, accent)}${lamp(420, 62, dark, accent)}${lamp(520, 40, dark, accent)}
      <path d="M70 158h150v74h-150z" fill="${dark}"/><path d="M84 146h122v12h-122zM96 206h18v16h-18zM160 206h18v16h-18z" fill="${accent}"/><circle cx="104" cy="182" r="9" fill="${light}"/><circle cx="186" cy="182" r="9" fill="${light}"/>
      <path d="M270 232v-52q56-34 112 0v52z" fill="${light}" stroke="${dark}" stroke-width="5"/><circle cx="302" cy="218" r="13" fill="${accent}"/><circle cx="330" cy="218" r="13" fill="${wall}"/><circle cx="356" cy="218" r="13" fill="${accent}"/>
      ${cup(450, 224, wall)}${cup(520, 224, dark)}<path d="M0 232h600v16h-600z" fill="${dark}"/>${tiles(248, light, wall)}`,
    street: ([wall, dark, accent, light, mid]) => { let a = ""; for (let i = 0; i < 9; i++) a += `<path d="M${84 + i * 48} 112h48v44q-24 24-48 0z" fill="${i % 2 ? light : accent}"/>`;
      return `<path d="M0 0h600v400h-600z" fill="${wall}"/><path d="M84 30h432v300h-432z" fill="${light}"/><path d="M84 30h432v64h-432z" fill="${dark}"/><path d="M190 62h220" stroke="${accent}" stroke-width="10" stroke-linecap="round" stroke-dasharray="1 22"/>
        <path d="M112 176h210v154h-210z" fill="${dark}"/><path d="M124 188h186v118h-186z" fill="${mid}"/><path d="M350 176h130v154h-130z" fill="${dark}"/><path d="M364 190h102v70h-102z" fill="${wall}"/><circle cx="374" cy="282" r="6" fill="${accent}"/>${a}<path d="M84 94h432v18h-432z" fill="${dark}"/>
        <path d="M0 330h600v70h-600z" fill="${dark}"/>${cup(180, 299, light, .9)}${cup(250, 299, light, .9)}${plant(42, 312, dark, accent, .95)}${plant(556, 312, dark, accent, .95)}`; },
    garden: ([wall, dark, accent, light, mid]) => { let b = ""; for (let i = 0; i < 11; i++) b += `<circle cx="${30 + i * 54}" cy="${66 + Math.sin(i / 10 * Math.PI * 2) * 16 + 14}" r="8" fill="${accent}"/>`;
      return `<path d="M0 0h600v400h-600z" fill="${wall}"/><path d="M0 250q160-40 300-10t300-14v174h-600z" fill="${mid}"/><path d="M0 312q300-34 600 0v88h-600z" fill="${dark}"/>
        <path d="M130 300q14-90-6-150l22 0q-2 80 18 150z" fill="${dark}"/><circle cx="96" cy="120" r="66" fill="${dark}"/><circle cx="172" cy="96" r="74" fill="${dark}"/><circle cx="226" cy="148" r="50" fill="${dark}"/><circle cx="118" cy="98" r="7" fill="${accent}"/><circle cx="190" cy="136" r="7" fill="${accent}"/><circle cx="206" cy="74" r="7" fill="${accent}"/>
        <path d="M0 78q150 40 300 4t300 6" fill="none" stroke="${light}" stroke-width="3"/>${b}
        <path d="M300 196q100-74 200 0z" fill="${accent}"/><path d="M366 162q34-26 68 0l8 34h-84z" fill="${light}"/><path d="M397 196h6v120h-6z" fill="${light}"/>${table(400, 288, 170, light)}${cup(360, 281, accent)}${cup(440, 281, accent)}${chair(270, 306, light)}${chair(530, 306, light, -1)}`; },
    rooftop: ([wall, dark, accent, light, mid]) => { let s = `<path d="M0 0h600v400h-600z" fill="${wall}"/><circle cx="470" cy="92" r="42" fill="${accent}"/>`; const hs = [70, 120, 90, 150, 60, 110, 80, 140, 96, 66];
      hs.forEach((h, i) => { s += `<path d="M${i * 60} ${290 - h}h60v${h + 10}h-60z" fill="${i % 2 ? dark : mid}"/>`; for (let k = 0; k < Math.floor(h / 34); k++) s += `<path d="M${i * 60 + 14 + (k * i) % 3 * 12} ${302 - h + k * 28}h10v12h-10z" fill="${accent}"/>`; });
      return s + `<path d="M0 290h600v110h-600z" fill="${dark}"/><path d="M0 268h600v8h-600z" fill="${light}"/>${Array.from({ length: 21 }, (_, i) => `<path d="M${i * 30} 276h4v30h-4z" fill="${light}"/>`).join("")}<path d="M40 40q130 70 260 6t270 10" fill="none" stroke="${light}" stroke-width="3"/>${[[90, 62], [150, 74], [215, 70], [290, 46], [360, 36], [440, 42], [520, 54]].map(([x, y]) => `<circle cx="${x}" cy="${y + 5}" r="8" fill="${light}"/>`).join("")}${table(300, 312, 190, accent)}${cup(260, 305, light)}${cup(344, 305, light)}${chair(150, 332, light)}${chair(450, 332, light, -1)}`; },
  };

  const draw = (cafe, label = "") => `<svg viewBox="0 0 600 400" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${(SCENES[cafe.scene] || SCENES.window)(cafe.colors)}</svg>`;
  // The long counter at the top of the home page: the same scene twice, the second one mirrored.
  const banner = (colors) => { const s = SCENES.counter(colors); return `<svg viewBox="0 0 1160 380" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${s}<g transform="translate(1160 0) scale(-1 1)">${s}</g></svg>`; };
  root.CafeScenes = { draw, banner, names: Object.keys(SCENES) };
})(this);
