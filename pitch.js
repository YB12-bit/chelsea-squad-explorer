/* Chelsea Squad Explorer - 3D pitch hero and player profile.
 * Loads after data.js, lineup.js and app.js. Uses plain CSS 3D transforms (no libraries).
 * Player photos use the same data-fallback attributes as app.js, whose document-level
 * error handler swaps a failed photo for an initials badge. */
(function () {
  'use strict';

  var data = window.CHELSEA_DATA, lineup = window.CHELSEA_LINEUP;
  var stage = document.getElementById('pitch-stage');
  var pitch = document.getElementById('pitch');
  var profile = document.getElementById('profile');
  if (!stage || !pitch || !profile) return;
  if (!data || !Array.isArray(data.players) || !lineup || !Array.isArray(lineup.players)) {
    stage.innerHTML = '<p class="stage-empty">Lineup unavailable: check that data.js and lineup.js load before pitch.js.</p>';
    return;
  }

  // ---------- Helpers ----------
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function norm(s) {
    s = String(s || '').toLowerCase();
    return s.normalize ? s.normalize('NFD').replace(/[̀-ͯ]/g, '') : s;
  }
  function n(v) { v = Number(v); return isFinite(v) ? v : 0; }
  function initials(p) {
    var s = (p.firstName || '').charAt(0) + (p.lastName || '').charAt(0);
    return (s || (p.displayName || '?').slice(0, 2)).toUpperCase();
  }
  function shortName(p) {
    var first = (p.firstName || '').trim();
    return (first ? first.charAt(0) + '. ' : '') + (p.displayName || p.lastName || '');
  }
  function photo(p, cls, eager) {
    var ini = esc(initials(p));
    if (!p.photo) return '<span class="' + cls + ' avatar-fallback" aria-hidden="true">' + ini + '</span>';
    return '<img class="' + cls + '" src="' + esc(p.photo) + '" alt="" width="250" height="250"' +
      (eager ? '' : ' loading="lazy"') + ' draggable="false" data-fallback="' + ini + '" data-fallback-class="' + cls + '">';
  }
  var POS = { GK: 'Goalkeeper', DEF: 'Defender', MID: 'Midfielder', FWD: 'Forward' };
  var DOUBT = { d: true, i: true, s: true };

  // ---------- Match the lineup to the data ----------
  var byName = {};
  data.players.forEach(function (p) { byName[norm(p.displayName)] = p; });
  var xi = lineup.players.map(function (l) {
    var p = byName[norm(l.name)];
    return p ? { p: p, l: l } : null;
  }).filter(Boolean);
  if (!xi.length) { stage.innerHTML = '<p class="stage-empty">None of the lineup names match players in data.js.</p>'; return; }

  // ---------- Pitch markers ----------
  pitch.insertAdjacentHTML('beforeend', xi.map(function (e, i) {
    var p = e.p, l = e.l, flagged = DOUBT[p.status];
    return '<div class="spot" style="left:' + n(l.x) + '%;top:' + n(l.y) + '%;--d:' + (300 + i * 70) + 'ms">' +
      '<span class="spot-shadow" aria-hidden="true"></span><span class="spot-light" aria-hidden="true"></span>' +
      '<div class="bb">' +
        '<button type="button" class="marker" data-i="' + i + '" aria-pressed="false" aria-label="' +
          esc((p.firstName + ' ' + p.lastName).trim() + ', number ' + l.num + ', ' + (POS[p.position] || '') + (flagged ? ', ' + (p.news || 'fitness doubt') : '')) + '">' +
          '<span class="marker-face">' + photo(p, 'marker-img', true) +
            '<span class="marker-num" aria-hidden="true">' + esc(l.num) + '</span>' +
            (flagged ? '<span class="marker-flag" aria-hidden="true">&#8595;</span>' : '') +
          '</span>' +
          '<span class="marker-name">' + esc(shortName(p)) + '</span>' +
        '</button>' +
      '</div></div>';
  }).join(''));
  var markers = Array.prototype.slice.call(pitch.querySelectorAll('.marker'));

  // ---------- Motion engine ----------
  // One requestAnimationFrame loop eases the current view towards a target, so every move
  // (fly-in, drag, momentum, mouse tilt, scroll turn, focus) glides instead of snapping.
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DEFAULT = { rx: 42, rz: 0 };
  var target = { rx: DEFAULT.rx, rz: DEFAULT.rz };          // where the user put it
  var cur = reduce ? { rx: DEFAULT.rx, rz: DEFAULT.rz, tx: 0, ty: 0, sc: 1, s: 0 }
                   : { rx: 84, rz: -38, tx: 0, ty: 0, sc: 0.82, s: 0 };   // starts flat and turned: the fly-in
  var hover = { x: 0, y: 0 };                               // mouse position over the hero, -1..1
  var scrollP = 0;                                          // 0 at the top, 1 once the hero has scrolled away
  var spin = 0, drag = null, moved = false, lastMove = null;
  var running = false, visible = true;

  function clampX(v) { return Math.max(15, Math.min(68, v)); }
  var lastT = 0;
  // Easing factor tuned at 60fps, converted to this frame's real duration so the motion
  // takes the same time on 60Hz, 120Hz and slow devices.
  function ease(k60, f) { return 1 - Math.pow(1 - k60, f); }
  function frame(t) {
    running = false;
    var f = lastT ? Math.min(4, (t - lastT) / (1000 / 60)) : 1;   // frames' worth of time since the last one
    lastT = t;
    if (!drag && Math.abs(spin) > 0.01) { target.rz += spin * f; spin *= Math.pow(0.92, f); }   // momentum after a flick
    var wantRx = clampX(target.rx + (reduce ? 0 : -hover.y * 5 + scrollP * 14));
    var wantRz = target.rz + (reduce ? 0 : hover.x * 6 + scrollP * 28);
    var wantTx = reduce ? 0 : hover.x * 10, wantTy = reduce ? 0 : scrollP * 60;
    var wantSc = reduce ? 1 : 1 - scrollP * 0.12;
    var k = ease(drag ? 0.35 : 0.085, f);                     // follow the finger closely; glide otherwise
    cur.rx += (wantRx - cur.rx) * k;
    cur.rz += (wantRz - cur.rz) * k;
    cur.tx += (wantTx - cur.tx) * ease(0.08, f);
    cur.ty += (wantTy - cur.ty) * ease(0.12, f);
    cur.sc += (wantSc - cur.sc) * ease(0.07, f);
    var st = pitch.style;
    st.setProperty('--rx', cur.rx.toFixed(3) + 'deg');
    st.setProperty('--rz', cur.rz.toFixed(3) + 'deg');
    st.setProperty('--sheen', (165 + cur.rz * 0.8).toFixed(1) + 'deg');
    scaler.style.setProperty('--tx', cur.tx.toFixed(2) + 'px');
    scaler.style.setProperty('--ty', cur.ty.toFixed(2) + 'px');
    scaler.style.setProperty('--sc', cur.sc.toFixed(4));
    var settling = Math.abs(wantRx - cur.rx) + Math.abs(wantRz - cur.rz) + Math.abs(wantSc - cur.sc) * 100 +
      Math.abs(wantTx - cur.tx) + Math.abs(wantTy - cur.ty) > 0.02 || Math.abs(spin) > 0.01;
    if (settling && visible) kick(); else lastT = 0;   // a fresh start after idling counts as one frame
  }
  function kick() { if (!running) { running = true; requestAnimationFrame(frame); } }
  var scaler = stage.querySelector('.pitch-scaler');

  // Drag to rotate, with momentum on release
  stage.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, rx: target.rx, rz: target.rz };
    moved = false; spin = 0; lastMove = { x: e.clientX, t: performance.now(), v: 0 };
  });
  window.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!moved && Math.abs(dx) + Math.abs(dy) > 5) { moved = true; stage.classList.add('dragging'); }
    if (!moved) return;
    var now = performance.now(), dt = Math.max(1, now - lastMove.t);
    lastMove = { x: e.clientX, t: now, v: (e.clientX - lastMove.x) / dt };
    target.rz = drag.rz + dx * 0.35;
    target.rx = clampX(drag.rx - dy * 0.25);
    kick();
  });
  function endDrag() {
    if (!drag) return;
    if (moved && !reduce && performance.now() - lastMove.t < 80) spin = Math.max(-6, Math.min(6, lastMove.v * 6));
    drag = null;
    stage.classList.remove('dragging');
    kick();
    // The click that ends a drag fires right after pointerup; clear the flag once it has been seen.
    setTimeout(function () { moved = false; }, 0);
  }
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  // The pitch leans gently towards the mouse
  var hero = stage.closest('.hero') || stage;
  hero.addEventListener('pointermove', function (e) {
    if (reduce || e.pointerType !== 'mouse') return;
    var r = hero.getBoundingClientRect();
    hover.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    hover.y = ((e.clientY - r.top) / r.height) * 2 - 1;
    kick();
  });
  hero.addEventListener('pointerleave', function () { hover.x = 0; hover.y = 0; kick(); });

  // Scrolling away turns the pitch and lets it recede, like a product page
  function onScroll() {
    var h = hero.offsetHeight || 1;
    scrollP = Math.max(0, Math.min(1, window.scrollY / h));
    kick();
  }
  if (!reduce) window.addEventListener('scroll', onScroll, { passive: true });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) kick(); }).observe(stage);
  }

  stage.addEventListener('keydown', function (e) {
    if (e.target !== stage) return;   // arrow keys on a focused player button do nothing special
    var step = { ArrowLeft: [0, -10], ArrowRight: [0, 10], ArrowUp: [-5, 0], ArrowDown: [5, 0] }[e.key];
    if (!step) return;
    e.preventDefault();
    spin = 0; target.rx = clampX(target.rx + step[0]); target.rz += step[1];
    kick();
  });
  var resetBtn = document.getElementById('pitch-reset');
  if (resetBtn) resetBtn.addEventListener('click', function () {
    spin = 0;
    // Take the shortest way back to straight rather than unwinding every full turn
    var turns = Math.round((target.rz - DEFAULT.rz) / 360) * 360;
    cur.rz -= turns;
    target.rz = DEFAULT.rz;
    target.rx = DEFAULT.rx;
    kick();
  });

  // Gently turn towards a chosen player: a camera "focus" that keeps the whole team in view
  function focusOn(l) {
    if (reduce) return;
    spin = 0;
    var base = Math.round(target.rz / 360) * 360;
    target.rz = base - (n(l.x) - 50) * 0.35;
    target.rx = clampX(DEFAULT.rx + (n(l.y) - 50) * 0.12);
    kick();
  }

  // ---------- Selection ----------
  pitch.addEventListener('click', function (e) {
    var b = e.target.closest('.marker');
    if (!b) return;
    if (moved) return;   // the click that ends a drag doesn't select
    select(Number(b.getAttribute('data-i')), true);
  });

  function select(i, fromClick) {
    markers.forEach(function (m, j) {
      m.setAttribute('aria-pressed', String(j === i));
      m.closest('.spot').classList.toggle('is-selected', j === i);
    });
    renderProfile(xi[i]);
    if (fromClick) focusOn(xi[i].l);
    if (fromClick && window.matchMedia && window.matchMedia('(max-width: 900px)').matches) {
      profile.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  // ---------- Profile ----------
  // SAMPLE DATA: per-match distances and the heatmap are generated from lineup.js sample values.
  var BLOBS = [[0, 0, 1.0, .95], [-9, -7, .8, .8], [8, 6, .8, .75], [-4, 10, .67, .65], [12, -9, .6, .6], [-14, 3, .6, .5], [5, -14, .53, .5]];
  var LAST5 = [0.4, -0.3, 0.6, -0.5, 0.1];

  function renderProfile(e) {
    var p = e.p, l = e.l, s = p.stats || {}, smp = l.sample || {};
    var gw = n(data.gameweek);
    var km = n(smp.km);
    var bars = LAST5.map(function (d, i) {
      var v = Math.round((km + d) * 10) / 10;
      return '<div class="bar-col"><span class="bar-val">' + v.toFixed(1) + '</span>' +
        '<span class="bar' + (i === 4 ? ' is-last' : '') + '" style="height:' + Math.max(4, Math.round(v / 12.5 * 70)) + 'px"></span>' +
        '<span class="bar-lbl">' + (gw ? 'GW' + (gw - 4 + i) : 'M' + (i + 1)) + '</span></div>';
    }).join('');
    var spread = n(l.spread) || 1;
    var blobs = BLOBS.map(function (b) {
      var x = Math.max(4, Math.min(96, n(l.hx) + b[0] * spread));
      var y = Math.max(6, Math.min(94, n(l.hy) + b[1] * spread));
      var size = Math.round(b[2] * (28 + spread * 12));   // % of the heatmap's width
      return '<span class="heat-blob" style="left:' + x + '%;top:' + y + '%;width:' + size + '%;opacity:' + b[3] + '"></span>';
    }).join('');
    var zone = n(l.hx) > 60 ? 'the attacking third' : n(l.hx) > 35 ? 'midfield' : 'the defensive third';
    var full = (p.firstName + ' ' + p.lastName).trim();

    profile.innerHTML =
      '<div class="profile-head">' +
        '<div class="profile-id">' +
          '<span class="profile-photo">' + photo(p, 'profile-img', true) + '</span>' +
          '<div>' +
            '<p class="profile-kicker">' + esc(POS[p.position] || '') + ' &middot; No. ' + esc(l.num) + '</p>' +
            '<h2 class="profile-name" id="profile-name">' + esc(full) + '</h2>' +
            (DOUBT[p.status] && p.news ? '<p class="profile-news">' + esc(p.news) + '</p>' : '') +
          '</div>' +
        '</div>' +
        '<div class="profile-actions">' +
          '<a class="pill pill-dark" href="#player/' + encodeURIComponent(p.id) + '">All stats <span aria-hidden="true">&rarr;</span></a>' +
          '<a class="pill pill-outline" href="#compare/' + encodeURIComponent(p.id) + '">Compare</a>' +
        '</div>' +
      '</div>' +
      '<div class="profile-grid">' +
        '<section class="pcard" aria-labelledby="pc-season">' +
          '<div class="pcard-head"><h3 id="pc-season">Season so far</h3></div>' +
          '<dl class="big-stats">' +
            '<div><dt>FPL points</dt><dd class="big">' + n(s.totalPoints) + '</dd></div>' +
            '<div><dt>Goals + assists</dt><dd class="big">' + (n(s.goals) + n(s.assists)) + '</dd></div>' +
            '<div><dt>Minutes</dt><dd class="mid">' + n(s.minutes).toLocaleString('en-GB') + '</dd></div>' +
            '<div><dt>Expected G+A (xGI)</dt><dd class="mid">' + n(s.xGI).toFixed(2) + '</dd></div>' +
            '<div><dt>Price</dt><dd class="mid">&pound;' + n(p.price).toFixed(1) + 'm</dd></div>' +
            '<div><dt>Form</dt><dd class="mid">' + n(s.form).toFixed(1) + '</dd></div>' +
          '</dl>' +
        '</section>' +
        '<section class="pcard" aria-labelledby="pc-run">' +
          '<div class="pcard-head"><h3 id="pc-run">Running, per 90</h3><span class="sample-tag">Sample data</span></div>' +
          '<dl class="run-stats">' +
            '<div><dt>km covered</dt><dd class="big">' + km.toFixed(1) + '</dd></div>' +
            '<div><dt>Sprints</dt><dd class="big">' + n(smp.sprints) + '</dd></div>' +
            '<div><dt>Top km/h</dt><dd class="big">' + n(smp.top).toFixed(1) + '</dd></div>' +
          '</dl>' +
          '<div><p class="bars-title">Distance, last 5 matches (km)</p><div class="bars">' + bars + '</div></div>' +
        '</section>' +
        '<section class="pcard" aria-labelledby="pc-heat">' +
          '<div class="pcard-head"><h3 id="pc-heat">Heatmap, last 5</h3><span class="sample-tag">Sample data</span></div>' +
          '<div class="heat" role="img" aria-label="' + esc('Sample heatmap for ' + full + ', mostly in ' + zone) + '">' + blobs +
            '<span class="hl hl-box"></span><span class="hl hl-half"></span><span class="hl hl-circle"></span>' +
            '<span class="hl hl-pen-l"></span><span class="hl hl-pen-r"></span>' +
          '</div>' +
          '<p class="heat-note">Chelsea attacking left to right &rarr;</p>' +
        '</section>' +
      '</div>';
  }

  // ---------- Init ----------
  var kicker = document.getElementById('hero-kicker');
  if (kicker) kicker.textContent = (data.season || '') + (data.gameweek ? ' · Gameweek ' + data.gameweek : '') + ' · ' + (lineup.formation || '');
  stage.classList.add(reduce ? 'is-ready' : 'is-entering');
  if (!reduce) setTimeout(function () { stage.classList.add('is-ready'); }, 60);
  kick();
  var start = 0;
  xi.forEach(function (e, i) { if (norm(e.l.name) === norm(lineup.defaultPlayer)) start = i; });
  select(start, false);

  var toSquad = document.getElementById('to-squad');
  if (toSquad) toSquad.addEventListener('click', function (e) {
    e.preventDefault();
    var t = document.getElementById('full-squad');
    if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
})();
