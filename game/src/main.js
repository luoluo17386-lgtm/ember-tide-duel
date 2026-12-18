// Ember & Tide — table UI: rendering, mouse and keyboard play, the
// Keeper's animated turn, overlays (title / rules / win / loss), and
// deterministic ?shot= states so screenshots show real renders.

import { CARD_BY_ID, ELEMENTS, cardArt, cardBack, heroArt } from "./cards.js";
import {
  newDuel, startTurn, canPlay, playCard, strike, legalTargets,
  keeperIntent, keeperStep, checkWinner, heroPower, BOARD_MAX,
} from "./engine.js";
import { sfx, setMuted, isMuted } from "./audio.js";

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const seedParam = Number(params.get("seed")) || undefined;

let state = newDuel(seedParam);
let selectedUid = null;
let busy = false;
let duelGeneration = 0;
let duelsWon = 0;
try { duelsWon = Number(localStorage.getItem("ember-tide-wins") || 0); } catch { duelsWon = 0; }

const ROUND_NAMES = ["First light", "Sparks rise", "The table warms", "Lanterns sway",
  "Ember weather", "Tide turning", "Full blaze", "Last light"];

function elStyle(element) {
  const e = ELEMENTS[element];
  return `--el-color:${e.color};--el-deep:${e.deep};--el-soft:${e.soft}`;
}

function cardFace(card, { spirit = null, playable = false, extra = "" } = {}) {
  const atk = spirit ? spirit.atk : card.atk;
  const hp = spirit ? spirit.hp : card.hp;
  const keys = (spirit ? spirit.keys : card.keys)
    .map((k) => `<span class="key-chip">${k}</span>`).join("");
  const stats = card.kind === "spirit"
    ? `<div class="stats"><span class="stat atk" title="Attack">⚔ ${atk}</span>` +
      `<span class="stat hp${spirit && hp < spirit.maxHp ? " hurt" : ""}" title="Health">♥ ${hp}</span></div>`
    : "";
  return `<div class="cost"><b>${card.cost}</b></div>
    <div class="glyph">${ELEMENTS[card.element].glyph}</div>
    <div class="art">${cardArt(card)}</div>
    <div class="cname">${card.name}</div>
    <div class="ckind">${ELEMENTS[card.element].label} ${card.kind}</div>
    <div class="ctext">${card.text}</div>
    ${keys ? `<div class="keys">${keys}</div>` : ""}${stats}`;
}

function render(message) {
  const p = state.player;
  const e = state.enemy;
  $("player-art").innerHTML = heroArt("player");
  $("enemy-art").innerHTML = heroArt("keeper");
  $("player-hp").textContent = Math.max(0, p.hp);
  $("enemy-hp").textContent = Math.max(0, e.hp);
  $("player-shield").textContent = `🛡 ${p.shield} shield`;
  $("enemy-shield").textContent = `🛡 ${e.shield} shield`;
  $("player-deck").textContent = `Deck ${p.deck.length} · Hand ${p.hand.length}`;
  $("enemy-deck").textContent = `Deck ${e.deck.length} · Hand ${e.hand.length}`;
  $("enemy-intent").textContent = keeperIntent(state);
  $("round-pill").textContent =
    `Round ${state.round} · ${ROUND_NAMES[Math.min(state.round - 1, ROUND_NAMES.length - 1)]}` +
    (duelsWon ? ` · ★ ${duelsWon} duel${duelsWon > 1 ? "s" : ""} won` : "");
  if (message) $("message").textContent = message;

  const combo = [];
  const counts = {};
  for (const el of state.playedThisTurn) counts[el] = (counts[el] || 0) + 1;
  for (const [el, n] of Object.entries(counts)) combo.push(`${ELEMENTS[el].glyph} ${el} ×${n}`);
  $("combo-banner").textContent = state.turn === "player" && combo.length
    ? `This turn: ${combo.join("  ")}${state.resonanceUsed ? "  🔥 RESONANCE" : ""}${state.harmonyUsed ? "  ✨ HARMONY" : ""}`
    : "🔥 Resonance · ✨ Harmony await";
  $("player-note").textContent = state.resonanceUsed
    ? "Resonance kindled this turn 🔥"
    : "Resonance: play 2 of one element";

  renderEnergy($("player-energy"), p);
  renderEnergy($("enemy-energy"), e);
  renderHand();
  renderBoard("player");
  renderBoard("enemy");
  $("btn-end").disabled = busy || state.phase !== "play" || state.turn !== "player";
  const powerReady = !busy && state.phase === "play" && state.turn === "player"
    && !state.heroPowerUsed.player && p.sparks >= 2;
  $("btn-zap").disabled = !powerReady;
  $("btn-ward").disabled = !powerReady;
  $("enemy-hero").classList.toggle("targetable",
    selectedUid !== null && legalTargets(state, "player").some((t) => t.type === "hero"));
}

