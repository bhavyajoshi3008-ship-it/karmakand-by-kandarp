/* =========================================================
   Karmakand by Kandarp — App (routing, i18n, rendering)
   Plain JavaScript, no build step. Works from file:// too.
   ========================================================= */
(function () {
  "use strict";

  var CFG = window.KK_CONFIG;
  var I18N = window.KK_I18N;
  var SERVICES = window.KK_SERVICES;
  var CATS = window.KK_CATEGORIES;
  var ICONS = window.KK_ICONS || {};
  var ZODIAC = window.KK_ZODIAC || [];
  var GALLERY = (window.KK_GALLERY || []).slice();
  var LANGS = ["en", "hi", "gu"];
  var ROUTES = ["home", "karmakand", "jyotish", "gallery"];
  var EXTRA_ICONS = { "chevron-up": '<path d="m18 15-6-6-6 6" />' };
  var TO_TOP_LABEL = { en: "Back to top", hi: "ऊपर जाएँ", gu: "ઉપર જાઓ" };

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  function haptic() {
    if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) {
      try { navigator.vibrate(7); } catch (e) {}
    }
  }
  var ANIM_OK = typeof IntersectionObserver !== "undefined" && !prefersReducedMotion();
  if (ANIM_OK) document.documentElement.classList.add("js-anim");

  var state = {
    lang: pickLang(),
    route: "home",
    kkCat: "all",
    kkQuery: "",
    galCat: "all",
    lbIndex: 0,
    lbList: []
  };

  /* ---------------- helpers ---------------- */
  function pickLang() {
    var saved = null;
    var m = /[?&]lang=(en|hi|gu)\b/.exec(location.search);   // e.g. index.html?lang=gu
    if (m) return m[1];
    try { saved = localStorage.getItem("kk-lang"); } catch (e) {}
    if (saved && LANGS.indexOf(saved) > -1) return saved;
    return CFG.defaultLang || "en";
  }
  function t(path) {
    var get = function (lang) {
      return path.split(".").reduce(function (o, k) { return o == null ? o : o[k]; }, I18N[lang]);
    };
    var v = get(state.lang);
    return v == null ? get("en") : v;
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function ic(name) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || EXTRA_ICONS[name] || ICONS.lotus || "") + "</svg>";
  }
  function waIcon() {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + window.KK_WA_PATH + '"/></svg>';
  }
  function waLink(text) {
    return "https://wa.me/" + CFG.phone + "?text=" + encodeURIComponent(text);
  }
  function openWa(text) {
    var url = waLink(text);
    var w = window.open(url, "_blank", "noopener");
    if (!w) window.location.href = url;
  }
  function sTitle(s) { return (s[state.lang] || s.en)[0]; }
  function sDesc(s) { return (s[state.lang] || s.en)[1]; }
  function catName(c) { return CATS[c] ? (CATS[c][state.lang] || CATS[c].en) : c; }
  function fmtDate(v) {
    if (!v) return "";
    var p = v.split("-");
    return p.length === 3 ? p[2] + "-" + p[1] + "-" + p[0] : v;
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function toast(msg) {
    var el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove("show"); }, 2200);
  }
  function serviceMsg(s) {
    return t("waHello") + "\n" + t("waAbout") + " *" + sTitle(s) + "*";
  }
  function orn() {
    return '<div class="orn" aria-hidden="true"><svg class="orn-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M12 3.5C10.4 6.5 10 9.5 12 13.5C14 9.5 13.6 6.5 12 3.5Z"/>' +
      '<path d="M12 13.5C8.5 13 6.2 10.5 5.8 6.8C8.6 7.4 10.6 9.6 12 13.5Z"/>' +
      '<path d="M12 13.5C15.5 13 17.8 10.5 18.2 6.8C15.4 7.4 13.4 9.6 12 13.5Z"/>' +
      '<path d="M11.4 14.8C7.6 15.2 4.6 13.8 3.6 11C6.2 11 8.4 12.2 10.2 14.2"/>' +
      '<path d="M12.6 14.8C16.4 15.2 19.4 13.8 20.4 11C17.8 11 15.6 12.2 13.8 14.2"/>' +
      '<path d="M7.5 18.5h9"/>' +
      '<circle cx="12" cy="18.5" r="1.2" fill="currentColor" stroke="none"/>' +
      "</svg></div>";
  }
  function footer() {
    return '<footer class="foot">' + orn() +
      '<div class="bless">' + esc(t("footerBless")) + "</div>" +
      "<small>" + esc(t("brand")) + " · " + esc(t("footerNote")) + "</small>" +
      "<small>© " + new Date().getFullYear() + " · " + esc(t("name")) + " · " + esc(CFG.phoneDisplay) + "</small>" +
      "</footer>";
  }
  function svcCard(s, idx) {
    var hasD = !!detailOf(s.id);
    var stagger = (typeof idx === "number" ? idx : 0) % 6;
    var wa = '<a class="btn btn-wa btn-sm' + (hasD ? "" : " btn-block") + '" target="_blank" rel="noopener" href="' + esc(waLink(serviceMsg(s))) + '">' +
      waIcon() + "<span>" + esc(hasD ? t("bookShort") : t("book")) + "</span></a>";
    return '<article class="leaf svc reveal' + (s.star ? " has-star" : "") + (hasD ? " clickable" : "") + '" style="--i:' + stagger + '" id="svc-' + s.id + '"' + (hasD ? ' data-card="' + s.id + '"' : "") + ">" +
      (s.star ? '<span class="star-badge">' + ic("star") + esc(t("featured")) + "</span>" : "") +
      '<div class="svc-top"><span class="gi">' + ic(s.ic) + "</span>" +
      "<div><h3>" + esc(sTitle(s)) + '</h3><span class="tag">' + esc(catName(s.cat)) + "</span></div></div>" +
      "<p>" + esc(sDesc(s)) + "</p>" +
      (hasD
        ? '<div class="svc-actions"><button type="button" class="btn btn-ghost btn-sm" data-open="' + s.id + '">' + ic("book-open-text") + "<span>" + esc(t("knowMore")) + "</span></button>" + wa + "</div>"
        : wa) +
      "</article>";
  }
  function detailOf(id) {
    var d = window.KK_DETAILS && window.KK_DETAILS[id];
    return d ? (d[state.lang] || d.en) : null;
  }
  function serviceOptions(filterFn) {
    var html = "";
    Object.keys(CATS).forEach(function (c) {
      var list = SERVICES.filter(function (s) { return s.cat === c && (!filterFn || filterFn(s)); });
      if (!list.length) return;
      html += '<optgroup label="' + esc(catName(c)) + '">' +
        list.map(function (s) { return '<option value="' + s.id + '">' + esc(sTitle(s)) + "</option>"; }).join("") +
        "</optgroup>";
    });
    return html;
  }
  function findService(id) {
    for (var i = 0; i < SERVICES.length; i++) if (SERVICES[i].id === id) return SERVICES[i];
    return null;
  }

  /* ---------------- background mandala ---------------- */
  function buildMandala() {
    var svg = $(".mandala");
    if (!svg) return;
    var c = 200, out = "";
    var stroke = 'stroke="#6e1a05" fill="none"';
    [196, 188, 150, 104, 98].forEach(function (r, i) {
      out += '<circle cx="200" cy="200" r="' + r + '" ' + stroke + ' stroke-width="' + (i % 2 ? 0.8 : 1.6) + '"/>';
    });
    for (var i = 0; i < 24; i++) {
      out += '<ellipse cx="200" cy="' + (c - 169) + '" rx="10" ry="19" ' + stroke + ' stroke-width="1.2" transform="rotate(' + (i * 15) + ' 200 200)"/>';
    }
    for (var j = 0; j < 16; j++) {
      out += '<path d="M200 50 Q214 76 200 98 Q186 76 200 50Z" ' + stroke + ' stroke-width="1.1" transform="rotate(' + (j * 22.5) + ' 200 200)"/>';
    }
    for (var k = 0; k < 72; k++) {
      var a = (k * 5) * Math.PI / 180;
      out += '<circle cx="' + (c + 192 * Math.cos(a)).toFixed(1) + '" cy="' + (c + 192 * Math.sin(a)).toFixed(1) + '" r="1.6" fill="#6e1a05"/>';
    }
    svg.innerHTML = out;
  }

  /* ---------------- zodiac wheel ---------------- */
  function zodiacSvg(i) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ZODIAC[i] || "") + "</svg>";
  }
  function wheelSvg() {
    var names = t("rashi");
    var g = "";
    for (var i = 0; i < 12; i++) {
      var ang = i * 30;
      g += '<line x1="200" y1="78" x2="200" y2="10" stroke="#7a1e0b" stroke-width="1.2" transform="rotate(' + ang + ' 200 200)"/>';
      var mid = ang + 15;
      g += '<g transform="rotate(' + mid + ' 200 200)">' +
        '<g transform="translate(188 21)" fill="none" stroke="#8e2306" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (ZODIAC[i] || "") + "</g>" +
        '<text x="200" y="65" text-anchor="middle" font-size="12.5" font-weight="700" fill="#4e1203">' + esc(names[i]) + "</text></g>";
    }
    var dots = "";
    for (var k = 0; k < 27; k++) {
      var a = (k * (360 / 27) - 90) * Math.PI / 180;
      dots += '<circle cx="' + (200 + 112 * Math.cos(a)).toFixed(1) + '" cy="' + (200 + 112 * Math.sin(a)).toFixed(1) + '" r="2.4" fill="#7a1e0b" opacity=".8"/>';
    }
    var rays = "";
    for (var r = 0; r < 16; r++) {
      rays += '<path d="M200 106 L206 122 L194 122Z" fill="#ffd38a" transform="rotate(' + (r * 22.5) + ' 200 200)"/>';
    }
    return '<svg class="wheel" viewBox="0 0 400 400" role="img" aria-label="Rashi chakra">' +
      '<defs><radialGradient id="wg" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#fff6e3"/><stop offset=".7" stop-color="#ffe0b0"/><stop offset="1" stop-color="#f3b46a"/></radialGradient>' +
      '<radialGradient id="cg" cx="45%" cy="40%" r="70%"><stop offset="0" stop-color="#f7a13a"/><stop offset="1" stop-color="#a8320c"/></radialGradient></defs>' +
      '<circle cx="200" cy="200" r="196" fill="url(#wg)" stroke="#7a1e0b" stroke-width="3"/>' +
      '<g class="ring"><circle cx="200" cy="200" r="190" fill="none" stroke="#7a1e0b" stroke-width="1"/>' +
      '<circle cx="200" cy="200" r="78" fill="none" stroke="#7a1e0b" stroke-width="1.4"/>' + g + dots + "</g>" +
      '<circle cx="200" cy="200" r="98" fill="none" stroke="#7a1e0b" stroke-width="1" stroke-dasharray="3 4"/>' +
      rays +
      '<circle cx="200" cy="200" r="72" fill="url(#cg)" stroke="#ffe1b0" stroke-width="3"/>' +
      '<text x="200" y="232" text-anchor="middle" font-size="86" fill="#fff3e0" font-family="Tiro Devanagari Sanskrit, Noto Serif Devanagari, serif">ॐ</text>' +
      "</svg>";
  }

  /* ---------------- scroll-reveal observer ---------------- */
  var revealIO = null;
  function getRevealIO() {
    if (!ANIM_OK) return null;
    if (!revealIO) {
      revealIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting || entry.intersectionRatio > 0) {
            entry.target.classList.add("in");
            revealIO.unobserve(entry.target);
          }
        });
      }, { rootMargin: "0px 0px 24px 0px", threshold: 0.01 });
    }
    return revealIO;
  }
  function isInActivePage(el) {
    var page = el && el.closest ? el.closest(".page") : null;
    return !page || page.classList.contains("active");
  }
  function observeReveals(root) {
    var scope = root || $(".page.active");
    if (!scope || !isInActivePage(scope)) return;
    var items = $all(".reveal:not(.in)", scope);
    if (!items.length) return;
    if (!ANIM_OK || prefersReducedMotion()) {
      items.forEach(function (el) { el.classList.add("in"); });
      return;
    }
    var io = getRevealIO();
    var vh = window.innerHeight || document.documentElement.clientHeight;
    var nearBottom = window.scrollY + vh >= document.documentElement.scrollHeight - 40;
    items.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if ((r.height > 0 || r.width > 0) && (nearBottom || r.top < vh + 24)) {
        el.classList.add("in");
        io.unobserve(el);
      } else {
        io.observe(el);
      }
    });
  }
  function revealVisible(root) {
    var scope = root || $(".page.active");
    if (!scope || !isInActivePage(scope)) return;
    var items = $all(".reveal:not(.in)", scope);
    if (!items.length) return;
    var vh = window.innerHeight || document.documentElement.clientHeight;
    var nearBottom = window.scrollY + vh >= document.documentElement.scrollHeight - 40;
    var io = revealIO;
    items.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if ((r.height > 0 || r.width > 0) && (nearBottom || r.top < vh + 24)) {
        el.classList.add("in");
        if (io) io.unobserve(el);
      }
    });
  }

  /* ================= PAGES ================= */
  function renderHome() {
    var el = $("#page-home");
    var edu = t("edu").map(function (q, i) {
      return '<div class="leaf edu-card reveal" style="--i:' + (i % 6) + '"><span class="gi saffron">' + ic(q[0]) + '</span><div class="edu-text"><h3>' + esc(q[1]) + "</h3><p>" + esc(q[2]) + "</p></div></div>";
    }).join("");
    var why = t("why").map(function (w, i) {
      return '<div class="leaf reveal" style="--i:' + (i % 6) + '"><span class="gi">' + ic(w[0]) + "</span><h3>" + esc(w[1]) + "</h3><p>" + esc(w[2]) + "</p></div>";
    }).join("");
    var mainIds = [["navchandi-yagna", "karmakand"], ["vastu-shanti", "karmakand"], ["birth-kundali", "jyotish"], ["vastu-guidance", "jyotish"]];
    var tiles = mainIds.map(function (m, i) {
      var s = findService(m[0]);
      return '<a class="leaf tile reveal" style="--i:' + (i % 6) + '" href="#/' + m[1] + "?s=" + s.id + '"><span class="gi gi-lg saffron">' + ic(s.ic) + "</span><h3>" + esc(sTitle(s)) + '</h3><span class="go">' + esc(t("nav." + m[1])) + ic("arrow-right") + "</span></a>";
    }).join("");
    var stats = t("stats").map(function (s, i) {
      return '<div class="leaf stat reveal" style="--i:' + (i % 6) + '"><b>' + esc(s[0]) + "</b><span>" + esc(s[1]) + "</span></div>";
    }).join("");
    var mapUrl = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(CFG.mapQuery);
    var mapEmbed = "https://maps.google.com/maps?q=" + encodeURIComponent(CFG.mapQuery) + "&t=&z=16&ie=UTF8&iwloc=&output=embed";
    var portraitLabel = t("name") + " · " + t("brand");

    el.innerHTML =
      '<div class="hero">' +
        '<div class="hero-top">' +
          '<div class="mangal">' + esc(t("mangal")) + "</div>" +
          '<div class="hero-kicker">' + ic("lotus").replace("<svg", '<svg width="16" height="16"') + esc(t("heroKicker")) + "</div>" +
        "</div>" +
        '<div class="hero-portrait-wrap">' +
          '<button type="button" class="hero-portrait" id="heroPortraitBtn" aria-label="' + esc(portraitLabel) + '">' +
            '<img src="images/kandarp-pathak.jpg?v=4" alt="' + esc(portraitLabel) + '" width="864" height="1152" fetchpriority="high" decoding="async" />' +
          "</button>" +
        "</div>" +
        '<div class="hero-main">' +
          '<h1 class="display">' + esc(t("brand")) + "</h1>" +
          '<div class="hero-name">' + esc(t("name")) + "</div>" +
          '<p class="hero-tag">' + esc(t("heroTag")) + "</p>" +
          '<div class="hero-cta">' +
            '<a class="btn btn-wa btn-block" target="_blank" rel="noopener" href="' + esc(waLink(t("waHello") + "\n" + t("waGeneral"))) + '">' + waIcon() + "<span>" + esc(t("ctaWa")) + "</span></a>" +
            '<div class="row">' +
              '<a class="btn btn-saffron" href="tel:+' + CFG.phone + '">' + ic("phone") + "<span>" + esc(t("ctaCall")) + "</span></a>" +
              '<a class="btn btn-ghost" href="#/karmakand">' + ic("book-open-text") + "<span>" + esc(t("ctaServices")) + "</span></a>" +
            "</div>" +
          "</div>" +
        "</div>" +
      "</div>" +
      '<div class="stats">' + stats + "</div>" +

      '<section class="sec reveal">' +
        '<div class="leaf about-card">' +
          '<div class="about-head"><span class="gi gi-lg">ॐ</span><h2>' + esc(t("aboutTitle")) + "</h2></div>" +
          "<p>" + esc(t("aboutP1")) + "</p><p>" + esc(t("aboutP2")) + "</p>" +
        "</div>" +
      "</section>" +

      '<section class="sec reveal edu-sec">' +
        '<h2 class="sec-title">' + esc(t("eduTitle")) + "</h2>" + orn() +
        '<p class="sec-sub">' + esc(t("eduSub")) + '</p><div class="edu-grid">' + edu + "</div>" +
      "</section>" +

      '<section class="sec"><h2 class="sec-title reveal">' + esc(t("whyTitle")) + "</h2>" + orn() + '<div class="why" style="margin-top:14px">' + why + "</div></section>" +

      '<section class="sec"><h2 class="sec-title reveal">' + esc(t("mainTitle")) + "</h2>" + orn() +
        '<p class="sec-sub reveal">' + esc(t("mainSub")) + '</p><div class="tiles">' + tiles + "</div></section>" +

      '<div class="two-col sec">' +
        '<section class="sec leaf reveal" style="--i:0">' +
          '<div class="form-head"><span class="gi saffron">' + ic("send") + "</span><div><h2>" + esc(t("enquiryTitle")) + "</h2><p>" + esc(t("enquirySub")) + "</p></div></div>" +
          '<form class="form" id="enquiryForm" novalidate>' +
            '<div class="field"><label for="eqName">' + esc(t("fName")) + '</label><input id="eqName" name="name" autocomplete="name" required /></div>' +
            '<div class="field"><label for="eqService">' + esc(t("fService")) + '</label><select id="eqService" name="service"><option value="">' + esc(t("fServicePick")) + "</option>" + serviceOptions() + '<option value="other">' + esc(t("fOther")) + "</option></select></div>" +
            '<div class="grid2">' +
              '<div class="field"><label for="eqDate">' + esc(t("fDate")) + '</label><input id="eqDate" name="date" type="date" /></div>' +
              '<div class="field"><label for="eqPlace">' + esc(t("fPlace")) + '</label><input id="eqPlace" name="place" autocomplete="address-level2" /></div>' +
            "</div>" +
            '<div class="field"><label for="eqMsg">' + esc(t("fMsg")) + '</label><textarea id="eqMsg" name="msg" rows="3"></textarea></div>' +
            '<button class="btn btn-wa btn-block" type="submit">' + waIcon() + "<span>" + esc(t("fSend")) + "</span></button>" +
          "</form>" +
        "</section>" +
        '<section class="sec leaf reveal" style="--i:1">' +
          '<div class="form-head"><span class="gi saffron">' + ic("map-pin") + "</span><div><h2>" + esc(t("contactTitle")) + "</h2></div></div>" +
          '<div class="contact-list">' +
            '<div class="c-row"><span class="gi gi-sm">' + ic("map-pin") + "</span><div><small>" + esc(t("addrLabel")) + '</small><span class="v">' + esc(t("address")) + "</span></div></div>" +
            '<div class="c-row"><span class="gi gi-sm">' + ic("phone") + "</span><div><small>" + esc(t("phoneLabel")) + '</small><a href="tel:+' + CFG.phone + '">' + esc(CFG.phoneDisplay) + "</a></div></div>" +
          "</div>" +
          '<div class="map-box"><iframe src="' + esc(mapEmbed) + '" title="' + esc(t("address")) + '" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe></div>' +
          '<div class="c-actions">' +
            '<a class="btn btn-saffron btn-sm" href="tel:+' + CFG.phone + '">' + ic("phone") + "<span>" + esc(t("ctaCall")) + "</span></a>" +
            '<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="' + esc(mapUrl) + '">' + ic("navigation") + "<span>" + esc(t("mapBtn")) + "</span></a>" +
          "</div>" +
        "</section>" +
      "</div>" +
      footer();

    var portraitBtn = $("#heroPortraitBtn", el);
    if (portraitBtn) {
      portraitBtn.addEventListener("click", function () {
        state.lbList = [{ src: "images/kandarp-pathak.jpg?v=4", caption: t("name") + " · " + t("brand") }];
        openLb(0);
      });
    }

    $("#enquiryForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var f = e.target;
      var name = f.name.value.trim();
      if (!name) { f.name.classList.add("err"); f.name.focus(); toast(t("fNeedName")); return; }
      f.name.classList.remove("err");
      var sv = f.service.value, s = findService(sv);
      var lines = [t("waHello")];
      lines.push(s ? t("waAbout") + " *" + sTitle(s) + "*" : t("waGeneral"));
      lines.push("");
      lines.push(t("waName") + ": " + name);
      if (sv === "other") lines.push(t("waService") + ": " + t("fOther"));
      if (f.date.value) lines.push(t("waDate") + ": " + fmtDate(f.date.value));
      if (f.place.value.trim()) lines.push(t("waPlace") + ": " + f.place.value.trim());
      if (f.msg.value.trim()) lines.push(t("waMsg") + ": " + f.msg.value.trim());
      openWa(lines.join("\n"));
    });
    observeReveals(el);
  }

  /* ---------- Karmakand ---------- */
  var KK_CATS = ["yagna", "shanti", "sanskara", "path", "shraddha"];
  function kkList() {
    return SERVICES.filter(function (s) { return s.cat !== "jyotish"; });
  }
  function matches(s, q) {
    if (!q) return true;
    var hay = [s.en[0], s.en[1], s.hi[0], s.hi[1], s.gu[0], s.gu[1], s.id].join(" ").toLowerCase();
    return q.split(/\s+/).every(function (w) { return hay.indexOf(w) > -1; });
  }
  function renderKarmakand() {
    var el = $("#page-karmakand");
    var all = kkList();
    var chips = '<button type="button" class="chip" data-cat="all">' + ic("lotus") + esc(t("all")) + ' <span class="n">' + all.length + "</span></button>" +
      KK_CATS.map(function (c) {
        var n = all.filter(function (s) { return s.cat === c; }).length;
        return '<button type="button" class="chip" data-cat="' + c + '">' + ic(CATS[c].ic) + esc(catName(c)) + ' <span class="n">' + n + "</span></button>";
      }).join("");

    el.innerHTML =
      '<div class="page-head"><span class="gi gi-xl saffron">' + ic("flame") + "</span>" +
        '<div class="mangal">' + esc(t("mangal")) + "</div>" +
        '<h1 class="display">' + esc(t("kkTitle")) + "</h1>" + orn() + "<p>" + esc(t("kkSub")) + "</p></div>" +
      '<div class="toolbar">' +
        '<div class="search' + (state.kkQuery ? " has" : "") + '">' + ic("search") +
          '<input type="search" id="kkSearch" enterkeyhint="search" placeholder="' + esc(t("search")) + '" value="' + esc(state.kkQuery) + '" aria-label="' + esc(t("search")) + '" />' +
          '<button type="button" class="clear" aria-label="' + esc(t("close")) + '">' + ic("x") + "</button></div>" +
        '<div class="chips" role="tablist">' + chips + "</div>" +
      "</div>" +
      '<div id="kkList"></div>' + footer();

    var input = $("#kkSearch", el);
    input.addEventListener("input", function () {
      state.kkQuery = input.value;
      input.parentNode.classList.toggle("has", !!input.value);
      renderKkList();
    });
    $(".clear", el).addEventListener("click", function () {
      input.value = ""; state.kkQuery = ""; input.parentNode.classList.remove("has"); renderKkList(); input.focus();
    });
    $all(".chip", el).forEach(function (b) {
      b.addEventListener("click", function () {
        haptic();
        state.kkCat = b.getAttribute("data-cat");
        renderKkList();
        b.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
      });
    });
    renderKkList();
  }
  function renderKkList() {
    var box = $("#kkList");
    if (!box) return;
    $all("#page-karmakand .chip").forEach(function (b) {
      var on = b.getAttribute("data-cat") === state.kkCat;
      b.classList.toggle("on", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    var q = state.kkQuery.trim().toLowerCase();
    var list = kkList().filter(function (s) { return (state.kkCat === "all" || s.cat === state.kkCat) && matches(s, q); });
    if (!list.length) {
      box.innerHTML = '<div class="leaf empty"><span class="gi gi-lg">' + ic("search") + "</span><p>" + esc(t("noResults")) + '</p><a class="btn btn-wa" target="_blank" rel="noopener" href="' + esc(waLink(t("waHello") + "\n" + t("waGeneral"))) + '">' + waIcon() + "<span>" + esc(t("ctaWa")) + "</span></a></div>";
      return;
    }
    var html = '<div class="count">' + list.length + " " + esc(t("results")) + "</div>";
    if (state.kkCat === "all" && !q) {
      KK_CATS.forEach(function (c) {
        var group = list.filter(function (s) { return s.cat === c; });
        if (!group.length) return;
        html += '<div class="cat-head reveal"><span class="gi gi-sm saffron">' + ic(CATS[c].ic) + "</span><h2>" + esc(catName(c)) + "</h2></div>" +
          '<div class="svc-grid">' + group.map(svcCard).join("") + "</div>";
      });
    } else {
      html += '<div class="svc-grid" style="margin-top:10px">' + list.map(svcCard).join("") + "</div>";
    }
    box.innerHTML = html;
    observeReveals(box);
  }

  /* ---------- Jyotish ---------- */
  function renderJyotish() {
    var el = $("#page-jyotish");
    var list = SERVICES.filter(function (s) { return s.cat === "jyotish"; });
    var names = t("rashi"), west = t("rashiEn"), letters = t("letters");
    var rashis = names.map(function (n, i) {
      return '<div class="rashi reveal" style="--i:' + (i % 6) + '"><span class="glyph" aria-hidden="true">' + zodiacSvg(i) + "</span><b>" + esc(n) + "</b>" +
        (state.lang !== "en" || n !== west[i] ? "<small>" + esc(west[i]) + "</small>" : "") +
        '<span class="letters">' + esc(letters[i]) + "</span></div>";
    }).join("");

    el.innerHTML =
      '<div class="page-head"><div class="mangal">' + esc(t("mangal")) + "</div>" +
        '<h1 class="display">' + esc(t("jyTitle")) + "</h1>" + orn() + "<p>" + esc(t("jySub")) + "</p></div>" +
      '<div class="wheel-wrap reveal">' + wheelSvg() + "</div>" +
      '<section class="sec leaf reveal"><div class="about-head"><span class="gi gi-lg saffron">' + ic("sun-moon") + "</span><h2>" + esc(t("jyTitle")) + "</h2></div><p style=\"margin:0\">" + esc(t("jyIntro")) + "</p></section>" +
      '<section class="sec"><div class="svc-grid">' + list.map(svcCard).join("") + "</div></section>" +
      '<section class="sec"><h2 class="sec-title reveal">' + esc(t("rashiTitle")) + "</h2>" + orn() + '<p class="sec-sub reveal">' + esc(t("rashiSub")) + '</p><div class="rashi-grid">' + rashis + "</div></section>" +
      '<section class="sec leaf reveal">' +
        '<div class="form-head"><span class="gi saffron">' + ic("scroll-text") + "</span><div><h2>" + esc(t("kundliFormTitle")) + "</h2><p>" + esc(t("kundliFormSub")) + "</p></div></div>" +
        '<form class="form" id="kundliForm" novalidate>' +
          '<div class="field"><label for="kfName">' + esc(t("fName")) + '</label><input id="kfName" name="name" autocomplete="name" required /></div>' +
          '<div class="grid2">' +
            '<div class="field"><label for="kfDob">' + esc(t("fDob")) + '</label><input id="kfDob" name="dob" type="date" /></div>' +
            '<div class="field"><label for="kfTob">' + esc(t("fTob")) + '</label><input id="kfTob" name="tob" type="time" /></div>' +
          "</div>" +
          '<div class="field"><label for="kfPob">' + esc(t("fPob")) + '</label><input id="kfPob" name="pob" /></div>' +
          '<div class="field"><label for="kfService">' + esc(t("fService")) + '</label><select id="kfService" name="service"><option value="">' + esc(t("fServicePick")) + "</option>" +
            serviceOptions(function (s) { return s.cat === "jyotish"; }) + "</select></div>" +
          '<div class="field"><label for="kfQ">' + esc(t("fQuestion")) + '</label><textarea id="kfQ" name="q" rows="3"></textarea></div>' +
          '<button class="btn btn-wa btn-block" type="submit">' + waIcon() + "<span>" + esc(t("fSend")) + "</span></button>" +
        "</form>" +
      "</section>" + footer();

    $("#kundliForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var f = e.target;
      var name = f.name.value.trim();
      if (!name) { f.name.classList.add("err"); f.name.focus(); toast(t("fNeedName")); return; }
      f.name.classList.remove("err");
      var s = findService(f.service.value);
      var lines = [t("waHello"), s ? t("waAbout") + " *" + sTitle(s) + "*" : t("waKundli"), ""];
      lines.push(t("waName") + ": " + name);
      if (f.dob.value) lines.push(t("waDob") + ": " + fmtDate(f.dob.value));
      if (f.tob.value) lines.push(t("waTob") + ": " + f.tob.value);
      if (f.pob.value.trim()) lines.push(t("waPob") + ": " + f.pob.value.trim());
      if (f.q.value.trim()) lines.push(t("waQuestion") + ": " + f.q.value.trim());
      openWa(lines.join("\n"));
    });
    observeReveals(el);
  }

  /* ---------- Gallery ---------- */
  function capOf(item) {
    var c = item.caption;
    if (c && typeof c === "object") c = c[state.lang] || c.en || "";
    return c || t("galCats." + item.cat) || "";
  }
  function galCatName(c) {
    var v = t("galCats")[c];
    return v || (c.charAt(0).toUpperCase() + c.slice(1)).replace(/[-_]/g, " ");
  }
  function renderGallery() {
    var el = $("#page-gallery");
    var cats = [];
    GALLERY.forEach(function (g) { if (g.cat && cats.indexOf(g.cat) < 0) cats.push(g.cat); });
    if (state.galCat !== "all" && cats.indexOf(state.galCat) < 0) state.galCat = "all";
    var chips = cats.length > 1 ? '<div class="chips" style="justify-content:center">' +
      '<button type="button" class="chip' + (state.galCat === "all" ? " on" : "") + '" data-gcat="all">' + ic("images") + esc(t("all")) + "</button>" +
      cats.map(function (c) { return '<button type="button" class="chip' + (state.galCat === c ? " on" : "") + '" data-gcat="' + esc(c) + '">' + esc(galCatName(c)) + "</button>"; }).join("") +
      "</div>" : "";

    var list = GALLERY.filter(function (g) { return state.galCat === "all" || g.cat === state.galCat; });
    state.lbList = list;
    var grid = list.length
      ? '<div class="gal-grid">' + list.map(function (g, i) {
          var cap = capOf(g);
          return '<button type="button" class="gal-item reveal" style="--i:' + (i % 6) + '" data-i="' + i + '" aria-label="' + esc(cap) + '">' +
            '<img src="' + esc(g.src) + '" alt="' + esc(cap) + '" loading="lazy" decoding="async" />' +
            (cap ? '<span class="cap">' + esc(cap) + "</span>" : "") + "</button>";
        }).join("") + "</div>"
      : '<div class="leaf empty"><span class="gi gi-lg">' + ic("camera") + "</span><p>" + esc(t("galEmpty")) + "</p></div>";

    el.innerHTML =
      '<div class="page-head"><span class="gi gi-xl saffron">' + ic("images") + "</span>" +
        '<div class="mangal">' + esc(t("mangal")) + "</div>" +
        '<h1 class="display">' + esc(t("galTitle")) + "</h1>" + orn() + "<p>" + esc(t("galSub")) + "</p></div>" +
      '<section class="sec" style="margin-top:18px">' + chips + grid + "</section>" + footer();

    $all("[data-gcat]", el).forEach(function (b) {
      b.addEventListener("click", function () { haptic(); state.galCat = b.getAttribute("data-gcat"); renderGallery(); });
    });
    $all(".gal-item", el).forEach(function (b) {
      b.addEventListener("click", function () {
        state.lbList = list;
        openLb(+b.getAttribute("data-i"));
      });
    });
    observeReveals(el);
  }

  /* ---------- Lightbox ---------- */
  var lb = null;
  var lbCloseTimer = null;
  var lbClosing = false;
  var lbTrigger = null;
  function openLb(i) {
    lb = lb || $("#lightbox");
    if (lbCloseTimer) { clearTimeout(lbCloseTimer); lbCloseTimer = null; }
    lbClosing = false;
    lb.classList.remove("closing", "dragging");
    lb.style.removeProperty("--drag-alpha");
    var fig = $(".lb-figure", lb);
    if (fig) { fig.style.transform = ""; fig.style.opacity = ""; }
    if (lb.hidden) lbTrigger = document.activeElement;
    state.lbIndex = i;
    showLb();
    lb.hidden = false;
    lb.classList.remove("open");
    void lb.offsetWidth;
    lb.classList.add("open");
    document.body.classList.add("overlay-open");
    document.body.style.overflow = "hidden";
    updateToTop();
    $(".lb-close", lb).focus({ preventScroll: true });
  }
  function showLb() {
    var list = state.lbList;
    if (!list.length) return;
    state.lbIndex = (state.lbIndex + list.length) % list.length;
    var item = list[state.lbIndex];
    var img = $("#lbImg");
    img.src = item.src;
    img.alt = capOf(item);
    var multi = list.length > 1;
    $("#lbCap").textContent = capOf(item) + (multi ? "  ·  " + (state.lbIndex + 1) + " / " + list.length : "");
    $(".lb-prev", lb).style.display = multi ? "" : "none";
    $(".lb-next", lb).style.display = multi ? "" : "none";
  }
  function closeLb() {
    if (!lb || lb.hidden || lbClosing) return;
    var fig = $(".lb-figure", lb);
    var finish = function () {
      lbCloseTimer = null;
      lbClosing = false;
      lb.hidden = true;
      lb.classList.remove("open", "closing", "dragging");
      lb.style.removeProperty("--drag-alpha");
      if (fig) { fig.style.transform = ""; fig.style.opacity = ""; }
      if (!sheet.id && !sheet.closing) {
        document.body.classList.remove("overlay-open");
        document.body.style.overflow = "";
      }
      updateToTop();
      if (lbTrigger && lbTrigger.focus && document.contains(lbTrigger)) lbTrigger.focus({ preventScroll: true });
      lbTrigger = null;
    };
    if (prefersReducedMotion()) { finish(); return; }
    lbClosing = true;
    lb.classList.remove("dragging");
    lb.style.removeProperty("--drag-alpha");
    if (fig) { fig.style.transform = ""; fig.style.opacity = ""; }
    lb.classList.add("closing");
    lbCloseTimer = setTimeout(finish, 200);
  }
  function initLightbox() {
    lb = $("#lightbox");
    var fig = $(".lb-figure", lb);
    $(".lb-close", lb).addEventListener("click", closeLb);
    $(".lb-prev", lb).addEventListener("click", function (e) { e.stopPropagation(); state.lbIndex--; showLb(); });
    $(".lb-next", lb).addEventListener("click", function (e) { e.stopPropagation(); state.lbIndex++; showLb(); });
    lb.addEventListener("click", function (e) { if (e.target === lb || e.target.classList.contains("lb-figure")) closeLb(); });
    document.addEventListener("keydown", function (e) {
      if (lb.hidden || lbClosing) return;
      if (e.key === "Escape") closeLb();
      if (e.key === "ArrowLeft") { state.lbIndex--; showLb(); }
      if (e.key === "ArrowRight") { state.lbIndex++; showLb(); }
    });
    var axis = null, x0 = null, y0 = null, lastX = 0, lastY = 0, lastT = 0, dx = 0, dy = 0, vx = 0, vy = 0;
    lb.addEventListener("touchstart", function (e) {
      if (lbClosing || e.touches.length !== 1) return;
      x0 = lastX = e.touches[0].clientX;
      y0 = lastY = e.touches[0].clientY;
      lastT = performance.now();
      axis = null; dx = 0; dy = 0; vx = 0; vy = 0;
    }, { passive: true });
    lb.addEventListener("touchmove", function (e) {
      if (x0 == null || e.touches.length !== 1) return;
      var x = e.touches[0].clientX;
      var y = e.touches[0].clientY;
      var now = performance.now();
      var dt = now - lastT;
      if (dt > 0) { vx = (x - lastX) / dt; vy = (y - lastY) / dt; }
      lastX = x; lastY = y; lastT = now;
      dx = x - x0; dy = y - y0;
      if (!axis) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        axis = (Math.abs(dx) > Math.abs(dy) && state.lbList.length > 1) ? "x" : "y";
        lb.classList.add("dragging");
      }
      if (e.cancelable) e.preventDefault();
      if (axis === "x") {
        var op = Math.max(0.35, 1 - Math.abs(dx) / 420);
        fig.style.transform = "translate3d(" + dx.toFixed(1) + "px, 0, 0)";
        fig.style.opacity = op.toFixed(3);
      } else {
        var s = Math.max(0.84, 1 - Math.abs(dy) / 900);
        var alpha = Math.max(0.18, 1 - Math.abs(dy) / 360);
        fig.style.transform = "translate3d(0, " + dy.toFixed(1) + "px, 0) scale(" + s.toFixed(3) + ")";
        lb.style.setProperty("--drag-alpha", alpha.toFixed(3));
      }
    }, { passive: false });
    function endLbDrag() {
      if (x0 == null) return;
      var curAxis = axis, fdx = dx, fdy = dy, fvx = vx, fvy = vy;
      x0 = y0 = axis = null; dx = dy = vx = vy = 0;
      if (!curAxis) return;
      lb.classList.remove("dragging");
      lb.style.removeProperty("--drag-alpha");
      if (curAxis === "x") {
        if (Math.abs(fdx) > 55 || Math.abs(fvx) > 0.45) {
          var step = fdx < 0 ? 1 : -1;
          fig.style.transform = "translate3d(" + (step < 0 ? "60px" : "-60px") + ", 0, 0)";
          fig.style.opacity = "0";
          setTimeout(function () {
            if (lb.hidden || lbClosing) return;
            state.lbIndex += step;
            showLb();
            lb.classList.add("dragging");
            fig.style.transform = "translate3d(" + (step < 0 ? "-36px" : "36px") + ", 0, 0)";
            fig.style.opacity = "0";
            void fig.offsetWidth;
            lb.classList.remove("dragging");
            fig.style.transform = "translate3d(0, 0, 0)";
            fig.style.opacity = "1";
            setTimeout(function () { if (!axis) { fig.style.transform = ""; fig.style.opacity = ""; } }, 360);
          }, 120);
        } else {
          fig.style.transform = "translate3d(0, 0, 0)";
          fig.style.opacity = "1";
          setTimeout(function () { if (!axis) { fig.style.transform = ""; fig.style.opacity = ""; } }, 360);
        }
      } else {
        if (Math.abs(fdy) > 85 || Math.abs(fvy) > 0.45) {
          closeLb();
        } else {
          fig.style.transform = "translate3d(0, 0, 0) scale(1)";
          setTimeout(function () { if (!axis) fig.style.transform = ""; }, 360);
        }
      }
    }
    lb.addEventListener("touchend", endLbDrag, { passive: true });
    lb.addEventListener("touchcancel", endLbDrag, { passive: true });
  }

  /* ---------- Service detail sheet ---------- */
  var sheet = { el: null, id: null, pushed: false, closeTimer: null, closing: false };
  function openDetail(id) {
    sheet.pushed = true;
    location.hash = "#/" + (state.route || "karmakand") + "?d=" + encodeURIComponent(id);
  }
  function closeDetail() {
    if (!sheet.id || sheet.closing) return;
    if (sheet.pushed) { sheet.pushed = false; history.back(); }
    else {
      history.replaceState(null, "", "#/" + state.route);
      hideSheet();
    }
  }
  function renderSheet() {
    var s = findService(sheet.id), d = s && detailOf(s.id);
    if (!s || !d) return false;
    var sec = function (icon, title, text) {
      return '<section class="dsec"><div class="dsec-h"><span class="gi gi-sm saffron">' + ic(icon) + "</span><h3>" + esc(title) + "</h3></div><p>" + esc(text) + "</p></section>";
    };
    $("#sheetBody").innerHTML =
      '<div class="sheet-head"><span class="gi gi-lg">' + ic(s.ic) + "</span><div>" +
        '<span class="tag">' + esc(catName(s.cat)) + '</span><h2 id="sheetTitle">' + esc(sTitle(s)) + "</h2></div></div>" +
      '<p class="sheet-lead">' + esc(sDesc(s)) + "</p>" + orn() +
      sec("circle-help", t("whatIs"), d.what) +
      sec("target", t("whyDone"), d.why) +
      sec("diya", t("importance"), d.imp) +
      '<div class="sheet-actions">' +
        '<a class="btn btn-wa" target="_blank" rel="noopener" href="' + esc(waLink(serviceMsg(s))) + '">' + waIcon() + "<span>" + esc(t("book")) + "</span></a>" +
        '<button type="button" class="btn btn-ghost" id="sheetShare">' + ic("share-2") + "<span>" + esc(t("share")) + "</span></button>" +
      "</div>";
    $("#sheetShare").addEventListener("click", function () { shareService(s); });
    $(".sheet-close", sheet.el).setAttribute("aria-label", t("close"));
    return true;
  }
  function showSheet(id) {
    sheet.el = sheet.el || $("#sheet");
    if (sheet.closeTimer) { clearTimeout(sheet.closeTimer); sheet.closeTimer = null; }
    var wasClosing = sheet.closing;
    sheet.closing = false;
    sheet.el.classList.remove("closing", "dragging");
    sheet.el.style.removeProperty("--drag-alpha");
    var wasOpen = !!sheet.id && !wasClosing && !sheet.el.hidden;
    sheet.id = id;
    if (!renderSheet()) { sheet.id = null; return; }
    sheet.el.hidden = false;
    $(".sheet", sheet.el).style.transform = "";
    document.body.classList.add("overlay-open", "sheet-open");
    document.body.style.overflow = "hidden";
    updateToTop();
    $(".sheet", sheet.el).scrollTop = 0;
    if (!wasOpen) {
      sheet.el.classList.remove("open"); void sheet.el.offsetWidth; sheet.el.classList.add("open");
      setTimeout(function () {
        if (sheet.id && !sheet.closing) {
          var c = $(".sheet-close", sheet.el);
          if (c) c.focus({ preventScroll: true });
        }
      }, 50);
    }
  }
  function hideSheet() {
    if (!sheet.el || !sheet.id || sheet.closing) return;
    var lastId = sheet.id;
    sheet.id = null;
    var panel = $(".sheet", sheet.el);
    document.body.classList.remove("sheet-open");
    var finish = function () {
      sheet.closeTimer = null;
      sheet.closing = false;
      sheet.el.hidden = true;
      sheet.el.classList.remove("open", "closing", "dragging");
      sheet.el.style.removeProperty("--drag-alpha");
      panel.style.transform = "";
      if (!lb || lb.hidden) {
        document.body.classList.remove("overlay-open");
        document.body.style.overflow = "";
      }
      updateToTop();
      var card = document.getElementById("svc-" + lastId);
      if (card) { var b = card.querySelector("[data-open]"); if (b) b.focus({ preventScroll: true }); }
    };
    if (prefersReducedMotion()) { finish(); return; }
    sheet.closing = true;
    sheet.el.classList.remove("dragging");
    sheet.el.style.removeProperty("--drag-alpha");
    panel.style.transform = "";
    sheet.el.classList.add("closing");
    sheet.closeTimer = setTimeout(finish, 200);
  }
  function shareService(s) {
    var url = location.href;
    var data = { title: sTitle(s) + " – " + t("brand"), text: sTitle(s) + " – " + sDesc(s), url: url };
    if (navigator.share) { navigator.share(data).catch(function () {}); return; }
    var done = function () { toast(t("linkCopied")); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, function () { prompt("", url); });
    else prompt("", url);
  }
  function initSheet() {
    sheet.el = $("#sheet");
    var panel = $(".sheet", sheet.el);
    $(".sheet-close", sheet.el).addEventListener("click", closeDetail);
    sheet.el.addEventListener("click", function (e) { if (e.target === sheet.el) closeDetail(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && sheet.id) closeDetail(); });
    // open from cards (button or tap on the card body)
    document.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-open]");
      if (btn) { e.preventDefault(); openDetail(btn.getAttribute("data-open")); return; }
      if (e.target.closest("a, button, input, select, textarea")) return;
      var card = e.target.closest(".svc.clickable");
      if (card) openDetail(card.getAttribute("data-card"));
    });
    // velocity-tracked iOS swipe down to close (mobile)
    var dragging = false, y0 = null, lastY = 0, lastT = 0, dy = 0, vy = 0;
    panel.addEventListener("touchstart", function (e) {
      if (window.innerWidth >= 760 || sheet.closing || !e.touches.length) return;
      if (panel.scrollTop <= 0) {
        y0 = lastY = e.touches[0].clientY;
        lastT = performance.now();
        dy = 0; vy = 0; dragging = false;
      } else {
        y0 = null;
      }
    }, { passive: true });
    panel.addEventListener("touchmove", function (e) {
      if (y0 == null || window.innerWidth >= 760 || !e.touches.length) return;
      var y = e.touches[0].clientY;
      var now = performance.now();
      var dt = now - lastT;
      if (dt > 0) vy = (y - lastY) / dt;
      lastY = y; lastT = now;
      dy = y - y0;
      if (dy > 0) {
        if (!dragging && panel.scrollTop <= 0) {
          dragging = true;
          sheet.el.classList.add("dragging");
        }
        if (dragging) {
          if (e.cancelable) e.preventDefault();
          panel.style.transform = "translate3d(0, " + dy.toFixed(1) + "px, 0)";
          sheet.el.style.setProperty("--drag-alpha", Math.max(0.15, 1 - dy / 360).toFixed(3));
        }
      } else if (dragging) {
        var rb = -Math.pow(-dy, 0.68);
        if (e.cancelable) e.preventDefault();
        panel.style.transform = "translate3d(0, " + rb.toFixed(1) + "px, 0)";
        sheet.el.style.setProperty("--drag-alpha", "1");
      } else if (dy < -4) {
        y0 = null;
      }
    }, { passive: false });
    function endSheetDrag() {
      if (y0 == null) return;
      var wasDragging = dragging, finalDy = dy, finalVy = vy;
      y0 = null; dragging = false; dy = 0; vy = 0;
      if (!wasDragging) return;
      sheet.el.classList.remove("dragging");
      sheet.el.style.removeProperty("--drag-alpha");
      if (finalDy > 95 || (finalDy > 32 && finalVy > 0.45)) {
        closeDetail();
      } else {
        panel.style.transform = "translate3d(0, 0, 0)";
        setTimeout(function () { if (!dragging && !sheet.closing) panel.style.transform = ""; }, 420);
      }
    }
    panel.addEventListener("touchend", endSheetDrag, { passive: true });
    panel.addEventListener("touchcancel", endSheetDrag, { passive: true });
  }

  /* ================= Morphing spring glider pills ================= */
  function positionPill(container, pillSel, activeSel, instant) {
    if (!container) return;
    var pill = $(pillSel, container);
    var active = $(activeSel, container);
    if (!pill || !active) return;
    var x = active.offsetLeft;
    var w = active.offsetWidth;
    if (!w) return;
    if (instant || prefersReducedMotion()) {
      container.classList.add("no-anim");
      pill.style.width = w + "px";
      pill.style.transform = "translate3d(" + x + "px, 0, 0)";
      container.classList.add("has-pill");
      void pill.offsetWidth;
      requestAnimationFrame(function () {
        container.classList.remove("no-anim");
      });
    } else {
      container.classList.add("has-pill");
      pill.style.width = w + "px";
      pill.style.transform = "translate3d(" + x + "px, 0, 0)";
    }
  }
  function syncLangPill(instant) {
    positionPill($(".lang-switch"), ".seg-pill", "button.on", instant);
  }
  function syncNavPill(instant) {
    positionPill($(".bottom-nav"), ".nav-pill", "a.on", instant);
  }

  /* ================= Static text / language ================= */
  function applyStatic() {
    document.documentElement.lang = state.lang;
    $all("[data-t]").forEach(function (el) { el.textContent = t(el.getAttribute("data-t")); });
    $all(".lang-switch button").forEach(function (b) {
      var on = b.getAttribute("data-lang") === state.lang;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    var fab = $("#waFab");
    fab.href = waLink(t("waHello") + "\n" + t("waGeneral"));
    fab.setAttribute("aria-label", t("waFab"));
    fab.title = t("waFab");
    $(".lb-close").setAttribute("aria-label", t("close"));
    $(".lb-prev").setAttribute("aria-label", t("prev"));
    $(".lb-next").setAttribute("aria-label", t("next"));
    var toTop = $("#toTop");
    if (toTop) {
      var lbl = TO_TOP_LABEL[state.lang] || TO_TOP_LABEL.en;
      toTop.setAttribute("aria-label", lbl);
      toTop.title = lbl;
    }
  }
  function renderAll() {
    applyStatic();
    renderHome();
    renderKarmakand();
    renderJyotish();
    renderGallery();
    setTitle();
    if (sheet.id) renderSheet();
  }
  function setLang(l) {
    if (LANGS.indexOf(l) < 0 || l === state.lang) return;
    haptic();
    state.lang = l;
    try { localStorage.setItem("kk-lang", l); } catch (e) {}
    var y = window.scrollY;
    var app = $("#app");
    renderAll();
    window.scrollTo(0, y);
    observeReveals($(".page.active"));
    syncLangPill(false);
    syncNavPill(true);
    if (app && !prefersReducedMotion()) {
      clearTimeout(setLang._t);
      app.classList.remove("lang-fade");
      void app.offsetWidth;
      app.classList.add("lang-fade");
      setLang._t = setTimeout(function () { app.classList.remove("lang-fade"); }, 350);
    }
    syncTopbar();
    updateScrollUI();
    toast(I18N[l].langName);
  }
  function setTitle() {
    document.title = (state.route === "home" ? t("brand") : t("pageTitle." + state.route) + " | " + t("brand")) + " – " + t("name");
  }

  /* ================= Router ================= */
  function parseHash() {
    var h = (location.hash || "").replace(/^#\/?/, "");
    var parts = h.split("?");
    var route = ROUTES.indexOf(parts[0]) > -1 ? parts[0] : "home";
    var params = {};
    (parts[1] || "").split("&").forEach(function (kv) {
      if (!kv) return;
      var p = kv.split("=");
      params[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || "");
    });
    return { route: route, params: params };
  }
  function onRoute() {
    cancelSmoothTop();
    var r = parseHash();
    var prevRoute = state.route;
    var prevIdx = ROUTES.indexOf(prevRoute);
    var nextIdx = ROUTES.indexOf(r.route);
    var changed = r.route !== prevRoute;
    var dir = prevIdx < 0 ? "fade" : (nextIdx > prevIdx ? "fwd" : "back");
    state.route = r.route;

    var activePage = null;
    $all(".page").forEach(function (p) {
      var isTarget = p.getAttribute("data-page") === r.route;
      if (isTarget) {
        if (changed) p.setAttribute("data-dir", dir);
        activePage = p;
      } else {
        p.removeAttribute("data-dir");
      }
      p.classList.toggle("active", isTarget);
    });
    $all(".bottom-nav a").forEach(function (a) {
      var on = a.getAttribute("data-nav") === r.route;
      a.classList.toggle("on", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    syncNavPill(prevIdx < 0);
    clearTimeout(onRoute._pillT);
    onRoute._pillT = setTimeout(function () {
      var nav = $(".bottom-nav"), pill = $(".nav-pill", nav), active = $("a.on", nav);
      if (pill && active && Math.abs(pill.offsetWidth - active.offsetWidth) > 0.5) syncNavPill(true);
    }, 420);
    setTitle();
    if (r.params.d) showSheet(r.params.d);
    else if (sheet.id) { sheet.pushed = false; hideSheet(); }
    if (r.params.s) {
      if (r.route === "karmakand" && (state.kkCat !== "all" || state.kkQuery)) {
        state.kkCat = "all"; state.kkQuery = "";
        var inp = $("#kkSearch"); if (inp) { inp.value = ""; inp.parentNode.classList.remove("has"); }
        renderKkList();
      }
      setTimeout(function () {
        var card = document.getElementById("svc-" + r.params.s);
        if (!card) return;
        card.classList.add("in");
        card.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "center" });
        card.classList.remove("flash"); void card.offsetWidth; card.classList.add("flash");
        setTimeout(function () { revealVisible(activePage); updateScrollUI(); }, 250);
      }, changed ? 120 : 20);
    } else if (changed) {
      window.scrollTo(0, 0);
    }
    observeReveals(activePage);
    requestAnimationFrame(function () {
      revealVisible(activePage);
      updateScrollUI();
    });
    setTimeout(updateScrollUI, 60);
  }

  /* ---------- unified rAF scroll loop, back-to-top, progress & parallax ---------- */
  var toTopBtn = null;
  var toTopHideTimer = null;
  var scrollBarEl = null;
  var omGlyphEl = null;
  var topbarH = 56;
  var smoothTopRaf = null;

  function cancelSmoothTop() {
    if (smoothTopRaf) {
      cancelAnimationFrame(smoothTopRaf);
      smoothTopRaf = null;
    }
  }
  function smoothScrollToTop() {
    cancelSmoothTop();
    var startY = window.scrollY;
    if (startY <= 0) return;
    if (prefersReducedMotion()) { window.scrollTo(0, 0); return; }
    var dur = Math.min(420, Math.max(240, startY * 0.25));
    var t0 = performance.now();
    function step(now) {
      var p = Math.min(1, (now - t0) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      window.scrollTo(0, Math.round(startY * (1 - eased)));
      if (p < 1) smoothTopRaf = requestAnimationFrame(step);
      else smoothTopRaf = null;
    }
    smoothTopRaf = requestAnimationFrame(step);
  }
  function updateToTop(scrollY) {
    toTopBtn = toTopBtn || $("#toTop");
    if (!toTopBtn) return;
    var y = typeof scrollY === "number" ? scrollY : window.scrollY;
    var overlayOpen = !!(sheet.id || sheet.closing || (lb && !lb.hidden));
    var show = !overlayOpen && y > 480;
    if (show) {
      if (toTopHideTimer) { clearTimeout(toTopHideTimer); toTopHideTimer = null; }
      if (toTopBtn.hidden) {
        toTopBtn.hidden = false;
        void toTopBtn.offsetWidth;
      }
      toTopBtn.classList.add("show");
    } else {
      toTopBtn.classList.remove("show");
      if (!toTopBtn.hidden) {
        if (overlayOpen || prefersReducedMotion()) {
          if (toTopHideTimer) { clearTimeout(toTopHideTimer); toTopHideTimer = null; }
          toTopBtn.hidden = true;
        } else if (!toTopHideTimer) {
          toTopHideTimer = setTimeout(function () {
            toTopBtn.hidden = true;
            toTopHideTimer = null;
          }, 260);
        }
      }
    }
  }
  function initToTop() {
    toTopBtn = $("#toTop");
    if (!toTopBtn) return;
    toTopBtn.addEventListener("click", function () {
      haptic();
      smoothScrollToTop();
    });
    window.addEventListener("wheel", cancelSmoothTop, { passive: true });
    window.addEventListener("touchstart", cancelSmoothTop, { passive: true });
    window.addEventListener("keydown", function (e) {
      if (smoothTopRaf && (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "PageDown" || e.key === "PageUp" || e.key === " ")) {
        cancelSmoothTop();
      }
    });
    updateToTop();
  }
  function syncTopbar() {
    var tbEl = $(".topbar");
    topbarH = tbEl ? tbEl.offsetHeight : 56;
    $all(".toolbar").forEach(function (tb) { tb.style.top = topbarH + "px"; });
    updateScrollUI();
  }
  function updateScrollUI() {
    scrollBarEl = scrollBarEl || $("#scrollBar");
    omGlyphEl = omGlyphEl || $(".om-glyph");
    // Batched reads
    var y = window.scrollY;
    var vh = window.innerHeight || document.documentElement.clientHeight;
    var docH = document.documentElement.scrollHeight;
    var maxScroll = Math.max(1, docH - vh);
    var pct = Math.min(1, Math.max(0, y / maxScroll));
    var kkTb = state.route === "karmakand" ? $("#page-karmakand .toolbar") : null;
    var kkStuck = kkTb ? (kkTb.getBoundingClientRect().top <= topbarH + 1 && y > 40) : false;

    // Batched writes
    if (kkTb) kkTb.classList.toggle("stuck", kkStuck);
    if (scrollBarEl) {
      scrollBarEl.style.transform = "scaleX(" + pct.toFixed(4) + ")";
      scrollBarEl.classList.toggle("visible", y > 24 && docH > vh + 80);
    }
    if (omGlyphEl && !prefersReducedMotion()) {
      var omY = -(pct * 18);
      omGlyphEl.style.setProperty("--om-y", omY.toFixed(2) + "px");
    }
    updateToTop(y);
    revealVisible();
  }
  var scrollTicking = false;
  function onScroll() {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(function () {
      scrollTicking = false;
      updateScrollUI();
    });
  }

  /* ================= Init ================= */
  function init() {
    buildMandala();
    $all("[data-ic]").forEach(function (el) { el.innerHTML = ic(el.getAttribute("data-ic")); });
    $("#waFab").innerHTML = waIcon();
    $all(".lang-switch button").forEach(function (b) {
      b.addEventListener("click", function () { setLang(b.getAttribute("data-lang")); });
    });
    $all(".bottom-nav a").forEach(function (a) {
      a.addEventListener("click", haptic);
    });
    initLightbox();
    initSheet();
    initToTop();
    renderAll();
    window.addEventListener("hashchange", onRoute);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", function () {
      syncTopbar();
      syncLangPill(true);
      syncNavPill(true);
      revealVisible();
    });
    state.route = "";
    onRoute();
    syncLangPill(true);
    syncNavPill(true);
    syncTopbar();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        syncLangPill(true);
        syncNavPill(true);
        syncTopbar();
      });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
