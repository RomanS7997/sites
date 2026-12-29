/* Шаблон сайта салона: шапка, язык, «открыто сейчас», запись, просмотр фото. Без библиотек. */
(function () {
  "use strict";
  var D = JSON.parse(document.getElementById("site-data").textContent);
  var T = D.t;
  var DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
  var t0 = Date.now();

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function fmt(s, vars) { return s.replace(/\{(\w+)\}/g, function (_, k) { return vars[k] != null ? vars[k] : ""; }); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function toMin(hhmm) { var p = hhmm.split(":"); return +p[0] * 60 + +p[1]; }
  function toHHMM(m) { return pad(Math.floor(m / 60)) + ":" + pad(m % 60); }

  /* Текущее время во Вьетнаме, независимо от часового пояса телефона гостя */
  function nowVN() {
    var parts = {};
    new Intl.DateTimeFormat("en-GB", {
      timeZone: D.tz, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23", weekday: "short"
    }).formatToParts(new Date()).forEach(function (p) { parts[p.type] = p.value; });
    var wd = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(parts.weekday);
    return { y: +parts.year, mo: +parts.month, d: +parts.day, min: +parts.hour * 60 + +parts.minute, wd: wd };
  }
  function isoOf(y, mo, d) { return y + "-" + pad(mo) + "-" + pad(d); }
  function addDays(iso, n) {
    var dt = new Date(iso + "T12:00:00Z"); dt.setUTCDate(dt.getUTCDate() + n);
    return isoOf(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
  }
  function weekdayOf(iso) { return (new Date(iso + "T12:00:00Z").getUTCDay() + 6) % 7; }
  function hoursOn(wd) { return D.hours[DAYS[wd]] || null; }

  /* ---------- шапка и нижняя панель ---------- */
  var nav = $(".nav"), hero = $(".hero"), bar = $(".actionbar");
  var fchat = $(".fchat"), priceBlocks = [$(".ml, .mt") ? $("#services") : null, $(".sig-prices")].filter(Boolean);
  function onScroll() {
    var y = window.scrollY;
    var heroH = hero ? hero.offsetHeight : 0;
    if (nav) nav.classList.toggle("scrolled", !hero || y > 40);
    if (bar) bar.classList.toggle("show", !hero || y > heroH * 0.55);
    // на телефоне круги мессенджеров не закрывают цены: пока читают прайс, их прячем (внизу остаётся панель кнопок)
    if (fchat && priceBlocks.length) {
      var h = window.innerHeight;
      fchat.classList.toggle("off-prices", priceBlocks.some(function (el) {
        var r = el.getBoundingClientRect();
        return r.top < h * 0.85 && r.bottom > h * 0.6;
      }));
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- язык ---------- */
  var langMenu = $(".lang");
  $all("[data-lang]").forEach(function (a) {
    a.addEventListener("click", function () { try { localStorage.setItem("lang", a.dataset.lang); } catch (e) {} });
  });
  document.addEventListener("click", function (e) { if (langMenu && !langMenu.contains(e.target)) langMenu.open = false; });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && langMenu) langMenu.open = false; });
  // Первый заход на английскую главную: если телефон гостя на корейском, китайском, русском или вьетнамском, открываем его язык
  if (D.lang === "en") {
    var saved = null;
    try { saved = localStorage.getItem("lang"); } catch (e) {}
    if (!saved) {
      var prefs = (navigator.languages || [navigator.language || ""]).map(function (l) { return (l || "").slice(0, 2).toLowerCase(); });
      for (var i = 0; i < prefs.length; i++) {
        if (prefs[i] === "en") break;
        if (D.langs.indexOf(prefs[i]) > 0) {
          try { localStorage.setItem("lang", prefs[i]); } catch (e) {}
          location.replace(prefs[i] + "/" + location.hash);
          return;
        }
      }
    }
  }

  /* ---------- открыто сейчас ---------- */
  var now = nowVN();
  var todayIso = isoOf(now.y, now.mo, now.d);
  (function openStatus() {
    var el = $("#open-status");
    var today = hoursOn(now.wd);
    if (el) {
      if (today && today[0] === "00:00" && today[1] === "24:00") {
        el.textContent = T.open_24;
        el.className = "open-status is-open";
      } else if (today && now.min >= toMin(today[0]) && now.min < toMin(today[1])) {
        el.textContent = fmt(T.open_until, { t: today[1] });
        el.className = "open-status is-open";
      } else {
        for (var k = 0; k < 8; k++) {
          var wd = (now.wd + k) % 7, h = hoursOn(wd);
          if (!h || (k === 0 && now.min >= toMin(h[0]))) continue;
          var dayWord = k === 0 ? T.today : k === 1 ? T.tomorrow : D.days[wd];
          el.textContent = fmt(T.opens_at, { d: dayWord, t: h[0] });
          el.className = "open-status is-closed";
          break;
        }
      }
    }
    var row = $('.hours tr[data-day="' + DAYS[now.wd] + '"]') || $('.hours tr[data-day="all"]');
    if (row) row.classList.add("today");
  })();

  /* ---------- жильё: бронь с датами, запрос уходит хозяину в WhatsApp готовым текстом ---------- */
  function initStay(form) {
    var S = D.stay, inEl = $("#f-date"), outEl = $("#f-date2"), roomEl = $("#f-service");
    var F = form.elements, done = $("#book-done");
    function setBad(el, bad) { el.closest(".field").classList.toggle("invalid", bad); el.setAttribute("aria-invalid", bad ? "true" : "false"); }
    function nightsOf(a, b) { return Math.round((new Date(b + "T12:00:00Z") - new Date(a + "T12:00:00Z")) / 864e5); }
    function dmy(iso) { var d = iso.split("-"); return d[2] + "/" + d[1] + "/" + d[0]; }
    function dm(iso) { var d = iso.split("-"); return d[2] + "/" + d[1]; }
    // форма слова по числу: одна форма (vi, ko, zh), две (en), три (ru)
    function word(n, forms) {
      if (forms.length === 1) return forms[0];
      if (forms.length === 2) return n === 1 ? forms[0] : forms[1];
      var n10 = n % 10, n100 = n % 100;
      if (n10 === 1 && n100 !== 11) return forms[0];
      return (n10 >= 2 && n10 <= 4 && !(n100 >= 12 && n100 <= 14)) ? forms[1] : forms[2];
    }
    // выезд всегда позже заезда; по умолчанию завтра на две ночи
    function syncOut() {
      if (!inEl.value) return;
      outEl.min = addDays(inEl.value, 1);
      outEl.max = addDays(inEl.value, 90);
      if (!outEl.value || outEl.value <= inEl.value) outEl.value = addDays(inEl.value, 1);
    }
    inEl.min = todayIso;
    inEl.max = addDays(todayIso, 540);
    inEl.value = addDays(todayIso, 1);
    outEl.value = addDays(todayIso, 3);
    syncOut();
    inEl.addEventListener("change", syncOut);
    form.addEventListener("input", function (e) { if (e.target.closest(".field.invalid")) setBad(e.target, false); });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = F.name.value.trim(), a = inEl.value, b = outEl.value;
      var datesOk = !!a && !!b && b > a;
      setBad(F.name, !name); setBad(inEl, !a); setBad(outEl, !datesOk);
      if (!name) { F.name.focus(); return; }
      if (!a) { inEl.focus(); return; }
      if (!datesOk) { outEl.focus(); return; }
      var opt = roomEl.options[roomEl.selectedIndex];
      var room = opt && opt.value ? opt.textContent.trim() : "";
      var roomEn = opt && opt.value ? (opt.dataset.en || room) : "";
      var pe = form.querySelector('input[name="people"]:checked'), people = pe ? +pe.value : 2;
      var n = nightsOf(a, b), note = F.note.value.trim();
      // по-английски (гость видит, что отправляет) и строка по-вьетнамски для хозяина
      var text = "Hello " + D.name + "! I would like to book directly:\n" +
        (roomEn ? "- Room: " + roomEn + "\n" : "") +
        "- Check-in: " + dmy(a) + "\n" +
        "- Check-out: " + dmy(b) + " (" + n + (n === 1 ? " night" : " nights") + ")\n" +
        "- Guests: " + people + "\n" +
        "- Name: " + name + "\n" +
        (note ? "- Note: " + note + "\n" : "") +
        "\n(Khách đặt phòng trực tiếp từ website: " + n + " đêm, " + people + " khách)";
      var url = "https://wa.me/" + D.wa + "?text=" + encodeURIComponent(text);
      $("#done-summary").textContent = [room, dm(a) + " – " + dm(b), n + " " + word(n, S.nights), people + " " + word(people, S.guests)].filter(Boolean).join(" · ");
      var again = $("#done-wa");
      if (again) again.href = url;
      form.hidden = true; done.hidden = false; done.focus();
      var win = window.open(url, "_blank");
      if (!win) location.href = url;
    });

    // «Забронировать» у номера в списке подставляет этот номер в форму
    $all("[data-service]").forEach(function (link) {
      link.addEventListener("click", function () { roomEl.value = link.dataset.service; });
    });
    $("#book-again").addEventListener("click", function () { done.hidden = true; form.hidden = false; });
  }

  /* ---------- запись ---------- */
  var form = $("#book-form");
  if (form && D.stay) { initStay(form); form = null; }
  if (form) {
    var dateEl = $("#f-date"), timeEl = $("#f-time"), serviceEl = $("#f-service");
    var F = form.elements, submitBtn = $("#f-submit"), errBox = $("#form-error"), done = $("#book-done");
    var lead = 30; // нельзя записаться ближе чем за 30 минут

    var branchEl = $("#f-branch");
    // сайты с управлением (Sen Biển, 20.12): галочка «время согласую с администратором» снимает обязательность даты и времени
    var recEl = $("#f-reception"), zaloEl = $("#f-haszalo"), consentEl = $("#f-consent");
    function byReception() { return !!(recEl && recEl.checked); }
    if (recEl) recEl.addEventListener("change", function () {
      var on = recEl.checked;
      dateEl.disabled = on; timeEl.disabled = on || timeEl.options.length < 2;
      $("#when-row").classList.toggle("is-off", on);
      if (on) { setInvalid(dateEl, false); setInvalid(timeEl, false); }
    });
    // если выбран салон со своими часами, время записи считаем по нему
    function bookHoursOn(wd) {
      var bh = branchEl && branchEl.value && D.branch_hours && D.branch_hours[branchEl.value];
      return bh ? bh[DAYS[wd]] || null : hoursOn(wd);
    }
    function slotsFor(iso) {
      var h = bookHoursOn(weekdayOf(iso));
      if (!h) return [];
      if (h[0] === "00:00" && h[1] === "24:00") h = ["08:00", "23:00"]; // круглосуточно: запись на разумные часы
      var start = toMin(h[0]), end = toMin(h[1]) - 30, out = [];
      var floor = iso === todayIso ? now.min + lead : -1;
      for (var m = start; m <= end; m += D.slot) if (m >= floor) out.push(toHHMM(m));
      return out;
    }
    function fillTimes() {
      var slots = slotsFor(dateEl.value), keep = timeEl.value;
      timeEl.innerHTML = "";
      var first = document.createElement("option");
      first.value = ""; first.textContent = slots.length ? T.f_time_pick : T.f_time_none;
      timeEl.appendChild(first);
      slots.forEach(function (s) {
        var o = document.createElement("option"); o.value = s; o.textContent = s;
        if (s === keep) o.selected = true;
        timeEl.appendChild(o);
      });
      timeEl.disabled = !slots.length;
    }
    // ближайший день, когда ещё можно записаться
    var firstDay = todayIso;
    for (var k = 0; k < 8 && !slotsFor(firstDay).length; k++) firstDay = addDays(firstDay, 1);
    dateEl.min = todayIso;
    dateEl.max = addDays(todayIso, 60);
    dateEl.value = firstDay;
    fillTimes();
    dateEl.addEventListener("change", fillTimes);
    if (branchEl) branchEl.addEventListener("change", fillTimes);

    function setInvalid(el, bad) { el.closest(".field").classList.toggle("invalid", bad); el.setAttribute("aria-invalid", bad ? "true" : "false"); }
    form.addEventListener("input", function (e) { if (e.target.closest(".field.invalid")) setInvalid(e.target, false); });

    function payload() {
      var opt = serviceEl.options[serviceEl.selectedIndex];
      var people = form.querySelector('input[name="people"]:checked');
      var bEl = $("#f-branch"), bOpt = bEl ? bEl.options[bEl.selectedIndex] : null;
      return {
        branch: bOpt && bOpt.value ? bOpt.textContent.trim() : "", branch_vi: bOpt && bOpt.value ? bOpt.dataset.vi || "" : "",
        name: F.name.value.trim(), contact: F.contact.value.trim(),
        service: opt && opt.value ? opt.textContent.trim() : "", service_vi: opt ? opt.dataset.vi || "" : "",
        date: byReception() ? "" : dateEl.value, time: byReception() ? "" : timeEl.value, people: people ? +people.value : 1,
        reception: byReception(), has_zalo: !!(zaloEl && zaloEl.checked), consent: !!(consentEl && consentEl.checked),
        note: F.note.value.trim(), lang: D.lang, visit: window.siteVisit || "", website: F.website.value, elapsed: Date.now() - t0
      };
    }
    function waLink(p) {
      if (!D.wa) return null;
      if (p.reception) return "https://wa.me/" + D.wa + "?text=" + encodeURIComponent("Xin chào " + D.name + "! Tôi muốn đặt lịch" +
        (p.service_vi ? ": " + p.service_vi : "") + ". Tên: " + p.name + ".\n\nHi! I'd like to book" + (p.service ? " " + p.service : "") + ".");
      var d = p.date.split("-"), wd = weekdayOf(p.date);
      var text = "Xin chào " + D.name + "! Tôi muốn đặt lịch:\n" +
        (p.branch_vi ? "- Cơ sở: " + p.branch_vi + "\n" : "") +
        (p.service_vi ? "- Dịch vụ: " + p.service_vi + "\n" : "") +
        "- Thời gian: " + p.time + ", " + D.days_vi[wd] + " " + d[2] + "/" + d[1] + "\n" +
        (p.people > 1 ? "- Số khách: " + p.people + "\n" : "") +
        "- Tên: " + p.name + "\n\nHi! I'd like to book" + (p.service ? " " + p.service : "") + " at " + p.time + " on " + d[2] + "/" + d[1] + "." +
        (D.from ? "\n(Khách từ website " + D.from + ")" : "");
      return "https://wa.me/" + D.wa + "?text=" + encodeURIComponent(text);
    }
    function showDone(p) {
      var d = p.date.split("-");
      $("#done-summary").textContent = p.reception
        ? [p.service, form.dataset.reception || ""].filter(Boolean).join(" · ")
        : [p.branch ? p.branch.split(" · ")[0] : "", p.service, D.days[weekdayOf(p.date)] + " " + d[2] + "/" + d[1], p.time].filter(Boolean).join(" · ");
      form.hidden = true; done.hidden = false; done.focus();
      // длинная форма по шагам схлопнулась: экран «принято» держим на виду
      if (form.classList.contains("book-steps") && done.scrollIntoView) done.scrollIntoView({ block: "center" });
    }
    function showError(p) {
      var wa = waLink(p), btn = $("#err-wa");
      if (btn && wa) btn.href = wa;
      errBox.hidden = false;
      errBox.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      errBox.hidden = true;
      var p = payload(), firstBad = null;
      [["name", p.name.length > 0], ["contact", /\d{6,}/.test(p.contact.replace(/\D/g, "")) || /@/.test(p.contact)],
       ["date", p.reception || !!p.date], ["time", p.reception || !!p.time]].concat($("#f-branch") ? [["branch", !!p.branch]] : []).forEach(function (pair) {
        var el = F[pair[0]]; setInvalid(el, !pair[1]);
        if (!pair[1] && !firstBad) firstBad = el;
      });
      if (firstBad) { firstBad.focus(); return; }

      submitBtn.disabled = true;
      var label = submitBtn.querySelector("span"), old = label.textContent;
      label.textContent = T.f_sending;
      function finish() { submitBtn.disabled = false; label.textContent = old; }

      if (D.demo) {  // 14.11: пробный сайт не шлёт заявку в бота; раньше показывал «готово», и гость терялся. Теперь заявка уходит в WhatsApp салона
        finish();
        var wa = waLink(p);
        if (wa) { if (!window.open(wa, "_blank", "noopener")) location.href = wa; } else { showError(p); }
        return;
      }
      fetch(D.api, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return r.ok && j.ok; }); })
        .catch(function () { return false; })
        .then(function (ok) { finish(); if (ok) showDone(p); else showError(p); });
    });

    // «Записаться» на карточке услуги подставляет эту услугу в форму
    $all("[data-service]").forEach(function (link) {
      link.addEventListener("click", function () { serviceEl.value = link.dataset.service; });
    });

    $("#book-again").addEventListener("click", function () {
      form.reset(); dateEl.disabled = false; dateEl.value = firstDay; fillTimes(); done.hidden = true; form.hidden = false; t0 = Date.now();
      var wr = $("#when-row"); if (wr) wr.classList.remove("is-off");
    });
  }

  /* ---------- акции месяца: слайды с сервера, листаются пальцем, сами меняются каждые 6 секунд ---------- */
  (function promos() {
    var box = $("#promos"), track = $("#pr-track"), dots = $("#pr-dots");
    if (!box || !track || !D.promos || !window.fetch) return;
    fetch(D.promos + "?lang=" + D.lang).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }).then(function (list) {
      if (!list || !list.length) return;
      var n = list.length, cur = 0, timer = null, hold = false;
      list.forEach(function (sl, i) {
        var kind = sl.kind === "url" && sl.url ? "url" : sl.kind === "none" ? "none" : "book";
        var el = document.createElement(kind === "none" ? "div" : "a");
        el.className = "pr-slide";
        if (kind === "book") { el.href = "#book"; }
        if (kind === "url") { el.href = sl.url; if (!/^#|^\//.test(sl.url)) { el.target = "_blank"; el.rel = "noopener"; } }
        var fr = document.createElement("span"); fr.className = "pr-frame";
        fr.style.backgroundImage = "url('" + sl.img + "')";
        var im = document.createElement("img");
        im.src = sl.img; im.alt = sl.title || ""; im.decoding = "async"; if (i) im.loading = "lazy";
        if (sl.w && sl.h) { im.width = sl.w; im.height = sl.h; }
        fr.appendChild(im); el.appendChild(fr);
        if (sl.title || kind !== "none") {
          var cap = document.createElement("span"); cap.className = "pr-cap";
          var tt = document.createElement("strong"); tt.textContent = sl.title || ""; cap.appendChild(tt);
          if (kind !== "none") { var b = document.createElement("span"); b.className = "btn btn-gold btn-sm"; b.textContent = kind === "book" ? box.dataset.book : box.dataset.more; cap.appendChild(b); }
          el.appendChild(cap);
        }
        track.appendChild(el);
        var dot = document.createElement("button"); dot.type = "button"; dot.setAttribute("aria-label", (i + 1) + " / " + n);
        dot.addEventListener("click", function () { go(i, true); });
        dots.appendChild(dot);
      });
      box.classList.toggle("is-single", n < 2);
      box.hidden = false;
      function mark() { $all("button", dots).forEach(function (d, i) { d.classList.toggle("on", i === cur); }); }
      function go(i, user) {
        cur = (i + n) % n;
        track.scrollTo({ left: track.clientWidth * cur, behavior: "smooth" });
        mark(); if (user) restart();
      }
      var st = null;
      track.addEventListener("scroll", function () {
        clearTimeout(st);
        st = setTimeout(function () { var i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth)); if (i !== cur) { cur = Math.min(n - 1, Math.max(0, i)); mark(); } }, 80);
      }, { passive: true });
      $all("[data-pr]", box).forEach(function (b) { b.addEventListener("click", function () { go(cur + +b.dataset.pr, true); }); });
      track.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") go(cur + 1, true); if (e.key === "ArrowLeft") go(cur - 1, true); });
      ["touchstart", "pointerdown", "mouseenter", "focusin"].forEach(function (ev) { box.addEventListener(ev, function () { hold = true; }, { passive: true }); });
      ["touchend", "mouseleave", "focusout"].forEach(function (ev) { box.addEventListener(ev, function () { hold = false; restart(); }, { passive: true }); });
      function restart() {
        clearInterval(timer);
        if (n < 2 || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
        timer = setInterval(function () { if (!hold && !document.hidden) go(cur + 1); }, 6000);
      }
      mark(); restart();
    });
  })();

  /* ---------- вкладки меню услуг (шаблон v3) ---------- */
  var tabs = $all('[role="tab"]');
  if (tabs.length) {
    var panels = tabs.map(function (tb) { return document.getElementById(tb.getAttribute("aria-controls")); });
    var selectTab = function (i, focus) {
      tabs.forEach(function (tb, k) {
        var on = k === i;
        tb.setAttribute("aria-selected", on ? "true" : "false");
        tb.tabIndex = on ? 0 : -1;
        panels[k].classList.toggle("is-active", on);
      });
      if (focus) tabs[i].focus();
      tabs[i].scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
    };
    tabs.forEach(function (tb, i) {
      tb.addEventListener("click", function () { selectTab(i); });
      tb.addEventListener("keydown", function (e) {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.preventDefault();
        selectTab((i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length, true);
      });
    });
  }

  /* ---------- KakaoTalk: копируем ID ---------- */
  $all("[data-kakao-id]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var id = btn.dataset.kakaoId, msg = fmt(T.kakao_copied, { id: id });
      var done = function () {
        var old = $(".kakao-toast"); if (old) old.remove();
        var t = document.createElement("div"); t.className = "kakao-toast"; t.setAttribute("role", "status"); t.textContent = msg;
        document.body.appendChild(t); setTimeout(function () { t.remove(); }, 5000);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(id).then(done, done); else done();
    });
  });

  /* ---------- WeChat: копируем ID ---------- */
  $all("[data-wechat-id]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var id = btn.dataset.wechatId, msg = fmt(T.wechat_copied || T.kakao_copied || "{id}", { id: id });
      var done = function () {
        var old = $(".kakao-toast"); if (old) old.remove();
        var t = document.createElement("div"); t.className = "kakao-toast"; t.setAttribute("role", "status"); t.textContent = msg;
        document.body.appendChild(t); setTimeout(function () { t.remove(); }, 6000);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(id).then(done, done); else done();
    });
  });

  /* ---------- просмотр фото ---------- */
  var lb = $("#lightbox");
  if (lb && lb.showModal) {
    var items = $all(".g-item"), cur = 0, lbImg = $("#lb-img"), lbCount = $("#lb-count");
    function bigSrc(img) {
      var set = img.getAttribute("srcset");
      if (!set) return img.currentSrc || img.src;
      var last = set.split(",").pop().trim().split(" ")[0];
      return last;
    }
    function show(i) {
      cur = (i + items.length) % items.length;
      lbImg.src = bigSrc(items[cur].querySelector("img"));
      lbCount.textContent = fmt(T.photo_of, { n: cur + 1, total: items.length });
    }
    items.forEach(function (b, i) { b.addEventListener("click", function () { show(i); lb.showModal(); }); });
    lb.addEventListener("click", function (e) {
      var act = e.target.closest("[data-lb]");
      if (act) { var a = act.dataset.lb; if (a === "close") lb.close(); else show(cur + (a === "next" ? 1 : -1)); }
      else if (e.target === lb) lb.close();
    });
    lb.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") show(cur + 1);
      if (e.key === "ArrowLeft") show(cur - 1);
    });
    var sx = null;
    lb.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx; sx = null;
      if (Math.abs(dx) > 40) show(cur + (dx < 0 ? 1 : -1));
    });
  }
})();
