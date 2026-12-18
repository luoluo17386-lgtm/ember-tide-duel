// Ember & Tide — duel engine. Pure state transitions with no DOM, so
// the rules read in one place: sparks, resonance, harmony, guards,
// splash, and the Keeper's readable, counterable choices.

import { CARD_BY_ID, buildDeck } from "./cards.js";

export const HERO_HP = 26;
// The Keeper ladder: three bosses to outshine in a row. Each starts
// brighter and better warded; beating one lets you draft a card into
// your deck before facing the next.
export const KEEPERS = [
  { name: "Moth Keeper", hp: 22, shield: 0, blurb: "First light — learns your habits" },
  { name: "Tide Keeper", hp: 26, shield: 3, blurb: "Second light — guards the harbour" },
  { name: "Void Keeper", hp: 30, shield: 5, blurb: "Last light — hoards every spark" },
];
export const BOARD_MAX = 5;
export const HAND_MAX = 7;
export const SPARKS_MAX = 7;

let uidCounter = 1;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeSide(rng) {
  return {
    hp: HERO_HP, maxHp: HERO_HP, shield: 0,
    deck: buildDeck(rng), hand: [], board: [],
    sparks: 0, sparksMax: 0, fatigue: 0,
  };
}

export function newDuel(seed = (Math.random() * 1e9) | 0, opts = {}) {
  const rng = mulberry32(seed);
  const keeperIndex = Math.min(Math.max(opts.keeper || 0, 0), KEEPERS.length - 1);
  const keeper = KEEPERS[keeperIndex];
  const state = {
    seed, rng,
    round: 1,
    turn: "player",
    phase: "title", // title | play | enemy | over
    keeperIndex,
    keeper,
    // Duel report card, shown on the win/loss screen.
    stats: { resonance: 0, harmony: 0, damage: 0, strikes: 0, cardsPlayed: 0 },
    player: makeSide(rng),
    enemy: makeSide(rng),
    playedThisTurn: [],
    resonanceUsed: false,
    harmonyUsed: false,
    heroPowerUsed: { player: false, enemy: false },
    winner: null,
    log: [],
  };
  state.enemy.hp = keeper.hp;
  state.enemy.maxHp = keeper.hp;
  state.enemy.shield = keeper.shield;
  // Drafted reward cards from earlier ladder wins join your deck.
  for (const id of opts.drafted || []) {
    if (CARD_BY_ID[id]) {
      const at = Math.floor(rng() * (state.player.deck.length + 1));
      state.player.deck.splice(at, 0, id);
    }
  }
  drawCards(state, "player", 4);
  drawCards(state, "enemy", 4);
  return state;
}

// After a ladder win: draft 1 of 3 strong cards into your deck for
// the next Keeper. Distinct, seeded, and biased to the big spirits
// and spells that swing a duel.
export function draftChoices(seed = (Math.random() * 1e9) | 0) {
  const rng = mulberry32(seed);
  const pool = Object.values(CARD_BY_ID).filter((c) => c.cost >= 4 || (c.atk || 0) >= 5);
  const picks = [];
  while (picks.length < 3 && pool.length) {
    picks.push(pool.splice(Math.floor(rng() * pool.length), 1)[0].id);
  }
  return picks;
}

export function other(who) {
  return who === "player" ? "enemy" : "player";
}

export function drawCards(state, who, count) {
  const side = state[who];
  const drawn = [];
  for (let i = 0; i < count; i++) {
    if (side.deck.length === 0) {
      side.fatigue += 1;
      damageHero(state, who, side.fatigue);
      state.log.push(`${who} is out of cards and takes ${side.fatigue} fatigue.`);
      continue;
    }
    const id = side.deck.pop();
    if (side.hand.length < HAND_MAX) {
      side.hand.push(id);
      drawn.push(id);
    } else {
      state.log.push(`${CARD_BY_ID[id].name} burned away — hand full.`);
    }
  }
  return drawn;
}

