// What the pretend camera sees in the checks: made-up plates, drawn (drawn.js) and put behind each other as film. For Claude's checks
// only; no part of the app.
//   const { film, shoot } = require('./film'); const b = await shoot(await film(browser, [[PLATES.condenser, 1]]))
const fs = require('fs'), os = require('os'), path = require('path'), { chromium } = require('playwright'), { draw } = require('./drawn');
// scenes: [plate, how many frames, how far it slides over them in shares of the picture]. The browser plays 30 frames a second, round and round
// hand: the same plate a few times, a bit nearer, further or turned, each held long enough to be read, because a hand never holds twice the same
exports.hand = (p, n = 5, hold = 40) => Array.from({ length: n }, (_, i) => [{ ...p, far: (p.far || .74) * (1 + [0, .012, -.01, .02, -.018][i % 5]), turn: (p.turn || 0) + [0, .5, -.4, .3, -.6][i % 5] }, hold]);
exports.film = async (b, scenes, size = { w: 1080, h: 1440 }) => {
  const frames = [];
  for (const [p, n, slide] of scenes) {
    const still = await draw(b, { ...p, ...size, quality: 90 }); if (!slide) { for (let i = 0; i < n; i++) frames.push(still); continue; }
    const pg = await b.newPage({ viewport: { width: size.w, height: size.h } });
    await pg.setContent(`<body style="margin:0;background:#8c9094;overflow:hidden"><img src="data:image/jpeg;base64,${still.toString('base64')}">`);
    for (let i = 0; i < n; i++) { await pg.evaluate(x => { document.querySelector('img').style.transform = `translate(${x}px, ${x / 3}px)`; }, Math.round((i - n / 2) / n * slide * size.w)); frames.push(await pg.screenshot({ type: 'jpeg', quality: 80 })); }
    await pg.close();
  }
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'rc2-film-')), 'film.mjpeg'); fs.writeFileSync(file, Buffer.concat(frames)); return file;
};
// a browser whose camera plays that film
exports.shoot = file => chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--use-file-for-fake-video-capture=' + file] });
exports.tidy = file => fs.rmSync(path.dirname(file), { recursive: true, force: true });