function renderEnergy(node, side) {
  let sparks = "";
  for (let i = 0; i < side.sparksMax; i++) {
    sparks += `<span class="spark${i < side.sparks ? "" : " spent"}"></span>`;
  }
  node.innerHTML = `<div class="sparks-label">SPARKS</div>
    <div class="spark-row">${sparks || '<span class="spark spent"></span>'}</div>
    <div class="energy-count">${side.sparks} / ${side.sparksMax}</div>`;
}

function renderHand() {
  const hand = $("player-hand");
  hand.innerHTML = "";
  const n = state.player.hand.length;
  state.player.hand.forEach((id, i) => {
    const card = CARD_BY_ID[id];
    const playable = state.phase === "play" && state.turn === "player" && !busy
      && canPlay(state, "player", i).ok;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `card ${playable ? "playable" : "unplayable"}`;
    btn.style.cssText = elStyle(card.element);
    const tilt = n > 1 ? (i - (n - 1) / 2) * 3.2 : 0;
    const lift = n > 1 ? Math.abs(i - (n - 1) / 2) * 4 : 0;
    btn.style.transform = `rotate(${tilt}deg) translateY(${lift}px)`;
    btn.innerHTML = cardFace(card);
    btn.title = `${card.name} — ${card.text} (key ${i + 1})`;
    btn.setAttribute("aria-label", `Play ${card.name}, cost ${card.cost}. ${card.text}`);
    btn.addEventListener("click", () => onHandCard(i));
    hand.appendChild(btn);
  });
  const enemyHand = $("enemy-hand");
  enemyHand.innerHTML = "";
  state.enemy.hand.forEach((_, i) => {
    const back = document.createElement("div");
    back.className = "card back";
    const n2 = state.enemy.hand.length;
    const tilt = n2 > 1 ? (i - (n2 - 1) / 2) * -3 : 0;
    back.style.transform = `rotate(${tilt}deg)`;
    back.innerHTML = cardBack();
    enemyHand.appendChild(back);
  });
}

function renderBoard(who) {
  const node = $(who === "player" ? "player-board" : "enemy-board");
  node.innerHTML = "";
  const targets = selectedUid !== null && who === "enemy"
    ? legalTargets(state, "player").filter((t) => t.type === "spirit").map((t) => t.uid)
    : [];
  for (const spirit of state[who].board) {
    const card = CARD_BY_ID[spirit.cardId];
    const btn = document.createElement("button");
    btn.type = "button";
    btn.dataset.uid = spirit.uid;
    const classes = ["card"];
    if (spirit.justPlayed) classes.push("dealt");
    if (who === "player" && state.phase === "play" && state.turn === "player" && !busy) {
      classes.push(spirit.ready ? "ready" : "sleeping");
    }
    if (who === "player" && spirit.uid === selectedUid) classes.push("selected");
    if (targets.includes(spirit.uid)) classes.push("targetable");
    btn.className = classes.join(" ");
    btn.style.cssText = elStyle(card.element);
    btn.innerHTML = cardFace(card, { spirit });
    btn.title = `${spirit.name} — ⚔ ${spirit.atk} ♥ ${spirit.hp}${spirit.keys.length ? " · " + spirit.keys.join(", ") : ""}`;
    btn.setAttribute("aria-label", btn.title);
    btn.addEventListener("click", () => onBoardSpirit(who, spirit.uid));
    node.appendChild(btn);
    spirit.justPlayed = false;
  }
}

// --- effects ----------------------------------------------------------