export function startTurn(state, who) {
  const side = state[who];
  side.sparksMax = Math.min(SPARKS_MAX, side.sparksMax + 1);
  side.sparks = side.sparksMax;
  for (const spirit of side.board) spirit.ready = true;
  state.playedThisTurn = [];
  state.resonanceUsed = false;
  state.harmonyUsed = false;
  state.heroPowerUsed[who] = false;
  drawCards(state, who, 1);
}

export function canPlay(state, who, handIndex) {
  const side = state[who];
  const id = side.hand[handIndex];
  if (!id) return { ok: false, why: "No such card." };
  const card = CARD_BY_ID[id];
  if (card.cost > side.sparks) return { ok: false, why: `Needs ${card.cost} sparks — you have ${side.sparks}.` };
  if (card.kind === "spirit" && side.board.length >= BOARD_MAX) {
    return { ok: false, why: "Your board is full (5 spirits)." };
  }
  return { ok: true, card };
}

// Plays a card. Returns a list of event strings the UI can announce.
export function playCard(state, who, handIndex) {
  const check = canPlay(state, who, handIndex);
  if (!check.ok) return { ok: false, why: check.why, events: [] };
  const side = state[who];
  const foe = state[other(who)];
  const card = check.card;
  side.hand.splice(handIndex, 1);
  if (who === "player") state.stats.cardsPlayed += 1;
  side.sparks -= card.cost;
  const events = [`${card.name} played.`];
  state.playedThisTurn.push(card.element);

  if (card.kind === "spirit") {
    const spirit = {
      uid: uidCounter++, cardId: card.id, name: card.name, element: card.element,
      atk: card.atk, hp: card.hp, maxHp: card.hp,
      keys: [...card.keys], ready: card.keys.includes("rush"), justPlayed: true,
    };
    side.board.push(spirit);
    if (card.keys.includes("ward")) { side.shield += 2; events.push("+2 shield."); }
    if (card.keys.includes("mend")) { healHero(state, who, 3); events.push("Healed 3."); }
    if (card.keys.includes("draw")) { drawCards(state, who, 1); events.push("Drew a card."); }
  } else {
    if (card.dmg) { const r = damageHero(state, other(who), card.dmg); if (who === "player") state.stats.damage += r.dealt; events.push(`${card.dmg} damage to the enemy hero.`); }
    if (card.shield) { side.shield += card.shield; events.push(`+${card.shield} shield.`); }
    if (card.buff) {
      for (const s of side.board) { s.atk += card.buff; s.hp += card.buff; s.maxHp += card.buff; }
      events.push(`Your spirits grow +${card.buff}/+${card.buff}.`);
    }
    if (card.dmgAll) {
      for (const s of foe.board) s.hp -= card.dmgAll;
      events.push(`${card.dmgAll} damage to every enemy spirit.`);
      sweepDead(state);
    }
  }

  // Resonance: the second card of one element in a turn kindles the
  // whole board. Harmony: three different elements draw a card.
  const counts = {};
  for (const el of state.playedThisTurn) counts[el] = (counts[el] || 0) + 1;
  if (!state.resonanceUsed && counts[card.element] === 2) {
    state.resonanceUsed = true;
    if (who === "player") state.stats.resonance += 1;
    for (const s of side.board) { s.atk += 1; s.hp += 1; s.maxHp += 1; }
    events.push(`RESONANCE — ${card.element} spirits kindle: board +1/+1.`);
  }
  if (!state.harmonyUsed && Object.keys(counts).length === 3) {
    state.harmonyUsed = true;
    if (who === "player") state.stats.harmony += 1;
    drawCards(state, who, 1);
    events.push("HARMONY — three elements in one turn: draw a card.");
  }

  checkWinner(state);
  return { ok: true, card, events };
}

