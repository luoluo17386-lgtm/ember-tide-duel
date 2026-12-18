// Ember & Tide — the card pool. Four elements, told apart by colour
// AND shape: ember is a flame, tide a wave, bloom a leaf, star a spark.
// Every card is an original invention: name, numbers and art.

export const ELEMENTS = {
  ember: { label: "Ember", glyph: "▲", color: "#ff7a3c", deep: "#b33a12", soft: "#ffd9c2" },
  tide:  { label: "Tide",  glyph: "●", color: "#2fb7d8", deep: "#0f5f86", soft: "#c9f1fb" },
  bloom: { label: "Bloom", glyph: "◆", color: "#58c96b", deep: "#1e7a3a", soft: "#d7f6dc" },
  star:  { label: "Star",  glyph: "★", color: "#b78cff", deep: "#5d35b8", soft: "#eadfff" },
};

// kind: "spirit" stays on the board and strikes; "spell" resolves at once.
// Keywords: rush (strikes the turn it arrives), guard (must be struck
// first), splash (also singes neighbours), mend (heals your hero on
// arrival), draw (draws a card on arrival), ward (gains shield).
export const CARDS = [
  { id: "cinder-fox",    name: "Cinder Fox",     element: "ember", kind: "spirit", cost: 1, atk: 2, hp: 1, keys: ["rush"],   text: "Rush. A spark with ears.",            art: "fox" },
  { id: "ember-imp",     name: "Ember Imp",      element: "ember", kind: "spirit", cost: 2, atk: 3, hp: 2, keys: [],         text: "Grins. Everything nearby smoulders.", art: "imp" },
  { id: "kiln-golem",    name: "Kiln Golem",     element: "ember", kind: "spirit", cost: 4, atk: 4, hp: 6, keys: ["guard"],  text: "Guard. Fired clay, patient heart.",   art: "golem" },
  { id: "phoenix-moth",  name: "Phoenix Moth",   element: "ember", kind: "spirit", cost: 5, atk: 6, hp: 4, keys: ["rush", "splash"], text: "Rush, Splash. Burns bright, briefly.", art: "moth" },
  { id: "flare-up",      name: "Flare-Up",       element: "ember", kind: "spell",  cost: 2, dmg: 3, keys: [],         text: "Deal 3 to the enemy hero.",           art: "flare" },

  { id: "tide-sprite",   name: "Tide Sprite",    element: "tide",  kind: "spirit", cost: 1, atk: 1, hp: 3, keys: ["ward"],   text: "Ward: +2 shield on arrival.",         art: "sprite" },
  { id: "reef-turtle",   name: "Reef Turtle",    element: "tide",  kind: "spirit", cost: 3, atk: 2, hp: 6, keys: ["guard"],  text: "Guard. The reef walks with it.",      art: "turtle" },
  { id: "storm-eel",     name: "Storm Eel",      element: "tide",  kind: "spirit", cost: 3, atk: 4, hp: 3, keys: ["splash"], text: "Splash. Lightning in a ribbon.",      art: "eel" },
  { id: "abyss-whale",   name: "Abyss Whale",    element: "tide",  kind: "spirit", cost: 6, atk: 7, hp: 8, keys: ["guard"],  text: "Guard. It sings below the table.",    art: "whale" },
  { id: "riptide",       name: "Riptide",        element: "tide",  kind: "spell",  cost: 2, shield: 5, keys: [],      text: "Gain 5 shield.",                      art: "wave" },

  { id: "sprout-cat",    name: "Sprout Cat",     element: "bloom", kind: "spirit", cost: 1, atk: 2, hp: 2, keys: [],         text: "Naps in sunbeams. Wakes swinging.", art: "cat" },
  { id: "thorn-dryad",   name: "Thorn Dryad",    element: "bloom", kind: "spirit", cost: 3, atk: 3, hp: 4, keys: ["mend"],   text: "Mend: heal your hero 3 on arrival.",  art: "dryad" },
  { id: "elder-oak",     name: "Elder Oak",      element: "bloom", kind: "spirit", cost: 5, atk: 5, hp: 8, keys: ["guard", "mend"], text: "Guard, Mend 3. Older than the duel.", art: "oak" },
  { id: "pollen-bee",    name: "Pollen Bee",     element: "bloom", kind: "spirit", cost: 2, atk: 2, hp: 2, keys: ["draw"],   text: "Draw a card on arrival.",             art: "bee" },
  { id: "overgrowth",    name: "Overgrowth",     element: "bloom", kind: "spell",  cost: 3, buff: 2, keys: [],        text: "Your spirits gain +2/+2.",            art: "vines" },

  { id: "star-sparrow",  name: "Star Sparrow",   element: "star",  kind: "spirit", cost: 2, atk: 3, hp: 3, keys: ["rush"],   text: "Rush. It fell upward.",               art: "sparrow" },
  { id: "moon-owl",      name: "Moon Owl",       element: "star",  kind: "spirit", cost: 3, atk: 3, hp: 4, keys: ["draw"],   text: "Draw a card on arrival. It knew.",    art: "owl" },
  { id: "comet-hound",   name: "Comet Hound",    element: "star",  kind: "spirit", cost: 4, atk: 5, hp: 4, keys: ["rush"],   text: "Rush. Chases its own tail of fire.",  art: "hound" },
  { id: "void-dragon",   name: "Void Dragon",    element: "star",  kind: "spirit", cost: 7, atk: 9, hp: 9, keys: ["splash"], text: "Splash. The dark, politely shaped.",  art: "dragon" },
  { id: "supernova",     name: "Supernova",      element: "star",  kind: "spell",  cost: 4, dmgAll: 3, keys: [],      text: "Deal 3 to every enemy spirit.",       art: "nova" },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

// A 30-card deck: two copies of the cheap and mid cards, one of the
// giants and spells, so hands vary but curve out.
export function buildDeck(rng) {
  const deck = [];
  for (const card of CARDS) {
    const copies = card.cost >= 5 || card.kind === "spell" ? 1 : 2;
    for (let i = 0; i < copies; i++) deck.push(card.id);
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// --- original SVG art -------------------------------------------------
// One little scene per card, drawn from shapes: a creature silhouette
// over its element's landscape. Deterministic, no external assets.

function backdrop(el) {
  const e = ELEMENTS[el];
  const hills = {
    ember: `<path d="M0 78 Q30 52 58 70 T120 62 V96 H0Z" fill="${e.deep}" opacity=".55"/><circle cx="94" cy="24" r="13" fill="#ffb347"/><circle cx="94" cy="24" r="19" fill="#ffb347" opacity=".25"/>`,
    tide:  `<path d="M0 70 Q20 58 40 70 T80 70 T120 70 V96 H0Z" fill="${e.deep}" opacity=".5"/><path d="M0 82 Q20 72 40 82 T80 82 T120 82 V96 H0Z" fill="${e.deep}" opacity=".75"/><circle cx="24" cy="22" r="10" fill="#eaf9ff"/>`,
    bloom: `<path d="M0 80 Q34 56 66 74 T120 68 V96 H0Z" fill="${e.deep}" opacity=".5"/><circle cx="96" cy="20" r="11" fill="#fff3a6"/><circle cx="18" cy="30" r="3" fill="#fff" opacity=".8"/><circle cx="34" cy="16" r="2.4" fill="#fff" opacity=".7"/>`,
    star:  `<circle cx="18" cy="18" r="2.4" fill="#fff"/><circle cx="44" cy="10" r="1.8" fill="#fff"/><circle cx="84" cy="16" r="2.6" fill="#fff"/><circle cx="104" cy="34" r="1.8" fill="#fff"/><circle cx="64" cy="26" r="1.6" fill="#fff"/><path d="M0 84 Q40 66 78 78 T120 74 V96 H0Z" fill="${e.deep}" opacity=".55"/><circle cx="98" cy="20" r="9" fill="#f4ecff"/><circle cx="94" cy="17" r="8" fill="${e.deep}" opacity=".35"/>`,
  }[el];
  return `<rect width="120" height="96" fill="${e.soft}"/><rect width="120" height="96" fill="${e.color}" opacity=".22"/>${hills}`;
}

const CREATURES = {
  fox:    `<path d="M38 62 Q60 34 84 60 Q96 72 84 80 Q60 88 42 78 Q30 70 38 62Z" fill="#e85d1f"/><path d="M44 52 L40 34 L56 44Z M76 52 L82 34 L66 44Z" fill="#c7430f"/><circle cx="54" cy="62" r="3" fill="#2b1408"/><circle cx="70" cy="62" r="3" fill="#2b1408"/><path d="M84 66 Q104 58 100 40 Q112 62 92 76Z" fill="#ff9a3c"/><path d="M56 72 Q62 76 68 72" stroke="#2b1408" fill="none" stroke-width="2.4" stroke-linecap="round"/>`,
  imp:    `<circle cx="60" cy="58" r="24" fill="#d94f16"/><path d="M42 42 Q34 24 46 18 Q48 32 52 38Z M78 42 Q86 24 74 18 Q72 32 68 38Z" fill="#8f2c08"/><circle cx="51" cy="55" r="3.4" fill="#fff3d6"/><circle cx="69" cy="55" r="3.4" fill="#fff3d6"/><path d="M48 68 Q60 78 72 68" stroke="#fff3d6" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M60 30 Q66 18 60 8 Q52 18 60 30Z" fill="#ffb347"/>`,
  golem:  `<rect x="36" y="34" width="48" height="48" rx="10" fill="#9c4a24"/><rect x="44" y="20" width="32" height="24" rx="8" fill="#b85a2c"/><circle cx="53" cy="32" r="3" fill="#ffd166"/><circle cx="67" cy="32" r="3" fill="#ffd166"/><path d="M44 56 H76 M48 68 H72" stroke="#ffd166" stroke-width="3" stroke-linecap="round" opacity=".8"/><rect x="24" y="44" width="14" height="30" rx="7" fill="#8a3f1e"/><rect x="82" y="44" width="14" height="30" rx="7" fill="#8a3f1e"/>`,
  moth:   `<ellipse cx="38" cy="48" rx="26" ry="15" fill="#ff8a3c" transform="rotate(-24 38 48)"/><ellipse cx="82" cy="48" rx="26" ry="15" fill="#ff8a3c" transform="rotate(24 82 48)"/><ellipse cx="42" cy="68" rx="18" ry="11" fill="#e85d1f" transform="rotate(18 42 68)"/><ellipse cx="78" cy="68" rx="18" ry="11" fill="#e85d1f" transform="rotate(-18 78 68)"/><ellipse cx="60" cy="58" rx="8" ry="20" fill="#7a2c0a"/><circle cx="60" cy="38" r="8" fill="#7a2c0a"/><circle cx="38" cy="46" r="5" fill="#ffd166"/><circle cx="82" cy="46" r="5" fill="#ffd166"/><path d="M56 32 Q46 18 38 16 M64 32 Q74 18 82 16" stroke="#7a2c0a" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
  flare:  `<path d="M60 8 Q78 34 72 56 Q90 44 88 68 Q86 90 60 90 Q34 90 32 66 Q31 46 46 54 Q44 30 60 8Z" fill="#ff7a3c"/><path d="M60 40 Q72 56 66 72 Q60 84 50 74 Q42 60 60 40Z" fill="#ffd166"/>`,
  sprite: `<circle cx="60" cy="46" r="17" fill="#bdeffb"/><path d="M44 78 Q60 60 76 78 Q68 88 60 84 Q52 88 44 78Z" fill="#2fb7d8"/><circle cx="54" cy="44" r="2.8" fill="#0f3a52"/><circle cx="66" cy="44" r="2.8" fill="#0f3a52"/><path d="M54 52 Q60 56 66 52" stroke="#0f3a52" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M60 28 Q66 16 60 8 Q54 16 60 28Z" fill="#2fb7d8"/><circle cx="34" cy="34" r="4" fill="#fff" opacity=".85"/><circle cx="88" cy="28" r="3" fill="#fff" opacity=".8"/><circle cx="92" cy="52" r="4.6" fill="#fff" opacity=".7"/>`,
  turtle: `<ellipse cx="58" cy="62" rx="34" ry="22" fill="#1e7a5a"/><path d="M32 58 Q58 36 84 58 Q70 70 58 68 Q44 70 32 58Z" fill="#2fae7d"/><path d="M58 42 V68 M40 50 Q58 60 76 50" stroke="#14634a" stroke-width="3" fill="none"/><circle cx="94" cy="58" r="10" fill="#57c98f"/><circle cx="97" cy="55" r="2.2" fill="#0c3527"/><path d="M36 80 L30 90 M76 80 L82 90" stroke="#1e7a5a" stroke-width="7" stroke-linecap="round"/><circle cx="48" cy="52" r="4" fill="#ffd9ec"/><circle cx="68" cy="48" r="3.2" fill="#ffd9ec"/>`,
  eel:    `<path d="M18 72 Q44 40 62 58 Q80 76 104 40" stroke="#1593b8" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M18 72 Q44 40 62 58 Q80 76 104 40" stroke="#7fe0f7" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="2 10"/><circle cx="104" cy="40" r="9" fill="#1593b8"/><circle cx="107" cy="37" r="2.4" fill="#fff"/><path d="M52 26 L42 44 H52 L44 60 L64 38 H54 L62 26Z" fill="#ffd166"/>`,
  whale:  `<path d="M14 58 Q30 34 66 36 Q98 38 104 54 Q96 76 58 78 Q24 78 14 58Z" fill="#2b6cb8"/><path d="M100 50 L116 34 Q118 52 108 62Z" fill="#2b6cb8"/><path d="M24 64 Q56 78 92 62 Q84 78 56 78 Q32 76 24 64Z" fill="#bde3ff"/><circle cx="34" cy="54" r="3" fill="#0c2a44"/><path d="M52 34 Q50 20 40 14 M60 33 Q62 18 54 10 M68 34 Q74 22 84 18" stroke="#7fe0f7" stroke-width="3.4" fill="none" stroke-linecap="round"/><circle cx="40" cy="12" r="3" fill="#7fe0f7"/><circle cx="84" cy="16" r="3" fill="#7fe0f7"/>`,
  wave:   `<path d="M8 82 Q8 40 48 26 Q86 14 96 40 Q102 58 86 62 Q74 64 74 50 Q74 40 84 42" stroke="#1593b8" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M8 82 Q8 40 48 26 Q86 14 96 40" stroke="#bdeffb" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="100" cy="70" r="4" fill="#fff"/><circle cx="88" cy="80" r="3" fill="#fff"/>`,
  cat:    `<ellipse cx="60" cy="66" rx="26" ry="18" fill="#f2a65a"/><circle cx="60" cy="44" r="19" fill="#f7b878"/><path d="M45 34 L42 18 L56 27Z M75 34 L78 18 L64 27Z" fill="#e08a3e"/><circle cx="53" cy="44" r="2.8" fill="#3a2410"/><circle cx="67" cy="44" r="2.8" fill="#3a2410"/><path d="M57 51 Q60 53 63 51" stroke="#3a2410" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M60 25 Q58 14 48 10 Q60 6 64 16 Q74 8 80 14 Q70 22 60 25Z" fill="#58c96b"/><path d="M84 70 Q102 66 100 50" stroke="#f2a65a" stroke-width="7" fill="none" stroke-linecap="round"/>`,
  dryad:  `<path d="M60 88 Q54 62 58 44 L62 44 Q66 62 60 88Z" fill="#7a4a21"/><circle cx="60" cy="34" r="14" fill="#a8e6a1"/><path d="M46 30 Q34 12 48 6 Q52 20 56 24 M74 30 Q86 12 72 6 Q68 20 64 24" fill="#58c96b"/><circle cx="55" cy="34" r="2.4" fill="#1e4a26"/><circle cx="65" cy="34" r="2.4" fill="#1e4a26"/><path d="M58 52 Q40 46 32 34 M62 52 Q80 46 88 34" stroke="#7a4a21" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="32" cy="32" r="6" fill="#58c96b"/><circle cx="88" cy="32" r="6" fill="#58c96b"/><circle cx="48" cy="18" r="3" fill="#ffd9ec"/><circle cx="72" cy="16" r="3" fill="#ffd9ec"/>`,
  oak:    `<path d="M52 90 Q56 64 50 48 L70 48 Q64 64 68 90Z" fill="#6b3f1c"/><circle cx="60" cy="34" r="26" fill="#2f9e4f"/><circle cx="38" cy="44" r="16" fill="#58c96b"/><circle cx="82" cy="44" r="16" fill="#58c96b"/><circle cx="53" cy="36" r="3" fill="#123d1e"/><circle cx="67" cy="36" r="3" fill="#123d1e"/><path d="M52 46 Q60 50 68 46" stroke="#123d1e" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="44" cy="26" r="3.4" fill="#ffd166"/><circle cx="76" cy="24" r="3.4" fill="#ffd166"/><circle cx="62" cy="16" r="3" fill="#ffd166"/>`,
  bee:    `<ellipse cx="60" cy="58" rx="22" ry="17" fill="#ffd166"/><path d="M48 44 Q44 58 48 72 M64 42 Q60 58 64 74" stroke="#8a5a12" stroke-width="6" fill="none"/><ellipse cx="46" cy="36" rx="15" ry="8" fill="#fff" opacity=".85" transform="rotate(-22 46 36)"/><ellipse cx="76" cy="36" rx="15" ry="8" fill="#fff" opacity=".85" transform="rotate(22 76 36)"/><circle cx="76" cy="54" r="2.6" fill="#3a2410"/><path d="M38 58 L26 62 L38 66Z" fill="#8a5a12"/><circle cx="30" cy="82" r="5" fill="#ffd9ec"/><circle cx="92" cy="84" r="5" fill="#ffd9ec"/>`,
  vines:  `<path d="M20 90 Q26 50 48 44 Q30 30 44 16 M60 90 Q58 54 76 46 Q62 30 78 14 M96 90 Q92 60 104 48" stroke="#2f9e4f" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="48" cy="44" r="7" fill="#58c96b"/><circle cx="76" cy="46" r="7" fill="#58c96b"/><circle cx="44" cy="16" r="6" fill="#a8e6a1"/><circle cx="78" cy="14" r="6" fill="#a8e6a1"/><circle cx="60" cy="66" r="5" fill="#ffd9ec"/><circle cx="30" cy="70" r="4.4" fill="#ffd166"/>`,
  sparrow:`<ellipse cx="58" cy="60" rx="24" ry="17" fill="#8f6fe8"/><circle cx="78" cy="46" r="13" fill="#a98bff"/><path d="M90 46 L104 50 L90 55Z" fill="#ffd166"/><circle cx="81" cy="43" r="2.6" fill="#24124d"/><path d="M44 54 Q58 40 72 52 Q60 66 44 54Z" fill="#5d35b8"/><path d="M36 66 L16 78 L34 78Z" fill="#5d35b8"/><path d="M60 26 l2.4 5 5.4.6 -4 3.7 1.1 5.3 -4.9-2.7 -4.9 2.7 1.1-5.3 -4-3.7 5.4-.6Z" fill="#ffe9a6"/>`,
  owl:    `<ellipse cx="60" cy="58" rx="24" ry="28" fill="#6b4fc0"/><path d="M42 36 L38 20 L54 29Z M78 36 L82 20 L66 29Z" fill="#543a9e"/><circle cx="50" cy="48" r="9" fill="#f4ecff"/><circle cx="70" cy="48" r="9" fill="#f4ecff"/><circle cx="50" cy="48" r="4" fill="#24124d"/><circle cx="70" cy="48" r="4" fill="#24124d"/><path d="M56 58 L64 58 L60 64Z" fill="#ffd166"/><path d="M44 74 Q60 82 76 74" stroke="#a98bff" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  hound:  `<path d="M30 66 Q44 42 72 46 L92 34 Q100 44 92 54 L78 62 Q84 78 70 84 L44 84 Q28 80 30 66Z" fill="#7a5ae0"/><circle cx="88" cy="44" r="2.8" fill="#fff"/><path d="M72 40 Q66 26 78 20 Q82 32 80 42Z" fill="#543a9e"/><path d="M32 62 Q12 56 8 38 Q24 48 36 52Z" fill="#ffb347"/><path d="M30 70 Q14 70 6 58 Q22 60 34 62Z" fill="#ffd166"/><path d="M48 84 L46 92 M70 84 L72 92" stroke="#543a9e" stroke-width="6" stroke-linecap="round"/>`,
  dragon: `<path d="M34 78 Q30 46 54 38 Q52 22 68 16 L76 28 Q94 30 94 46 Q94 58 80 60 Q86 76 68 82 Q46 88 34 78Z" fill="#4a2f96"/><path d="M44 44 Q22 30 14 12 Q38 16 50 32Z" fill="#8f6fe8"/><path d="M70 20 L64 6 L78 12Z M84 28 L86 14 L94 24Z" fill="#c9b3ff"/><circle cx="82" cy="42" r="3.2" fill="#ffe9a6"/><path d="M84 54 Q90 56 94 52" stroke="#ffe9a6" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M40 78 Q24 84 16 74 Q30 68 42 70Z" fill="#8f6fe8"/><circle cx="58" cy="58" r="4" fill="#b78cff"/>`,
  nova:   `<circle cx="60" cy="48" r="15" fill="#fff3c9"/><path d="M60 6 L66 34 L94 20 L72 42 L102 48 L72 54 L94 76 L66 62 L60 90 L54 62 L26 76 L48 54 L18 48 L48 42 L26 20 L54 34Z" fill="#ffd166" opacity=".9"/><circle cx="60" cy="48" r="9" fill="#ff9a3c"/>`,
};

export function cardArt(card) {
  const creature = CREATURES[card.art] || CREATURES.fox;
  return `<svg viewBox="0 0 120 96" role="img" aria-label="${card.name} artwork">${backdrop(card.element)}${creature}</svg>`;
}

// Hero portraits, same shape language as the cards.
export function heroArt(who) {
  if (who === "keeper") {
    return `<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#2a1a4d"/><circle cx="78" cy="20" r="9" fill="#f4ecff"/><circle cx="74" cy="17" r="8" fill="#2a1a4d" opacity=".4"/><circle cx="16" cy="26" r="2" fill="#fff"/><circle cx="30" cy="12" r="1.6" fill="#fff"/><path d="M50 14 L66 44 Q84 52 80 78 Q78 96 50 96 Q22 96 20 78 Q16 52 34 44Z" fill="#543a9e"/><ellipse cx="50" cy="52" rx="17" ry="20" fill="#e8dcff"/><circle cx="43" cy="50" r="3" fill="#24124d"/><circle cx="57" cy="50" r="3" fill="#24124d"/><path d="M43 63 Q50 67 57 63" stroke="#24124d" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M50 14 l2.6 5.4 5.9.7 -4.4 4 1.2 5.8 -5.3-3 -5.3 3 1.2-5.8 -4.4-4 5.9-.7Z" fill="#ffe9a6"/><circle cx="50" cy="84" r="7" fill="#ffd166"/><circle cx="50" cy="84" r="12" fill="#ffd166" opacity=".3"/></svg>`;
  }
  return `<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#123a4d"/><circle cx="18" cy="18" r="10" fill="#ffb347"/><circle cx="18" cy="18" r="16" fill="#ffb347" opacity=".25"/><path d="M0 84 Q26 66 52 78 T100 74 V100 H0Z" fill="#0f5f86"/><circle cx="50" cy="44" r="20" fill="#ffd9b3"/><path d="M30 40 Q34 18 50 17 Q66 18 70 40 Q60 30 50 31 Q40 30 30 40Z" fill="#b33a12"/><circle cx="43" cy="44" r="3" fill="#2b1408"/><circle cx="57" cy="44" r="3" fill="#2b1408"/><path d="M43 54 Q50 59 57 54" stroke="#2b1408" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M28 96 Q32 70 50 68 Q68 70 72 96Z" fill="#e85d1f"/><rect x="70" y="56" width="16" height="22" rx="4" fill="#ffd166"/><rect x="74" y="50" width="8" height="7" rx="2" fill="#8a5a12"/><circle cx="78" cy="67" r="12" fill="#ffd166" opacity=".35"/></svg>`;
}

// Card back: a lantern over waves, element-neutral so hands stay secret.
export function cardBack() {
  return `<svg viewBox="0 0 120 168"><rect width="120" height="168" fill="#1d2a5e"/><rect x="7" y="7" width="106" height="154" rx="10" fill="none" stroke="#ffd166" stroke-width="2.4"/><circle cx="60" cy="66" r="30" fill="#ffd166" opacity=".22"/><rect x="44" y="44" width="32" height="44" rx="9" fill="#ffb347"/><rect x="52" y="35" width="16" height="10" rx="3" fill="#8a5a12"/><path d="M60 54 Q68 66 60 78 Q52 66 60 54Z" fill="#fff3c9"/><path d="M14 122 Q32 110 50 122 T86 122 T118 122 M14 138 Q32 126 50 138 T86 138 T118 138" stroke="#2fb7d8" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="26" cy="26" r="2.2" fill="#fff"/><circle cx="94" cy="30" r="2.6" fill="#fff"/><circle cx="84" cy="16" r="1.7" fill="#fff"/></svg>`;
}