function tablePos(node) {
  const table = $("table").getBoundingClientRect();
  const r = node.getBoundingClientRect();
  return { x: r.left + r.width / 2 - table.left, y: r.top + r.height / 2 - table.top };
}

function floatText(node, text, cls = "") {
  if (!node) return;
  const { x, y } = tablePos(node);
  const span = document.createElement("span");
  span.className = `float-num ${cls}`;
  span.textContent = text;
  span.style.left = `${x}px`;
  span.style.top = `${y}px`;
  $("fx").appendChild(span);
  setTimeout(() => span.remove(), 1100);
}

function burst(node, color = "#ffd166", count = 14) {
  if (!node) return;
  const { x, y } = tablePos(node);
  for (let i = 0; i < count; i++) {
    const bit = document.createElement("span");
    bit.className = "spark-bit";
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const dist = 44 + Math.random() * 58;
    bit.style.left = `${x}px`;
    bit.style.top = `${y}px`;
    bit.style.background = color;
    bit.style.boxShadow = `0 0 9px ${color}`;
    bit.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
    bit.style.setProperty("--dy", `${Math.sin(angle) * dist - 22}px`);
    $("fx").appendChild(bit);
    setTimeout(() => bit.remove(), 800);
  }
}

function boardNode(who, uid) {
  return $(who === "player" ? "player-board" : "enemy-board")
    .querySelector(`[data-uid="${uid}"]`);
}