// Lantern power, once per turn for 2 sparks: zap the enemy hero for
// 1, or ward yourself with 3 shield. The spend-or-save decision that
// makes leftover sparks matter.
export function heroPower(state, who, mode) {
  const side = state[who];
  if (state.heroPowerUsed[who]) return { ok: false, why: "Lantern power already used this turn.", events: [] };
  if (side.sparks < 2) return { ok: false, why: "Lantern power needs 2 sparks.", events: [] };
  side.sparks -= 2;
  state.heroPowerUsed[who] = true;
  const events = [];
  if (mode === "zap") {
    const r = damageHero(state, other(who), 1);
    if (who === "player") state.stats.damage += r.dealt;
    events.push("Lantern zap — 1 damage to the enemy hero.");
  } else {
    side.shield += 3;
    events.push("Lantern ward — +3 shield.");
  }
  checkWinner(state);
  return { ok: true, events };
}

export function damageHero(state, who, amount) {
  const side = state[who];
  const absorbed = Math.min(side.shield, amount);
  side.shield -= absorbed;
  side.hp -= amount - absorbed;
  return { absorbed, dealt: amount - absorbed };
}

export function healHero(state, who, amount) {
  const side = state[who];
  side.hp = Math.min(side.maxHp, side.hp + amount);
}

export function guardsOf(state, who) {
  return state[who].board.filter((s) => s.keys.includes("guard"));
}

// Legal strike targets for an attacker: guards first, else anything.
export function legalTargets(state, attackerWho) {
  const foeWho = other(attackerWho);
  const guards = guardsOf(state, foeWho);
  if (guards.length) return guards.map((s) => ({ type: "spirit", uid: s.uid }));
  return [
    ...state[foeWho].board.map((s) => ({ type: "spirit", uid: s.uid })),
    { type: "hero" },
  ];
}

// A spirit strikes a target. Both take damage; splash singes the
// target's neighbours for 1. Returns events for the UI.
export function strike(state, who, attackerUid, target) {
  const side = state[who];
  const foeWho = other(who);
  const foe = state[foeWho];
  const attacker = side.board.find((s) => s.uid === attackerUid);
  if (!attacker || !attacker.ready) return { ok: false, why: "That spirit cannot strike yet.", events: [] };
  const legal = legalTargets(state, who);
  const isLegal = legal.some((t) => t.type === target.type && t.uid === target.uid);
  if (!isLegal) return { ok: false, why: "A Guard spirit must be struck first.", events: [] };

  attacker.ready = false;
  if (who === "player") state.stats.strikes += 1;
  const events = [];
  if (target.type === "hero") {
    const { dealt } = damageHero(state, foeWho, attacker.atk);
    if (who === "player") state.stats.damage += dealt;
    events.push(`${attacker.name} strikes the hero for ${attacker.atk}.`);
    if (dealt === 0) events.push("The shield drank it all.");
  } else {
    const defender = foe.board.find((s) => s.uid === target.uid);
    defender.hp -= attacker.atk;
    attacker.hp -= defender.atk;
    events.push(`${attacker.name} hits ${defender.name} for ${attacker.atk}; takes ${defender.atk} back.`);
    if (attacker.keys.includes("splash")) {
      const idx = foe.board.indexOf(defender);
      for (const n of [foe.board[idx - 1], foe.board[idx + 1]]) {
        if (n) { n.hp -= 1; events.push(`Splash singes ${n.name} for 1.`); }
      }
    }
  }
  sweepDead(state);
  checkWinner(state);
  return { ok: true, events };
}

export function sweepDead(state) {
  for (const who of ["player", "enemy"]) {
    const side = state[who];
    const dead = side.board.filter((s) => s.hp <= 0);
    for (const s of dead) state.log.push(`${s.name} guttered out.`);
    side.board = side.board.filter((s) => s.hp > 0);
  }
}

export function checkWinner(state) {
  if (state.winner) return state.winner;
  const p = state.player.hp <= 0;
  const e = state.enemy.hp <= 0;
  if (p && e) state.winner = "draw";
  else if (e) state.winner = "player";
  else if (p) state.winner = "enemy";
  if (state.winner) state.phase = "over";
  return state.winner;
}

// --- the Keeper -------------------------------------------------------
// Readable by design: it telegraphs an intent, plays its biggest
// affordable spirits first, removes guards and lethal threats, and
// goes for the hero when it can finish the duel. You can counter it.

