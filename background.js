(() => {
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
const LOOK = [["#pin", "#d3d3d2", "#bdbdbb"], ["#work", "#1b1b1b", "#2b2b2a"], [".about", "#d5d5d4", "#c8c8c6"], [".contact", "#d6412e", "#c63926"]];
const css = document.createElement("style");
css.textContent = "#pin,#work,.about,.contact{isolation:isolate;position:relative}#pin{position:sticky}.bg{position:absolute;inset:0;z-index:-1;pointer-events:none}.bg canvas{position:sticky;top:0;width:100%;height:100vh;height:min(100vh,100%)}";
document.head.append(css);
const layers = LOOK.map(([s, clip, line]) => {
const host = document.querySelector(s), box = document.createElement("div"), c = document.createElement("canvas");
box.className = "bg"; box.setAttribute("aria-hidden", "true"); box.append(c); host.prepend(box);
return { host, c, g: c.getContext("2d"), clip, line };
});
const rnd = n => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
const CUTS = [310, 170, 420, 120, 240, 90, 360, 200, 150, 280], LOOP = CUTS.reduce((a, b) => a + b);
let mx = -9999, my = -9999, last = 0;
addEventListener("pointermove", e => { if (e.pointerType !== "touch") { mx = e.clientX; my = e.clientY; } }, { passive: true });
function draw(l, t) {
const w = l.c.clientWidth, h = l.c.clientHeight, d = Math.min(devicePixelRatio || 1, 1.5), g = l.g;
if (!w || !h) return;
const W = Math.round(w * d), Hh = Math.round(h * d);
if (l.c.width !== W || l.c.height !== Hh) { l.c.width = W; l.c.height = Hh; }
g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
const top = l.c.getBoundingClientRect().top, k = w < 760 ? .72 : 1, V = 104 * k, A = 72 * k, GAP = 8;
const clips = new Path2D(), lines = new Path2D(), beat = Math.pow(1 - (t * 1.6) % 1, 3);
let y = -V * .45;
for (let r = 0; y < h; r++) {
const film = r % 2 === 0, th = film ? V : A;
const off = t * (film ? 13 : 21) + scrollY * (film ? .1 : .17) + r * 733;
let i = 0, x = -(off % LOOP), n = Math.floor(off / LOOP) * CUTS.length;
for (; x < w; i++, n++) {
const len = CUTS[(i + r * 3) % CUTS.length];
if (x + len > 0 && rnd(n % 40 + r * 9) > .32) {
clips.roundRect(x, y, len - 5, th, 5);
if (film) {
for (let f = V * .5625; f < len - 12; f += V * .5625) lines.rect(x + f, y + 7, 1.2, th - 14);
} else {
const mid = y + th / 2;
for (let b = 8, j = 0; b < len - 12; b += 6, j++) {
const s = (n % 40) * 97 + j, env = .35 + .65 * Math.abs(Math.sin(s * .13 + r));
const dx = x + b - mx, dy = mid + top - my, near = Math.exp(-(dx * dx) / 14000 - (dy * dy) / 9000);
const a = Math.min(1, env * (.25 + .6 * rnd(s)) * (.82 + .3 * beat) + near * (.35 + .3 * rnd(s + 5))) * (th / 2 - 6);
lines.rect(x + b, mid - a, 2.4, a * 2);
}
}
}
x += len;
}
y += th + GAP;
}
g.fillStyle = l.clip; g.fill(clips);
g.fillStyle = l.line; g.fill(lines);
}
const all = t => layers.forEach(l => { const r = l.host.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) draw(l, t); });
function tick(ms) {
requestAnimationFrame(tick);
if (ms - last < 32 || document.querySelector("dialog[open]")) return;
last = ms; all(ms / 1000 + 40);
}
if (calm) { const still = () => all(40); still(); addEventListener("scroll", still, { passive: true }); addEventListener("resize", still); }
else requestAnimationFrame(tick);
})();
