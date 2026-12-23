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
  (function () { var n = new Date(Date.now() + 7 * 36e5), h = n.getUTCHours() * 60 + n.getUTCMinutes(), o = h >= D.hrs[0] && h < D.hrs[1]; $$("[data-open]").forEach(function (e) { e.innerHTML = '<i class="dot' + (o ? "" : " off") + '"></i>' + (o ? D.open : D.closed); }); })();
  /* обложка: фото неподвижные, новое открывается сверху вниз поверх старого */
  var small = innerWidth < 861, lv = $(".lv"), keys = lv ? JSON.parse(lv.dataset.live) : [], tex = $(".tex"), btn = $$(".tex button"), cur = 0, tm, seen = true, turn = 0;
  var url = function (i) { return keys[i][small ? 1 : 0]; };
  function swap(i) {
    var my = ++turn, im = new Image(); im.alt = $("b", btn[i]).textContent; im.style.setProperty("--op", keys[i][2]); im.style.setProperty("--om", keys[i][3]); im.className = "ly"; im.src = url(i);
    im.decode().then(function () {
      if (my !== turn) return;
      var old = $$("picture,img.ly", lv); lv.appendChild(im); im.getBoundingClientRect(); im.classList.add("on");
      setTimeout(function () { old.forEach(function (o) { o.hidden = true; if (o.parentNode === lv && o.classList.contains("ly")) lv.removeChild(o); }); }, calm ? 0 : 1300);
    }, function () {});
  }
  if (btn.length) {
    var show = function (i, auto) {
      var was = cur; cur = i; btn.forEach(function (b, k) { b.classList.toggle("on", k === i); b.setAttribute("aria-pressed", k === i); });
      if (was !== i) swap(i);
      clearTimeout(tm); tex.classList.toggle("auto", !!auto);
      if (auto && !calm) tm = setTimeout(function () { show(seen && !d.hidden ? (cur + 1) % 4 : cur, true); }, 7000);
    };
    btn.forEach(function (b, i) { b.addEventListener("click", function () { show(i, false); }); });
    new IntersectionObserver(function (en) { seen = en[0].isIntersecting; }).observe(lv);
    show(0, true); addEventListener("load", function () { setTimeout(function () { [1, 2, 3].forEach(function (i) { new Image().src = url(i); }); }, 600); });
  }
  /* до и после */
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
        var i1 = new Image(), i2 = new Image(), left = 2, go = function () { if (--left) return; b.src = i1.src; a.src = i2.src; b.style.objectPosition = p.dataset.ap; a.style.objectPosition = p.dataset.bp; demo(); };
        i1.onload = i2.onload = go; i1.src = p.dataset.a; i2.src = p.dataset.b; if (cap) cap.textContent = $("span", p).textContent;
      });
    });
  });
  /* длина волос и цены */
  var fmt = function (n) { return (n * 1000).toLocaleString("en-US").replace(/,/g, D.lang === "vi" || D.lang === "ru" ? (D.lang === "vi" ? "." : "\u00a0") : ","); };
  var roll = function (el, to) { if (calm) { el.textContent = fmt(to); return; } var from = +el.dataset.v || to, t0; el.dataset.v = to; requestAnimationFrame(function f(t) { t0 = t0 || t; var k = Math.min(1, (t - t0) / 600), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(Math.round((from + (to - from) * e) / 10) * 10); if (k < 1) requestAnimationFrame(f); }); };
  $$(".len button").forEach(function (b, i) { b.addEventListener("click", function () { $$(".len button").forEach(function (q) { q.classList.toggle("on", q === b); q.setAttribute("aria-pressed", q === b); }); $$("[data-sz]").forEach(function (e) { roll(e, +e.dataset.sz.split(",")[i]); }); var fs = $("#f-size"); if (fs) fs.value = ["M", "L", "XL"][i]; }); });
  $$(".row[data-s]").forEach(function (r) { r.addEventListener("click", function () { pickSvc(r.dataset.s); $("#book").scrollIntoView({behavior: calm ? "auto" : "smooth"}); }); });
  /* заголовки выходят по словам */
  if (!calm) $$("h2.rv1").forEach(function (h) { var n = 0; h.innerHTML = h.textContent.trim().split(/\s+/).map(function (w) { return '<span class="w"><i style="transition-delay:' + (n++ * 70) + 'ms">' + w.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</i></span>"; }).join(" "); h.classList.add("wd"); });
  /* появление блоков */
  var io = new IntersectionObserver(function (en) { en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, {threshold: .12, rootMargin: "99999px 0px -6% 0px"});
  $$(".rv1").forEach(function (e) { io.observe(e); });
  /* полностью закрытый обрезкой блок наблюдатель не видит, поэтому следим за родителем */
  $$(".rvc").forEach(function (e) { new IntersectionObserver(function (en, o) { if (en[0].isIntersecting) { e.classList.add("in"); o.disconnect(); } }, {threshold: .12, rootMargin: "99999px 0px 0px 0px"}).observe(e.parentNode); });
  var wm = $(".wm"); if (wm) new IntersectionObserver(function (en, ob) { if (en[0].isIntersecting) { wm.classList.add("in"); ob.disconnect(); } }, {threshold: .3}).observe(wm);
  /* движение от прокрутки */
  var par = $$("[data-par]"), tick = false, film = $(".film"), gal = $(".gal"), gr = $(".gr"), run = 0;
  var cl = function (x) { return Math.max(0, Math.min(1, x)); }, sm = function (x) { x = cl(x); return x * x * (3 - 2 * x); };
  function galSize() { if (!gal) return; var wide = innerWidth > 860 && !calm; gal.classList.toggle("pin", wide); run = wide ? Math.max(0, gr.scrollWidth - innerWidth) : 0; gal.style.height = wide ? (innerHeight + run) + "px" : ""; if (!wide) gr.style.transform = ""; }
  function mv() {
    tick = false; var vh = innerHeight;
    if (gal && run) { var g = gal.getBoundingClientRect(); if (g.bottom > -50 && g.top < vh + 50) gr.style.transform = "translate3d(" + (-run * cl(-g.top / run)).toFixed(1) + "px,0,0)"; }
    if (film) { var f = film.getBoundingClientRect(); if (f.bottom > 0 && f.top < vh) { var p = cl(-f.top / (f.height - vh)), k = sm(cl((vh - f.top) / vh) * .35 + p * 2.1); film.style.setProperty("--z", 1 - k); $$("p span", film).forEach(function (x, i) { x.classList.toggle("on", p > .3 + i * .15); }); film.style.setProperty("--dm", .34 * sm(cl((p - .2) / .3))); } }
    par.forEach(function (x) { var b = x.parentNode.getBoundingClientRect(); if (b.bottom < 0 || b.top > vh) return; x.style.transform = "translate3d(0," + (-13.7 * (vh - b.top) / (vh + b.height)).toFixed(2) + "%,0)"; });
  }
  galSize(); addEventListener("resize", function () { galSize(); mv(); }); addEventListener("load", function () { galSize(); mv(); });
  if (!calm) { addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(mv); } }, {passive: true}); mv(); }
  /* отзывы: слова проявляются */
  var figs = $$(".rq figure"), rb = $$(".rv nav button");
  if (figs.length) {
    figs.forEach(function (f) { var q = $("q", f), n = 0; q.innerHTML = q.textContent.split(" ").map(function (w) { return '<i style="transition-delay:' + Math.min(1300, n++ * 34) + 'ms">' + w.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</i>"; }).join(" "); });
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
      for (var i = 0; i < 200; i++) { var fx = i * .6180339887 % 1, x = 16 + 868 * fx, on = Math.max(0, Math.min(1, cur - i)), r = S[i]; g.beginPath(); g.moveTo(x, -4); var L = 330 + 70 * r[0], h = on ? L * on : 26 + 14 * r[1]; for (var y = 0; y <= h; y += 14) g.lineTo(x + Math.sin(y / 62 + r[1] * 1.2) * 9 * (y / L), y); g.strokeStyle = on ? GR[i % 3] : "rgba(23,17,14,.18)"; g.lineWidth = on ? 4.4 : 1.4; g.stroke(); if (on) { g.strokeStyle = "rgba(255,238,205," + (.1 + .3 * r[1]) + ")"; g.lineWidth = 1; g.stroke(); } }
    };
    var go = function () { cancelAnimationFrame(raf); if (calm) { cur = tgt; draw(); return; } raf = requestAnimationFrame(function f() { cur += (tgt - cur) * .16; if (Math.abs(tgt - cur) < .2) cur = tgt; draw(); if (cur !== tgt) raf = requestAnimationFrame(f); }); };
    var up = function () { tgt = +inp.value; $("#c-n").textContent = tgt; $("#c-s").textContent = fmt(tgt * one); go(); };
    inp.addEventListener("input", up); draw(); new IntersectionObserver(function (en, o) { if (en[0].isIntersecting) { o.disconnect(); up(); } }, {threshold: .4}).observe(calc);
  })();
  /* все фотографии */
  var all = $("#all");
  if (all) {
    var mas = $(".mas", all), tabs = $$("header button[data-g]", all);
    var fill = function (g) { tabs.forEach(function (t) { t.classList.toggle("on", t.dataset.g === g); }); mas.innerHTML = D.gal[g].map(function (n) { return '<img loading="lazy" src="' + (n[0].charAt(0) === "/" ? "" : D.img) + n[0] + '" width="' + n[1] + '" height="' + n[2] + '" alt="' + D.alt[g] + '">'; }).join(""); all.scrollTop = 0; };
    tabs.forEach(function (t) { t.addEventListener("click", function () { fill(t.dataset.g); }); });
    $$("[data-all]").forEach(function (b) { b.addEventListener("click", function () { fill(b.dataset.all); all.showModal(); body.style.overflow = "hidden"; }); });
    $(".x", all).addEventListener("click", function () { all.close(); }); all.addEventListener("close", function () { body.style.overflow = ""; });
  }
  /* запись */
  var form = $("#bform"), svc = $("#f-svc"), dlg = $("#snd");
  function pickSvc(id) { if (svc) { svc.value = id; sizeOn(); } }
  function sizeOn() { var o = svc.selectedOptions[0]; $("#f-size-w").classList.toggle("hide", !(o && o.dataset.z)); }
  if (form) {
    var t0 = Date.now(); svc.addEventListener("change", sizeOn); sizeOn();
    var dt = $("#f-date"), now = new Date(Date.now() + 7 * 36e5); dt.min = now.toISOString().slice(0, 10);
    form.addEventListener("submit", function (e) {
      e.preventDefault(); var bad = false;
      ["f-date", "f-name", "f-tel"].forEach(function (i) { var x = $("#" + i), no = !x.value.trim(); x.parentNode.classList.toggle("bad", no); bad = bad || no; });
      $(".err", form).textContent = bad ? D.need : ""; if (bad) return;
      var z = !$("#f-size-w").classList.contains("hide"), v = function (i) { return $("#" + i).value.trim(); };
      var tx = [D.m.hi, D.m.s + ": " + svc.selectedOptions[0].textContent + (z ? " (" + v("f-size") + ")" : ""), D.m.d + ": " + v("f-date").split("-").reverse().join("/") + ", " + v("f-time"), D.m.n + ": " + v("f-name"), D.m.c + ": " + v("f-tel")];
      if (v("f-note")) tx.push(D.m.nt + ": " + v("f-note")); tx = tx.join("\n");
      /* без сервера (или если он не ответил) гость сам отправляет готовое сообщение в WhatsApp или Zalo */
      var manual = function () { $("h3", dlg).textContent = D.m.h; $("p", dlg).textContent = D.m.p; $("pre", dlg).hidden = false; $("pre", dlg).textContent = tx; $("#s-wa").textContent = "WhatsApp"; $("#s-wa").href = "https://wa.me/" + D.wa + "?text=" + encodeURIComponent(tx); $("#s-zl").hidden = false; $("#s-zl").onclick = function () { try { navigator.clipboard.writeText(tx); } catch (x) {} }; dlg.showModal(); };
      if (!D.api) return manual();
      if (v("f-tel").replace(/\D/g, "").length < 7) { $("#f-tel").parentNode.classList.add("bad"); $(".err", form).textContent = D.sent.bad; return; }
      var bt = $("button", form), was = bt.textContent, done = function () { bt.disabled = false; bt.textContent = was; }; bt.disabled = true; bt.textContent = D.sent.w;
      var ac = new AbortController(), kill = setTimeout(function () { ac.abort(); }, 12000);
      fetch("/api/book", {method: "POST", signal: ac.signal, headers: {"Content-Type": "application/json"}, body: JSON.stringify({name: v("f-name"), contact: v("f-tel"), service: svc.value, size: z ? v("f-size") : "", date: v("f-date"), time: v("f-time"), note: v("f-note"), lang: D.lang, website: $("#f-web").value, elapsed: Date.now() - t0})}).then(function (r) { return r.json(); }).then(function (r) {
        clearTimeout(kill); done(); if (!r.ok) return manual();
        $("h3", dlg).textContent = D.sent.h; $("p", dlg).textContent = D.sent.p; $("pre", dlg).hidden = true; $("#s-zl").hidden = true; $("#s-wa").textContent = D.sent.b; $("#s-wa").href = "https://wa.me/" + D.wa + "?text=" + encodeURIComponent(D.hair + " " + svc.selectedOptions[0].textContent);
        dlg.showModal(); ["f-date", "f-note"].forEach(function (i) { $("#" + i).value = ""; });
      }).catch(function () { clearTimeout(kill); done(); manual(); });
    });
    $(".x", dlg).addEventListener("click", function () { dlg.close(); });
    var h = new URLSearchParams(location.search).get("s"); if (h) pickSvc(h);
  }
})();