function shake(node) {
  if (!node) return;
  node.classList.remove("shaking");
  void node.offsetWidth;
  node.classList.add("shaking");
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// --- player actions ---------------------------------------------------

function announceEvents(events, fallback) {
  const special = events.find((ev) => ev.startsWith("RESONANCE") || ev.startsWith("HARMONY"));
  if (special) {
    sfx[special.startsWith("RESONANCE") ? "resonance" : "harmony"]();
    return special;
  }
  return events[events.length - 1] || fallback;
}

async function onHandCard(index) {
  if (busy || state.phase !== "play" || state.turn !== "player") return;
  const check = canPlay(state, "player", index);
  if (!check.ok) {
    sfx.denied();
    render(check.why);
    return;
  }
  const card = check.card;
  const before = {
    enemyHp: state.enemy.hp, playerHp: state.player.hp,
    playerShield: state.player.shield,
  };
  const result = playCard(state, "player", index);
  selectedUid = null;
  if (card.kind === "spell") sfx.spell(card.element); else sfx.play(card.element);
  render(announceEvents(result.events, `${card.name} played.`));
  if (state.enemy.hp < before.enemyHp) {
    floatText($("enemy-hero"), `-${before.enemyHp - state.enemy.hp}`);
    burst($("enemy-hero"), ELEMENTS[card.element].color);
    shake($("enemy-hero"));
  }
  if (state.player.hp > before.playerHp) floatText($("player-hero"), `+${state.player.hp - before.playerHp}`, "good");
  if (state.player.shield > before.playerShield) {
    floatText($("player-hero"), `🛡 +${state.player.shield - before.playerShield}`, "info");
    sfx.shield();
  }
  const newest = state.player.board[state.player.board.length - 1];
  if (card.kind === "spirit" && newest) burst(boardNode("player", newest.uid), ELEMENTS[card.element].color, 10);
  if (checkWinner(state)) return endDuel();
}

async function onBoardSpirit(who, uid) {
  if (busy || state.phase !== "play" || state.turn !== "player") return;
  if (who === "player") {
    const spirit = state.player.board.find((s) => s.uid === uid);
    if (!spirit) return;
    if (!spirit.ready) {
      sfx.denied();
      render(`${spirit.name} is still gathering itself — it strikes next turn (Rush spirits strike at once).`);
      return;
    }
    selectedUid = selectedUid === uid ? null : uid;
    sfx.draw();
    render(selectedUid
      ? `${spirit.name} ready — click an enemy spirit${legalTargets(state, "player").some((t) => t.type === "hero") ? " or the Keeper" : " (Guard first!)"}.`
      : "Your move — play a card, then strike.");
    return;
  }
  if (selectedUid === null) {
    render("Pick one of your ready (green-ringed) spirits first, then its target.");
    return;
  }
  await doStrike("player", selectedUid, { type: "spirit", uid });
}

async function doStrike(who, attackerUid, target) {
  const foeWho = who === "player" ? "enemy" : "player";
  const attackerNode = boardNode(who, attackerUid);
  const targetNode = target.type === "hero"
    ? $(foeWho === "player" ? "player-hero" : "enemy-hero")
    : boardNode(foeWho, target.uid);
  const attacker = state[who].board.find((s) => s.uid === attackerUid);
  if (attackerNode) {
    attackerNode.style.setProperty("--lunge", who === "player" ? "-30px" : "30px");
    attackerNode.classList.add("lunging");
  }
  sfx.strike();
  await wait(210);
  const foeHpBefore = state[foeWho].hp;
  const result = strike(state, who, attackerUid, target);
  selectedUid = null;
  render(announceEvents(result.events, "Strike!"));
  shake(targetNode);
  if (targetNode) burst(targetNode, "#ff8a5d", 12);
  if (target.type === "hero" && state[foeWho].hp < foeHpBefore) {
    floatText(targetNode, `-${foeHpBefore - state[foeWho].hp}`);
    sfx.hurt();
  } else if (attacker) {
    floatText(targetNode, `-${attacker.atk}`);
  }
  if (state.log.some((line) => line.includes("guttered"))) sfx.death();
  state.log = [];
  if (checkWinner(state)) return endDuel();
}

$("enemy-hero").addEventListener("click", async () => {
  if (busy || state.phase !== "play" || state.turn !== "player" || selectedUid === null) return;
  if (!legalTargets(state, "player").some((t) => t.type === "hero")) {
    sfx.denied();
    render("A Guard spirit blocks the way — strike it first.");
    return;
  }
  await doStrike("player", selectedUid, { type: "hero" });
});

// --- turn flow --------------------------------------------------------

async function endPlayerTurn() {
  if (busy || state.phase !== "play" || state.turn !== "player") return;
  const generation = duelGeneration;
  busy = true;
  selectedUid = null;
  state.turn = "enemy";
  state.phase = "enemy";
  startTurn(state, "enemy");
  sfx.turn();
  render("The Keeper stirs…");
  await wait(650);
  if (generation !== duelGeneration) return;
  let guard = 0;
  while (!checkWinner(state) && guard++ < 24) {
    if (generation !== duelGeneration) return;
    const step = keeperStep(state);
    if (!step) break;
    if (step.type === "play") {
      if (step.card.kind === "spell") sfx.spell(step.card.element);
      else sfx.play(step.card.element);
      render(`Keeper: ${announceEvents(step.events, step.card.name)}`);
      const newest = state.enemy.board[state.enemy.board.length - 1];
      if (step.card.kind === "spirit" && newest) {
        burst(boardNode("enemy", newest.uid), ELEMENTS[step.card.element].color, 10);
      }
      await wait(720);
    } else if (step.type === "power") {
      if (step.mode === "zap") {
        sfx.spell("star");
        render(`Keeper: ${step.events[0]}`);
        burst($("player-hero"), "#b78cff", 16);
        shake($("player-hero"));
        floatText($("player-hero"), "-1");
      } else {
        sfx.shield();
        render(`Keeper: ${step.events[0]}`);
        floatText($("enemy-hero"), "🛡 +3", "info");
      }
      await wait(650);
    } else {
      const foeHpBefore = state.player.hp;
      const attackerNode = boardNode("enemy", step.attacker.uid);
      if (attackerNode) {
        attackerNode.style.setProperty("--lunge", "30px");
        attackerNode.classList.add("lunging");
      }
      sfx.strike();
      await wait(240);
      render(`Keeper: ${step.events[step.events.length - 1] || "strikes!"}`);
      const targetNode = step.target.type === "hero"
        ? $("player-hero") : boardNode("player", step.target.uid);
      shake(targetNode);
      if (targetNode) burst(targetNode, "#ff8a5d", 12);
      if (step.target.type === "hero" && state.player.hp < foeHpBefore) {
        floatText($("player-hero"), `-${foeHpBefore - state.player.hp}`);
        sfx.hurt();
      }
      await wait(620);
    }
  }
  if (checkWinner(state)) { busy = false; return endDuel(); }
  state.round += 1;
  state.turn = "player";
  state.phase = "play";
  startTurn(state, "player");
  busy = false;
  sfx.draw();
  render(`Round ${state.round} — your sparks refill to ${state.player.sparksMax}. Play, resonate, strike!`);
}

$("btn-end").addEventListener("click", endPlayerTurn);

function onHeroPower(mode) {
  if (busy || state.phase !== "play" || state.turn !== "player") return;
  const enemyHpBefore = state.enemy.hp;
  const result = heroPower(state, "player", mode);
  if (!result.ok) { sfx.denied(); render(result.why); return; }
  if (mode === "zap") {
    sfx.spell("ember");
    render(result.events[0]);
    burst($("enemy-hero"), "#ffb347", 16);
    shake($("enemy-hero"));
    if (state.enemy.hp < enemyHpBefore) floatText($("enemy-hero"), "-1");
  } else {
    sfx.shield();
    render(result.events[0]);
    floatText($("player-hero"), "🛡 +3", "info");
    burst($("player-hero"), "#7fe0f7", 12);
  }
  if (checkWinner(state)) endDuel();
}
$("btn-zap").addEventListener("click", () => onHeroPower("zap"));
$("btn-ward").addEventListener("click", () => onHeroPower("ward"));

// --- overlays ---------------------------------------------------------

function showOverlay(html) {
  $("overlay-card").innerHTML = html;
  $("overlay").hidden = false;
}
function hideOverlay() { $("overlay").hidden = true; }

function fanCards(ids) {
  return `<div class="title-fan">${ids.map((id, i) => {
    const card = CARD_BY_ID[id];
    const tilt = (i - (ids.length - 1) / 2) * 7;
    return `<div class="card" style="${elStyle(card.element)};transform:rotate(${tilt}deg) translateY(${Math.abs(i - (ids.length - 1) / 2) * 9}px)">${cardFace(card)}</div>`;
  }).join("")}</div>`;
}

function showTitle() {
  state.phase = "title";
  showOverlay(`
    <h1>EMBER <span class="amp">&amp;</span> TIDE</h1>
    <p class="tagline">A lantern card duel against the Keeper of the last light.<br>
    Four elements. One table. Keep your flame alive.</p>
    ${fanCards(["cinder-fox", "abyss-whale", "elder-oak", "void-dragon", "phoenix-moth"])}
    <div class="how-grid">
      <div><b>⚔ Play &amp; strike</b>Spend sparks to summon spirits, then click a ready spirit and its target. Guard spirits must be struck first.</div>
      <div><b>🔥 Resonance · ✨ Harmony</b>Two cards of one element in a turn kindle your whole board +1/+1. Three different elements draw a card.</div>
      <div><b>👁 Read the Keeper</b>Its intent is written under its portrait every turn. Shield the finishing blow, trade into its guards, race it down.</div>
    </div>
    <button class="big-btn" id="btn-start" type="button">Light the lantern — duel!</button>
    <p class="tagline" style="font-size:14px;margin-top:12px">Keyboard: 1–7 play a card · Enter ends the turn · H rules · M sound</p>`);
  $("btn-start").addEventListener("click", startDuel);
}

function showRules() {
  const wasPhase = state.phase;
  showOverlay(`
    <h1 style="font-size:38px">How the duel works</h1>
    <div class="rules-body"><ul>
      <li><b>Goal:</b> bring the Keeper from 26 light to 0 before it does the same to you. Shield absorbs damage first.</li>
      <li><b>Sparks:</b> your energy grows by 1 each round (max 7) and refills. Card costs sit in the gold drop, top-left.</li>
      <li><b>Spirits</b> stay on the board (max ${BOARD_MAX}) with ⚔ attack and ♥ health. They strike from the turn after they arrive — <b>Rush</b> spirits strike at once. Striking a spirit deals your ⚔ and takes its ⚔ back.</li>
      <li><b>Guard</b> spirits must be struck before anything behind them. <b>Splash</b> singes neighbours for 1. <b>Mend</b> heals 3, <b>Ward</b> shields 2, some spirits draw a card on arrival.</li>
      <li><b>🔥 Resonance:</b> the 2nd card of one element in a turn gives your whole board +1/+1. <b>✨ Harmony:</b> 3 different elements in a turn draws a card. Both can fire in one big turn.</li>
      <li><b>Lantern power:</b> once per turn, 2 sparks zap the Keeper for 1 or ward you with +3 shield. The Keeper uses it too — watch for the finishing zap.</li>
      <li><b>The Keeper</b> telegraphs its intent under its portrait. It removes guards, trades into big threats, and goes for lethal when it sees it — counter it.</li>
      <li>Out of cards? Fatigue bites harder every draw. Finish the duel.</li>
    </ul></div>
    <button class="big-btn" id="btn-close-rules" type="button">Back to the table</button>`);
  $("btn-close-rules").addEventListener("click", () => {
    hideOverlay();
    if (wasPhase === "title") showTitle();
  });
}

function endDuel() {
  state.phase = "over";
  busy = false;
  const won = state.winner === "player";
  const draw = state.winner === "draw";
  if (won) {
    duelsWon += 1;
    try { localStorage.setItem("ember-tide-wins", String(duelsWon)); } catch { /* private mode */ }
    sfx.win();
  } else if (!draw) sfx.lose();
  render(won ? "The Keeper's lantern gutters out — you win!" : draw ? "Both lanterns gutter out together." : "Your lantern gutters out…");
  const stats = `<div class="end-stats">
      <span>♥ Your light: ${Math.max(0, state.player.hp)}</span>
      <span>♥ Keeper: ${Math.max(0, state.enemy.hp)}</span>
      <span>Round ${state.round}</span>
      <span>★ Duels won: ${duelsWon}</span></div>`;
  showOverlay(won ? `
      <div class="end-emoji">🏮</div>
      <h1>VICTORY!</h1>
      <p class="tagline">The Keeper bows, and the harbour lights come back one by one.<br>Your lantern burns brightest tonight.</p>
      ${fanCards(["phoenix-moth", "comet-hound", "elder-oak"])}
      ${stats}
      <button class="big-btn" id="btn-again" type="button">Duel again — new shuffle</button>`
    : draw ? `
      <div class="end-emoji">🌗</div>
      <h1>A SHARED DUSK</h1>
      <p class="tagline">Both lanterns gutter out in the same breath. The Keeper almost smiles.</p>
      ${stats}
      <button class="big-btn" id="btn-again" type="button">Duel again — new shuffle</button>`
    : `
      <div class="end-emoji">🌑</div>
      <h1>THE LIGHT FADES</h1>
      <p class="tagline">The Keeper gathers your sparks into its lantern, gently, almost kindly.<br>Resonate earlier. Guard the finishing blow. Try again.</p>
      ${fanCards(["void-dragon", "abyss-whale", "kiln-golem"])}
      ${stats}
      <button class="big-btn" id="btn-again" type="button">Relight &amp; duel again</button>`);
  $("btn-again").addEventListener("click", () => { newGame(); startDuel(); });
}

function newGame() {
  duelGeneration += 1;
  state = newDuel(seedParam ? seedParam + Math.floor(Math.random() * 100000) : undefined);
  selectedUid = null;
  busy = false;
}

function startDuel() {
  hideOverlay();
  state.phase = "play";
  state.turn = "player";
  state.player.sparksMax = 0;
  startTurn(state, "player");
  sfx.heal();
  render("Round 1 — you have 1 spark. A 1-cost spirit starts the story.");
}

// --- chrome: lanterns, buttons, keys ----------------------------------

function placeLanterns() {
  const spots = [
    [30, 2], [42, 0], [58, 1], [68, 3], [20, 5], [79, 5],
  ];
  $("lanterns").innerHTML = spots.map(([x, y], i) =>
    `<span class="lantern" style="left:${x}%;top:${y + 44}px;animation-delay:${i * 0.7}s;transform:scale(${0.75 + (i % 3) * 0.22})"></span>`).join("");
}

$("btn-restart").addEventListener("click", () => { newGame(); showTitle(); render("A fresh duel awaits."); });
$("btn-help").addEventListener("click", showRules);
$("btn-sound").addEventListener("click", () => {
  const muted = setMuted(!isMuted());
  $("btn-sound").textContent = muted ? "♪ Muted" : "♪ Sound";
});

document.addEventListener("keydown", (ev) => {
  if (ev.key === "Enter" && $("overlay").hidden) { endPlayerTurn(); return; }
  if (ev.key.toLowerCase() === "h") { showRules(); return; }
  if (ev.key.toLowerCase() === "m") { $("btn-sound").click(); return; }
  if (ev.key.toLowerCase() === "r" && $("overlay").hidden) { newGame(); showTitle(); render(); return; }
  const n = Number(ev.key);
  if (n >= 1 && n <= 7 && $("overlay").hidden) onHandCard(n - 1);
});

// --- screenshot states: real renders of preset duel moments -----------

function spiritFrom(id, atkBonus = 0, hpBonus = 0, ready = true) {
  const card = CARD_BY_ID[id];
  return {
    uid: Math.floor(Math.random() * 1e9) + 7, cardId: id, name: card.name,
    element: card.element, atk: card.atk + atkBonus,
    hp: card.hp + hpBonus, maxHp: card.hp + hpBonus,
    keys: [...card.keys], ready, justPlayed: false,
  };
}

function shotState(kind) {
  state = newDuel(20261218);
  state.phase = "play";
  state.turn = "player";
  if (kind === "cover" || kind === "battle") {
    state.round = 6;
    state.player.hp = 17; state.player.shield = 4;
    state.enemy.hp = 14; state.enemy.shield = 2;
    state.player.sparksMax = 6; state.player.sparks = 3;
    state.enemy.sparksMax = 6; state.enemy.sparks = 1;
    state.player.board = [
      spiritFrom("kiln-golem", 1, 1), spiritFrom("storm-eel", 1, 0),
      spiritFrom("thorn-dryad", 1, 1), spiritFrom("comet-hound", 0, 0),
    ];
    state.enemy.board = [
      spiritFrom("reef-turtle", 0, -2), spiritFrom("ember-imp", 1, 1),
      spiritFrom("moon-owl", 0, 0), spiritFrom("abyss-whale", 0, -3),
    ];
    state.player.hand = ["phoenix-moth", "riptide", "sprout-cat", "supernova", "pollen-bee"];
    state.enemy.hand = ["flare-up", "elder-oak", "star-sparrow", "overgrowth"];
    state.player.deck = state.player.deck.slice(0, 16);
    state.enemy.deck = state.enemy.deck.slice(0, 17);
    state.playedThisTurn = ["ember", "ember", "tide"];
    state.resonanceUsed = true;
    state.harmonyUsed = false;
    render("🔥 RESONANCE kindled! Comet Hound is ready — strike the Guard, or finish the Keeper?");
    const hound = state.player.board[3];
    selectedUid = hound.uid;
    render("🔥 RESONANCE! Comet Hound ready — Guard turtle blocks the Keeper.");
    burst(boardNode("player", state.player.board[0].uid), "#ff7a3c", 16);
    burst(boardNode("enemy", state.enemy.board[3].uid), "#2fb7d8", 14);
    floatText($("enemy-hero"), "-3");
    return;
  }
  if (kind === "win" || kind === "lose") {
    state.round = 8;
    state.player.board = [spiritFrom("phoenix-moth", 1, 1), spiritFrom("elder-oak"), spiritFrom("comet-hound")];
    state.enemy.board = [spiritFrom("reef-turtle", 0, -4), spiritFrom("ember-imp")];
    state.player.hand = ["flare-up", "sprout-cat"];
    state.enemy.hand = ["riptide"];
    state.player.sparksMax = 7; state.player.sparks = 2;
    state.enemy.sparksMax = 7; state.enemy.sparks = 0;
    if (kind === "win") { state.player.hp = 9; state.enemy.hp = 0; state.winner = "player"; }
    else { state.player.hp = 0; state.enemy.hp = 11; state.winner = "enemy"; }
    render();
    endDuel();
    return;
  }
  render("Your move — play a card, then strike.");
  showTitle();
}

placeLanterns();
const shot = params.get("shot");
if (shot) {
  shotState(shot);
} else {
  render("Welcome to the lantern table.");
  showTitle();
}
