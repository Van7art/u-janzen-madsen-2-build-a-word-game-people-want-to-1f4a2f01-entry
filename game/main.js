// Compound Forge — boot: wire the buttons and keyboard, and render the
// screenshot presets (?shot=play|chain|over) the maker uses for the entry's
// screenshots. With no preset the game opens on its how-to-play screen.
document.getElementById('startBtn').onclick = startGame;
document.getElementById('againBtn').onclick = startGame;

document.addEventListener('keydown', e => {
  if (!playing) return;
  if (e.key === 'Escape') { selected = []; renderTray(); return; }
  if (e.key === 'Enter' && selected.length === 2) { attemptForge(); return; }
  if (/^[a-zA-Z]$/.test(e.key)) pickTileByLetter(e.key.toUpperCase());
});

// Static states for screenshots — the timer never runs in these.
function showPlayPreset() {
  score = 260; forged = ['SUNFLOWER', 'RAINBOW', 'FIREFLY']; chain = 2; bestChain = 2; level = 2;
  tray = ['SUN', 'FLOWER', 'MOON', 'LIGHT', 'SEA', 'SHELL', 'FIREFLY', 'WORK'];
  document.getElementById('howto').style.display = 'none';
  document.getElementById('play').style.display = 'block';
  selected = [0];
  renderTray();
  renderHud();
  forgeMessage('<div class="big">&#9874; FIREFLY!</div><div class="hint">+120 points &mdash; CHAIN x2! Pick two more tiles.</div>');
}

function showChainPreset() {
  score = 610; forged = ['SUNFLOWER', 'RAINBOW', 'FIREFLY', 'SUNFLOWERSEED']; chain = 3; bestChain = 3; level = 3;
  tray = ['SUNFLOWER', 'SEED', 'MOON', 'LIGHT', 'SEA', 'SHELL', 'RAIN', 'BOW'];
  document.getElementById('howto').style.display = 'none';
  document.getElementById('play').style.display = 'block';
  selected = [0, 1];
  renderTray();
  renderHud();
  forgeMessage('<div class="big">&#9874; SUNFLOWERSEED!</div><div class="hint">+260 points &mdash; CHAIN x3! A forged word forged again.</div>');
}

function showOverPreset() {
  score = 480; forged = ['SUNFLOWER', 'RAINBOW', 'FIREFLY', 'MOONLIGHT', 'SEASHELL'];
  bestChain = 3; level = 3;
  document.getElementById('howto').style.display = 'none';
  document.getElementById('over').style.display = 'block';
  document.getElementById('finalScore').textContent = score;
  document.getElementById('finalStats').innerHTML =
    'You forged <b>5</b> words &middot; best chain <b>x3</b> &middot; reached level <b>3</b>';
  document.getElementById('finalBook').innerHTML =
    'Your forge book: SUNFLOWER, RAINBOW, FIREFLY, MOONLIGHT, SEASHELL';
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot === 'play') showPlayPreset();
else if (shot === 'chain') showChainPreset();
else if (shot === 'over') showOverPreset();
