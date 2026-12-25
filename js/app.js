/* =========================================================
   Karmakand by Kandarp — App (routing, i18n, carousel, rendering)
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
  var OM_400 = window.KK_OM_400 || "";
  var GALLERY = (window.KK_GALLERY || []).slice();
  var LANGS = ["en", "hi", "gu"];
  var ROUTES = ["home", "karmakand", "jyotish", "gallery"];
  var EXTRA_ICONS = { "chevron-up": '<path d="m18 15-6-6-6 6" />' };
  var TO_TOP_LABEL = { en: "Back to top", hi: "ऊपर जाएँ", gu: "ઉપર જાઓ" };
  var GAL_CAT_ICONS = {
    yagna: "havan",
    shanti: "vastu",
    pooja: "kalash",
    sanskar: "gathbandhan",
    shraddha: "pinda",
    jyotish: "kundali",
    katha: "book-open-text",
    other: "lotus"
  };

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  function isMobileOrCoarse() {
    return !!(window.matchMedia && window.matchMedia("(max-width: 767px), (pointer: coarse)").matches);
  }
  function centerChip(b) {
    if (!b || !b.parentElement) return;
    var parent = b.parentElement;
    var left = Math.max(0, b.offsetLeft - (parent.clientWidth - b.offsetWidth) / 2);
    if (parent.scrollTo) {
      parent.scrollTo({ left: left, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    } else {
      parent.scrollLeft = left;
    }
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
    lbList: [],
    carIdx: 0,
    carPaused: false
  };

  var dirtyPages = { home: true, karmakand: true, jyotish: true, gallery: true };
  var idleRenderTimer = null;

  /* ---------------- helpers ---------------- */
  function pickLang() {
    var saved = null;
    var m = /[?&]lang=(en|hi|gu)\b/.exec(location.search);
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
  function isVideo(item) { return !!(item && (item.type === "video" || /\.(mp4|webm|mov)(\?|$)/i.test(item.src || ""))); }
  function thumbOf(item) { return (item && item.poster) || (item && item.src) || ""; }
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
  function orn(noReveal) {
    return '<div class="orn' + (noReveal ? "" : " reveal") + '" aria-hidden="true"><svg class="orn-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
      ICONS.lotus + "</svg></div>";
  }
  function footer() {
    return '<footer class="foot">' + orn() +
      '<div class="bless reveal" data-anim="bloom">' + esc(t("footerBless")) + "</div>" +
      '<small class="reveal" style="--i:1">' + esc(t("brand")) + " · " + esc(t("footerNote")) + "</small>" +
      '<small class="reveal" style="--i:2">© ' + new Date().getFullYear() + " · " + esc(t("name")) + " · " + esc(CFG.phoneDisplay) + "</small>" +
      "</footer>";
  }
  function svcCard(s, idx) {
    var hasD = !!detailOf(s.id);
    var stagger = (typeof idx === "number" ? idx : 0) % 6;
    var wa = '<a class="btn btn-wa btn-sm' + (hasD ? "" : " btn-block") + '" target="_blank" rel="noopener" href="' + esc(waLink(serviceMsg(s))) + '">' +
      waIcon() + "<span>" + esc(hasD ? t("bookShort") : t("book")) + "</span></a>";
    return '<article class="leaf svc reveal' + (s.star ? " has-star" : "") + (hasD ? " clickable" : "") + '" data-anim="tilt" style="--i:' + stagger + '" id="svc-' + s.id + '"' + (hasD ? ' data-card="' + s.id + '"' : "") + ">" +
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
  function selectBox(id, name, innerHtml) {
    return '<div class="select-wrap"><select id="' + id + '" name="' + name + '">' + innerHtml + '</select><span class="select-chev" aria-hidden="true">' + ic("chevron-down") + "</span></div>";
  }

  /* ---------------- 3D background mandala layers & rising embers ---------------- */
  function buildMandala() {
    var midSvg = $(".mandala-mid") || $(".mandala");
    if (midSvg) {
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
      midSvg.innerHTML = out;
    }

    var farSvg = $(".mandala-far");
    if (farSvg) {
      var fout = "";
      var fStroke = 'stroke="#fff1c8" fill="none"';
      [194, 174, 134, 128].forEach(function (r, i) {
        fout += '<circle cx="200" cy="200" r="' + r + '" ' + fStroke + ' stroke-width="' + (i % 2 ? 0.9 : 1.4) + '" stroke-dasharray="' + (i === 1 ? "6 8" : "none") + '"/>';
      });
      for (var m = 0; m < 12; m++) {
        fout += '<path d="M200 8 Q224 44 200 72 Q176 44 200 8Z" ' + fStroke + ' stroke-width="1.2" transform="rotate(' + (m * 30) + ' 200 200)"/>';
      }
      for (var n = 0; n < 36; n++) {
        var ang = (n * 10) * Math.PI / 180;
        fout += '<circle cx="' + (200 + 184 * Math.cos(ang)).toFixed(1) + '" cy="' + (200 + 184 * Math.sin(ang)).toFixed(1) + '" r="2" fill="#fff2cc"/>';
      }
      farSvg.innerHTML = fout;
    }
  }

  function buildEmbers() {
    var box = $("#bgEmbers");
    if (!box || prefersReducedMotion()) return;
    var count = isMobileOrCoarse() ? 9 : 18;
    var depths = ["far", "mid", "near"];
    var html = "";
    for (var i = 0; i < count; i++) {
      var depth = depths[i % 3];
      var x = ((i * 5.7 + 3 + (i % 4) * 3.1) % 96 + 2).toFixed(1);
      var sz = depth === "near" ? (7 + (i % 4) * 2) : depth === "mid" ? (5 + (i % 3) * 1.5) : (3.5 + (i % 3));
      var dur = depth === "near" ? (10 + (i % 4) * 2) : depth === "mid" ? (14 + (i % 5) * 2) : (18 + (i % 5) * 2.5);
      var delay = -((i * 1.9) % dur).toFixed(2);
      var dx = ((i % 2 === 0 ? 1 : -1) * (16 + (i % 5) * 8)).toFixed(0);
      var op = depth === "near" ? "0.72" : depth === "mid" ? "0.58" : "0.42";
      html += '<span class="ember" data-depth="' + depth + '" style="--x:' + x + "%;--sz:" + sz + "px;--dur:" + dur + "s;--delay:" + delay + "s;--dx:" + dx + "px;--op:" + op + '"></span>';
    }
    box.innerHTML = html;
  }

  /* ---------------- Smooth 3D pointer & scroll scene controller ---------------- */
  var bg3d = { el: null, tx: 0, ty: 0, rx: 0, ry: 0, tz: 0, ttz: 0, py: 0, tpy: 0, px: 0, tpx: 0, raf: null };
  function applyBg3dFrame() {
    bg3d.raf = null;
    if (!bg3d.el || prefersReducedMotion()) return;
    var ease = 0.085;
    bg3d.rx += (bg3d.tx - bg3d.rx) * ease;
    bg3d.ry += (bg3d.ty - bg3d.ry) * ease;
    bg3d.tz += (bg3d.ttz - bg3d.tz) * ease;
    bg3d.px += (bg3d.tpx - bg3d.px) * ease;
    bg3d.py += (bg3d.tpy - bg3d.py) * ease;
    bg3d.el.style.setProperty("--rx", bg3d.rx.toFixed(2) + "deg");
    bg3d.el.style.setProperty("--ry", bg3d.ry.toFixed(2) + "deg");
    bg3d.el.style.setProperty("--tz", bg3d.tz.toFixed(1) + "px");
    bg3d.el.style.setProperty("--px", bg3d.px.toFixed(1) + "px");
    bg3d.el.style.setProperty("--py", bg3d.py.toFixed(1) + "px");
    if (
      Math.abs(bg3d.tx - bg3d.rx) > 0.04 ||
      Math.abs(bg3d.ty - bg3d.ry) > 0.04 ||
      Math.abs(bg3d.ttz - bg3d.tz) > 0.3 ||
      Math.abs(bg3d.tpx - bg3d.px) > 0.2 ||
      Math.abs(bg3d.tpy - bg3d.py) > 0.2
    ) {
      bg3d.raf = requestAnimationFrame(applyBg3dFrame);
    }
  }
  function kickBg3d() {
    if (!bg3d.el || bg3d.raf || prefersReducedMotion()) return;
    bg3d.raf = requestAnimationFrame(applyBg3dFrame);
  }
  function updateBg3dScroll(pct) {
    if (!bg3d.el || prefersReducedMotion()) return;
    bg3d.ttz = -(pct * 75);
    bg3d.tpy = -(pct * 22);
    if (isMobileOrCoarse()) {
      bg3d.tx = (0.5 - pct) * 9;
      bg3d.ty = Math.sin(pct * Math.PI * 2) * 5;
    }
    kickBg3d();
  }
  function init3DBackground() {
    bg3d.el = $("#bgScene");
    if (!bg3d.el || prefersReducedMotion()) return;
    window.addEventListener("pointermove", function (e) {
      if (e.pointerType === "touch" || document.body.classList.contains("overlay-open")) return;
      var nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      var ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      bg3d.ty = nx * 10;
      bg3d.tx = -ny * 8.5;
      bg3d.tpx = nx * -16;
      kickBg3d();
    }, { passive: true });
    document.addEventListener("mouseleave", function () {
      bg3d.tx = 0; bg3d.ty = 0; bg3d.tpx = 0;
      kickBg3d();
    });
  }

  /* ---------------- Golden click ripple feedback ---------------- */
  function initRipples() {
    document.addEventListener("pointerdown", function (e) {
      if (prefersReducedMotion()) return;
      var target = e.target && e.target.closest ? e.target.closest(".btn, .chip, .soc-pill, .c-soc, .car-all, .car-toggle") : null;
      if (!target) return;
      var r = target.getBoundingClientRect();
      var size = Math.max(r.width, r.height) * 0.9;
      var sp = document.createElement("span");
      sp.className = "fx-ripple";
      sp.style.width = size + "px";
      sp.style.height = size + "px";
      sp.style.left = (e.clientX - r.left - size / 2) + "px";
      sp.style.top = (e.clientY - r.top - size / 2) + "px";
      target.appendChild(sp);
      var kill = function () { if (sp.parentNode) sp.parentNode.removeChild(sp); };
      sp.addEventListener("animationend", kill, { once: true });
      setTimeout(kill, 700);
    }, { passive: true });
  }

  /* ---------------- zodiac wheel ---------------- */
  function zodiacSvg(i) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ZODIAC[i] || "") + "</svg>";
  }
  function wheelSvg() {
    var names = t("rashi");
    var g = "";
    for (var i = 0; i < 12; i++) {
      // Center Mesh (i=0) right at 12 o'clock (-15 deg to +15 deg)
      var ang = i * 30 - 15;
      g += '<line x1="200" y1="88" x2="200" y2="10" stroke="#7a1e0b" stroke-width="1.15" stroke-opacity=".75" transform="rotate(' + ang + ' 200 200)"/>';
      var mid = i * 30;
      var flip = (mid > 95 && mid < 265);
      var glyphTransform = flip ? "translate(212 49) rotate(180)" : "translate(188 25)";
      var textTransform = flip ? ' transform="rotate(180 200 68)"' : "";
      g += '<g transform="rotate(' + mid + ' 200 200)">' +
        '<g transform="' + glyphTransform + '" fill="none" stroke="#8e2306" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (ZODIAC[i] || "") + "</g>" +
        '<text x="200" y="72" text-anchor="middle" font-size="12" font-weight="700" fill="#4e1203"' + textTransform + ">" + esc(names[i]) + "</text></g>";
    }
    var dots = "";
    for (var k = 0; k < 27; k++) {
      var a = (k * (360 / 27) - 90) * Math.PI / 180;
      dots += '<circle cx="' + (200 + 99 * Math.cos(a)).toFixed(1) + '" cy="' + (200 + 99 * Math.sin(a)).toFixed(1) + '" r="2.1" fill="#7a1e0b" opacity=".82"/>';
    }
    var rays = "";
    for (var r = 0; r < 16; r++) {
      rays += '<path d="M200 112 L205 125 L195 125Z" fill="#ffd38a" transform="rotate(' + (r * 22.5) + ' 200 200)"/>';
    }
    var centerOm = OM_400
      ? '<path fill="#fff3e0" d="' + OM_400 + '"/>'
      : '<text x="200" y="230" text-anchor="middle" font-size="82" fill="#fff3e0" font-family="Tiro Devanagari Sanskrit, Noto Serif Devanagari, serif">ॐ</text>';

    return '<svg class="wheel" viewBox="0 0 400 400" role="img" aria-label="Rashi chakra">' +
      '<defs><radialGradient id="wg" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#fff7e6"/><stop offset=".7" stop-color="#ffe1b2"/><stop offset="1" stop-color="#f3b46a"/></radialGradient>' +
      '<radialGradient id="cg" cx="45%" cy="40%" r="70%"><stop offset="0" stop-color="#f7a13a"/><stop offset="1" stop-color="#a8320c"/></radialGradient></defs>' +
      '<circle cx="200" cy="200" r="196" fill="url(#wg)" stroke="#7a1e0b" stroke-width="3"/>' +
      '<g class="ring"><circle cx="200" cy="200" r="190" fill="none" stroke="#7a1e0b" stroke-width="1"/>' +
      '<circle cx="200" cy="200" r="110" fill="none" stroke="#7a1e0b" stroke-width="0.9" stroke-opacity=".5"/>' +
      '<circle cx="200" cy="200" r="88" fill="none" stroke="#7a1e0b" stroke-width="1.3"/>' + g + dots + "</g>" +
      rays +
      '<circle cx="200" cy="200" r="70" fill="url(#cg)" stroke="#ffe1b0" stroke-width="3"/>' +
      centerOm +
      "</svg>";
  }

  /* ---------------- Animated stats counter (supports EN/HI/GU digits) ---------------- */
  var GU_DIGITS = ["૦", "૧", "૨", "૩", "૪", "૫", "૬", "૭", "૮", "૯"];
  function parseStatNum(txt) {
    var map = { "૦": "0", "૧": "1", "૨": "2", "૩": "3", "૪": "4", "૫": "5", "૬": "6", "૭": "7", "૮": "8", "૯": "9" };
    var norm = String(txt || "").replace(/[૦-૯]/g, function (d) { return map[d]; });
    var n = parseInt(norm, 10);
    return isNaN(n) ? null : n;
  }
  function fmtStatNum(n, isGu) {
    var s = String(n);
    if (!isGu) return s;
    return s.replace(/\d/g, function (d) { return GU_DIGITS[+d]; });
  }
  function animateStat(card) {
    if (!card || !card.classList.contains("stat") || prefersReducedMotion()) return;
    var b = card.querySelector("b");
    if (!b || b.getAttribute("data-counting") === "1") return;
    var raw = b.getAttribute("data-target") || b.textContent.trim();
    b.setAttribute("data-target", raw);
    var target = parseStatNum(raw);
    if (target == null || target <= 0) return;
    var isGu = /[૦-૯]/.test(raw);
    var dur = Math.min(1150, 520 + target * 12);
    var t0 = performance.now();
    b.setAttribute("data-counting", "1");
    function tick(now) {
      var p = Math.min(1, (now - t0) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      var cur = Math.round(target * eased);
      b.textContent = p >= 1 ? raw : fmtStatNum(cur, isGu);
      if (p < 1 && card.classList.contains("in")) {
        requestAnimationFrame(tick);
      } else {
        b.textContent = raw;
        b.removeAttribute("data-counting");
      }
    }
    requestAnimationFrame(tick);
  }

  /* ---------------- Bidirectional flow-in & disappear scroll observer ---------------- */
  var revealIO = null;
  function getRevealIO() {
    if (!ANIM_OK) return null;
    if (!revealIO) {
      var mob = isMobileOrCoarse();
      var margin = mob ? "240px 0px 140px 0px" : "-10px 0px -10px 0px";
      revealIO = new IntersectionObserver(function (entries) {
        var vh = window.innerHeight || document.documentElement.clientHeight || 800;
        var fast = document.body.classList.contains("fast-scroll");
        entries.forEach(function (entry) {
          var el = entry.target;
          if (!isInActivePage(el)) return;
          if (fast || entry.isIntersecting || entry.intersectionRatio > 0) {
            var wasIn = el.classList.contains("in");
            el.removeAttribute("data-exit");
            el.classList.add("in");
            if (!wasIn && el.classList.contains("stat")) animateStat(el);
          } else {
            // Keep focused elements, flashed targets, or partially visible boxes visible
            if (el.classList.contains("flash") || (document.activeElement && el.contains(document.activeElement))) return;
            var r = entry.boundingClientRect;
            if (r.height === 0 && r.width === 0) return;
            if (r.bottom > -40 && r.top < vh + 40) return;
            el.setAttribute("data-exit", r.top < 0 ? "up" : "down");
            el.classList.remove("in");
          }
        });
      }, { rootMargin: margin, threshold: mob ? 0 : [0, 0.02] });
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
    var items = $all(".reveal", scope);
    if (!items.length) return;
    if (!ANIM_OK || prefersReducedMotion()) {
      items.forEach(function (el) { el.removeAttribute("data-exit"); el.classList.add("in"); });
      return;
    }
    var io = getRevealIO();
    var vh = window.innerHeight || document.documentElement.clientHeight || 800;
    var mob = isMobileOrCoarse();
    var topPad = mob ? 240 : 0;
    var botPad = mob ? 140 : -10;
    var nearBottom = window.scrollY + vh >= document.documentElement.scrollHeight - 40;
    items.forEach(function (el) {
      var r = el.getBoundingClientRect();
      var onScreen = (r.height > 0 || r.width > 0) && r.bottom > -topPad && (nearBottom || r.top < vh + botPad);
      if (onScreen) {
        var wasIn = el.classList.contains("in");
        el.removeAttribute("data-exit");
        el.classList.add("in");
        if (!wasIn && el.classList.contains("stat")) animateStat(el);
      } else if (r.height > 0 || r.width > 0) {
        el.setAttribute("data-exit", r.top < 0 ? "up" : "down");
        el.classList.remove("in");
      }
      io.observe(el);
    });
  }
  function revealVisible(root, forceShowAll) {
    var scope = root || $(".page.active");
    if (!scope || !isInActivePage(scope)) return;
    var items = $all(".reveal", scope);
    if (!items.length) return;
    if (forceShowAll) {
      items.forEach(function (el) {
        el.removeAttribute("data-exit");
        el.classList.add("in");
      });
      return;
    }
    var vh = window.innerHeight || document.documentElement.clientHeight || 800;
    var mob = isMobileOrCoarse();
    var topPad = mob ? 260 : 10;
    var botPad = mob ? 160 : -10;
    var nearBottom = window.scrollY + vh >= document.documentElement.scrollHeight - 40;
    var scrollingUp = document.body.classList.contains("scroll-up");
    var toShow = [];
    var toHide = [];
    items.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.height === 0 && r.width === 0) return;
      var inView = r.bottom > -topPad && (nearBottom || r.top < vh + botPad);
      if (inView) {
        toShow.push(el);
      } else if (!mob || !scrollingUp) {
        if (!el.classList.contains("flash") && !(document.activeElement && el.contains(document.activeElement))) {
          toHide.push([el, r.top < 0 ? "up" : "down"]);
        }
      }
    });
    for (var i = 0; i < toShow.length; i++) {
      var showEl = toShow[i];
      var wasIn = showEl.classList.contains("in");
      showEl.removeAttribute("data-exit");
      showEl.classList.add("in");
      if (!wasIn && showEl.classList.contains("stat")) animateStat(showEl);
    }
    for (var j = 0; j < toHide.length; j++) {
      toHide[j][0].setAttribute("data-exit", toHide[j][1]);
      toHide[j][0].classList.remove("in");
    }
  }

  /* ================= FRONT-PAGE ANIMATED 3D PEEK CAROUSEL ================= */
  var car = {
    items: [],
    root: null,
    timer: null,
    io: null,
    inView: true,
    hovering: false,
    touching: false,
    lastDragEnd: 0,
    activeVid: null,
    activeSrc: "",
    activeSlide: null,
    durPhoto: 5200,
    durVideo: 11500
  };
  var CAR_STOPS_SM = [
    [-205, 0.72, 0],
    [-134, 0.85, 0.68],
    [-50, 1, 1],
    [34, 0.85, 0.68],
    [105, 0.72, 0]
  ];
  var CAR_STOPS_LG = [
    [-218, 0.73, 0.36],
    [-140, 0.86, 0.78],
    [-50, 1, 1],
    [40, 0.86, 0.78],
    [118, 0.73, 0.36]
  ];
  function carInterp(eff, isWide) {
    var stops = isWide ? CAR_STOPS_LG : CAR_STOPS_SM;
    if (eff <= -2) return stops[0];
    if (eff >= 2) return stops[4];
    var lo = Math.floor(eff);
    if (lo < -2) lo = -2;
    if (lo > 1) lo = 1;
    var f = eff - lo;
    var a = stops[lo + 2], b = stops[lo + 3];
    return [
      a[0] + (b[0] - a[0]) * f,
      a[1] + (b[1] - a[1]) * f,
      a[2] + (b[2] - a[2]) * f
    ];
  }

  function getCarouselItems() {
    var feat = GALLERY.filter(function (g) { return g.featured; });
    return feat.length ? feat : GALLERY.slice(0, 7);
  }

  function carouselHtml() {
    car.items = getCarouselItems();
    if (!car.items.length) return "";
    if (state.carIdx >= car.items.length || state.carIdx < 0) state.carIdx = 0;

    var slides = car.items.map(function (g, i) {
      var cap = capOf(g);
      var vid = isVideo(g);
      var catLbl = galCatName(g.cat || "yagna");
      var badgeIcon = vid ? ic("film") : ic(GAL_CAT_ICONS[g.cat] || "lotus");
      var mediaLbl = vid ? (t("videoBadge") + (g.duration ? " · " + g.duration : "")) : catLbl;

      return '<article class="car-slide" data-cidx="' + i + '" role="group" aria-roledescription="slide" aria-label="' + esc((i + 1) + " / " + car.items.length + ": " + cap) + '">' +
        '<button type="button" class="car-card" data-copen="' + i + '" aria-label="' + esc(cap) + '">' +
          '<img class="car-poster" src="' + esc(thumbOf(g)) + '" alt="' + esc(cap) + '" loading="' + (i <= 1 || i === car.items.length - 1 ? "eager" : "lazy") + '" decoding="async" />' +
          (vid ? '<div class="car-vid-slot" data-vsrc="' + esc(g.src) + '"></div>' : "") +
          '<span class="car-badge' + (vid ? " is-vid" : "") + '">' + badgeIcon + "<span>" + esc(mediaLbl) + "</span></span>" +
          (vid ? '<span class="car-play-pill" aria-hidden="true">' + ic("play") + "</span>" : "") +
          '<div class="car-caption">' +
            '<span class="car-cat">' + esc(catLbl) + "</span>" +
            "<h3>" + esc(cap) + "</h3>" +
          "</div>" +
        "</button>" +
      "</article>";
    }).join("");

    var dots = car.items.map(function (_, i) {
      return '<button type="button" class="car-dot" data-cdot="' + i + '" role="tab" aria-label="Slide ' + (i + 1) + '"><span class="car-dot-fill"></span></button>';
    }).join("");

    return '<section class="sec car-sec" id="homeCarousel">' +
      '<div class="sec-head reveal" data-anim="bloom">' +
        '<span class="sec-kicker">' + ic("diya") + "<span>" + esc(t("carKicker")) + "</span></span>" +
        '<h2 class="sec-title">' + esc(t("carTitle")) + "</h2>" + orn() +
        '<p class="sec-sub">' + esc(t("carSub")) + "</p>" +
      "</div>" +
      '<div class="car-stage-wrap reveal" data-anim="bloom">' +
        '<button type="button" class="car-arrow car-prev gi gi-sm" aria-label="' + esc(t("prev")) + '">' + ic("chevron-left") + "</button>" +
        '<div class="car-stage" tabindex="0" aria-label="' + esc(t("carTitle")) + '">' + slides + "</div>" +
        '<button type="button" class="car-arrow car-next gi gi-sm" aria-label="' + esc(t("next")) + '">' + ic("chevron-right") + "</button>" +
      "</div>" +
      '<div class="car-controls reveal" data-anim="unfurl">' +
        '<button type="button" class="car-toggle" id="carToggle" aria-label="Pause">' + ic(state.carPaused ? "play" : "pause") + "</button>" +
        '<div class="car-dots" role="tablist">' + dots + "</div>" +
        '<a class="car-all" href="#/gallery"><span>' + esc(t("carViewAll")) + "</span>" + ic("arrow-right") + "</a>" +
      "</div>" +
    "</section>";
  }

  function stopCarVideo() {
    if (car.activeSlide) {
      car.activeSlide.classList.remove("is-playing");
      car.activeSlide = null;
    }
    if (car.activeVid) {
      try { car.activeVid.pause(); car.activeVid.removeAttribute("src"); car.activeVid.load(); } catch (e) {}
      if (car.activeVid.parentNode) car.activeVid.parentNode.innerHTML = "";
      car.activeVid = null;
    }
    car.activeSrc = "";
  }

  function syncCarVideo() {
    if (!car.root || state.route !== "home" || !car.inView || document.hidden || (!lb || !lb.hidden) || sheet.id) {
      stopCarVideo();
      return;
    }
    var item = car.items[state.carIdx];
    if (!isVideo(item)) {
      stopCarVideo();
      return;
    }
    var slide = $('.car-slide[data-cidx="' + state.carIdx + '"]', car.root);
    var slot = slide && $(".car-vid-slot", slide);
    if (!slot) {
      stopCarVideo();
      return;
    }
    // Keep playing seamlessly without aborting/restarting when IO fires on the same slide
    if (car.activeVid && car.activeSrc === item.src && car.activeSlide === slide) {
      if (car.activeVid.paused) {
        var rp = car.activeVid.play();
        if (rp && rp.catch) rp.catch(function () {});
      }
      return;
    }
    stopCarVideo();
    var v = document.createElement("video");
    v.className = "car-live-vid";
    v.src = item.src;
    v.autoplay = true;
    v.muted = true;
    v.defaultMuted = true;
    v.loop = true;
    v.playsInline = true;
    v.setAttribute("autoplay", "");
    v.setAttribute("muted", "");
    v.setAttribute("playsinline", "");
    v.setAttribute("webkit-playsinline", "");
    v.preload = "auto";
    var markPlaying = function () {
      if (car.activeVid !== v) return;
      v.classList.add("playing");
      if (slide) slide.classList.add("is-playing");
    };
    v.addEventListener("playing", markPlaying, { once: true });
    v.addEventListener("timeupdate", function () {
      if (!v.paused && v.currentTime > 0) markPlaying();
    }, { once: true });
    slot.appendChild(v);
    car.activeVid = v;
    car.activeSrc = item.src;
    car.activeSlide = slide;
    var p = v.play();
    if (p && p.then) {
      p.then(function () {
        if (!v.paused && v.readyState >= 2) markPlaying();
      }).catch(function () {});
    }
  }

  function stopCarTimer() {
    if (car.timer) { clearTimeout(car.timer); car.timer = null; }
  }

  function scheduleCarNext() {
    stopCarTimer();
    if (!car.root || car.items.length < 2) return;
    var canRun = !state.carPaused && !car.hovering && !car.touching && car.inView && state.route === "home" && !document.hidden && (!lb || lb.hidden) && !sheet.id && !prefersReducedMotion();
    car.root.classList.toggle("is-paused", !canRun);
    if (!canRun) return;
    var item = car.items[state.carIdx];
    var wait = isVideo(item) ? car.durVideo : car.durPhoto;
    car.root.style.setProperty("--car-dur", wait + "ms");
    car.timer = setTimeout(function () {
      goCarSlide(state.carIdx + 1, false);
    }, wait);
  }

  function layoutCarousel(resetProgress) {
    if (!car.root || !car.items.length) return;
    var n = car.items.length;
    state.carIdx = ((state.carIdx % n) + n) % n;
    var item = car.items[state.carIdx];
    var wait = isVideo(item) ? car.durVideo : car.durPhoto;
    car.root.style.setProperty("--car-dur", wait + "ms");

    $all(".car-slide", car.root).forEach(function (el) {
      var i = +el.getAttribute("data-cidx");
      var diff = i - state.carIdx;
      if (diff > n / 2) diff -= n;
      if (diff < -n / 2) diff += n;
      var pos = diff === 0 ? "0" : diff === -1 ? "-1" : diff === 1 ? "1" : diff === -2 ? "-2" : diff === 2 ? "2" : "far";
      el.setAttribute("data-pos", pos);
      el.setAttribute("aria-hidden", diff === 0 ? "false" : "true");
    });

    $all(".car-dot", car.root).forEach(function (d) {
      var on = +d.getAttribute("data-cdot") === state.carIdx;
      if (on && resetProgress) {
        d.classList.remove("on");
        void d.offsetWidth;
      }
      d.classList.toggle("on", on);
      d.setAttribute("aria-selected", on ? "true" : "false");
    });
  }

  function goCarSlide(idx, userInitiated) {
    if (!car.items.length) return;
    if (userInitiated) haptic();
    state.carIdx = ((idx % car.items.length) + car.items.length) % car.items.length;
    layoutCarousel(true);
    syncCarVideo();
    scheduleCarNext();
  }

  function mountCarousel(homeEl) {
    stopCarTimer();
    stopCarVideo();
    if (car.io) { car.io.disconnect(); car.io = null; }
    car.root = $("#homeCarousel", homeEl);
    if (!car.root || !car.items.length) return;

    var prevBtn = $(".car-prev", car.root);
    var nextBtn = $(".car-next", car.root);
    var toggleBtn = $("#carToggle", car.root);
    var stage = $(".car-stage", car.root);

    if (prevBtn) prevBtn.addEventListener("click", function () { goCarSlide(state.carIdx - 1, true); });
    if (nextBtn) nextBtn.addEventListener("click", function () { goCarSlide(state.carIdx + 1, true); });
    if (toggleBtn) {
      toggleBtn.addEventListener("click", function () {
        haptic();
        state.carPaused = !state.carPaused;
        toggleBtn.innerHTML = ic(state.carPaused ? "play" : "pause");
        toggleBtn.setAttribute("aria-label", state.carPaused ? "Play" : "Pause");
        layoutCarousel(!state.carPaused);
        scheduleCarNext();
      });
    }

    $all(".car-dot", car.root).forEach(function (d) {
      d.addEventListener("click", function () { goCarSlide(+d.getAttribute("data-cdot"), true); });
    });

    $all("[data-copen]", car.root).forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (performance.now() - car.lastDragEnd < 260) return;
        var idx = +btn.getAttribute("data-copen");
        if (idx !== state.carIdx) {
          goCarSlide(idx, true);
        } else {
          state.lbList = car.items;
          openLb(idx);
        }
      });
    });

    car.root.addEventListener("mouseenter", function () { car.hovering = true; scheduleCarNext(); });
    car.root.addEventListener("mouseleave", function () { car.hovering = false; scheduleCarNext(); });

    if (stage) {
      stage.addEventListener("keydown", function (e) {
        if (e.key === "ArrowLeft") { e.preventDefault(); goCarSlide(state.carIdx - 1, true); }
        if (e.key === "ArrowRight") { e.preventDefault(); goCarSlide(state.carIdx + 1, true); }
      });

      var sx = null, sy = null, dx = 0, locked = null, lastX = 0, lastT = 0, vx = 0;
      var slideW = 260, isWide = false, dragRaf = null, dragMeta = null;

      function applyCarDragFrame() {
        dragRaf = null;
        if (locked !== "x" || !dragMeta) return;
        var p = Math.max(-1.15, Math.min(1.15, dx / slideW));
        for (var m = 0; m < dragMeta.length; m++) {
          var dm = dragMeta[m];
          var eff = dm.diff + p;
          var vals = carInterp(eff, isWide);
          dm.el.style.transform = "translate3d(" + vals[0].toFixed(2) + "%, 0, 0) scale(" + vals[1].toFixed(4) + ")";
          dm.el.style.opacity = vals[2].toFixed(3);
        }
      }

      stage.addEventListener("touchstart", function (e) {
        if (e.touches.length !== 1) return;
        car.touching = true;
        scheduleCarNext();
        sx = lastX = e.touches[0].clientX;
        sy = e.touches[0].clientY;
        lastT = performance.now();
        dx = 0; vx = 0; locked = null;
        slideW = Math.max(220, stage.clientWidth * 0.74);
        isWide = window.innerWidth >= 900;
        var n = car.items.length;
        dragMeta = [];
        $all(".car-slide", car.root).forEach(function (el) {
          var ci = +el.getAttribute("data-cidx");
          var diff = ci - state.carIdx;
          if (diff > n / 2) diff -= n;
          if (diff < -n / 2) diff += n;
          if (Math.abs(diff) <= 2) dragMeta.push({ el: el, diff: diff });
        });
      }, { passive: true });

      stage.addEventListener("touchmove", function (e) {
        if (sx == null || e.touches.length !== 1) return;
        var x = e.touches[0].clientX, y = e.touches[0].clientY;
        var now = performance.now(), dt = now - lastT;
        if (dt > 0) vx = (x - lastX) / dt;
        lastX = x; lastT = now;
        dx = x - sx;
        var dy = y - sy;
        if (!locked) {
          if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
          locked = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
          if (locked === "x") stage.classList.add("is-dragging");
        }
        if (locked === "x") {
          if (e.cancelable) e.preventDefault();
          if (!dragRaf) dragRaf = requestAnimationFrame(applyCarDragFrame);
        }
      }, { passive: false });

      var finishSwipe = function () {
        car.touching = false;
        if (dragRaf) { cancelAnimationFrame(dragRaf); dragRaf = null; }
        var wasX = sx != null && locked === "x";
        var finalDx = dx, finalVx = vx;
        var meta = dragMeta;
        sx = sy = locked = dragMeta = null; dx = vx = 0;
        if (wasX) {
          car.lastDragEnd = performance.now();
          stage.classList.remove("is-dragging");
          void stage.offsetWidth;
          if (meta) {
            for (var m = 0; m < meta.length; m++) {
              meta[m].el.style.transform = "";
              meta[m].el.style.opacity = "";
            }
          }
          if (Math.abs(finalDx) > 36 || Math.abs(finalVx) > 0.32) {
            goCarSlide(state.carIdx + (finalDx < 0 ? 1 : -1), true);
          } else {
            layoutCarousel(false);
            scheduleCarNext();
          }
        } else {
          stage.classList.remove("is-dragging");
          scheduleCarNext();
        }
      };
      stage.addEventListener("touchend", finishSwipe, { passive: true });
      stage.addEventListener("touchcancel", finishSwipe, { passive: true });
    }

    if (typeof IntersectionObserver !== "undefined") {
      car.io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          car.inView = en.isIntersecting && en.intersectionRatio > 0.05;
          if (car.inView) { syncCarVideo(); scheduleCarNext(); }
          else { stopCarTimer(); stopCarVideo(); }
        });
      }, { threshold: [0, 0.05, 0.25] });
      car.io.observe(car.root);
    }

    layoutCarousel(true);
    syncCarVideo();
    scheduleCarNext();
  }

  /* ================= PAGES ================= */
  function renderHome() {
    var el = $("#page-home");
    var edu = t("edu").map(function (q, i) {
      var badge = q[3] || "";
      var tags = Array.isArray(q[4]) ? q[4] : [];
      var tagsHtml = tags.length
        ? '<div class="edu-tags">' + tags.map(function (tg) { return '<span class="edu-pill">' + esc(tg) + "</span>"; }).join("") + "</div>"
        : "";
      return '<article class="edu-card reveal" data-anim="tilt" style="--i:' + (i % 6) + '">' +
        '<div class="edu-card-top">' +
          '<span class="edu-crest"><span class="gi saffron">' + ic(q[0]) + "</span></span>" +
          (badge ? '<span class="edu-badge">' + ic("sparkles") + "<span>" + esc(badge) + "</span></span>" : "") +
        "</div>" +
        '<div class="edu-text">' +
          "<h3>" + esc(q[1]) + "</h3>" +
          "<p>" + esc(q[2]) + "</p>" +
        "</div>" +
        tagsHtml +
      "</article>";
    }).join("");

    var whyAnims = ["left", "tilt", "tilt", "right"];
    var why = t("why").map(function (w, i) {
      return '<div class="leaf reveal" data-anim="' + whyAnims[i % whyAnims.length] + '" style="--i:' + (i % 6) + '"><span class="gi">' + ic(w[0]) + "</span><h3>" + esc(w[1]) + "</h3><p>" + esc(w[2]) + "</p></div>";
    }).join("");
    var mainIds = [["navchandi-yagna", "karmakand"], ["vastu-shanti", "karmakand"], ["birth-kundali", "jyotish"], ["vastu-guidance", "jyotish"]];
    var tiles = mainIds.map(function (m, i) {
      var s = findService(m[0]);
      return '<a class="leaf tile reveal" data-anim="bloom" style="--i:' + (i % 6) + '" href="#/' + m[1] + "?s=" + s.id + '"><span class="gi gi-lg saffron">' + ic(s.ic) + "</span><h3>" + esc(sTitle(s)) + '</h3><p class="tile-desc">' + esc(sDesc(s)) + '</p><span class="go">' + esc(t("nav." + m[1])) + ic("arrow-right") + "</span></a>";
    }).join("");
    var stats = t("stats").map(function (s, i) {
      return '<div class="leaf stat reveal" data-anim="bloom" style="--i:' + (i % 6) + '"><b data-target="' + esc(s[0]) + '">' + esc(s[0]) + "</b><span>" + esc(s[1]) + "</span></div>";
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
            '<img src="images/kandarp-pathak.jpg?v=14" alt="' + esc(portraitLabel) + '" width="864" height="1152" fetchpriority="high" decoding="async" />' +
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

      carouselHtml() +

      '<section class="sec">' +
        '<div class="leaf about-card reveal" data-anim="left">' +
          '<div class="about-head"><span class="gi gi-lg saffron">' + ic("om") + "</span><h2>" + esc(t("aboutTitle")) + "</h2></div>" +
          "<p>" + esc(t("aboutP1")) + "</p><p>" + esc(t("aboutP2")) + "</p>" +
        "</div>" +
      "</section>" +

      '<section class="sec edu-sec">' +
        '<div class="leaf edu-showcase">' +
          '<div class="edu-header reveal" data-anim="bloom">' +
            '<span class="sec-kicker edu-kicker">' + ic("award") + "<span>" + esc(t("eduKicker")) + "</span></span>" +
            '<h2 class="sec-title">' + esc(t("eduTitle")) + "</h2>" + orn() +
            '<p class="sec-sub">' + esc(t("eduSub")) + "</p>" +
          "</div>" +
          '<div class="edu-grid">' + edu + "</div>" +
          '<div class="edu-ribbon reveal" data-anim="unfurl">' +
            '<span class="edu-ribbon-ic">' + ic("swastik") + "</span>" +
            "<p>" + esc(t("eduFooter")) + "</p>" +
          "</div>" +
        "</div>" +
      "</section>" +

      '<section class="sec"><h2 class="sec-title reveal" data-anim="bloom">' + esc(t("whyTitle")) + "</h2>" + orn() + '<div class="why" style="margin-top:14px">' + why + "</div></section>" +

      '<section class="sec"><h2 class="sec-title reveal" data-anim="bloom">' + esc(t("mainTitle")) + "</h2>" + orn() +
        '<p class="sec-sub reveal">' + esc(t("mainSub")) + '</p><div class="tiles">' + tiles + "</div></section>" +

      '<div class="two-col sec">' +
        '<section class="sec leaf reveal" data-anim="left" style="--i:0">' +
          '<div class="form-head"><span class="gi saffron">' + ic("send") + "</span><div><h2>" + esc(t("enquiryTitle")) + "</h2><p>" + esc(t("enquirySub")) + "</p></div></div>" +
          '<form class="form" id="enquiryForm" novalidate>' +
            '<div class="field"><label for="eqName">' + esc(t("fName")) + '</label><input id="eqName" name="name" autocomplete="name" required /></div>' +
            '<div class="field"><label for="eqService">' + esc(t("fService")) + "</label>" +
              selectBox("eqService", "service", '<option value="">' + esc(t("fServicePick")) + "</option>" + serviceOptions() + '<option value="other">' + esc(t("fOther")) + "</option>") +
            "</div>" +
            '<div class="grid2">' +
              '<div class="field"><label for="eqDate">' + esc(t("fDate")) + '</label><input id="eqDate" name="date" type="date" /></div>' +
              '<div class="field"><label for="eqPlace">' + esc(t("fPlace")) + '</label><input id="eqPlace" name="place" autocomplete="address-level2" /></div>' +
            "</div>" +
            '<div class="field"><label for="eqMsg">' + esc(t("fMsg")) + '</label><textarea id="eqMsg" name="msg" rows="3"></textarea></div>' +
            '<button class="btn btn-wa btn-block" type="submit">' + waIcon() + "<span>" + esc(t("fSend")) + "</span></button>" +
          "</form>" +
        "</section>" +
        '<section class="sec leaf reveal" data-anim="right" style="--i:1">' +
          '<div class="form-head"><span class="gi saffron">' + ic("map-pin") + "</span><div><h2>" + esc(t("contactTitle")) + "</h2></div></div>" +
          '<div class="contact-list">' +
            '<div class="c-row"><span class="gi gi-sm">' + ic("map-pin") + "</span><div><small>" + esc(t("addrLabel")) + '</small><span class="v">' + esc(t("address")) + "</span></div></div>" +
            '<div class="c-row"><span class="gi gi-sm">' + ic("phone") + "</span><div><small>" + esc(t("phoneLabel")) + '</small><a href="tel:+' + CFG.phone + '">' + esc(CFG.phoneDisplay) + "</a></div></div>" +
            '<div class="c-row"><span class="gi gi-sm">' + ic("instagram") + "</span><div><small>" + esc(t("socialLabel")) + '</small><div class="c-socials">' +
              '<a class="c-soc" target="_blank" rel="noopener noreferrer" href="' + esc(CFG.instagram) + '">' + ic("instagram") + "<span>" + esc(t("socIg")) + "</span></a>" +
              '<a class="c-soc" target="_blank" rel="noopener noreferrer" href="' + esc(CFG.rangoliInstagram) + '">' + ic("instagram") + "<span>" + esc(t("socRangoli")) + " (@ran.gaa23)</span></a>" +
              '<a class="c-soc" target="_blank" rel="noopener noreferrer" href="' + esc(CFG.facebook) + '">' + ic("facebook") + "<span>" + esc(t("socFb")) + "</span></a>" +
            "</div></div></div>" +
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
        state.lbList = [{ src: "images/kandarp-pathak.jpg?v=14", type: "image", caption: t("name") + " · " + t("brand") }];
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

    mountCarousel(el);
    dirtyPages.home = false;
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
      '<div class="page-head"><span class="gi gi-xl saffron">' + ic("havan") + "</span>" +
        '<div class="mangal">' + esc(t("mangal")) + "</div>" +
        '<h1 class="display">' + esc(t("kkTitle")) + "</h1>" + orn(true) + "<p>" + esc(t("kkSub")) + "</p></div>" +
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
      renderKkList(false, true);
    });
    $(".clear", el).addEventListener("click", function () {
      input.value = ""; state.kkQuery = ""; input.parentNode.classList.remove("has"); renderKkList(true, false); input.focus();
    });
    $all(".chip", el).forEach(function (b) {
      b.addEventListener("click", function () {
        var nextCat = b.getAttribute("data-cat");
        if (nextCat === state.kkCat) return;
        haptic();
        state.kkCat = nextCat;
        renderKkList(true, false);
        centerChip(b);
      });
    });
    dirtyPages.karmakand = false;
    syncTopbar();
    renderKkList(false, false);
  }
  var kkFilterTimer = null;
  function renderKkList(animateFilter, isTyping) {
    var box = $("#kkList");
    if (!box) return;
    $all("#page-karmakand .chip").forEach(function (b) {
      var on = b.getAttribute("data-cat") === state.kkCat;
      b.classList.toggle("on", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    if (kkFilterTimer) { clearTimeout(kkFilterTimer); kkFilterTimer = null; }
    var doSwap = function () {
      box.classList.toggle("fast-in", !!isTyping);
      var q = state.kkQuery.trim().toLowerCase();
      var list = kkList().filter(function (s) { return (state.kkCat === "all" || s.cat === state.kkCat) && matches(s, q); });
      if (!list.length) {
        box.innerHTML = '<div class="leaf empty reveal in" data-anim="bloom"><span class="gi gi-lg">' + ic("search") + "</span><p>" + esc(t("noResults")) + '</p><a class="btn btn-wa" target="_blank" rel="noopener" href="' + esc(waLink(t("waHello") + "\n" + t("waGeneral"))) + '">' + waIcon() + "<span>" + esc(t("ctaWa")) + "</span></a></div>";
        box.classList.remove("is-filtering");
        refreshScrollMetrics();
        return;
      }
      var html = '<div class="count">' + list.length + " " + esc(t("results")) + "</div>";
      if (state.kkCat === "all" && !q) {
        KK_CATS.forEach(function (c) {
          var group = list.filter(function (s) { return s.cat === c; });
          if (!group.length) return;
          html += '<div class="cat-head reveal" data-anim="left"><span class="gi gi-sm saffron">' + ic(CATS[c].ic) + "</span><h2>" + esc(catName(c)) + "</h2></div>" +
            '<div class="svc-grid">' + group.map(svcCard).join("") + "</div>";
        });
      } else {
        html += '<div class="svc-grid" style="margin-top:10px">' + list.map(svcCard).join("") + "</div>";
      }
      box.innerHTML = html;
      box.classList.remove("is-filtering");
      observeReveals(box);
      refreshScrollMetrics();
    };
    if (animateFilter && !prefersReducedMotion()) {
      box.classList.add("is-filtering");
      kkFilterTimer = setTimeout(doSwap, isMobileOrCoarse() ? 95 : 155);
    } else {
      doSwap();
    }
  }

  /* ---------- Jyotish ---------- */
  function renderJyotish() {
    var el = $("#page-jyotish");
    var list = SERVICES.filter(function (s) { return s.cat === "jyotish"; });
    var names = t("rashi"), west = t("rashiEn"), letters = t("letters");
    var rashis = names.map(function (n, i) {
      return '<div class="rashi reveal" data-anim="bloom" style="--i:' + (i % 6) + '"><span class="glyph" aria-hidden="true">' + zodiacSvg(i) + "</span><b>" + esc(n) + "</b>" +
        (state.lang !== "en" || n !== west[i] ? "<small>" + esc(west[i]) + "</small>" : "") +
        '<span class="letters">' + esc(letters[i]) + "</span></div>";
    }).join("");

    el.innerHTML =
      '<div class="page-head"><span class="gi gi-xl saffron">' + ic("kundali") + "</span>" +
        '<div class="mangal">' + esc(t("mangal")) + "</div>" +
        '<h1 class="display">' + esc(t("jyTitle")) + "</h1>" + orn(true) + "<p>" + esc(t("jySub")) + "</p></div>" +
      '<div class="wheel-wrap reveal" data-anim="bloom">' + wheelSvg() + "</div>" +
      '<section class="sec leaf reveal" data-anim="left"><div class="about-head"><span class="gi gi-lg saffron">' + ic("sun-moon") + "</span><h2>" + esc(t("jyTitle")) + "</h2></div><p style=\"margin:0\">" + esc(t("jyIntro")) + "</p></section>" +
      '<section class="sec"><div class="svc-grid">' + list.map(svcCard).join("") + "</div></section>" +
      '<section class="sec"><h2 class="sec-title reveal" data-anim="bloom">' + esc(t("rashiTitle")) + "</h2>" + orn() + '<p class="sec-sub reveal">' + esc(t("rashiSub")) + '</p><div class="rashi-grid">' + rashis + "</div></section>" +
      '<section class="sec leaf reveal" data-anim="tilt">' +
        '<div class="form-head"><span class="gi saffron">' + ic("kundali") + "</span><div><h2>" + esc(t("kundliFormTitle")) + "</h2><p>" + esc(t("kundliFormSub")) + "</p></div></div>" +
        '<form class="form" id="kundliForm" novalidate>' +
          '<div class="field"><label for="kfName">' + esc(t("fName")) + '</label><input id="kfName" name="name" autocomplete="name" required /></div>' +
          '<div class="grid2">' +
            '<div class="field"><label for="kfDob">' + esc(t("fDob")) + '</label><input id="kfDob" name="dob" type="date" /></div>' +
            '<div class="field"><label for="kfTob">' + esc(t("fTob")) + '</label><input id="kfTob" name="tob" type="time" /></div>' +
          "</div>" +
          '<div class="field"><label for="kfPob">' + esc(t("fPob")) + '</label><input id="kfPob" name="pob" /></div>' +
          '<div class="field"><label for="kfService">' + esc(t("fService")) + "</label>" +
            selectBox("kfService", "service", '<option value="">' + esc(t("fServicePick")) + "</option>" + serviceOptions(function (s) { return s.cat === "jyotish"; })) +
          "</div>" +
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
    dirtyPages.jyotish = false;
    observeReveals(el);
  }

  /* ---------- Gallery (Photos & Videos) ---------- */
  function capOf(item) {
    if (!item) return "";
    var c = item.caption;
    if (c && typeof c === "object") c = c[state.lang] || c.en || "";
    return c || t("galCats." + item.cat) || "";
  }
  function galCatName(c) {
    var map = t("galCats") || {};
    return map[c] || (c.charAt(0).toUpperCase() + c.slice(1)).replace(/[-_]/g, " ");
  }
  function renderGallery() {
    var el = $("#page-gallery");
    var cats = [];
    var videoCount = 0;
    GALLERY.forEach(function (g) {
      if (isVideo(g)) videoCount++;
      if (g.cat && cats.indexOf(g.cat) < 0) cats.push(g.cat);
    });
    if (state.galCat !== "all" && state.galCat !== "__video" && cats.indexOf(state.galCat) < 0) {
      state.galCat = "all";
    }

    var chips = (cats.length > 1 || videoCount > 0)
      ? '<div class="chips gal-chips" role="tablist">' +
          '<button type="button" class="chip' + (state.galCat === "all" ? " on" : "") + '" data-gcat="all">' + ic("images") + esc(t("all")) + ' <span class="n">' + GALLERY.length + "</span></button>" +
          (videoCount > 0
            ? '<button type="button" class="chip' + (state.galCat === "__video" ? " on" : "") + '" data-gcat="__video">' + ic("film") + esc(t("galVideos")) + ' <span class="n">' + videoCount + "</span></button>"
            : "") +
          cats.map(function (c) {
            var cnt = GALLERY.filter(function (g) { return g.cat === c; }).length;
            var cIc = GAL_CAT_ICONS[c] || "lotus";
            return '<button type="button" class="chip' + (state.galCat === c ? " on" : "") + '" data-gcat="' + esc(c) + '">' + ic(cIc) + esc(galCatName(c)) + ' <span class="n">' + cnt + "</span></button>";
          }).join("") +
        "</div>"
      : "";

    var list = GALLERY.filter(function (g) {
      if (state.galCat === "all") return true;
      if (state.galCat === "__video") return isVideo(g);
      return g.cat === state.galCat;
    });

    var grid = list.length
      ? '<div class="gal-grid">' + list.map(function (g, i) {
          var cap = capOf(g);
          var vid = isVideo(g);
          var catLbl = galCatName(g.cat || "other");
          return '<button type="button" class="gal-item' + (vid ? " is-video" : "") + ' reveal" data-anim="curtain" style="--i:' + (i % 6) + '" data-i="' + i + '" aria-label="' + esc(cap) + '">' +
            '<div class="gal-media">' +
              '<img src="' + esc(thumbOf(g)) + '" alt="' + esc(cap) + '" loading="' + (i < 4 ? "eager" : "lazy") + '" decoding="async" />' +
              (vid
                ? '<span class="gal-vid-chip">' + ic("film") + "<span>" + esc(g.duration || t("videoBadge")) + "</span></span>" +
                  '<span class="gal-play" aria-hidden="true">' + ic("play") + "</span>"
                : "") +
              '<span class="gal-cat-chip">' + esc(catLbl) + "</span>" +
              (cap ? '<span class="cap">' + esc(cap) + "</span>" : "") +
            "</div>" +
          "</button>";
        }).join("") + "</div>"
      : '<div class="leaf empty reveal in" data-anim="bloom"><span class="gi gi-lg">' + ic("camera") + "</span><p>" + esc(t("galEmpty")) + "</p></div>";

    el.innerHTML =
      '<div class="page-head"><span class="gi gi-xl saffron">' + ic("images") + "</span>" +
        '<div class="mangal">' + esc(t("mangal")) + "</div>" +
        '<h1 class="display">' + esc(t("galTitle")) + "</h1>" + orn(true) + "<p>" + esc(t("galSub")) + "</p></div>" +
      '<section class="sec" style="margin-top:18px">' + chips + grid + "</section>" + footer();

    $all("[data-gcat]", el).forEach(function (b) {
      b.addEventListener("click", function () {
        var nextCat = b.getAttribute("data-gcat");
        if (nextCat === state.galCat) return;
        haptic();
        if (renderGallery._ft) { clearTimeout(renderGallery._ft); renderGallery._ft = null; }
        var prevScroll = b.parentElement ? b.parentElement.scrollLeft : 0;
        var swap = function () {
          renderGallery._ft = null;
          state.galCat = nextCat;
          renderGallery();
          var active = $('.gal-chips [data-gcat="' + state.galCat + '"]', el);
          if (active && active.parentElement) {
            active.parentElement.scrollLeft = prevScroll;
            centerChip(active);
          }
        };
        var curGrid = $(".gal-grid", el);
        if (curGrid && !prefersReducedMotion()) {
          curGrid.classList.add("is-filtering");
          renderGallery._ft = setTimeout(swap, isMobileOrCoarse() ? 95 : 155);
        } else {
          swap();
        }
      });
    });
    $all(".gal-item", el).forEach(function (b) {
      b.addEventListener("click", function () {
        state.lbList = list;
        openLb(+b.getAttribute("data-i"));
      });
    });
    dirtyPages.gallery = false;
    observeReveals(el);
    refreshScrollMetrics();
  }

  function renderPage(route) {
    if (route === "home") renderHome();
    else if (route === "karmakand") renderKarmakand();
    else if (route === "jyotish") renderJyotish();
    else if (route === "gallery") renderGallery();
  }

  function scheduleIdlePages() {
    if (idleRenderTimer) clearTimeout(idleRenderTimer);
    var run = function () {
      idleRenderTimer = null;
      for (var i = 0; i < ROUTES.length; i++) {
        var r = ROUTES[i];
        if (dirtyPages[r] && r !== state.route) {
          renderPage(r);
          // Spread remaining pages across separate idle frames to keep main thread 120fps
          scheduleIdlePages();
          return;
        }
      }
    };
    idleRenderTimer = setTimeout(function () {
      if (window.requestIdleCallback) window.requestIdleCallback(run, { timeout: 600 });
      else requestAnimationFrame(run);
    }, 90);
  }

  /* ---------- Lightbox (Photos & Full-Screen Videos) ---------- */
  var lb = null;
  var lbCloseTimer = null;
  var lbClosing = false;
  var lbTrigger = null;

  function stopLbVideo() {
    var vid = $("#lbVid");
    if (!vid) return;
    try { vid.pause(); } catch (e) {}
    vid.removeAttribute("src");
    vid.removeAttribute("poster");
    try { vid.load(); } catch (e) {}
    vid.hidden = true;
  }

  function openLb(i) {
    lb = lb || $("#lightbox");
    stopCarTimer();
    stopCarVideo();
    if (lbCloseTimer) { clearTimeout(lbCloseTimer); lbCloseTimer = null; }
    lbClosing = false;
    lb.classList.remove("closing", "dragging", "from-drag");
    lb.style.removeProperty("--drag-alpha");
    var fig = $(".lb-figure", lb);
    if (fig) { fig.style.transition = ""; fig.style.transform = ""; fig.style.opacity = ""; }
    if (lb.hidden) lbTrigger = document.activeElement;
    state.lbIndex = i;
    lb.hidden = false;
    showLb();
    lb.classList.remove("open");
    void lb.offsetWidth;
    lb.classList.add("open");
    document.body.classList.add("overlay-open");
    document.body.style.overflow = "hidden";
    updateToTop();
    $(".lb-close", lb).focus({ preventScroll: true });
  }
  function showLb(dir) {
    var list = state.lbList;
    if (!list.length) return;
    state.lbIndex = (state.lbIndex + list.length) % list.length;
    var item = list[state.lbIndex];
    var img = $("#lbImg");
    var vid = $("#lbVid");
    var isVid = isVideo(item);

    if (isVid && vid) {
      img.hidden = true;
      img.removeAttribute("src");
      vid.hidden = false;
      if (item.poster) vid.poster = item.poster;
      else vid.removeAttribute("poster");
      vid.src = item.src;
      var p = vid.play();
      if (p && p.catch) p.catch(function () {});
    } else {
      stopLbVideo();
      img.hidden = false;
      img.src = item.src;
      img.alt = capOf(item);
    }

    var multi = list.length > 1;
    $("#lbCap").textContent = capOf(item) + (multi ? "  ·  " + (state.lbIndex + 1) + " / " + list.length : "");
    $(".lb-prev", lb).style.display = multi ? "" : "none";
    $(".lb-next", lb).style.display = multi ? "" : "none";

    if (dir && lb && !prefersReducedMotion()) {
      var fig = $(".lb-figure", lb);
      if (fig) {
        clearTimeout(showLb._t);
        fig.style.transition = "none";
        fig.style.transform = "translate3d(" + (dir > 0 ? "36px" : "-36px") + ", 0, 0)";
        fig.style.opacity = "0.4";
        void fig.offsetWidth;
        fig.style.transition = "transform 0.28s cubic-bezier(0.32, 0.72, 0, 1), opacity 0.24s ease";
        fig.style.transform = "translate3d(0, 0, 0)";
        fig.style.opacity = "1";
        showLb._t = setTimeout(function () {
          if (!lbClosing) { fig.style.transition = ""; fig.style.transform = ""; fig.style.opacity = ""; }
        }, 300);
      }
    }
  }
  function closeLb(fromDrag, dragDir) {
    if (!lb || lb.hidden || lbClosing) return;
    stopLbVideo();
    var fig = $(".lb-figure", lb);
    var finish = function () {
      lbCloseTimer = null;
      lbClosing = false;
      lb.hidden = true;
      lb.classList.remove("open", "closing", "dragging", "from-drag");
      lb.style.removeProperty("--drag-alpha");
      if (fig) { fig.style.transition = ""; fig.style.transform = ""; fig.style.opacity = ""; }
      if (!sheet.id && !sheet.closing) {
        document.body.classList.remove("overlay-open");
        document.body.style.overflow = "";
      }
      updateToTop();
      if (state.route === "home") { syncCarVideo(); scheduleCarNext(); }
      if (lbTrigger && lbTrigger.focus && document.contains(lbTrigger)) lbTrigger.focus({ preventScroll: true });
      lbTrigger = null;
    };
    if (prefersReducedMotion()) { finish(); return; }
    lbClosing = true;
    lb.classList.remove("dragging");
    lb.style.removeProperty("--drag-alpha");
    if (fromDrag && fig) {
      lb.classList.add("from-drag", "closing");
      void fig.offsetHeight;
      var outY = (dragDir < 0 ? -260 : 260) + "px";
      fig.style.transition = "transform 0.22s cubic-bezier(0.32, 0.72, 0, 1), opacity 0.2s ease";
      fig.style.transform = "translate3d(0, " + outY + ", 0) scale(0.82)";
      fig.style.opacity = "0";
      lbCloseTimer = setTimeout(finish, 230);
    } else {
      lb.classList.remove("from-drag");
      if (fig) { fig.style.transition = ""; fig.style.transform = ""; fig.style.opacity = ""; }
      lb.classList.add("closing");
      lbCloseTimer = setTimeout(finish, 200);
    }
  }
  function initLightbox() {
    lb = $("#lightbox");
    var fig = $(".lb-figure", lb);
    $(".lb-close", lb).addEventListener("click", function () { closeLb(false); });
    $(".lb-prev", lb).addEventListener("click", function (e) { e.stopPropagation(); state.lbIndex--; showLb(-1); });
    $(".lb-next", lb).addEventListener("click", function (e) { e.stopPropagation(); state.lbIndex++; showLb(1); });
    lb.addEventListener("click", function (e) { if (e.target === lb || e.target.classList.contains("lb-figure")) closeLb(false); });
    document.addEventListener("keydown", function (e) {
      if (lb.hidden || lbClosing) return;
      if (e.key === "Escape") closeLb(false);
      if (e.key === "ArrowLeft") { state.lbIndex--; showLb(-1); }
      if (e.key === "ArrowRight") { state.lbIndex++; showLb(1); }
    });
    var axis = null, x0 = null, y0 = null, lastX = 0, lastY = 0, lastT = 0, dx = 0, dy = 0, vx = 0, vy = 0;
    lb.addEventListener("touchstart", function (e) {
      if (lbClosing || e.touches.length !== 1) return;
      if (e.target && e.target.tagName === "VIDEO") return;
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
            showLb(step);
          }, 110);
        } else {
          fig.style.transform = "translate3d(0, 0, 0)";
          fig.style.opacity = "1";
          setTimeout(function () { if (!axis && !lbClosing) { fig.style.transform = ""; fig.style.opacity = ""; } }, 360);
        }
      } else {
        if (Math.abs(fdy) > 85 || Math.abs(fvy) > 0.45) {
          closeLb(true, fdy >= 0 ? 1 : -1);
        } else {
          fig.style.transform = "translate3d(0, 0, 0) scale(1)";
          setTimeout(function () { if (!axis && !lbClosing) fig.style.transform = ""; }, 360);
        }
      }
    }
    lb.addEventListener("touchend", endLbDrag, { passive: true });
    lb.addEventListener("touchcancel", endLbDrag, { passive: true });
  }

  /* ---------- Service detail sheet ---------- */
  var sheet = { el: null, id: null, pushed: false, closeTimer: null, closing: false, fromDrag: false };
  function openDetail(id) {
    sheet.pushed = true;
    location.hash = "#/" + (state.route || "karmakand") + "?d=" + encodeURIComponent(id);
  }
  function closeDetail(fromDrag) {
    if (!sheet.id || sheet.closing) return;
    if (fromDrag) sheet.fromDrag = true;
    if (sheet.pushed) { sheet.pushed = false; history.back(); }
    else {
      history.replaceState(null, "", "#/" + state.route);
      hideSheet(fromDrag);
    }
  }
  function renderSheet() {
    var s = findService(sheet.id), d = s && detailOf(s.id);
    if (!s || !d) return false;
    var sec = function (icon, title, text) {
      return '<section class="dsec"><div class="dsec-h"><span class="gi gi-sm saffron">' + ic(icon) + "</span><h3>" + esc(title) + "</h3></div><p>" + esc(text) + "</p></section>";
    };
    $("#sheetBody").innerHTML =
      '<div class="sheet-head"><span class="gi gi-lg saffron">' + ic(s.ic) + "</span><div>" +
        '<span class="tag">' + esc(catName(s.cat)) + '</span><h2 id="sheetTitle">' + esc(sTitle(s)) + "</h2></div></div>" +
      '<p class="sheet-lead">' + esc(sDesc(s)) + "</p>" + orn() +
      sec("book-open-text", t("whatIs"), d.what) +
      sec("compass", t("whyDone"), d.why) +
      sec("sparkles", t("importance"), d.imp) +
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
    stopCarTimer();
    stopCarVideo();
    if (sheet.closeTimer) { clearTimeout(sheet.closeTimer); sheet.closeTimer = null; }
    var wasClosing = sheet.closing;
    sheet.closing = false;
    sheet.fromDrag = false;
    sheet.el.classList.remove("closing", "dragging", "from-drag");
    sheet.el.style.removeProperty("--drag-alpha");
    var wasOpen = !!sheet.id && !wasClosing && !sheet.el.hidden;
    sheet.id = id;
    if (!renderSheet()) { sheet.id = null; return; }
    sheet.el.hidden = false;
    var panel = $(".sheet", sheet.el);
    panel.style.transition = "";
    panel.style.transform = "";
    document.body.classList.add("overlay-open", "sheet-open");
    document.body.style.overflow = "hidden";
    updateToTop();
    panel.scrollTop = 0;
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
  function hideSheet(fromDrag) {
    if (!sheet.el || !sheet.id || sheet.closing) return;
    var lastId = sheet.id;
    sheet.id = null;
    var panel = $(".sheet", sheet.el);
    var isDrag = !!(fromDrag || sheet.fromDrag || (window.innerWidth < 760 && panel.style.transform && panel.style.transform.indexOf("translate3d") > -1));
    sheet.fromDrag = false;
    document.body.classList.remove("sheet-open");
    var finish = function () {
      sheet.closeTimer = null;
      sheet.closing = false;
      sheet.fromDrag = false;
      sheet.el.hidden = true;
      sheet.el.classList.remove("open", "closing", "dragging", "from-drag");
      sheet.el.style.removeProperty("--drag-alpha");
      panel.style.transition = "";
      panel.style.transform = "";
      if (!lb || lb.hidden) {
        document.body.classList.remove("overlay-open");
        document.body.style.overflow = "";
      }
      updateToTop();
      if (state.route === "home") { syncCarVideo(); scheduleCarNext(); }
      var card = document.getElementById("svc-" + lastId);
      if (card) { var b = card.querySelector("[data-open]"); if (b) b.focus({ preventScroll: true }); }
    };
    if (prefersReducedMotion()) { finish(); return; }
    sheet.closing = true;
    sheet.el.classList.remove("dragging");
    sheet.el.style.removeProperty("--drag-alpha");
    if (isDrag && window.innerWidth < 760) {
      sheet.el.classList.add("from-drag", "closing");
      void panel.offsetHeight;
      panel.style.transition = "transform 0.22s cubic-bezier(0.32, 0.72, 0, 1)";
      panel.style.transform = "translate3d(0, 105%, 0)";
      sheet.closeTimer = setTimeout(finish, 230);
    } else {
      sheet.el.classList.remove("from-drag");
      panel.style.transition = "";
      panel.style.transform = "";
      sheet.el.classList.add("closing");
      sheet.closeTimer = setTimeout(finish, 200);
    }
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
    $(".sheet-close", sheet.el).addEventListener("click", function () { closeDetail(false); });
    sheet.el.addEventListener("click", function (e) { if (e.target === sheet.el) closeDetail(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && sheet.id) closeDetail(false); });
    document.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-open]");
      if (btn) { e.preventDefault(); openDetail(btn.getAttribute("data-open")); return; }
      if (e.target.closest("a, button, input, select, textarea")) return;
      var card = e.target.closest(".svc.clickable");
      if (card) openDetail(card.getAttribute("data-card"));
    });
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
        sheet.el.classList.add("from-drag");
        closeDetail(true);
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
  function renderActiveAndDeferRest() {
    applyStatic();
    dirtyPages = { home: true, karmakand: true, jyotish: true, gallery: true };
    var target = ROUTES.indexOf(state.route) > -1 ? state.route : parseHash().route;
    renderPage(target);
    setTitle();
    if (sheet.id) renderSheet();
    scheduleIdlePages();
  }
  function setLang(l) {
    if (LANGS.indexOf(l) < 0 || l === state.lang) return;
    haptic();
    state.lang = l;
    try { localStorage.setItem("kk-lang", l); } catch (e) {}
    var y = window.scrollY;
    var app = $("#app");
    renderActiveAndDeferRest();
    window.scrollTo(0, y);
    observeReveals($(".page.active"));
    syncLangPill(false);
    syncNavPill(true);
    if (app && !prefersReducedMotion()) {
      clearTimeout(setLang._t);
      app.classList.remove("lang-fade");
      void app.offsetWidth;
      app.classList.add("lang-fade");
      setLang._t = setTimeout(function () { app.classList.remove("lang-fade"); }, 320);
    }
    syncTopbar();
    refreshScrollMetrics();
    updateScrollUI();
    toast(I18N[l].langName);
  }
  function setTitle() {
    var rt = ROUTES.indexOf(state.route) > -1 ? state.route : "home";
    document.title = (rt === "home" ? t("brand") : t("pageTitle." + rt) + " | " + t("brand")) + " – " + t("name");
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
  var routeTransitionTimer = null;
  function onRoute() {
    cancelSmoothTop();
    if (routeTransitionTimer) {
      clearTimeout(routeTransitionTimer);
      routeTransitionTimer = null;
      $all(".page.leaving").forEach(function (p) {
        p.classList.remove("leaving");
        p.removeAttribute("data-exit-dir");
      });
    }
    var r = parseHash();
    var prevRoute = state.route;
    var prevIdx = ROUTES.indexOf(prevRoute);
    var nextIdx = ROUTES.indexOf(r.route);
    var changed = r.route !== prevRoute;
    var dir = prevIdx < 0 ? "fade" : (nextIdx > prevIdx ? "fwd" : "back");
    state.route = r.route;

    if (dirtyPages[r.route]) {
      renderPage(r.route);
    }

    if (r.route !== "home") {
      stopCarTimer();
      stopCarVideo();
    }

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

    var activateIncoming = function () {
      routeTransitionTimer = null;
      var activePage = null;
      $all(".page").forEach(function (p) {
        p.classList.remove("leaving");
        p.removeAttribute("data-exit-dir");
        var isTarget = p.getAttribute("data-page") === r.route;
        if (isTarget) {
          if (changed) p.setAttribute("data-dir", dir);
          activePage = p;
        } else {
          p.removeAttribute("data-dir");
        }
        p.classList.toggle("active", isTarget);
      });

      if (r.params.d) showSheet(r.params.d);
      else if (sheet.id) { sheet.pushed = false; hideSheet(); }

      if (r.route === "home" && !r.params.d) {
        syncCarVideo();
        scheduleCarNext();
      }

      if (r.params.s) {
        if (r.route === "karmakand" && (state.kkCat !== "all" || state.kkQuery)) {
          state.kkCat = "all"; state.kkQuery = "";
          var inp = $("#kkSearch"); if (inp) { inp.value = ""; inp.parentNode.classList.remove("has"); }
          renderKkList(false, false);
        }
        setTimeout(function () {
          var card = document.getElementById("svc-" + r.params.s);
          if (!card) return;
          card.removeAttribute("data-exit");
          card.classList.add("in");
          card.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "center" });
          card.classList.remove("flash"); void card.offsetWidth; card.classList.add("flash");
          setTimeout(function () { revealVisible(activePage); updateScrollUI(); }, 250);
        }, changed ? 120 : 20);
      } else if (changed) {
        window.scrollTo(0, 0);
      }
      observeReveals(activePage);
      refreshScrollMetrics();
      requestAnimationFrame(function () {
        refreshScrollMetrics();
        revealVisible(activePage);
        updateScrollUI();
      });
      setTimeout(function () { refreshScrollMetrics(); updateScrollUI(); }, 60);
    };

    var outgoingPage = prevIdx >= 0 ? $('.page[data-page="' + prevRoute + '"]') : null;
    if (changed && outgoingPage && outgoingPage.classList.contains("active") && !prefersReducedMotion() && !r.params.d) {
      outgoingPage.classList.remove("active");
      outgoingPage.removeAttribute("data-dir");
      outgoingPage.setAttribute("data-exit-dir", dir);
      outgoingPage.classList.add("leaving");
      routeTransitionTimer = setTimeout(activateIncoming, isMobileOrCoarse() ? 120 : 185);
    } else {
      activateIncoming();
    }
  }

  /* ---------- unified zero-thrash rAF scroll loop, back-to-top, progress & GPU parallax ---------- */
  var toTopBtn = null;
  var toTopHideTimer = null;
  var scrollBarEl = null;
  var topbarH = 56;
  var smoothTopRaf = null;
  var scrollIdleTimer = null;
  var scrollMetrics = { maxScroll: 1, vh: 800, docH: 800, kkToolbarY: 220 };

  function refreshScrollMetrics() {
    var vh = window.innerHeight || document.documentElement.clientHeight || 800;
    var docH = document.documentElement.scrollHeight || vh;
    var maxScroll = Math.max(1, docH - vh);
    var kkToolbarY = scrollMetrics.kkToolbarY;
    var kkTb = $("#page-karmakand .toolbar");
    if (kkTb && state.route === "karmakand") {
      if (kkTb.classList.contains("stuck") && kkTb.previousElementSibling) {
        kkToolbarY = kkTb.previousElementSibling.getBoundingClientRect().bottom + window.scrollY + 18;
      } else {
        kkToolbarY = kkTb.getBoundingClientRect().top + window.scrollY;
      }
    }
    scrollMetrics.vh = vh;
    scrollMetrics.docH = docH;
    scrollMetrics.maxScroll = maxScroll;
    scrollMetrics.kkToolbarY = kkToolbarY;
  }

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
    refreshScrollMetrics();
    updateScrollUI();
  }
  function updateScrollUI() {
    scrollBarEl = scrollBarEl || $("#scrollBar");
    var y = window.scrollY;
    var pct = Math.min(1, Math.max(0, y / scrollMetrics.maxScroll));
    document.body.classList.toggle("scrolled", y > 18);
    var kkTb = state.route === "karmakand" ? $("#page-karmakand .toolbar") : null;
    if (kkTb) kkTb.classList.toggle("stuck", y >= scrollMetrics.kkToolbarY - topbarH - 1 && y > 40);
    if (scrollBarEl) {
      scrollBarEl.style.transform = "scaleX(" + pct.toFixed(4) + ")";
      scrollBarEl.classList.toggle("visible", y > 24 && scrollMetrics.docH > scrollMetrics.vh + 80);
    }
    updateBg3dScroll(pct);
    updateToTop(y);
  }
  var scrollTicking = false;
  var lastScrollY = 0;
  var lastScrollT = 0;
  var fastScrollTimer = null;
  function onScroll() {
    var y = window.scrollY;
    var now = performance.now();
    var dy = y - lastScrollY;
    var dt = Math.max(8, now - lastScrollT);
    var vy = dy / dt;
    lastScrollY = y;
    lastScrollT = now;

    if (!document.body.classList.contains("is-scrolling")) {
      document.body.classList.add("is-scrolling");
    }
    var scrollingUp = dy < -1;
    document.body.classList.toggle("scroll-up", scrollingUp);

    var mob = isMobileOrCoarse();
    var isFast = mob ? (vy < -0.65 || Math.abs(vy) > 1.35) : (vy < -1.8 || Math.abs(vy) > 2.6);
    if (isFast) {
      if (!document.body.classList.contains("fast-scroll")) {
        document.body.classList.add("fast-scroll");
      }
      revealVisible(null, true);
      clearTimeout(fastScrollTimer);
      fastScrollTimer = setTimeout(function () {
        document.body.classList.remove("fast-scroll");
      }, 170);
    }

    clearTimeout(scrollIdleTimer);
    scrollIdleTimer = setTimeout(function () {
      document.body.classList.remove("is-scrolling", "scroll-up");
      revealVisible();
    }, 110);
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(function () {
      scrollTicking = false;
      updateScrollUI();
      revealVisible(null, document.body.classList.contains("fast-scroll"));
    });
  }

  /* ================= Init ================= */
  function init() {
    // Unlock instant :active spring feedback on mobile Safari / WebKit
    document.addEventListener("touchstart", function () {}, { passive: true });

    // Resilient auto-retry for transient image connection resets
    document.addEventListener("error", function (e) {
      var img = e.target;
      if (!img || img.tagName !== "IMG") return;
      var tries = +(img.getAttribute("data-retry") || 0);
      var orig = img.getAttribute("data-orig-src") || img.getAttribute("src");
      if (orig && tries < 2) {
        img.setAttribute("data-orig-src", orig);
        img.setAttribute("data-retry", String(tries + 1));
        setTimeout(function () {
          img.src = orig + (orig.indexOf("?") > -1 ? "&" : "?") + "retry=" + (tries + 1);
        }, 200 * (tries + 1));
      }
    }, true);

    buildMandala();
    buildEmbers();
    init3DBackground();
    initRipples();
    $all("[data-ic]").forEach(function (el) { el.innerHTML = ic(el.getAttribute("data-ic")); });
    $("#waFab").innerHTML = waIcon();
    $all(".lang-switch button").forEach(function (b) {
      b.addEventListener("click", function () { setLang(b.getAttribute("data-lang")); });
    });
    $all(".bottom-nav a").forEach(function (a) {
      a.addEventListener("click", haptic);
    });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { stopCarTimer(); stopCarVideo(); }
      else if (state.route === "home") { syncCarVideo(); scheduleCarNext(); }
    });
    initLightbox();
    initSheet();
    initToTop();
    state.route = parseHash().route;
    renderActiveAndDeferRest();
    window.addEventListener("hashchange", onRoute);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", function () {
      syncTopbar();
      refreshScrollMetrics();
      syncLangPill(true);
      syncNavPill(true);
      revealVisible();
    });
    if (typeof ResizeObserver !== "undefined") {
      var appEl = $("#app");
      if (appEl) {
        var roTick = false;
        var appRO = new ResizeObserver(function () {
          if (roTick) return;
          roTick = true;
          requestAnimationFrame(function () {
            roTick = false;
            refreshScrollMetrics();
          });
        });
        appRO.observe(appEl);
      }
    }
    state.route = "";
    onRoute();
    syncLangPill(true);
    syncNavPill(true);
    syncTopbar();
    refreshScrollMetrics();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        syncLangPill(true);
        syncNavPill(true);
        syncTopbar();
        refreshScrollMetrics();
      });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
