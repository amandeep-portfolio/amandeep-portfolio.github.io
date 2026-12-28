(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const canHover = matchMedia("(hover:hover)").matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const byId = Object.fromEntries(FILMS.map(f => [f.id, f]));
  const len = s => s < 60 ? `${s} sec` : `${Math.floor(s / 60)} min ${s % 60} sec`;

  /* ---------- warped wordmark ----------
     Every column of the word is split in two. The outline is squeezed into the
     top part, the solid into the bottom part, and the split travels as a wave.
     The cursor pulls the split towards itself. */
  class Warp {
    constructor(canvas, text, ratio) {
      Object.assign(this, { canvas, text, ratio, ctx: canvas.getContext("2d"), pull: 0, px: .5, py: .5, want: 0, seen: true });
      new ResizeObserver(() => this.build()).observe(canvas.parentElement);
      new IntersectionObserver(e => { this.seen = e[0].isIntersecting; }).observe(canvas);
      addEventListener("pointermove", e => {
        if (!this.seen || e.pointerType === "touch") return;
        const r = canvas.getBoundingClientRect(), m = r.height * .5;
        this.want = e.clientY > r.top - m && e.clientY < r.bottom + m ? 1 : 0;
        this.tx = (e.clientX - r.left) / r.width; this.ty = (e.clientY - r.top) / r.height;
      }, { passive: true });
      this.build();
    }
    build() {
      const w = Math.round(this.canvas.parentElement.clientWidth * Math.min(devicePixelRatio || 1, 2));
      if (!w || w === this.w) return;
      const h = Math.round(w * this.ratio);
      this.w = w; this.h = h; this.canvas.width = w; this.canvas.height = h;
      const make = outline => {
        const c = document.createElement("canvas"), x = c.getContext("2d");
        c.width = w; c.height = h;
        const font = n => `800 ${n}px "AS Extended","Arial Black",sans-serif`;
        x.font = font(100);
        const m = x.measureText(this.text), cap = x.measureText("H").actualBoundingBoxAscent;
        const tw = m.actualBoundingBoxRight + m.actualBoundingBoxLeft, lw = Math.max(1.5, w / 640), pad = lw * 2.5;
        x.translate(pad, h - pad);
        x.scale((w - pad * 2) / tw, (h - pad * 2) / cap / 1.03);
        x.translate(m.actualBoundingBoxLeft, -1.2);
        x.fillStyle = x.strokeStyle = "#141414";
        if (outline) {
          // stroke, then knock out the inside so overlapping letter parts don't show
          x.lineWidth = lw * 2 / ((w - pad * 2) / tw); x.lineJoin = "round"; x.strokeText(this.text, 0, 0);
          x.globalCompositeOperation = "destination-out"; x.fillText(this.text, 0, 0);
        }
        else x.fillText(this.text, 0, 0);
        return c;
      };
      this.line = make(true); this.solid = make(false);
      this.draw(this.t || 0);
    }
    draw(t) {
      this.t = t;
      const { ctx, w, h } = this;
      if (!w) return;
      this.pull = lerp(this.pull, this.want, .07);
      if (this.tx !== undefined) { this.px = lerp(this.px, this.tx, .12); this.py = lerp(this.py, this.ty, .12); }
      ctx.clearRect(0, 0, w, h);
      const s = Math.max(2, Math.round(w / 900));
      for (let x = 0; x < w; x += s) {
        const u = x / w;
        let a = .5 + .47 * Math.sin(u * 5.2 - t * .95 + .7) * (.86 + .14 * Math.sin(t * .4 + u * 3));
        const near = Math.exp(-((u - this.px) ** 2) / .018) * this.pull;
        a = clamp(lerp(a, clamp(this.py), near), .015, .985);
        const y = a * h;
        ctx.drawImage(this.line, x, 0, s, h, x, 0, s, y);
        ctx.drawImage(this.solid, x, 0, s, h, x, y, s, h - y);
      }
    }
  }

  /* ---------- wheel ---------- */
  const stage = $("#stage"), pin = $("#pin"), hero = $("#hero"), wheel = $("#wheel"), hub = $("#hub"), ring = $("#ring");
  const N = WHEEL.length, STEP = 360 / N;
  const cards = WHEEL.map((id, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "card"; b.dataset.i = i;
    if (id === "mark") { b.classList.add("mark"); b.innerHTML = '<svg viewBox="0 0 100 100"><use href="#mark"/></svg>'; b.setAttribute("aria-label", "All the work"); }
    else if (id === "me") { b.innerHTML = '<img src="media/portrait.jpg" alt="">'; b.setAttribute("aria-label", "About Amandeep"); }
    else {
      b.innerHTML = `<img src="media/poster/${id}.jpg" alt=""><video muted loop playsinline preload="none"></video>`;
      b.setAttribute("aria-label", `Play ${byId[id].title}`);
    }
    wheel.append(b);
    return { id, el: b, video: $("video", b) };
  });

  let R = 400, vh = 0, vw = 0, user = 0, cur = calm ? 0 : -7, active = -1, touched = false, dragging = null, moved = false, p = 0;
  const mod = (a, n) => ((a % n) + n) % n;

  function measure() {
    vw = pin.clientWidth; vh = pin.clientHeight;
    const small = vw < 760;
    R = Math.min((vh * (small ? .82 : .98) - 78) / 1.42, vw * (small ? .96 : .5));
    const w = R * .5, h = R * .84;
    cards.forEach(c => { c.el.style.cssText = `width:${w}px;height:${h}px;margin:${-h / 2}px 0 0 ${-w / 2}px`; });
    const d = (R - h / 2) * 2 * .97;
    hub.style.cssText = `width:${d}px;height:${d}px;margin:${-d / 2}px 0 0 ${-d / 2}px`;
  }

  /* scroll drives the wheel: it dwells on a card, then moves to the next */
  function scrollIndex() {
    const f = clamp((p - .14) / .84) * (N - 1), i = Math.floor(f);
    return i + smooth(.3, .85, f - i);
  }
  const target = () => scrollIndex() + user;

  function setHub(i) {
    const id = WHEEL[i], f = byId[id];
    $("#hubTitle").textContent = f ? f.title : id === "me" ? PROFILE.name : `${FILMS.length} films`;
    $("#hubMeta").textContent = f ? `${f.client}, ${len(f.secs)}` : id === "me" ? "Video editor and AI creator" : "Everything in one place";
    $("#hubBtn").textContent = f ? "Play film" : id === "me" ? "About me" : "See all work";
    cards.forEach((c, k) => c.el.tabIndex = k === i ? 0 : -1);
  }
  function openCard(i) {
    const id = WHEEL[i];
    if (byId[id]) play(id); else $(id === "me" ? "#about" : "#work").scrollIntoView();
  }

  function frame(ms) {
    const t = ms / 1000, r = stage.getBoundingClientRect();
    const onStage = r.bottom > 0;
    if (word) { if (word.seen && !calm) word.draw(t); if (word2.seen && !calm) word2.draw(t); }
    if (onStage) {
      p = clamp(-r.top / (r.height - vh));
      cur = lerp(cur, target(), dragging ? .35 : .075);
      const rise = smooth(0, .12, p), small = vw < 760;
      const cy = lerp(vh * .64 + R * 1.42, vh * (small ? .82 : .98), rise);
      hero.style.transform = `translateY(${-rise * vh * .75}px)`;
      wheel.style.transform = `translateY(${cy}px)`;
      hub.style.transform = `translateY(${cy}px)`;
      ring.style.transform = `rotate(${-cur * STEP}deg)`;
      $("#prev").style.opacity = $("#next").style.opacity = small ? rise : 1;
      cards.forEach((c, i) => {
        const k = mod(i - cur + N / 2, N) - N / 2, a = k * STEP;
        c.el.style.transform = `rotate(${a}deg) translateY(${-R}px)`;
        c.el.style.zIndex = 100 - Math.round(Math.abs(k) * 10);
        c.el.style.visibility = Math.abs(a) > 128 ? "hidden" : "visible";
        if (c.video) {
          const on = Math.abs(k) < .6 && !calm && !$("#player").open && r.bottom > vh * .3;
          if (on && c.video.paused && !c.wait) {
            if (!c.video.src) c.video.src = `media/preview/${c.id}.mp4`;
            c.wait = true;
            c.video.play().then(() => c.el.classList.add("on")).catch(() => {}).finally(() => c.wait = false);
          } else if (!on && !c.video.paused) { c.video.pause(); c.el.classList.remove("on"); }
        }
      });
      const now = mod(Math.round(cur), N);
      if (now !== active) setHub(active = now);
    }
    requestAnimationFrame(frame);
  }

  const turn = d => { touched = true; user = Math.round(target() + d) - scrollIndex(); };
  $("#prev").onclick = () => turn(-1);
  $("#next").onclick = () => turn(1);
  $("#hubBtn").onclick = () => openCard(active);
  wheel.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault(); turn(e.key === "ArrowLeft" ? -1 : 1);
      cards[mod(Math.round(target()), N)].el.focus({ preventScroll: true });
    }
  });
  wheel.addEventListener("pointerdown", e => {
    if (e.button) return;
    dragging = { x: e.clientX, user }; moved = false; touched = true;
  });
  addEventListener("pointermove", e => {
    if (!dragging) return;
    const dx = e.clientX - dragging.x;
    if (Math.abs(dx) > 6) { moved = true; wheel.classList.add("drag"); }
    if (moved) user = dragging.user - dx / (R * Math.sin(STEP * Math.PI / 180));
  });
  const drop = () => {
    if (!dragging) return;
    dragging = null; wheel.classList.remove("drag");
    if (moved) turn(0);
  };
  addEventListener("pointerup", drop); addEventListener("pointercancel", drop);
  wheel.addEventListener("click", e => {
    const c = e.target.closest(".card");
    if (!c || (moved && e.detail)) return;
    const i = +c.dataset.i, k = mod(i - cur + N / 2, N) - N / 2;
    Math.abs(k) < .6 ? openCard(i) : turn(Math.round(k));
  });
  wheel.addEventListener("dragstart", e => e.preventDefault());
  if (!calm) setInterval(() => { if (!touched && p < .01 && !document.hidden) user += 1; }, 2600);

  /* ---------- grid ---------- */
  const grid = $("#grid"), filters = $("#filters");
  if (!canHover) $("#workHint").textContent = "Tap a film to play it with sound.";
  FILMS.forEach(f => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "film" + (f.wide ? " wide" : ""); b.dataset.id = f.id; b.dataset.cat = f.cat;
    b.innerHTML = `<span class="frame"><img src="media/poster/${f.id}.jpg" alt="" loading="lazy"><video muted playsinline preload="none"></video><i class="head"></i></span><span class="cap"><b></b><span></span></span>`;
    $("b", b).textContent = f.title; $(".cap span", b).textContent = `${f.client}, ${len(f.secs)}`;
    const v = $("video", b), fr = $(".frame", b), h = $(".head", b);
    let want = 0;
    const seek = () => { if (v.duration && !v.seeking) { const to = want * (v.duration - .1); if (Math.abs(to - v.currentTime) > .03) v.currentTime = to; } };
    v.addEventListener("seeked", seek);
    v.addEventListener("loadeddata", () => { b.classList.toggle("scrub", b.matches(":hover")); seek(); });
    fr.addEventListener("pointermove", e => {
      if (e.pointerType === "touch") return;
      if (!v.src) { v.preload = "auto"; v.src = `media/preview/${f.id}.mp4`; }
      const r = fr.getBoundingClientRect();
      want = clamp((e.clientX - r.left) / r.width);
      h.style.transform = `translateX(${want * r.width}px)`;
      if (v.readyState >= 2) b.classList.add("scrub");
      seek();
    });
    fr.addEventListener("pointerleave", () => b.classList.remove("scrub"));
    b.onclick = () => play(f.id);
    grid.append(b);
  });
  ["All", ...new Set(FILMS.map(f => f.cat))].forEach((c, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.setAttribute("aria-pressed", !i);
    b.textContent = `${c} (${i ? FILMS.filter(f => f.cat === c).length : FILMS.length})`;
    b.onclick = () => {
      [...filters.children].forEach(x => x.setAttribute("aria-pressed", x === b));
      [...grid.children].forEach(x => x.hidden = i > 0 && x.dataset.cat !== c);
    };
    filters.append(b);
  });

  /* ---------- player ---------- */
  const dlg = $("#player"), pv = $("#pVideo");
  let playing = 0;
  function play(id) {
    playing = FILMS.findIndex(f => f.id === id);
    const f = FILMS[playing];
    $("#pTitle").textContent = f.title; $("#pMeta").textContent = `${f.client}, ${len(f.secs)}`;
    pv.poster = `media/poster/${id}.jpg`; pv.src = `media/full/${id}.mp4`;
    if (!dlg.open) dlg.showModal();
    pv.play().catch(() => {});
  }
  const shift = d => play(FILMS[mod(playing + d, FILMS.length)].id);
  $("#pPrev").onclick = () => shift(-1);
  $("#pNext").onclick = () => shift(1);
  $("#pClose").onclick = () => dlg.close();
  dlg.addEventListener("close", () => { pv.pause(); pv.removeAttribute("src"); pv.load(); });

  /* ---------- contact, nav ---------- */
  $("#mail").textContent = PROFILE.email; $("#mail").href = `mailto:${PROFILE.email}`;
  $("#tel").textContent = PROFILE.phone; $("#tel").href = `tel:${PROFILE.phone.replace(/\s/g, "")}`;
  $("#copy").onclick = async e => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText(PROFILE.email); b.textContent = "Email copied"; }
    catch { b.textContent = "Select the address to copy it"; }
    setTimeout(() => b.textContent = "Copy email", 2200);
  };
  const nav = $("#nav"), zones = [...document.querySelectorAll("[data-nav]")];
  const tint = () => {
    const z = zones.find(s => { const r = s.getBoundingClientRect(); return r.top <= 34 && r.bottom > 34; });
    if (z) nav.classList.toggle("light", z.dataset.nav === "light");
  };
  addEventListener("scroll", tint, { passive: true }); tint();

  /* ---------- start ---------- */
  let word, word2;
  measure(); addEventListener("resize", measure);
  document.fonts.load('800 100px "AS Extended"').catch(() => {}).finally(() => {
    const tall = innerWidth < 760;
    word = new Warp($("#word"), PROFILE.word, tall ? .4 : .155);
    word2 = new Warp($("#word2"), "LET’S WORK", tall ? .34 : .16);
  });
  requestAnimationFrame(frame);
})();