export function keeperIntent(state) {
  const foe = state.enemy;
  const playerBoardPower = state.player.board.reduce((n, s) => n + s.atk, 0);
  const affordable = foe.hand
    .map((id) => CARD_BY_ID[id])
    .filter((c) => c.cost <= Math.min(SPARKS_MAX, foe.sparksMax + 1));
  const lethal = foe.board.filter((s) => s.ready).reduce((n, s) => n + s.atk, 0)
    + affordable.reduce((n, c) => n + (c.dmg || 0), 0);
  if (lethal >= state.player.hp + state.player.shield) return "Intent: FINISHING BLOW — shield up!";
  if (playerBoardPower >= 7) return "Intent: clear your board";
  if (affordable.some((c) => c.kind === "spirit" && c.cost >= 4)) return "Intent: summon something big";
  if (foe.hp <= 10) return "Intent: mend and guard";
  return "Intent: build its board";
}

// One Keeper action at a time, so the UI can animate each step.
// Returns null when its turn is done.
export function keeperStep(state) {
  const foe = state.enemy;
  // 1. Play cards: biggest spirit first, spells when they matter.
  let best = -1;
  let bestScore = -1;
  foe.hand.forEach((id, i) => {
    const card = CARD_BY_ID[id];
    if (!canPlay(state, "enemy", i).ok) return;
    let score = card.cost;
    if (card.kind === "spell") {
      if (card.dmg && card.dmg >= state.player.hp + state.player.shield) score = 99;
      else if (card.dmgAll && state.player.board.length >= 2) score = 8;
      else if (card.shield && foe.hp <= 12) score = 6;
      else if (card.buff && foe.board.length >= 2) score = 7;
      else if (card.dmg) score = 5;
      else score = -1; // hold it
    }
    if (card.keys.includes("guard") && state.player.board.length >= 2) score += 2;
    if (score > bestScore) { bestScore = score; best = i; }
  });
  if (best >= 0 && bestScore >= 0) {
    const result = playCard(state, "enemy", best);
    return { type: "play", card: result.card, events: result.events };
  }

  // 1b. Lantern power: zap for lethal, ward when its light runs low.
  if (!state.heroPowerUsed.enemy && foe.sparks >= 2) {
    if (state.player.hp + state.player.shield <= 1) {
      const result = heroPower(state, "enemy", "zap");
      return { type: "power", mode: "zap", events: result.events };
    }
    if (foe.hp <= 9 && state.player.board.length >= 2) {
      const result = heroPower(state, "enemy", "ward");
      return { type: "power", mode: "ward", events: result.events };
    }
  }

  // 2. Strike: lethal first, then guards, then good trades, then face.
  const ready = foe.board.filter((s) => s.ready && s.atk > 0)
    .sort((a, b) => b.atk - a.atk);
  for (const attacker of ready) {
    const targets = legalTargets(state, "enemy");
    const heroTarget = targets.find((t) => t.type === "hero");
    const spiritTargets = targets
      .filter((t) => t.type === "spirit")
      .map((t) => state.player.board.find((s) => s.uid === t.uid))
      .filter(Boolean);
    let target = null;
    if (heroTarget && attacker.atk >= state.player.hp + state.player.shield) {
      target = heroTarget;
    } else if (spiritTargets.length) {
      const killable = spiritTargets.filter((s) => s.hp <= attacker.atk)
        .sort((a, b) => b.atk - a.atk)[0];
      const guard = spiritTargets.find((s) => s.keys.includes("guard"));
      if (guard) target = { type: "spirit", uid: (killable || guard).uid };
      else if (killable && (killable.atk >= 3 || attacker.hp <= killable.atk)) {
        target = { type: "spirit", uid: killable.uid };
      }
    }
    if (!target && heroTarget) target = heroTarget;
    if (!target && spiritTargets.length) {
      const weakest = [...spiritTargets].sort((a, b) => a.hp - b.hp)[0];
      target = { type: "spirit", uid: weakest.uid };
    }
    if (target) {
      const result = strike(state, "enemy", attacker.uid, target);
      return { type: "strike", attacker, target, events: result.events };
    }
  }
  return null;
}
