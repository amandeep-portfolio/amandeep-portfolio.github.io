(() => {
if (!matchMedia("(hover:hover) and (pointer:fine)").matches) return;
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
const INK = "#141414", RED = "#df4633", HOT = "#ffb27a", PAPER = "#f4f4f2";
const S = 150, H = 62, D = Math.min(Math.max(devicePixelRatio || 1, 1), 2) * 1.0;
const c = document.createElement("canvas"), g = c.getContext("2d");
c.width = c.height = S * D; c.setAttribute("aria-hidden", "true");
c.style.cssText = `position:fixed;left:0;top:0;width:${S}px;height:${S}px;pointer-events:none;z-index:9999;opacity:0;will-change:transform`;
document.body.append(c);
const css = document.createElement("style");
css.textContent = ".fire,.fire *{cursor:none!important}.fire video[controls]{cursor:auto!important}";
document.head.append(css);
const HEAD = new Path2D("M0 0V41L10.6 31.4L15 30.2L30 29Z");
const TAIL = new Path2D("M13.6 34.2L20.4 31.6L27 46L19.6 49.2Z");
const HAND = new Path2D("M-4.6 4.6C-4.6-1.5 4.6-1.5 4.6 4.6V20C5.5 16.6 12.4 16.8 12.8 21C14 18.2 20 18.8 20.2 23C21.6 20.8 27 21.6 27 26V36C27 43 23.5 45 22.5 50H-1C-2-45.5-6.5 43-10 37.5L-15.4 29.5C-18 25.4-12.6 21.8-9.4 25L-4.6 30Z".replace("-2-45.5", "-2 45.5"));
const LINES = new Path2D("M4.6 21V29M12.8 22V30M20.2 24V31");
const CUFF = new Path2D("M-3 52.5H24.5V59H-3Z");
const ARROW = [[1,17,-128,15,8],[0,27,-140,22,11],[1,37,-122,25,12],[8,35,-215,15,9],[12,12,-52,15,8],[20,21,-62,23,11],[28,28,-48,24,11],[18,42,-165,17,9],[25,43,-40,21,11],[22,48,95,12,10]];
const GLOVE = [[-12,30,-128,18,10],[-6,44,-150,20,11],[26,28,-62,22,11],[27,38,-45,22,11],[23,48,-30,20,11],[-2,56,-160,20,11],[25,56,-20,18,11],[5,59,100,13,11],[17,59,75,13,11]];
let x = -999, y = -999, vx = 0, vy = 0, lx = 0, ly = 0, hot = false, down = false, shown = false, heat = 1, stale = false, last = 0, n = 0;
function tongue(f, i, t, k) {
const [fx, fy, deg, len, w] = f, a = deg * Math.PI / 180;
const beat = .78 + .3 * Math.sin(t * 7 + i * 2.4) + .14 * Math.sin(t * 12.7 + i * 4.1);
const L = len * beat * heat * k, W = w * .5 * k, sway = Math.sin(t * 5.3 + i * 1.7) * 4;
const nx = -Math.sin(a), ny = Math.cos(a);
const ex = fx + Math.cos(a) * L + nx * sway - vx * .5, ey = fy + Math.sin(a) * L + ny * sway - L * .28 - vy * .5;
const mx = fx + Math.cos(a) * L * .55 - nx * sway * .5, my = fy + Math.sin(a) * L * .55 - ny * sway * .5;
g.moveTo(fx + nx * W, fy + ny * W);
g.quadraticCurveTo(mx + nx * W * 1.1, my + ny * W * 1.1, ex, ey);
g.quadraticCurveTo(mx - nx * W * .7, my - ny * W * .7, fx - nx * W, fy - ny * W);
g.quadraticCurveTo(fx - Math.cos(a) * W, fy - Math.sin(a) * W, fx + nx * W, fy + ny * W);
g.closePath();
}
function draw(t) {
g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, S, S);
g.translate(H, H); g.scale(.4, .4); g.lineJoin = g.lineCap = "round";
if (hot) g.rotate(-.3);
const flames = hot ? GLOVE : ARROW, body = hot ? [HAND, CUFF] : [HEAD, TAIL];
const all = k => { g.beginPath(); flames.forEach((f, i) => tongue(f, i, t, k)); };
const edge = (w, col) => { g.lineWidth = w; g.strokeStyle = col; body.forEach(b => g.stroke(b)); };
all(1); g.strokeStyle = INK; g.lineWidth = 3.4; g.stroke(); edge(9.5, INK);
all(1); g.fillStyle = RED; g.fill(); edge(6.4, RED);
all(.5); g.fillStyle = HOT; g.fill();
for (let i = 0; i < 3; i++) {
const q = (t * .9 + i / 3) % 1, r = 2.6 * (1 - q) * heat;
const ex = [-14, 30, 12][i] + Math.sin(t * 4 + i * 2) * 4 - vx * q, ey = 16 - q * 38 - vy * q;
g.beginPath(); g.moveTo(ex, ey - r * 2); g.lineTo(ex + r, ey); g.lineTo(ex, ey + r); g.lineTo(ex - r, ey); g.closePath();
g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); g.fillStyle = RED; g.fill();
}
edge(3.6, PAPER); g.fillStyle = INK; body.forEach(b => g.fill(b));
if (hot) { g.lineWidth = 1.5; g.strokeStyle = PAPER; g.stroke(LINES); }
}
const place = () => { c.style.transform = `translate3d(${x - H}px,${y - H}px,0)`; };
function look(el) {
const over = !!(el && el.closest && el.closest("a,button")), off = !el || !!(el.closest && el.closest("video[controls]"));
if (over !== hot) { hot = over; last = 0; }
c.style.opacity = off ? 0 : 1; shown = !off;
}
addEventListener("pointermove", e => {
if (e.pointerType === "touch") { shown = false; c.style.opacity = 0; return; }
document.documentElement.classList.add("fire");
x = e.clientX; y = e.clientY; place();
look(down ? document.elementFromPoint(x, y) : e.target);
}, { passive: true });
addEventListener("pointerdown", () => { down = true; heat = 1.45; last = 0; }, true);
addEventListener("pointerup", () => { down = false; }, true);
addEventListener("pointercancel", () => { down = false; }, true);
addEventListener("scroll", () => { stale = true; }, { passive: true });
document.documentElement.addEventListener("pointerleave", () => { shown = false; c.style.opacity = 0; });
const dlg = document.getElementById("player");
if (dlg) new MutationObserver(() => { (dlg.open ? dlg : document.body).append(c); stale = true; }).observe(dlg, { attributes: true, attributeFilter: ["open"] });
function tick(ms) {
requestAnimationFrame(tick);
if (x < -900 || ms - last < 62) return;
last = ms;
if (stale) { stale = false; look(document.elementFromPoint(x, y)); }
if (!shown) return;
const cap = v => Math.max(-22, Math.min(22, v));
vx = calm ? 0 : vx * .5 + cap(x - lx) * .5; vy = calm ? 0 : vy * .5 + cap(y - ly) * .5; lx = x; ly = y;
heat += ((down ? 1.35 : 1) - heat) * .3;
draw(calm ? 1 : ++n * .0625);
}
requestAnimationFrame(tick);
})();
