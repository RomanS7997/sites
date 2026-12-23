(function () {
  "use strict";
  var D = window.DL, d = document, $ = function (s, r) { return (r || d).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  var calm = matchMedia("(prefers-reduced-motion:reduce)").matches, body = d.body;
  requestAnimationFrame(function () { requestAnimationFrame(function () { body.classList.add("go"); }); });
  /* шапка прячется при прокрутке вниз */
  var hd = $(".hd"), py = 0;
  function onY() { var y = scrollY; hd.classList.toggle("solid", y > 40); hd.classList.toggle("up", y > py && y > 500 && !$(".lg[open]")); py = y; }
  addEventListener("scroll", onY, {passive: true}); onY();
  d.addEventListener("click", function (e) { var l = $(".lg[open]"); if (l && !l.contains(e.target)) l.open = false; });
  var mn = $("#menu"), mb = $(".mb");
  if (mn) {
    mb.addEventListener("click", function () { mn.showModal(); mb.setAttribute("aria-expanded", "true"); });
    mn.addEventListener("close", function () { mb.setAttribute("aria-expanded", "false"); });
    mn.addEventListener("click", function (e) { if (e.target.closest("a,.x")) mn.close(); });
  }
  /* открыто / закрыто по времени Дананга */
  (function () { var h = +new Intl.DateTimeFormat("en-GB", {hour: "2-digit", hour12: false, timeZone: "Asia/Ho_Chi_Minh"}).format(new Date()), o = h >= 8 && h < 20; $$("[data-open]").forEach(function (e) { e.innerHTML = '<i class="dot' + (o ? "" : " off") + '"></i>' + (o ? D.open : D.closed); }); })();
  /* живые волосы */
  var hero = $(".hero"), cv = $("#hair"), hair = null;
  if (cv && window.Hair) {
    var stage = $(".stage") || hero, keys = ["coil", "curl", "keratin", "ext"], first = hero.dataset.preset || "coil";
    try {
      hair = Hair(cv, {preset: first, still: calm, box: function (W, H) { return W < 861 ? [-W * .06, W * 1.06, -26, H * .56] : [W * .585, W * 1.07, -30, H * .92]; }});
    } catch (e) { hair = null; }
    if (!hair) { hd.classList.remove("hero-dark"); body.classList.add("nohair"); }
    if (hair) {
      new IntersectionObserver(function (en) { en[0].isIntersecting ? hair.play() : hair.stop(); }).observe(hero);
      d.addEventListener("visibilitychange", function () { if (d.hidden) hair.stop(); else if (hero.getBoundingClientRect().bottom > 0) hair.play(); });
      stage.addEventListener("pointermove", function (e) { var r = cv.getBoundingClientRect(); hair.point(e.clientX - r.left, e.clientY - r.top, true); }, {passive: true});
      ["pointerleave", "pointerup", "pointercancel"].forEach(function (n) { stage.addEventListener(n, function (e) { if (n === "pointerleave" || e.pointerType !== "mouse") hair.point(0, 0, false); }); });
    }
    var tex = $(".tex"), btn = $$(".tex button"), med = $$(".card>*"), cur = 0, tm;
    var show = function (i, auto) {
      if (i !== cur) { med.forEach(function (m, k) { m.classList.toggle("was", k === cur); m.classList.remove("on"); if (k !== i && k !== cur) m.classList.remove("was"); }); void hero.offsetWidth; med[i].classList.remove("was"); med[i].classList.add("on"); }
      cur = i; btn.forEach(function (b, k) { b.classList.toggle("on", k === i); b.setAttribute("aria-pressed", k === i); });
      med.forEach(function (m, k) { if (m.play) { if (k === i && !calm) { m.play().catch(function () {}); } else m.pause(); } });
      if (hair) hair.set(keys[i]);
      clearTimeout(tm); tex.classList.toggle("auto", !!auto);
      if (auto && !calm) tm = setTimeout(function () { show((cur + 1) % 4, true); }, 6000);
    };
    if (btn.length) { btn.forEach(function (b, i) { b.addEventListener("click", function () { show(i, false); }); }); show(0, true); }
    else med.forEach(function (m) { if (m.play && !calm) m.play().catch(function () {}); });
  }
  /* расчёска: до и после */
  $$(".cmp").forEach(function (c) {
    var inp = $("input", c), a = $(".a", c), b = $(".b0", c), drag = false, touched = false, raf;
    var set = function (v) { v = Math.max(0, Math.min(100, v)); c.style.setProperty("--x", v + "%"); inp.value = v; };
    var at = function (e) { var r = c.getBoundingClientRect(); set((e.clientX - r.left) / r.width * 100); };
    c.addEventListener("pointerdown", function (e) { drag = touched = true; cancelAnimationFrame(raf); c.setPointerCapture(e.pointerId); at(e); });
    c.addEventListener("pointermove", function (e) { if (drag) at(e); });
    ["pointerup", "pointercancel"].forEach(function (n) { c.addEventListener(n, function () { drag = false; }); });
    inp.addEventListener("input", function () { touched = true; set(+inp.value); });
    var demo = function () {
      if (calm) { set(50); return; } touched = false; cancelAnimationFrame(raf); var t0;
      raf = requestAnimationFrame(function f(t) { if (touched) return; t0 = t0 || t; var k = Math.min(1, (t - t0) / 2300), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; set(k < 1 ? 96 - 64 * e : 32); if (k < 1) raf = requestAnimationFrame(f); });
    };
    set(calm ? 50 : 96);
    var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { io.disconnect(); demo(); } }, {threshold: .45}); io.observe(c);
    var box = c.closest("section"), cap = $(".cap", box);
    $$(".pick button", box).forEach(function (p) {
      p.addEventListener("click", function () {
        $$(".pick button", box).forEach(function (q) { q.classList.toggle("on", q === p); q.setAttribute("aria-pressed", q === p); });
        var n = p.dataset.p, i1 = new Image(), i2 = new Image(), left = 2, go = function () { if (--left) return; b.src = i1.src; a.src = i2.src; demo(); };
        i1.onload = i2.onload = go; i1.src = D.media + n + "-a.jpg"; i2.src = D.media + n + "-b.jpg"; if (cap) cap.textContent = $("span", p).textContent;
      });
    });
  });
  /* длина волос и цены */
  var fmt = function (n) { return (n * 1000).toLocaleString("en-US").replace(/,/g, D.lang === "vi" || D.lang === "ru" ? (D.lang === "vi" ? "." : "\u00a0") : ","); };
  var roll = function (el, to) { if (calm) { el.textContent = fmt(to); return; } var from = +el.dataset.v || to, t0; el.dataset.v = to; requestAnimationFrame(function f(t) { t0 = t0 || t; var k = Math.min(1, (t - t0) / 600), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(Math.round((from + (to - from) * e) / 10) * 10); if (k < 1) requestAnimationFrame(f); }); };
  $$(".len button").forEach(function (b, i) { b.addEventListener("click", function () { $$(".len button").forEach(function (q) { q.classList.toggle("on", q === b); q.setAttribute("aria-pressed", q === b); }); $$("[data-sz]").forEach(function (e) { roll(e, +e.dataset.sz.split(",")[i]); }); var fs = $("#f-size"); if (fs) fs.value = ["M", "L", "XL"][i]; }); });
  $$(".row[data-s]").forEach(function (r) { r.addEventListener("click", function () { pickSvc(r.dataset.s); $("#book").scrollIntoView({behavior: calm ? "auto" : "smooth"}); }); });
  /* появление блоков */
  var io = new IntersectionObserver(function (en) { en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, {threshold: .12, rootMargin: "0px 0px -6% 0px"});
  $$(".rv1").forEach(function (e) { io.observe(e); });
  /* полностью закрытый обрезкой блок наблюдатель не видит, поэтому следим за родителем */
  $$(".rvc").forEach(function (e) { new IntersectionObserver(function (en, o) { if (en[0].isIntersecting) { e.classList.add("in"); o.disconnect(); } }, {threshold: .12}).observe(e.parentNode); });
  var sg = $(".sign"); if (sg) new IntersectionObserver(function (en) { sg.classList.toggle("lit", en[0].isIntersecting); }, {threshold: .6}).observe(sg);
  $$("video[data-lazy]").forEach(function (v) { new IntersectionObserver(function (en) { if (en[0].isIntersecting) { if (!v.src) v.src = v.dataset.lazy; if (!calm) v.play().catch(function () {}); } else v.pause(); }, {rootMargin: "200px"}).observe(v); });
  /* движение от прокрутки */
  var rails = $$(".rail"), par = $$("[data-par]"), tick = false;
  var film = $(".film"), sts = $$(".fv");
  function filmMv(vh) {
    var b = film.getBoundingClientRect(); if (b.bottom < 0 || b.top > vh) return;
    var p = Math.max(0, Math.min(1, -b.top / (b.height - vh))), en = Math.max(0, Math.min(1, (vh - b.top) / vh)), wide = innerWidth > 860, cl = function (x) { return Math.max(0, Math.min(1, x)); }, sm = function (x) { x = cl(x); return x * x * (3 - 2 * x); };
    sts.forEach(function (s, i) {
      if (wide) { var k = sm((en * .35 + p * 1.5 - .1 - i * .06) / .75), z = 1 - k; s.style.setProperty("--a", (z * 20) + "%"); s.style.setProperty("--b", (z * 17) + "%"); s.style.setProperty("--y", (z * [14, -9, 22][i]) + "vh"); s.style.setProperty("--o", sm((p - .42 - i * .13) / .14)); }
      else { var q = i ? sm((p - (i === 1 ? .14 : .52)) / .3) : 1; s.style.setProperty("--y", ((1 - q) * 100) + "%"); s.style.setProperty("--o", i ? sm((p - (i === 1 ? .34 : .72)) / .12) : sm(en * 2 - 1)); }
    });
  }
  function mv() {
    tick = false; var vh = innerHeight; if (film) filmMv(vh);
    rails.forEach(function (r, i) { var b = r.parentNode.getBoundingClientRect(); if (b.bottom < -100 || b.top > vh + 100) return; var k = (vh - b.top) / (vh + b.height), sp = Math.max(0, r.scrollWidth - innerWidth) * .55; r.style.transform = "translate3d(" + (i % 2 ? -sp * (1 - k) : -sp * k).toFixed(1) + "px,0,0)"; });
    par.forEach(function (p) { var b = p.parentNode.getBoundingClientRect(); if (b.bottom < 0 || b.top > vh) return; var k = (vh - b.top) / (vh + b.height); p.style.transform = "translate3d(0," + (-13.7 * k).toFixed(2) + "%,0)"; });
  }
  if (!calm && (rails.length || par.length || film)) { addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(mv); } }, {passive: true}); addEventListener("resize", mv); mv(); }
  /* отзывы: слова проявляются */
  var figs = $$(".rq figure"), rb = $$(".rv nav button");
  if (figs.length) {
    figs.forEach(function (f) { var q = $("q", f), n = 0; q.innerHTML = q.textContent.split(" ").map(function (w) { return '<i style="transition-delay:' + Math.min(1300, n++ * 34) + 'ms">' + w.replace(/</g, "&lt;") + "</i>"; }).join(" "); });
    var ro, sh = function (i) { figs.forEach(function (f, k) { f.classList.toggle("on", k === i); }); rb.forEach(function (b, k) { b.classList.toggle("on", k === i); b.setAttribute("aria-pressed", k === i); }); };
    rb.forEach(function (b, i) { b.addEventListener("click", function () { ro.disconnect(); sh(i); }); });
    ro = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { ro.disconnect(); sh(0); } }, {threshold: .4}); ro.observe($(".rq"));
  }
  /* калькулятор наращивания: пряди рисуются по одной */
  var calc = $("#calc");
  if (calc) (function () {
    var cv2 = $("canvas", calc), g = cv2.getContext("2d"), inp = $("input", calc), one = +calc.dataset.one, cur = 0, tgt = +inp.value, raf, S = [];
    for (var i = 0; i < 200; i++) { var a = Math.sin(i * 127.1) * 43758.5453, b = Math.sin(i * 311.7) * 24634.6345; S.push([a - Math.floor(a), b - Math.floor(b)]); }
    var GR = [["#160807", "#4a2a1c", "#d9a766"], ["#1b0b08", "#6b4128", "#f0cd93"], ["#0f0605", "#38201a", "#b98350"]].map(function (c) { var q = g.createLinearGradient(0, 0, 0, 400); q.addColorStop(0, c[0]); q.addColorStop(.45, c[1]); q.addColorStop(1, c[2]); return q; });
    var draw = function () {
      g.clearRect(0, 0, 900, 420); g.lineCap = "round";
      for (var i = 0; i < 200; i++) { var fx = i * .6180339887 % 1, x = 16 + 868 * fx, on = Math.max(0, Math.min(1, cur - i)), r = S[i]; g.beginPath(); g.moveTo(x, -4); var L = 330 + 70 * r[0], h = on ? L * on : 26 + 14 * r[1]; for (var y = 0; y <= h; y += 14) g.lineTo(x + Math.sin(y / 62 + r[1] * 1.2) * 9 * (y / L), y); g.strokeStyle = on ? GR[i % 3] : "rgba(246,245,244,.2)"; g.lineWidth = on ? 4.4 : 1.4; g.stroke(); if (on) { g.strokeStyle = "rgba(255,238,205," + (.1 + .3 * r[1]) + ")"; g.lineWidth = 1; g.stroke(); } }
    };
    var go = function () { cancelAnimationFrame(raf); if (calm) { cur = tgt; draw(); return; } raf = requestAnimationFrame(function f() { cur += (tgt - cur) * .16; if (Math.abs(tgt - cur) < .2) cur = tgt; draw(); if (cur !== tgt) raf = requestAnimationFrame(f); }); };
    var up = function () { tgt = +inp.value; $("#c-n").textContent = tgt; $("#c-s").textContent = fmt(tgt * one); go(); };
    inp.addEventListener("input", up); draw(); new IntersectionObserver(function (en, o) { if (en[0].isIntersecting) { o.disconnect(); up(); } }, {threshold: .4}).observe(calc);
  })();
  /* все фотографии */
  var all = $("#all");
  if (all) {
    var mas = $(".mas", all), tabs = $$("header button[data-g]", all);
    var fill = function (g) { tabs.forEach(function (t) { t.classList.toggle("on", t.dataset.g === g); }); mas.innerHTML = D.gal[g].map(function (n) { return '<img loading="lazy" src="' + D.img + n[0] + '" width="' + n[1] + '" height="' + n[2] + '" alt="' + D.alt[g] + '">'; }).join(""); all.scrollTop = 0; };
    tabs.forEach(function (t) { t.addEventListener("click", function () { fill(t.dataset.g); }); });
    $$("[data-all]").forEach(function (b) { b.addEventListener("click", function () { fill(b.dataset.all); all.showModal(); body.style.overflow = "hidden"; }); });
    $(".x", all).addEventListener("click", function () { all.close(); }); all.addEventListener("close", function () { body.style.overflow = ""; });
  }
  /* запись */
  var form = $("#bform"), svc = $("#f-svc"), dlg = $("#snd");
  function pickSvc(id) { if (svc) { svc.value = id; sizeOn(); } }
  function sizeOn() { var o = svc.selectedOptions[0]; $("#f-size-w").classList.toggle("hide", !(o && o.dataset.z)); }
  if (form) {
    svc.addEventListener("change", sizeOn); sizeOn();
    var dt = $("#f-date"), now = new Date(Date.now() + 7 * 36e5); dt.min = now.toISOString().slice(0, 10);
    form.addEventListener("submit", function (e) {
      e.preventDefault(); var bad = false;
      ["f-date", "f-name", "f-tel"].forEach(function (i) { var x = $("#" + i), no = !x.value.trim(); x.parentNode.classList.toggle("bad", no); bad = bad || no; });
      $(".err", form).textContent = bad ? D.need : ""; if (bad) return;
      var z = !$("#f-size-w").classList.contains("hide"), v = function (i) { return $("#" + i).value.trim(); };
      var tx = [D.m.hi, D.m.s + ": " + svc.selectedOptions[0].textContent + (z ? " (" + v("f-size") + ")" : ""), D.m.d + ": " + v("f-date").split("-").reverse().join("/") + ", " + v("f-time"), D.m.n + ": " + v("f-name"), D.m.c + ": " + v("f-tel")];
      if (v("f-note")) tx.push(D.m.nt + ": " + v("f-note")); tx = tx.join("\n");
      $("pre", dlg).textContent = tx; $("#s-wa").href = "https://wa.me/84395251456?text=" + encodeURIComponent(tx); $("#s-zl").onclick = function () { try { navigator.clipboard.writeText(tx); } catch (x) {} };
      dlg.showModal();
    });
    $(".x", dlg).addEventListener("click", function () { dlg.close(); });
    var h = new URLSearchParams(location.search).get("s"); if (h) pickSvc(h);
  }
})();
