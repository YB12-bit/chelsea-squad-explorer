/* Chelsea Squad Explorer - app logic (vanilla JS, no dependencies, works on file://) */
(function () {
  'use strict';

  // ---------- Helpers ----------
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function fmt(v, dec) {
    if (v == null || !isFinite(v)) return '–';
    dec = dec || 0;
    return Number(v).toLocaleString('en-GB', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  }
  function fmtPrice(p) { return '£' + num(p).toFixed(1) + 'm'; }
  function initials(p) {
    var f = (p.firstName || '').trim(), l = (p.lastName || '').trim();
    var s = (f ? f.charAt(0) : '') + (l ? l.charAt(0) : '');
    if (!s) s = (p.displayName || '?').slice(0, 2);
    return s.toUpperCase();
  }
  function fullName(p) { return ((p.firstName || '') + ' ' + (p.lastName || '')).trim() || p.displayName || 'Unknown player'; }

  // Image fallback: replace a failed player photo with an initials badge.
  // Registered before any rendering; 'error' does not bubble, so use capture.
  document.addEventListener('error', function (e) {
    var t = e.target;
    if (t && t.tagName === 'IMG' && t.getAttribute('data-fallback') != null) {
      var span = document.createElement('span');
      span.className = (t.getAttribute('data-fallback-class') || '') + ' avatar-fallback';
      span.setAttribute('aria-hidden', 'true');
      span.textContent = t.getAttribute('data-fallback');
      if (t.parentNode) t.parentNode.replaceChild(span, t);
    }
  }, true);

  function photoHtml(p, cls, eager) {
    var ini = esc(initials(p));
    if (!p.photo) return '<span class="' + cls + ' avatar-fallback" aria-hidden="true">' + ini + '</span>';
    return '<img class="' + cls + '" src="' + esc(p.photo) + '" alt="" width="250" height="250"' +
      (eager ? '' : ' loading="lazy"') + ' data-fallback="' + ini + '" data-fallback-class="' + cls + '">';
  }

  // ---------- Data guard ----------
  var data = window.CHELSEA_DATA;
  var mainEl = $('#main');

  if (!data || !Array.isArray(data.players) || data.players.length === 0) {
    $('#header-meta').textContent = 'No data loaded';
    mainEl.innerHTML =
      '<div class="container" style="padding:48px 20px">' +
      '<div class="notice" role="alert"><h2>Squad data is not available</h2>' +
      '<p>The page could not find any player data. Make sure <code>data.js</code> sits next to ' +
      '<code>index.html</code> and defines <code>window.CHELSEA_DATA</code>, then reload the page.</p></div></div>';
    return;
  }

  var POS_ORDER = ['GK', 'DEF', 'MID', 'FWD'];
  var POS_NAMES = { GK: 'Goalkeepers', DEF: 'Defenders', MID: 'Midfielders', FWD: 'Forwards' };
  var POS_SINGLE = { GK: 'Goalkeeper', DEF: 'Defender', MID: 'Midfielder', FWD: 'Forward' };
  var STATUS = {
    d: { label: 'Doubtful' }, i: { label: 'Injured' }, s: { label: 'Suspended' },
    u: { label: 'Away / on loan' }, n: { label: 'Not in squad' }
  };
  var STAT_KEYS = ['totalPoints', 'pointsPerGame', 'form', 'minutes', 'starts', 'goals', 'assists', 'xG', 'xA', 'xGI',
    'cleanSheets', 'goalsConceded', 'saves', 'yellowCards', 'redCards', 'bonus', 'influence', 'creativity', 'threat',
    'ictIndex', 'selectedByPercent'];

  // Normalise players defensively.
  var players = data.players.filter(function (p) { return p && p.id != null; }).map(function (p) {
    var s = p.stats || {};
    var stats = {};
    STAT_KEYS.forEach(function (k) { stats[k] = num(s[k]); });
    var pos = POS_ORDER.indexOf(p.position) >= 0 ? p.position : 'MID';
    return {
      id: p.id, code: p.code, firstName: p.firstName || '', lastName: p.lastName || '',
      displayName: p.displayName || p.lastName || p.firstName || 'Unknown',
      position: pos, price: num(p.price), photo: p.photo || '',
      status: p.status || 'a', news: p.news || '', stats: stats
    };
  });
  var byId = {};
  players.forEach(function (p) { byId[String(p.id)] = p; });

  // ---------- Stat definitions ----------
  function per90(p, key) {
    var m = p.stats.minutes;
    return m > 0 ? (p.stats[key] / m) * 90 : null;
  }
  // better: 'high' | 'low' | null (no highlight)
  var STATS = {
    price:            { label: 'Price', get: function (p) { return p.price; }, show: function (v) { return fmtPrice(v); }, better: null },
    totalPoints:      { label: 'Total points', better: 'high' },
    pointsPerGame:    { label: 'Points per game', dec: 1, better: 'high' },
    form:             { label: 'Form', dec: 1, better: 'high' },
    minutes:          { label: 'Minutes', better: 'high' },
    starts:           { label: 'Starts', better: 'high' },
    bonus:            { label: 'Bonus points', better: 'high' },
    goals:            { label: 'Goals', better: 'high' },
    assists:          { label: 'Assists', better: 'high' },
    xG:               { label: 'Expected goals (xG)', dec: 2, better: 'high' },
    xA:               { label: 'Expected assists (xA)', dec: 2, better: 'high' },
    xGI:              { label: 'Expected goal involvements', dec: 2, better: 'high' },
    goals90:          { label: 'Goals per 90', dec: 2, better: 'high', get: function (p) { return per90(p, 'goals'); } },
    assists90:        { label: 'Assists per 90', dec: 2, better: 'high', get: function (p) { return per90(p, 'assists'); } },
    xG90:             { label: 'xG per 90', dec: 2, better: 'high', get: function (p) { return per90(p, 'xG'); } },
    xA90:             { label: 'xA per 90', dec: 2, better: 'high', get: function (p) { return per90(p, 'xA'); } },
    xGI90:            { label: 'xGI per 90', dec: 2, better: 'high', get: function (p) { return per90(p, 'xGI'); } },
    cleanSheets:      { label: 'Clean sheets', better: 'high' },
    goalsConceded:    { label: 'Goals conceded', better: 'low' },
    saves:            { label: 'Saves', better: 'high' },
    yellowCards:      { label: 'Yellow cards', better: 'low' },
    redCards:         { label: 'Red cards', better: 'low' },
    influence:        { label: 'Influence', dec: 1, better: 'high' },
    creativity:       { label: 'Creativity', dec: 1, better: 'high' },
    threat:           { label: 'Threat', dec: 1, better: 'high' },
    ictIndex:         { label: 'ICT index', dec: 1, better: 'high' },
    selectedByPercent:{ label: 'Selected by', dec: 1, better: 'high', show: function (v) { return fmt(v, 1) + '%'; } }
  };
  function statVal(p, key) { var d = STATS[key]; return d.get ? d.get(p) : p.stats[key]; }
  function statText(p, key) {
    var d = STATS[key], v = statVal(p, key);
    if (v == null) return '–';
    return d.show ? d.show(v) : fmt(v, d.dec || 0);
  }

  var GROUPS = [
    { title: 'Overview', keys: ['totalPoints', 'pointsPerGame', 'minutes', 'starts', 'bonus'] },
    { title: 'Attacking', keys: ['goals', 'assists', 'xG', 'xA', 'xGI', 'goals90', 'assists90', 'xG90', 'xA90'] },
    { title: 'Defending', keys: ['cleanSheets', 'goalsConceded', 'saves'] },
    { title: 'Discipline', keys: ['yellowCards', 'redCards'] },
    { title: 'FPL', keys: ['price', 'form', 'selectedByPercent', 'influence', 'creativity', 'threat', 'ictIndex'] }
  ];

  // ---------- Icons ----------
  var ICON_ALERT = '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M12 3 2 21h20L12 3zm0 6v5m0 3v.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_CROSS = '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
  var ICON_AWAY = '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M5 12h12m-4-5 5 5-5 5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_CLOSE = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  var ICON_BETTER = '<svg class="better-mark" viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d="M6 1.5 11 10H1z" fill="currentColor"/></svg>';

  function badgeHtml(p) {
    if (!STATUS[p.status]) return '';
    var icon = p.status === 'i' || p.status === 's' ? ICON_CROSS : (p.status === 'd' ? ICON_ALERT : ICON_AWAY);
    return '<span class="badge badge-' + esc(p.status) + '"' + (p.news ? ' title="' + esc(p.news) + '"' : '') + '>' +
      icon + esc(STATUS[p.status].label) + '</span>';
  }
  function isAway(p) { return p.status === 'u' || p.status === 'n'; }

  // ---------- Header ----------
  (function renderHeader() {
    var bits = [];
    if (data.season) bits.push(esc(data.season));
    if (data.gameweek != null) bits.push('Gameweek ' + esc(data.gameweek));
    $('#header-meta').innerHTML = bits.join(' &middot; ') || 'Season data';
    var team = (data.team && data.team.name) || 'Chelsea';
    document.title = team + ' Squad Explorer' + (data.gameweek != null ? ' – GW' + data.gameweek : '');
    $('#footer-meta').textContent = 'Unofficial fan project, not affiliated with ' + team +
      ' FC or the Premier League. Statistics from the Fantasy Premier League feed' +
      (data.generatedAt ? ', generated ' + data.generatedAt : '') + '.';
  })();

  // ---------- Squad view ----------
  var state = { q: '', sort: 'points', pos: 'ALL', view: null, returnFocus: null, dialogPushed: false, lastRoute: null };

  var SORTS = {
    points:  function (a, b) { return b.stats.totalPoints - a.stats.totalPoints; },
    goals:   function (a, b) { return b.stats.goals - a.stats.goals || b.stats.totalPoints - a.stats.totalPoints; },
    assists: function (a, b) { return b.stats.assists - a.stats.assists || b.stats.totalPoints - a.stats.totalPoints; },
    form:    function (a, b) { return b.stats.form - a.stats.form || b.stats.totalPoints - a.stats.totalPoints; },
    price:   function (a, b) { return b.price - a.price || b.stats.totalPoints - a.stats.totalPoints; },
    minutes: function (a, b) { return b.stats.minutes - a.stats.minutes || b.stats.totalPoints - a.stats.totalPoints; },
    name:    function (a, b) { return a.displayName.localeCompare(b.displayName, 'en', { sensitivity: 'base' }); }
  };

  function norm(s) {
    s = String(s || '').toLowerCase();
    return s.normalize ? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : s;
  }

  function cardStats(p) {
    var s = p.stats, items;
    if (p.position === 'GK') items = [['Saves', fmt(s.saves)], ['CS', fmt(s.cleanSheets)], ['Mins', fmt(s.minutes)]];
    else if (p.position === 'DEF') items = [['CS', fmt(s.cleanSheets)], ['G+A', fmt(s.goals + s.assists)], ['Mins', fmt(s.minutes)]];
    else items = [['Goals', fmt(s.goals)], ['Assists', fmt(s.assists)], ['xGI', fmt(s.xGI, 1)]];
    return items.map(function (i) { return '<div><dt>' + i[0] + '</dt><dd>' + i[1] + '</dd></div>'; }).join('');
  }

  function cardHtml(p) {
    var title = p.news ? ' title="' + esc(STATUS[p.status] ? STATUS[p.status].label + ': ' : '') + esc(p.news) + '"' : '';
    var srStatus = STATUS[p.status] ? ', ' + STATUS[p.status].label : '';
    return '<li><a class="card' + (isAway(p) ? ' is-away' : '') + '" href="#player/' + encodeURIComponent(p.id) + '"' + title +
      ' aria-label="' + esc(p.displayName + ', ' + POS_SINGLE[p.position] + ', ' + fmtPrice(p.price) + ', ' +
        p.stats.totalPoints + ' points' + srStatus) + '">' +
      '<div class="card-media">' + photoHtml(p, 'card-photo') +
        '<span class="pos-tag" aria-hidden="true">' + p.position + '</span>' +
        '<span class="price-tag" aria-hidden="true">' + fmtPrice(p.price) + '</span>' +
        badgeHtml(p) +
      '</div>' +
      '<div class="card-body" aria-hidden="true">' +
        '<div class="card-titles"><h3 class="card-name">' + esc(p.displayName) + '</h3>' +
        '<p class="card-sub">' + esc(fullName(p)) + '</p></div>' +
        '<div class="card-key"><div class="card-points"><strong>' + fmt(p.stats.totalPoints) + '</strong><span>pts</span></div>' +
        '<div class="card-form">Form <b>' + fmt(p.stats.form, 1) + '</b></div></div>' +
        '<dl class="card-stats">' + cardStats(p) + '</dl>' +
      '</div></a></li>';
  }

  function renderSquad() {
    var q = norm(state.q.trim());
    var list = players.filter(function (p) {
      if (state.pos !== 'ALL' && p.position !== state.pos) return false;
      if (!q) return true;
      return norm(p.displayName + ' ' + p.firstName + ' ' + p.lastName).indexOf(q) >= 0;
    });
    list.sort(SORTS[state.sort] || SORTS.points);

    var active = list.filter(function (p) { return !isAway(p); });
    var away = list.filter(isAway);
    var html = '';
    POS_ORDER.forEach(function (pos) {
      var group = active.filter(function (p) { return p.position === pos; });
      if (!group.length) return;
      html += '<section class="group" aria-labelledby="g-' + pos + '"><div class="group-head"><h2 id="g-' + pos + '">' +
        POS_NAMES[pos] + '</h2><span class="group-count">' + group.length + '</span></div>' +
        '<ul class="grid">' + group.map(cardHtml).join('') + '</ul></section>';
    });
    if (away.length) {
      html += '<section class="group group-away" aria-labelledby="g-away"><div class="group-head"><h2 id="g-away">Out on loan / away</h2>' +
        '<span class="group-count">' + away.length + '</span></div>' +
        '<p class="group-note">Registered in the data but currently unavailable to the club (loan, transfer or left the squad).</p>' +
        '<ul class="grid">' + away.map(cardHtml).join('') + '</ul></section>';
    }
    if (!list.length) {
      html = '<div class="empty"><h2>No players found</h2><p>Nothing matches "' + esc(state.q) +
        '". Try another name or clear the position filter.</p>' +
        '<button type="button" class="btn btn-primary" id="clear-filters">Clear filters</button></div>';
    }
    $('#squad').innerHTML = html;
    $('#results-status').textContent = list.length + ' player' + (list.length === 1 ? '' : 's') + ' shown';
  }

  (function renderSummary() {
    var active = players.filter(function (p) { return !isAway(p); });
    var top = active.slice().sort(SORTS.points)[0];
    var topScorer = active.slice().sort(SORTS.goals)[0];
    var parts = [active.length + ' players in squad'];
    if (top) parts.push('Top FPL scorer: ' + esc(top.displayName) + ' (' + top.stats.totalPoints + ' pts)');
    if (topScorer && topScorer.stats.goals > 0) parts.push('Most goals: ' + esc(topScorer.displayName) + ' (' + topScorer.stats.goals + ')');
    $('#squad-summary').innerHTML = parts.join(' &middot; ');
  })();

  // ---------- Keep search / sort / position filter in the URL (?q=&sort=&pos=) ----------
  var POS_FILTERS = ['ALL', 'GK', 'DEF', 'MID', 'FWD'];
  function syncUrl() {
    var parts = [];
    if (state.q) parts.push('q=' + encodeURIComponent(state.q));
    if (state.sort !== 'points') parts.push('sort=' + encodeURIComponent(state.sort));
    if (state.pos !== 'ALL') parts.push('pos=' + encodeURIComponent(state.pos));
    var url = location.pathname + (parts.length ? '?' + parts.join('&') : '') + location.hash;
    // Keep the existing history.state (it records the dialog background). Some browsers refuse
    // URL changes on file:// pages; the filters then just aren't kept on reload.
    try { history.replaceState(history.state, '', url); } catch (e) { /* ignore */ }
  }
  function setPosChips() {
    $all('#pos-filter .chip').forEach(function (c) { c.setAttribute('aria-pressed', String(c.getAttribute('data-pos') === state.pos)); });
  }
  (function readUrl() {
    var params = {};
    location.search.replace(/^\?/, '').split('&').forEach(function (kv) {
      if (!kv) return;
      var i = kv.indexOf('='), k = i < 0 ? kv : kv.slice(0, i), v = i < 0 ? '' : kv.slice(i + 1);
      try { params[decodeURIComponent(k)] = decodeURIComponent(v.replace(/\+/g, ' ')); } catch (e) { /* ignore bad escapes */ }
    });
    if (params.q) { state.q = params.q.slice(0, 100); $('#search').value = state.q; }
    if (params.sort && SORTS.hasOwnProperty(params.sort)) { state.sort = params.sort; $('#sort').value = state.sort; }
    if (params.pos && POS_FILTERS.indexOf(params.pos.toUpperCase()) >= 0) state.pos = params.pos.toUpperCase();
    setPosChips();
  })();

  var searchTimer;
  $('#search').addEventListener('input', function (e) {
    clearTimeout(searchTimer);
    var v = e.target.value;
    searchTimer = setTimeout(function () { state.q = v; renderSquad(); syncUrl(); }, 120);
  });
  $('#sort').addEventListener('change', function (e) { state.sort = e.target.value; renderSquad(); syncUrl(); });
  $('#pos-filter').addEventListener('click', function (e) {
    var b = e.target.closest('[data-pos]');
    if (!b) return;
    state.pos = b.getAttribute('data-pos');
    setPosChips();
    renderSquad();
    syncUrl();
  });
  $('#squad').addEventListener('click', function (e) {
    if (e.target.closest('#clear-filters')) {
      state.q = ''; state.pos = 'ALL';
      $('#search').value = '';
      setPosChips();
      renderSquad();
      syncUrl();
      $('#search').focus();
    }
  });

  // ---------- Player dialog ----------
  var dialog = $('#player-dialog');
  var dialogBody = $('#player-dialog-body');

  function playerDialogHtml(p) {
    var s = p.stats;
    var news = '';
    if (STATUS[p.status] || p.news) {
      news = '<p class="pd-news">' + badgeHtml(p) + (p.news ? '<span>' + esc(p.news) + '</span>' : '') + '</p>';
    }
    var tiles = [
      ['Total points', fmt(s.totalPoints)], ['Price', fmtPrice(p.price)],
      ['Form', fmt(s.form, 1)], ['Selected by', fmt(s.selectedByPercent, 1) + '%']
    ].map(function (t) {
      return '<div class="tile"><div class="tile-label">' + t[0] + '</div><div class="tile-value">' + t[1] + '</div></div>';
    }).join('');
    var groups = GROUPS.map(function (g) {
      var keys = g.keys;
      if (g.title === 'Defending' && p.position !== 'GK') keys = keys.filter(function (k) { return k !== 'saves'; });
      return '<section class="stat-group"><h3>' + g.title + '</h3><dl class="stat-list">' +
        keys.map(function (k) { return '<div><dt>' + STATS[k].label + '</dt><dd>' + statText(p, k) + '</dd></div>'; }).join('') +
        '</dl></section>';
    }).join('');
    var lowMins = s.minutes === 0 ? '<p class="note" style="padding:0 24px">No league minutes yet this season, so per-90 figures are not available.</p>' : '';
    return '<div class="pd-hero">' +
        '<div class="pd-photo-wrap">' + photoHtml(p, 'pd-photo', true) + '</div>' +
        '<div class="pd-info"><p class="pd-kicker">' + POS_SINGLE[p.position] + (data.team && data.team.name ? ' &middot; ' + esc(data.team.name) : '') + '</p>' +
        '<h2 id="pd-title">' + esc(p.displayName) + '</h2>' +
        '<p class="pd-fullname">' + esc(fullName(p)) + '</p>' + news + '</div>' +
        '<button type="button" class="pd-close" data-action="close" aria-label="Close player details">' + ICON_CLOSE + '</button>' +
      '</div>' +
      '<div class="pd-tiles">' + tiles + '</div>' + lowMins +
      '<div class="pd-groups">' + groups + '</div>' +
      '<div class="pd-actions">' +
        '<button type="button" class="btn btn-ghost" data-action="close">Close</button>' +
        '<a class="btn btn-primary" href="#compare/' + encodeURIComponent(p.id) + '">Compare with&hellip;</a>' +
      '</div>';
  }

  function openPlayer(p) {
    if (!dialog.open) {
      var ae = document.activeElement;
      state.returnFocus = ae && ae !== document.body ? ae : null;
    }
    state.lastPlayerHash = '#player/' + p.id;
    dialogBody.innerHTML = playerDialogHtml(p);
    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    }
    dialog.scrollTop = 0;
    var c = $('.pd-close', dialog);
    if (c) c.focus();
  }

  function closeDialogSilently() {
    if (!dialog.open) return;
    if (typeof dialog.close === 'function') dialog.close(); else dialog.removeAttribute('open');
    var rf = state.returnFocus;
    state.returnFocus = null;
    if (!rf || !document.body.contains(rf)) {
      // Opened from a direct link: fall back to the player's card, then the squad heading.
      var m = /^#player\/(.+)$/.exec(state.lastPlayerHash || '');
      rf = (m && document.querySelector('a[href="#player/' + m[1].replace(/"/g, '') + '"]')) || $('#squad-heading');
    }
    if (rf) rf.focus({ preventScroll: true });
  }

  function requestClose() {
    if (state.dialogPushed) { history.back(); }
    else { location.replace(state.view === 'compare' ? (state.compareHash || '#compare') : '#squad'); }
  }

  dialog.addEventListener('cancel', function (e) { e.preventDefault(); requestClose(); });   // Escape key
  dialog.addEventListener('click', function (e) {
    if (e.target === dialog) { requestClose(); return; }   // click on backdrop
    if (e.target.closest('[data-action="close"]')) requestClose();
  });
  // Fallback for browsers without <dialog> support.
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && dialog.open && typeof dialog.showModal !== 'function') requestClose();
  });

  // ---------- Compare view ----------
  var selA = $('#cmp-a'), selB = $('#cmp-b');
  (function fillSelects() {
    var html = '<option value="">Choose a player&hellip;</option>';
    POS_ORDER.forEach(function (pos) {
      var g = players.filter(function (p) { return p.position === pos; });
      if (!g.length) return;
      html += '<optgroup label="' + POS_NAMES[pos] + '">' + g.map(function (p) {
        return '<option value="' + esc(p.id) + '">' + esc(p.displayName) + ' – ' + fmtPrice(p.price) +
          (isAway(p) ? ' (away)' : '') + '</option>';
      }).join('') + '</optgroup>';
    });
    selA.innerHTML = html; selB.innerHTML = html;
  })();

  function goCompare(a, b) {
    var h = '#compare' + (a ? '/' + encodeURIComponent(a) : (b ? '/-' : '')) + (b ? '/' + encodeURIComponent(b) : '');
    location.replace(h);
  }
  selA.addEventListener('change', function () { goCompare(selA.value, selB.value); });
  selB.addEventListener('change', function () { goCompare(selA.value, selB.value); });
  $('#cmp-swap').addEventListener('click', function () { goCompare(selB.value, selA.value); });

  function niceMax(v) {
    if (!(v > 0)) return 1;
    var exp = Math.pow(10, Math.floor(Math.log10(v)));
    var f = v / exp;
    var nf = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
    return nf * exp;
  }

  function barPath(x, y, w, h) {
    var r = Math.min(4, w, h / 2);
    if (w <= 0) return '';
    return 'M' + x + ',' + y + 'H' + (x + w - r) + 'Q' + (x + w) + ',' + y + ' ' + (x + w) + ',' + (y + r) +
      'V' + (y + h - r) + 'Q' + (x + w) + ',' + (y + h) + ' ' + (x + w - r) + ',' + (y + h) + 'H' + x + 'Z';
  }

  // Paired horizontal bar chart on one shared axis.
  var chartRegistry = {};
  function chartSvg(opts, W) {
    var rows = opts.rows, a = opts.a, b = opts.b, dec = opts.dec;
    W = Math.max(280, Math.round(W || 560));
    var labelW = W < 420 ? 72 : 96, valW = 52, x0 = labelW, x1 = W - valW;
    var barH = 13, gap = 2, rowH = 46, top = 8, axisH = 24;
    var H = top + rows.length * rowH + axisH;
    var maxV = 0;
    rows.forEach(function (r) { maxV = Math.max(maxV, r.a || 0, r.b || 0); });
    var max = niceMax(maxV);
    var sx = function (v) { return x0 + (Math.max(0, v) / max) * (x1 - x0); };

    var svg = '';
    var lead = Math.round(max / Math.pow(10, Math.floor(Math.log10(max) + 1e-9)) * 10) / 10;
    var ticks = lead === 2 ? 4 : 5;
    for (var i = 0; i <= ticks; i++) {
      var tv = (max / ticks) * i, tx = sx(tv);
      svg += '<line class="' + (i === 0 ? 'baseline' : 'gridline') + '" x1="' + tx + '" x2="' + tx + '" y1="' + top + '" y2="' + (H - axisH) + '"/>';
      svg += '<text class="axis-text" x="' + tx + '" y="' + (H - 6) + '" text-anchor="middle">' + tv.toLocaleString('en-GB', { maximumFractionDigits: 2 }) + '</text>';
    }
    rows.forEach(function (r, idx) {
      var y = top + idx * rowH + (rowH - (barH * 2 + gap)) / 2;
      var cy = top + idx * rowH + rowH / 2;
      var tA = r.a == null ? 'n/a' : fmt(r.a, dec), tB = r.b == null ? 'n/a' : fmt(r.b, dec);
      svg += '<g class="row">' +
        '<rect class="hit" x="0" y="' + (top + idx * rowH) + '" width="' + W + '" height="' + rowH + '"/>' +
        '<text class="row-label" x="' + (labelW - 10) + '" y="' + (cy + 4) + '" text-anchor="end">' + esc(r.label) + '</text>' +
        '<path class="bar bar-a" d="' + barPath(x0, y, sx(r.a || 0) - x0, barH) + '"><title>' + esc(a.displayName + ' – ' + r.label + ': ' + tA) + '</title></path>' +
        '<path class="bar bar-b" d="' + barPath(x0, y + barH + gap, sx(r.b || 0) - x0, barH) + '"><title>' + esc(b.displayName + ' – ' + r.label + ': ' + tB) + '</title></path>' +
        '<text class="val-label" x="' + (sx(r.a || 0) + 6) + '" y="' + (y + barH - 2) + '">' + tA + '</text>' +
        '<text class="val-label" x="' + (sx(r.b || 0) + 6) + '" y="' + (y + barH * 2 + gap - 2) + '">' + tB + '</text>' +
        '</g>';
    });
    var desc0 = rows.map(function (r) {
      return r.label + ': ' + a.displayName + ' ' + (r.a == null ? 'n/a' : fmt(r.a, dec)) + ', ' + b.displayName + ' ' + (r.b == null ? 'n/a' : fmt(r.b, dec));
    }).join('; ');
    return '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-labelledby="' + opts.id + '-t ' + opts.id + '-d">' +
      '<desc id="' + opts.id + '-d">' + esc(desc0) + '</desc>' + svg + '</svg>';
  }

  function pairedBarChart(opts) {
    var a = opts.a, b = opts.b;
    chartRegistry[opts.id] = opts;
    return '<figure class="chart-card" style="margin:0">' +
      '<h3 id="' + opts.id + '-t">' + esc(opts.title) + '</h3><p class="chart-sub">' + esc(opts.sub) + '</p>' +
      '<ul class="legend"><li><span class="swatch swatch-a" aria-hidden="true"></span>' + esc(a.displayName) + '</li>' +
      '<li><span class="swatch swatch-b" aria-hidden="true"></span>' + esc(b.displayName) + '</li></ul>' +
      '<div class="chart" data-chart="' + opts.id + '"></div>' +
      (opts.note ? '<p class="note">' + opts.note + '</p>' : '') + '</figure>';
  }

  // Charts are drawn at their real pixel width so text stays legible at every screen size.
  function drawCharts() {
    $all('[data-chart]').forEach(function (el) {
      var opts = chartRegistry[el.getAttribute('data-chart')];
      if (opts && el.clientWidth) el.innerHTML = chartSvg(opts, el.clientWidth);
    });
  }
  var resizeTimer, lastChartWidth = 0;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      var el = $('[data-chart]');
      if (state.view === 'compare' && el && el.clientWidth !== lastChartWidth) { lastChartWidth = el.clientWidth; drawCharts(); }
    }, 150);
  });

  function headHtml(p, cls) {
    return '<div class="cmp-head ' + cls + '"><div class="cmp-avatar">' + photoHtml(p, 'cmp-photo', true) + '</div>' +
      '<div class="cmp-head-info"><h2>' + esc(p.displayName) + '</h2>' +
      '<p>' + POS_SINGLE[p.position] + ' &middot; ' + fmtPrice(p.price) + ' &middot; ' + fmt(p.stats.totalPoints) + ' pts</p>' +
      (STATUS[p.status] ? badgeHtml(p) + ' ' : '') +
      '<a href="#player/' + encodeURIComponent(p.id) + '">View full profile</a></div></div>';
  }

  function compareTable(a, b) {
    var rows = '';
    GROUPS.forEach(function (g) {
      rows += '<tr class="group-row"><th colspan="3" scope="colgroup">' + g.title + '</th></tr>';
      g.keys.forEach(function (k) {
        var d = STATS[k], va = statVal(a, k), vb = statVal(b, k);
        var win = null;
        if (d.better === 'low') {
          // Lower-is-better totals (goals conceded, cards) reward players who barely play,
          // so judge them per 90 minutes and only when both players have played.
          var ca = per90(a, k), cb = per90(b, k);
          if (ca != null && cb != null && ca !== cb) win = ca < cb ? 'a' : 'b';
        } else if (d.better && va != null && vb != null && va !== vb) {
          win = va > vb ? 'a' : 'b';
        }
        function cell(p, side) {
          var better = win === side;
          return '<td' + (better ? ' class="is-better"' : '') + '>' + (better ? ICON_BETTER : '') +
            '<span class="val">' + statText(p, k) + '</span>' + (better ? '<span class="sr-only"> (better)</span>' : '') + '</td>';
        }
        rows += '<tr><th scope="row">' + d.label + (d.better === 'low' ? ' <span class="sr-only">(lower is better)</span>' : '') +
          '</th>' + cell(a, 'a') + cell(b, 'b') + '</tr>';
      });
    });
    return '<div class="table-wrap"><table class="cmp-table"><caption>All stats, season to date' +
      ' <span class="note" style="font-weight:400;margin-left:6px">Gold highlight marks the better value; goals conceded and cards are judged per 90 minutes (lower is better).</span></caption>' +
      '<thead><tr><th scope="col">Stat</th><th scope="col"><span class="swatch swatch-a" aria-hidden="true"></span>' + esc(a.displayName) +
      '</th><th scope="col"><span class="swatch swatch-b" aria-hidden="true"></span>' + esc(b.displayName) + '</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table></div>';
  }

  function renderCompare(idA, idB) {
    var a = idA ? byId[idA] : null, b = idB ? byId[idB] : null;
    if (!idA && !idB) {   // sensible default: the two highest scorers
      var top = players.filter(function (p) { return !isAway(p); }).sort(SORTS.points);
      a = top[0] || players[0]; b = top[1] || players[1] || null;
    }
    selA.value = a ? String(a.id) : '';
    selB.value = b ? String(b.id) : '';
    state.compareHash = '#compare' + (a ? '/' + a.id : (b ? '/-' : '')) + (b ? '/' + b.id : '');
    var body = $('#compare-body');
    // Ids that came from the link but don't match any player.
    var missing = [idA && !a ? idA : null, idB && !b ? idB : null].filter(Boolean);
    if (!a || !b) {
      body.innerHTML = '<div class="empty">' +
        (missing.length ? '<p class="cmp-missing" role="alert"><strong>Player not found:</strong> the link contained ' +
          missing.map(function (x) { return '&ldquo;' + esc(x) + '&rdquo;'; }).join(' and ') +
          ', which doesn’t match anyone in the squad.</p>' : '') +
        '<h2>Pick ' + (a || b ? 'one more player' : 'two players') + '</h2>' +
        '<p>Use the ' + (!a && !b ? 'menus' : (!a ? 'Player A' : 'Player B') + ' menu') + ' above to choose who to compare' +
        (a ? ' with ' + esc(a.displayName) : (b ? ' with ' + esc(b.displayName) : '')) + '.</p></div>';
      return;
    }
    if (a.id === b.id) {
      body.innerHTML = headHtml(a, '') + '<div class="empty" style="margin-top:16px"><h2>Same player selected twice</h2><p>Choose a different Player B to see a comparison.</p></div>';
      return;
    }
    var p90rows = [
      { label: 'Goals', a: per90(a, 'goals'), b: per90(b, 'goals') },
      { label: 'Assists', a: per90(a, 'assists'), b: per90(b, 'assists') },
      { label: 'xG', a: per90(a, 'xG'), b: per90(b, 'xG') },
      { label: 'xA', a: per90(a, 'xA'), b: per90(b, 'xA') },
      { label: 'xGI', a: per90(a, 'xGI'), b: per90(b, 'xGI') }
    ];
    var notes = [];
    [a, b].forEach(function (p) {
      if (p.stats.minutes === 0) notes.push(esc(p.displayName) + ' has no minutes yet, so per-90 values show as n/a.');
      else if (p.stats.minutes < 270) notes.push(esc(p.displayName) + ' has only ' + p.stats.minutes + ' minutes; per-90 rates are volatile.');
    });
    var ictRows = [
      { label: 'Influence', a: a.stats.influence, b: b.stats.influence },
      { label: 'Creativity', a: a.stats.creativity, b: b.stats.creativity },
      { label: 'Threat', a: a.stats.threat, b: b.stats.threat }
    ];
    body.innerHTML =
      '<div class="cmp-heads">' + headHtml(a, 'is-a') + headHtml(b, 'is-b') + '</div>' +
      '<div class="cmp-charts">' +
        pairedBarChart({ id: 'ch-p90', title: 'Attacking output per 90 minutes', sub: 'Actual and expected goal involvement, normalised for time on the pitch',
          rows: p90rows, a: a, b: b, dec: 2, note: notes.join(' ') }) +
        pairedBarChart({ id: 'ch-ict', title: 'ICT breakdown', sub: 'FPL Influence, Creativity and Threat, season totals',
          rows: ictRows, a: a, b: b, dec: 1 }) +
      '</div>' + compareTable(a, b);
    drawCharts();
  }

  // ---------- Router ----------
  // Routes: #squad (default) | #player/<id> | #compare | #compare/<idA> | #compare/<idA>/<idB>  ('-' = empty slot)
  function parseHash() {
    var h = (location.hash || '').replace(/^#\/?/, '');
    var parts = h.split('/').map(function (x) { try { return decodeURIComponent(x); } catch (e) { return x; } });
    var clean = function (x) { return x && x !== '-' ? x : null; };
    if (parts[0] === 'player' && parts[1]) return { name: 'player', id: parts[1] };
    if (parts[0] === 'compare') return { name: 'compare', a: clean(parts[1]), b: clean(parts[2]) };
    return { name: 'squad' };
  }

  function showView(name, moveFocus) {
    if (state.view === name) return;
    state.view = name;
    $('#view-squad').hidden = name !== 'squad';
    $('#view-compare').hidden = name !== 'compare';
    $all('[data-nav]').forEach(function (a) {
      if (a.getAttribute('data-nav') === name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    if (moveFocus) {
      window.scrollTo(0, 0);
      var hd = name === 'compare' ? $('#compare-heading') : $('#squad-heading');
      if (hd) hd.focus({ preventScroll: true });
    }
  }

  function route(isNav) {
    var r = parseHash();
    if (r.name === 'player') {
      var p = byId[r.id];
      if (!p) { location.replace('#squad'); return; }
      state.dialogPushed = isNav && state.lastRoute !== null && state.lastRoute !== 'player';
      // Remember which view this dialog was opened over (stored on the history entry), so going
      // Back to it later, e.g. after "Compare with…", shows it over the right page.
      var bg = history.state && history.state.bg;
      if (bg !== 'squad' && bg !== 'compare') {
        bg = state.view || 'squad';
        try { history.replaceState({ bg: bg }, ''); } catch (e) { /* ignore */ }
      }
      if (bg === 'compare' && !state.compareKey) bg = 'squad';   // compare view never rendered (e.g. after reload)
      showView(bg);
      openPlayer(p);
    } else {
      closeDialogSilently();
      if (r.name === 'compare') {
        var fromOther = state.view !== 'compare';
        showView('compare', isNav && fromOther);
        var key = (r.a || '') + '|' + (r.b || '');
        if (fromOther || key !== state.compareKey) { state.compareKey = key; renderCompare(r.a, r.b); }
        if (isNav && fromOther && r.a && !r.b) selB.focus();
      } else {
        showView('squad', isNav && state.view !== 'squad' && state.lastRoute !== 'player');
      }
    }
    state.lastRoute = r.name;
  }

  renderSquad();
  window.addEventListener('hashchange', function () { route(true); });
  route(false);
})();
