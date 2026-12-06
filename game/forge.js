// Compound Forge — the game: deal tiles, forge pairs into compound words,
// score chains, lose hearts on bad pairs, race a 90-second clock.
const ROUND_SECONDS = 90;
const TRAY_SIZE = 8;
const MAX_HEARTS = 3;

let tray = [];        // word tiles currently on the table
let selected = [];    // indexes of the two tiles the player picked
let score = 0;
let hearts = MAX_HEARTS;
let timeLeft = ROUND_SECONDS;
let level = 1;
let forged = [];      // compound words made this round, in order
let chain = 0;        // current chain of forges that reuse a forged word
let bestChain = 0;
let timer = null;
let playing = false;

function findCompound(a, b) {
  return COMPOUNDS.find(c => (c[0] === a && c[1] === b) || (c[0] === b && c[1] === a));
}

function solvablePairs(t) {
  let n = 0;
  for (let i = 0; i < t.length; i++)
    for (let j = i + 1; j < t.length; j++)
      if (findCompound(t[i], t[j])) n++;
  return n;
}

// Deal a fresh tray: seed it with the parts of two real compounds so the
// player always has something to forge, then fill with random parts.
function dealTray() {
  const picks = [...COMPOUNDS].sort(() => Math.random() - 0.5).slice(0, 2);
  tray = [...new Set(picks.flatMap(c => [c[0], c[1]]))];
  while (tray.length < TRAY_SIZE) {
    const p = PARTS[Math.floor(Math.random() * PARTS.length)];
    if (!tray.includes(p)) tray.push(p);
  }
  tray.sort(() => Math.random() - 0.5);
}

function renderTray() {
  const el = document.getElementById('tray');
  el.innerHTML = '';
  tray.forEach((t, i) => {
    const d = document.createElement('div');
    d.className = 'tile' + (selected.includes(i) ? ' sel' : '');
    d.textContent = t;
    d.onclick = () => clickTile(i);
    el.appendChild(d);
  });
}

function renderHud() {
  document.getElementById('score').textContent = score;
  document.getElementById('time').textContent = timeLeft;
  document.getElementById('level').textContent = level;
  document.getElementById('timebar').style.width = (timeLeft / ROUND_SECONDS * 100) + '%';
  document.getElementById('hearts').innerHTML = '&#10084;'.repeat(hearts) + '&#9825;'.repeat(MAX_HEARTS - hearts);
  document.getElementById('book').innerHTML = forged.length
    ? forged.map(w => '<span>' + w + '</span>').join('')
    : 'Nothing yet. Strike the anvil!';
}

function forgeMessage(html) { document.getElementById('forge').innerHTML = html; }

function clickTile(i) {
  if (!playing) return;
  if (selected.includes(i)) { selected = selected.filter(x => x !== i); renderTray(); return; }
  selected.push(i);
  if (selected.length === 2) attemptForge();
  renderTray();
}

// Keyboard play: type a letter to pick the first tile starting with it,
// Enter forges the picked pair, Esc clears the pick.
function pickTileByLetter(letter) {
  if (!playing) return;
  const idx = tray.findIndex((t, i) => !selected.includes(i) && t.startsWith(letter));
  if (idx >= 0) clickTile(idx);
}

function attemptForge() {
  const [i, j] = selected;
  const a = tray[i], b = tray[j];
  selected = [];
  const hit = findCompound(a, b);
  if (hit) {
    const word = hit[2];
    const chained = forged.includes(a) || forged.includes(b);
    chain = chained ? chain + 1 : 1;
    bestChain = Math.max(bestChain, chain);
    const pts = (50 + word.length * 10) * chain;
    score += pts;
    if (!forged.includes(word)) forged.push(word);
    forgeMessage('<div class="big">&#9874; ' + word + '!</div><div class="hint">+' + pts +
      ' points' + (chain > 1 ? ' &mdash; CHAIN x' + chain + '!' : '') + '</div>');
    // The forged word becomes a tile (the twist); the other used tile is
    // replaced by a fresh part, so the tray keeps offering new forges.
    tray[i] = word;
    tray[j] = PARTS[Math.floor(Math.random() * PARTS.length)];
    if (forged.length % 4 === 0) {
      level++;
      timeLeft = Math.min(ROUND_SECONDS, timeLeft + 15);
      forgeMessage('<div class="big">&#11014; LEVEL ' + level + '! +15s</div><div class="hint">' +
        word + ' forged &mdash; +' + pts + ' points</div>');
    }
    if (solvablePairs(tray) === 0) dealTray();
  } else {
    hearts--;
    chain = 0;
    forgeMessage('<div class="bad">&#10007; ' + a + ' + ' + b + ' is not a word&hellip;</div>' +
      '<div class="hint">Those two don&rsquo;t join. Try another pair!</div>');
    const tiles = document.querySelectorAll('.tile');
    [i, j].forEach(k => tiles[k] && tiles[k].classList.add('shake'));
    if (hearts <= 0) { renderTray(); renderHud(); return endGame(); }
  }
  renderTray();
  renderHud();
}

function startGame() {
  score = 0; hearts = MAX_HEARTS; timeLeft = ROUND_SECONDS; level = 1;
  forged = []; chain = 0; bestChain = 0; selected = [];
  dealTray();
  document.getElementById('howto').style.display = 'none';
  document.getElementById('over').style.display = 'none';
  document.getElementById('play').style.display = 'block';
  forgeMessage('<div class="hint">Pick two tiles to forge a compound word.</div>');
  renderTray();
  renderHud();
  playing = true;
  clearInterval(timer);
  timer = setInterval(() => {
    timeLeft--;
    renderHud();
    if (timeLeft <= 0) endGame();
  }, 1000);
}

function endGame() {
  playing = false;
  clearInterval(timer);
  document.getElementById('play').style.display = 'none';
  document.getElementById('over').style.display = 'block';
  document.getElementById('finalScore').textContent = score;
  document.getElementById('finalStats').innerHTML =
    'You forged <b>' + forged.length + '</b> word' + (forged.length === 1 ? '' : 's') +
    ' &middot; best chain <b>x' + bestChain + '</b> &middot; reached level <b>' + level + '</b>';
  document.getElementById('finalBook').innerHTML = forged.length
    ? 'Your forge book: ' + forged.join(', ')
    : 'No words this time &mdash; the anvil waits.';
}
