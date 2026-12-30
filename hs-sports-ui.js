/* GR Happenings — High School Sports, Phase 1 link-out directory. Mockup v2 (Bill approved 2026-12-27 7:17 AM ET).
   Data: hs-sports.json (93 confirmed West Michigan schools, link-out only, no schedule data).
   v2 matches the Concerts / Craft Shows / Classes list format: .day-header county groups and compact
   .show-item rows, the desktop split-pane detail, and an inline detail under the row on phones.
   "Report a change" is an inline 2-field box that posts to /api/hs-report (Worker). No secrets here.
   Schedule feeds plug in later via hs-sports.json scheduleFeeds once MHSAA or Eventlink grants written permission. */
(function () {
  'use strict';
  if (document.body.getAttribute('data-page') !== 'sports') return;

  var LEVELS = ['all', 'pro-college', 'high-school'];
  var LEVEL_LABEL = { 'all': 'All', 'pro-college': 'Pro & College', 'high-school': 'High School' };
  var SPORTS = ['Basketball', 'Hockey', 'Wrestling', 'Swimming & Diving', 'Football', 'Volleyball', 'Soccer', 'Baseball', 'Softball', 'Track & Field', 'Cross Country', 'Golf', 'Tennis', 'Lacrosse', 'Bowling', 'Competitive Cheer', 'Gymnastics'];
  var DISCLAIMER = "GR Happenings is not affiliated with, sponsored by, or endorsed by the MHSAA or any listed school. Links go to each school's own website and ticket page.";
  var LABEL = 'High School Athletics · All Varsity Sports';
  var MAX_NOTE = 500;
  var REPORT_URL = '/api/hs-report';

  function slug(s) {
    return String(s || '').toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function safeUrl(u) {
    u = String(u || '');
    if (/monashoresathletics\.com/i.test(u)) return '';
    return /^https?:\/\//i.test(u) ? u : '';
  }
  function params() { try { return new URLSearchParams(location.search); } catch (e) { return new URLSearchParams(); } }
  function phone() { return !!(window.matchMedia && window.matchMedia('(max-width: 699px)').matches); }
  function narrow() { return !!(window.matchMedia && window.matchMedia('(max-width: 600px)').matches); }

  var initial = params();
  var state = {
    level: LEVELS.indexOf((initial.get('level') || '').toLowerCase()) >= 0 ? initial.get('level').toLowerCase() : 'pro-college',
    school: slug(initial.get('school') || ''),
    sport: slug(initial.get('sport') || ''),
    q: ''
  };
  if (state.sport && !SPORTS.some(function (s) { return slug(s) === state.sport; })) state.sport = '';

  function writeUrl() {
    try {
      if (!/^https?:$/.test(location.protocol) || !window.history || !history.replaceState) return;
      var u = new URL(location.href);
      if (state.level === 'pro-college') u.searchParams.delete('level'); else u.searchParams.set('level', state.level);
      if (state.level !== 'pro-college' && state.school) u.searchParams.set('school', state.school); else u.searchParams.delete('school');
      if (state.level !== 'pro-college' && state.sport) u.searchParams.set('sport', state.sport); else u.searchParams.delete('sport');
      var href = u.pathname + u.search + u.hash;
      if (href !== location.pathname + location.search + location.hash) history.replaceState(history.state, '', href);
    } catch (e) { /* address bar sync is a nicety */ }
  }

  function track(name, extra) {
    try {
      if (typeof window.gtag !== 'function') return;
      var p = { level: state.level, school: state.school || '', sport: state.sport || '' };
      if (extra) Object.keys(extra).forEach(function (k) { p[k] = extra[k]; });
      window.gtag('event', name, p);
    } catch (e) { /* analytics must never break the page */ }
  }

  var DATA = null;
  var ui = {};
  var reportDraft = {};   // slug -> typed note (kept across re-renders)
  var reportStatus = {};  // slug -> { kind: 'ok'|'err', text: '' }

  function schools() { return (DATA && Array.isArray(DATA.schools)) ? DATA.schools : []; }
  function counties() { return (DATA && Array.isArray(DATA.counties)) ? DATA.counties : []; }
  function games() {
    var f = DATA && DATA.scheduleFeeds;
    return f && Array.isArray(f.games) ? f.games : [];
  }
  function schoolBySlug(s) {
    var list = schools();
    for (var i = 0; i < list.length; i++) if (list[i].slug === s) return list[i];
    return null;
  }
  function sportName(s) {
    for (var i = 0; i < SPORTS.length; i++) if (slug(SPORTS[i]) === s) return SPORTS[i];
    return '';
  }
  function hasSchedule(s) { return !!(safeUrl(s.athleticsUrl) || safeUrl(s.schoolUrl)); }
  function scheduleUrl(s) { return safeUrl(s.athleticsUrl) || safeUrl(s.schoolUrl); }
  function hintFor(s) {
    if (hasSchedule(s)) return safeUrl(s.ticketsUrl) ? 'Official Schedule &amp; GoFan Tickets' : 'Official Schedule';
    return safeUrl(s.ticketsUrl) ? 'Tickets on GoFan' : '';
  }
  function matchesQuery(s, q) {
    if (!q) return true;
    var hay = (s.name + ' ' + (s.city || '') + ' ' + (s.county || '') + ' county ' + (s.league || '')).toLowerCase();
    return q.split(/\s+/).every(function (w) { return hay.indexOf(w) >= 0; });
  }
  // Schools in display order (county order, then list order), filtered by the masthead search in High School mode.
  function visibleSchools() {
    var q = state.level === 'high-school' ? state.q.trim().toLowerCase() : '';
    var out = [];
    counties().forEach(function (c) {
      schools().forEach(function (s) { if (s.county === c && matchesQuery(s, q)) out.push(s); });
    });
    return out;
  }

  function levelRowHTML() {
    return '<div class="hs-row" id="hs-level-row">' +
      '<div class="hs-level" role="group" aria-label="Sports level">' +
      LEVELS.map(function (l) {
        return '<button type="button" data-hs-level="' + l + '" aria-pressed="' + (state.level === l ? 'true' : 'false') + '">' + esc(LEVEL_LABEL[l]) + '</button>';
      }).join('') +
      '</div>' +
      '<div class="hs-pick" id="hs-school-pick" hidden><span class="hs-prefix" id="hs-school-label">School:</span>' +
        '<button type="button" id="hs-school-btn" aria-haspopup="dialog" aria-expanded="false" aria-controls="hs-school-dialog" aria-labelledby="hs-school-label hs-school-value"><span id="hs-school-value">All schools</span></button></div>' +
      '<div class="hs-pick" id="hs-sport-pick" hidden><label class="hs-prefix" for="hs-sport">Sport:</label>' +
        '<select id="hs-sport" aria-label="Sport"><option value="">All sports</option>' +
        SPORTS.map(function (s) { return '<option value="' + slug(s) + '">' + esc(s) + '</option>'; }).join('') +
        '</select></div>' +
      '</div>';
  }

  function dialogHTML() {
    return '<div class="hs-dialog" id="hs-school-dialog" role="dialog" aria-modal="false" aria-label="Choose a school" hidden>' +
      '<label class="sr-only" for="hs-school-search">Search schools</label>' +
      '<input type="search" id="hs-school-search" placeholder="Search West Michigan schools" autocomplete="off">' +
      '<div class="hs-dialog-list" id="hs-school-list"></div>' +
      '</div>';
  }

  function schoolListHTML(q) {
    q = String(q || '').trim().toLowerCase();
    var html = '<ul class="hs-slist"><li><button type="button" class="hs-sopt hs-all" data-hs-school="" aria-pressed="' + (!state.school ? 'true' : 'false') + '">All schools</button></li></ul>';
    var shown = 0;
    counties().forEach(function (c) {
      var list = schools().filter(function (s) {
        if (s.county !== c) return false;
        if (!q) return true;
        return (s.name + ' ' + (s.city || '') + ' ' + c).toLowerCase().indexOf(q) >= 0;
      });
      if (!list.length) return;
      shown += list.length;
      html += '<p class="hs-group">' + esc(c) + ' County</p><ul class="hs-slist">' +
        list.map(function (s) {
          return '<li><button type="button" class="hs-sopt" data-hs-school="' + esc(s.slug) + '" aria-pressed="' + (state.school === s.slug ? 'true' : 'false') + '">' + esc(s.name) + '</button></li>';
        }).join('') + '</ul>';
    });
    if (!shown) html += '<p class="hs-none">No schools match “' + esc(q) + '”.</p>';
    return html;
  }

  function outLink(href, cls, text, s, kind, arrow) {
    href = safeUrl(href);
    if (!href) return '';
    return '<a class="' + cls + '" href="' + esc(href) + '" target="_blank" rel="noopener noreferrer" data-hs-out="' + kind + '" data-hs-school="' + esc(s.slug) + '">' +
      text + (arrow ? ' <span aria-hidden="true">↗</span>' : '') + '<span class="sr-only"> (opens in a new tab)</span></a>';
  }

  function detailLinks(s) {
    var links = '';
    if (hasSchedule(s)) links += outLink(scheduleUrl(s), 'sp-tickets', 'Official Schedule', s, safeUrl(s.athleticsUrl) ? 'athletics' : 'school', true);
    if (safeUrl(s.ticketsUrl)) links += outLink(s.ticketsUrl, 'sp-btn hs-gofan', 'Tickets on GoFan', s, 'tickets', false);
    return links;
  }

  function reportBoxHTML(s, where) {
    var id = 'hs-report-' + where;
    var st = reportStatus[s.slug];
    return '<form class="hs-report-box" id="' + id + '" data-hs-report="' + esc(s.slug) + '" aria-labelledby="' + id + '-h" novalidate>' +
      '<h3 class="hs-report-h" id="' + id + '-h">Report a change</h3>' +
      '<label class="hs-report-label" for="' + id + '-school">School</label>' +
      '<input class="hs-report-input" id="' + id + '-school" name="school" value="' + esc(s.name) + '" readonly>' +
      '<label class="hs-report-label" for="' + id + '-what">What changed?</label>' +
      '<textarea class="hs-report-input hs-report-note" id="' + id + '-what" name="changeNote" rows="2" maxlength="' + MAX_NOTE + '" placeholder="e.g., ticket link is broken" aria-describedby="' + id + '-status">' + esc(reportDraft[s.slug] || '') + '</textarea>' +
      '<div class="hs-hp" aria-hidden="true"><label for="' + id + '-hp">Leave this field empty</label><input type="text" id="' + id + '-hp" name="company_website" tabindex="-1" autocomplete="off"></div>' +
      '<button type="submit" class="btn-primary hs-report-submit">Submit</button>' +
      '<p class="hs-report-status' + (st ? ' is-' + st.kind : '') + '" id="' + id + '-status" role="status" aria-live="polite">' + (st ? esc(st.text) : '') + '</p>' +
      '</form>';
  }

  function detailHTML(s, where) {
    return '<p class="sp-cat">' + LABEL + '</p><h2 class="sp-title"' + (where === 'pane' ? ' id="sp-title"' : '') + '>' + esc(s.name) + '</h2>' +
      '<p class="sp-when">' + esc(s.city || '') + (s.league ? ' · ' + esc(s.league) : '') + '</p>' +
      '<p class="sp-hook">' + (hintFor(s) ? hintFor(s) + '. ' : '') + 'Schedules and game times are posted by the school.</p>' +
      '<div class="' + (where === 'phone' ? 'hs-phone-links' : 'sp-actions hs-pane-actions') + '">' + detailLinks(s) + '</div>' +
      reportBoxHTML(s, where) +
      '<p class="hs-disclaimer">' + esc(DISCLAIMER) + '</p>';
  }

  function rowHTML(s, selected) {
    var gofanOnly = !hasSchedule(s) && !!safeUrl(s.ticketsUrl);
    return '<article class="show-item card seasonal-item hs-school-row' + (selected ? ' sp-sel' : '') + '" data-id="hs-' + esc(s.slug) + '" data-hs-row="' + esc(s.slug) + '" data-kind="seasonal"' + (selected ? ' aria-current="true"' : '') + '>' +
      '<div class="show-row"><div class="show-main">' +
      '<h3 class="show-title-h"><button type="button" class="show-title-btn" data-hs-select="' + esc(s.slug) + '" aria-label="Details for ' + esc(s.name) + '">' + esc(s.name) + '</button></h3>' +
      '<p class="show-sub">' + LABEL + ' <span class="pick-slot"></span></p>' +
      '<p class="row-summary hs-link-hint">' + hintFor(s) + '</p>' +
      '</div></div>' +
      '<div class="qa-row" role="group" aria-label="Actions for ' + esc(s.name) + '">' +
      '<button type="button" class="qa qa-details" data-hs-select="' + esc(s.slug) + '" aria-label="Details for ' + esc(s.name) + '"><svg class="qa-ico" aria-hidden="true"><use href="#grh-qa-info"></use></svg><span class="qa-label">Details</span></button>' +
      (safeUrl(s.ticketsUrl) && !gofanOnly ? outLink(s.ticketsUrl, 'qa b hs-qa-link', '<span class="qa-label">Tickets on GoFan</span>', s, 'tickets', false) : '') +
      (gofanOnly ? outLink(s.ticketsUrl, 'qa b hs-qa-link', '<span class="qa-label">Tickets on GoFan</span>', s, 'tickets', false) : '') +
      '<button type="button" class="qa b hs-qa-link" data-hs-report-open="' + esc(s.slug) + '"><span class="qa-label">Report a change</span></button>' +
      '</div></article>';
  }

  function directoryHTML() {
    var hs = state.level === 'high-school';
    var list = visibleSchools();
    var sel = state.school ? schoolBySlug(state.school) : null;
    var isPhone = phone();
    var gs = games();
    if (state.school) gs = gs.filter(function (g) { return slug(g.home) === state.school || slug(g.away) === state.school || (g.schools || []).indexOf(state.school) >= 0; });
    if (state.sport) gs = gs.filter(function (g) { return slug(g.sport) === state.sport; });

    var html = '<section class="hs-dir ledger-like" id="hs-directory" aria-label="High School Sports directory">' +
      '<div id="hs-sponsor-slot" data-slot="hs-sports-sponsor" hidden></div>' +
      '<p class="hs-disclaimer hs-disclaimer-top">' + esc(DISCLAIMER) + '</p>';

    if (gs.length) {
      html += '<div class="hs-games">' + gs.map(function (g) {
        return '<article class="show-item card hs-game"><div class="show-row"><div class="show-main"><h3 class="show-title-h">' + esc((g.home || '') + ' vs. ' + (g.away || '')) + '</h3>' +
          '<p class="show-sub">' + esc(g.sport || '') + '</p></div></div></article>';
      }).join('') + '</div>';
    } else if (state.sport) {
      html += '<p class="hs-feed-note">' + esc(sportName(state.sport)) + ' game listings aren’t on GR Happenings yet. Each school’s own pages below have its current schedule.</p>';
    }

    if (!list.length) {
      html += '<div class="empty-box"><p>No schools match “' + esc(state.q.trim()) + '”.</p><p><button type="button" class="btn-quiet" data-hs-clear-search>Show all schools</button></p></div>';
    }
    counties().forEach(function (c) {
      var inCounty = list.filter(function (s) { return s.county === c; });
      if (!inCounty.length) return;
      html += '<div class="day-group season-group hs-county-group" data-county="' + esc(c) + '"><div class="day-header season-header"><div class="day-header-left"><div class="day-meta"><h2 class="day-weekday">' + esc(c) + ' County</h2></div></div><span class="day-count">' + inCounty.length + ' school' + (inCounty.length === 1 ? '' : 's') + '</span></div>';
      inCounty.forEach(function (s) {
        var selected = !!sel && sel.slug === s.slug;
        html += rowHTML(s, selected && (hs ? true : true));
        if (selected && hs && isPhone) {
          html += '<section class="hs-phone-detail" id="hs-phone-detail" aria-label="' + esc(s.name) + ' details" tabindex="-1">' + detailHTML(s, 'phone') + '</section>';
        }
      });
      html += '</div>';
    });
    html += '<p class="hs-dir-foot">' + list.length + (list.length === schools().length ? '' : ' of ' + schools().length) + ' schools · Always confirm details with the school.</p>' +
      '<p class="hs-guide-link"><a href="/guides/west-michigan-high-school-sports">Guide to West Michigan high school sports</a></p></section>';
    return html;
  }

  function proNodes() {
    var ledger = document.getElementById('listings');
    if (!ledger) return [];
    return Array.prototype.slice.call(ledger.children).filter(function (n) { return n.id !== 'hs-directory'; });
  }

  // ---- Masthead text in High School mode ----
  var mastSaved = null;
  function setMasthead(hs) {
    var sub = document.getElementById('mast-subtitle');
    var live = document.getElementById('hero-live');
    var inputs = document.querySelectorAll('.search-input');
    if (hs) {
      if (!mastSaved) {
        mastSaved = { sub: sub ? sub.textContent : null, live: live ? live.textContent : null, ph: [] };
        inputs.forEach(function (i) { mastSaved.ph.push(i.getAttribute('placeholder')); });
      }
      if (sub && sub.textContent !== 'Sports, High School') sub.textContent = 'Sports, High School';
      var lt = schools().length + ' schools · ' + counties().length + ' counties';
      if (live && DATA && live.textContent !== lt) live.textContent = lt;
      inputs.forEach(function (i) { if (i.getAttribute('placeholder') !== 'School, city, county…') i.setAttribute('placeholder', 'School, city, county…'); });
    } else if (mastSaved) {
      if (sub && mastSaved.sub != null) sub.textContent = mastSaved.sub;
      if (live && mastSaved.live != null) live.textContent = mastSaved.live;
      inputs.forEach(function (i, k) { if (mastSaved.ph[k] != null) i.setAttribute('placeholder', mastSaved.ph[k]); });
      mastSaved = null;
    }
  }

  var noteSaved = null;
  function setViewNote(hs) {
    var note = document.querySelector('.command-zone .view-note');
    var rc = document.getElementById('result-count');
    if (hs) {
      if (note) { if (noteSaved == null) noteSaved = note.innerHTML; note.textContent = 'High school sports, grouped by county. Schedules and tickets live on each school\'s own pages.'; }
      if (rc && DATA) rc.textContent = 'Showing ' + visibleSchools().length + ' schools · ' + counties().length + ' counties';
    } else if (note && noteSaved != null) { note.innerHTML = noteSaved; noteSaved = null; }
  }

  var mineSaved = null;
  function setMineLabel(hs) {
    var mine = document.getElementById('f-mine');
    var lab = mine && mine.closest('.filter-group') ? mine.closest('.filter-group').querySelector('label') : null;
    if (!lab) return;
    if (hs && !narrow()) { if (mineSaved == null) mineSaved = lab.textContent; lab.textContent = 'My schools:'; }
    else if (mineSaved != null) { lab.textContent = mineSaved; mineSaved = null; }
  }

  function placeLevelRow() {
    var row = ui.row;
    if (!row) return;
    if (narrow()) {
      var strip = document.querySelector('#view-sports .phone-strip');
      if (strip && row.previousElementSibling !== strip) strip.insertAdjacentElement('afterend', row);
    } else {
      var bar = document.querySelector('#view-sports .command-zone .filter-panel .filter-bar');
      if (bar && row.parentElement !== bar) bar.insertBefore(row, bar.firstChild);
      else if (!bar) {
        var panel = document.querySelector('#view-sports .command-zone .filter-panel');
        if (panel && row.previousElementSibling !== panel) panel.insertAdjacentElement('afterend', row);
      }
    }
  }

  function apply() {
    var view = document.getElementById('view-sports');
    if (!view || !ui.row) return;
    placeLevelRow();
    var hs = state.level === 'high-school';
    var showHsControls = state.level !== 'pro-college';
    document.body.classList.toggle('hs-level-hs', hs);
    document.body.classList.toggle('hs-level-all', state.level === 'all');

    ui.row.querySelectorAll('[data-hs-level]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-hs-level') === state.level ? 'true' : 'false');
    });
    var team = document.getElementById('f-team');
    if (team && team.closest('.filter-group')) team.closest('.filter-group').hidden = hs;
    ['hs-school-pick', 'hs-sport-pick'].forEach(function (id) {
      var el = document.getElementById(id); if (el) el.hidden = !showHsControls;
    });
    if (state.school && DATA && !schoolBySlug(state.school)) state.school = '';
    var sv = document.getElementById('hs-school-value');
    var picked = state.school ? schoolBySlug(state.school) : null;
    if (sv) sv.textContent = picked ? picked.name : 'All schools';
    var sportSel = document.getElementById('hs-sport');
    if (sportSel && sportSel.value !== state.sport) sportSel.value = state.sport;

    // Keep any typed report note before re-rendering.
    document.querySelectorAll('form[data-hs-report]').forEach(function (f) {
      var t = f.querySelector('.hs-report-note');
      if (t) reportDraft[f.getAttribute('data-hs-report')] = t.value;
    });

    var ledger = document.getElementById('listings');
    var dir = document.getElementById('hs-directory');
    if (state.level === 'pro-college') {
      if (dir) dir.remove();
      proNodes().forEach(function (n) { if (n.dataset.hsHidden) { n.hidden = false; delete n.dataset.hsHidden; } });
      restorePane();
    } else if (ledger && DATA) {
      if (hs) proNodes().forEach(function (n) { if (!n.hidden) { n.hidden = true; n.dataset.hsHidden = '1'; } });
      else proNodes().forEach(function (n) { if (n.dataset.hsHidden) { n.hidden = false; delete n.dataset.hsHidden; } });
      var tmp = document.createElement('div');
      tmp.innerHTML = directoryHTML();
      var fresh = tmp.firstChild;
      if (dir) dir.replaceWith(fresh); else ledger.appendChild(fresh);
      if (hs) showSchoolPane();
      else restorePane();
    }
    var rc = view.querySelector('.chapter-bar-count');
    if (rc) {
      if (hs) { if (rc.dataset.hsHidden) { rc.hidden = false; delete rc.dataset.hsHidden; } }
    }
    var pane = document.querySelector('.sp-pane');
    if (pane && hs) pane.classList.add('hs-pane');
    else if (pane) pane.classList.remove('hs-pane');
    setMasthead(hs);
    setViewNote(hs);
    setMineLabel(hs);
    writeUrl();
  }

  // ---- Desktop split-pane detail ----
  var paneSaved = null;
  function paneSchool() {
    var list = visibleSchools();
    var s = state.school ? schoolBySlug(state.school) : null;
    if (s && list.indexOf(s) < 0) s = null;
    return s || list[0] || null;
  }
  function showSchoolPane() {
    var pane = document.querySelector('.sp-pane');
    if (!pane) return;
    var body = pane.querySelector('.sp-body');
    if (!body) return;
    if (!paneSaved) {
      paneSaved = { html: pane.innerHTML, label: pane.getAttribute('aria-label'), selected: pane.dataset.selected || '' };
    }
    var list = visibleSchools();
    var s = paneSchool();
    pane.setAttribute('aria-label', 'Selected school details');
    if (s) pane.dataset.selected = 'hs-' + s.slug;
    var idx = s ? list.indexOf(s) : -1;
    var top = '<div class="sp-top"><p class="sp-hint"><kbd aria-hidden="true">↑</kbd><kbd aria-hidden="true">↓</kbd> <span>Browse schools</span></p>' +
      '<p class="sp-pos" aria-live="polite">' + (idx >= 0 ? (idx + 1) + ' of ' + list.length : '') + '</p><div class="sp-nav">' +
      '<button type="button" class="sp-iconbtn" data-hs-step="-1" aria-label="Previous school"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"></path></svg></button>' +
      '<button type="button" class="sp-iconbtn" data-hs-step="1" aria-label="Next school"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"></path></svg></button></div></div>';
    var inner;
    if (!s) {
      inner = '<div class="sp-body" tabindex="-1"><p class="sp-cat">' + LABEL + '</p><h2 class="sp-title">West Michigan high school sports</h2>' +
        '<p class="sp-hook">' + schools().length + ' schools across ' + counties().length + ' counties.</p><p class="hs-disclaimer">' + esc(DISCLAIMER) + '</p></div>';
    } else {
      inner = '<div class="sp-body" tabindex="-1">' + detailHTML(s, 'pane') + '</div>';
    }
    pane.innerHTML = top + inner;
    pane.hidden = false;
    // Highlight the pane's school in the list on desktop.
    var ledger = document.getElementById('listings');
    if (ledger && !phone()) {
      ledger.querySelectorAll('.hs-school-row.sp-sel').forEach(function (r) { r.classList.remove('sp-sel'); r.removeAttribute('aria-current'); });
      if (s) {
        var row = ledger.querySelector('.hs-school-row[data-hs-row="' + s.slug + '"]');
        if (row) { row.classList.add('sp-sel'); row.setAttribute('aria-current', 'true'); }
      }
    }
  }
  function restorePane() {
    var pane = document.querySelector('.sp-pane');
    if (!pane || !paneSaved) return;
    pane.innerHTML = paneSaved.html;
    if (paneSaved.label) pane.setAttribute('aria-label', paneSaved.label);
    paneSaved = null;
  }

  function selectSchool(s, opts) {
    opts = opts || {};
    state.school = s || '';
    if (state.school) delete reportStatus[state.school];
    apply();
    if (state.school) track('hs_school_pick');
    var row = state.school ? document.querySelector('.hs-school-row[data-hs-row="' + state.school + '"]') : null;
    if (row && opts.scroll !== false) {
      var r = row.getBoundingClientRect();
      if (r.top < 80 || r.bottom > window.innerHeight - 10) row.scrollIntoView({ block: phone() ? 'start' : 'nearest', behavior: 'auto' });
    }
    if (opts.report) {
      var box = phone() ? document.querySelector('#hs-phone-detail .hs-report-note') : document.querySelector('.sp-pane .hs-report-note');
      if (box) { box.scrollIntoView({ block: 'center', behavior: 'auto' }); box.focus({ preventScroll: true }); }
    } else if (opts.focusDetail && phone()) {
      var d = document.getElementById('hs-phone-detail');
      if (d) d.focus({ preventScroll: true });
    }
  }

  function step(dir) {
    var list = visibleSchools();
    if (!list.length) return;
    var cur = paneSchool();
    var i = cur ? list.indexOf(cur) : -1;
    var n = Math.max(0, Math.min(list.length - 1, i + dir));
    selectSchool(list[n].slug, { scroll: true });
  }

  function openDialog(open) {
    var d = document.getElementById('hs-school-dialog');
    var b = document.getElementById('hs-school-btn');
    if (!d || !b) return;
    d.hidden = !open;
    b.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) {
      var list = document.getElementById('hs-school-list');
      var search = document.getElementById('hs-school-search');
      if (search) search.value = '';
      if (list) list.innerHTML = schoolListHTML('');
      var r = b.getBoundingClientRect();
      d.style.top = (r.bottom + 6) + 'px';
      var left = Math.min(r.left, window.innerWidth - d.offsetWidth - 12);
      d.style.left = Math.max(12, left) + 'px';
      if (search) search.focus();
    }
  }

  function setLevel(l, user) {
    if (LEVELS.indexOf(l) < 0) return;
    state.level = l;
    if (l === 'pro-college') { state.school = ''; state.sport = ''; }
    apply();
    if (user && l !== 'pro-college') track('hs_sports_view');
  }

  // ---- Report a change submit ----
  function setStatus(form, kind, text) {
    var s = form.querySelector('.hs-report-status');
    if (!s) return;
    s.className = 'hs-report-status' + (kind ? ' is-' + kind : '');
    s.textContent = text || '';
  }
  function submitReport(form) {
    var s = schoolBySlug(form.getAttribute('data-hs-report') || '');
    var noteEl = form.querySelector('.hs-report-note');
    var hp = form.querySelector('[name="company_website"]');
    var btn = form.querySelector('.hs-report-submit');
    if (!s || !noteEl) return;
    var note = noteEl.value.replace(/\s+/g, ' ').trim();
    if (!note) { setStatus(form, 'err', 'Tell us what changed.'); noteEl.focus(); return; }
    if (note.length > MAX_NOTE) { setStatus(form, 'err', 'Please keep it under 500 characters.'); noteEl.focus(); return; }
    if (btn) { btn.disabled = true; btn.textContent = 'Sending…'; }
    form.setAttribute('aria-busy', 'true');
    setStatus(form, '', 'Sending…');
    fetch(REPORT_URL, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ schoolSlug: s.slug, schoolName: s.name, changeNote: note, company_website: hp ? hp.value : '' })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, status: r.status, body: j }; });
    }).then(function (res) {
      if (res.ok && res.body && res.body.ok) {
        reportStatus[s.slug] = { kind: 'ok', text: 'Thanks. We got your report for ' + s.name + '.' };
        reportDraft[s.slug] = '';
        noteEl.value = '';
        track('hs_report_sent', { school: s.slug });
      } else if (res.status === 429) {
        reportStatus[s.slug] = { kind: 'err', text: 'Too many reports from this network. Please try again later.' };
      } else {
        reportStatus[s.slug] = { kind: 'err', text: (res.body && res.body.error) || 'That didn’t send. Please try again.' };
      }
    }).catch(function () {
      reportStatus[s.slug] = { kind: 'err', text: 'That didn’t send. Check your connection and try again.' };
    }).then(function () {
      form.removeAttribute('aria-busy');
      apply();
      var again = document.querySelector('form[data-hs-report="' + s.slug + '"] .hs-report-status');
      if (again && again.textContent) { /* status is rendered by apply() */ }
    });
  }

  function bind() {
    // Capture phase runs before the split-pane handler, so school rows never open the game sheet or select a game.
    document.addEventListener('click', function (e) {
      if (state.level === 'pro-college' || !e.target.closest) return;
      var stepBtn = e.target.closest('[data-hs-step], .hs-pane [data-sp-step]');
      if (stepBtn && state.level === 'high-school') {
        e.preventDefault(); e.stopPropagation();
        step(Number(stepBtn.getAttribute('data-hs-step') || stepBtn.getAttribute('data-sp-step')) || 1);
        return;
      }
      var row = e.target.closest('.hs-school-row');
      if (!row) return;
      if (e.target.closest('a[href]')) return; // outbound links go straight through
      if (state.level !== 'high-school') return;
      var rep = e.target.closest('[data-hs-report-open]');
      e.preventDefault(); e.stopPropagation();
      var s = row.getAttribute('data-hs-row');
      if (rep) { selectSchool(s, { report: true, scroll: false }); return; }
      if (phone() && state.school === s) { selectSchool('', { scroll: false }); return; } // tap again to close
      selectSchool(s, { scroll: false, focusDetail: !!e.target.closest('.qa-details') });
    }, true);

    document.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-hs-level], #hs-school-btn, [data-hs-school], [data-hs-out], [data-hs-clear-search]') : null;
      var dlg = document.getElementById('hs-school-dialog');
      if (!t) {
        if (dlg && !dlg.hidden && !dlg.contains(e.target)) openDialog(false);
        return;
      }
      if (t.hasAttribute('data-hs-level')) { setLevel(t.getAttribute('data-hs-level'), true); return; }
      if (t.id === 'hs-school-btn') { openDialog(dlg && dlg.hidden); return; }
      if (t.hasAttribute('data-hs-clear-search')) {
        document.querySelectorAll('.search-input').forEach(function (i) { i.value = ''; });
        state.q = '';
        apply();
        return;
      }
      if (t.hasAttribute('data-hs-out')) {
        if (t.getAttribute('data-hs-out') === 'tickets') track('hs_ticket_click', { school: t.getAttribute('data-hs-school') || '' });
        return;
      }
      if (t.hasAttribute('data-hs-school') && (t.classList.contains('hs-sopt') || t.tagName === 'BUTTON')) {
        var pickedSlug = t.getAttribute('data-hs-school') || '';
        openDialog(false);
        selectSchool(pickedSlug, { scroll: true });
        var b = document.getElementById('hs-school-btn'); if (b) b.focus();
      }
    });
    document.addEventListener('submit', function (e) {
      var f = e.target;
      if (f && f.matches && f.matches('form[data-hs-report]')) { e.preventDefault(); submitReport(f); }
    });
    document.addEventListener('input', function (e) {
      if (!e.target) return;
      if (e.target.id === 'hs-school-search') {
        document.getElementById('hs-school-list').innerHTML = schoolListHTML(e.target.value);
        return;
      }
      if (e.target.classList && e.target.classList.contains('hs-report-note')) {
        var f = e.target.closest('form[data-hs-report]');
        if (f) reportDraft[f.getAttribute('data-hs-report')] = e.target.value;
        return;
      }
      if (e.target.classList && e.target.classList.contains('search-input') && state.level === 'high-school') {
        state.q = e.target.value || '';
        clearTimeout(ui.qt);
        ui.qt = setTimeout(apply, 120);
      }
    });
    document.addEventListener('change', function (e) {
      if (e.target && e.target.id === 'hs-sport') {
        state.sport = e.target.value || '';
        apply();
        if (state.sport) track('hs_sport_pick');
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        var dlg = document.getElementById('hs-school-dialog');
        if (dlg && !dlg.hidden) { openDialog(false); var b = document.getElementById('hs-school-btn'); if (b) b.focus(); }
        return;
      }
      if (state.level !== 'high-school' || phone()) return;
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      var a = document.activeElement;
      if (a && a.closest && a.closest('input, textarea, select, [contenteditable="true"], .hs-dialog')) return;
      e.preventDefault(); e.stopPropagation();
      step(e.key === 'ArrowDown' ? 1 : -1);
    }, true);
    window.addEventListener('popstate', function () {
      var p = params();
      var l = (p.get('level') || '').toLowerCase();
      state.level = LEVELS.indexOf(l) >= 0 ? l : 'pro-college';
      state.school = slug(p.get('school') || '');
      state.sport = slug(p.get('sport') || '');
      apply();
    });
    var lastPhone = phone();
    window.addEventListener('resize', function () {
      var nowPhone = phone();
      placeLevelRow();
      if (nowPhone !== lastPhone) { lastPhone = nowPhone; if (state.level !== 'pro-college') apply(); }
    });
    // Existing filters re-render panels and unhide pro rows; re-apply the High School view afterwards.
    if (window.GRH_UI && typeof GRH_UI.onUpdate === 'function') {
      GRH_UI.onUpdate(function () { if (state.level !== 'pro-college') setTimeout(apply, 0); });
    }
  }

  function mount() {
    var view = document.getElementById('view-sports');
    if (!view || document.getElementById('hs-level-row')) return;
    var holder = document.createElement('div');
    holder.innerHTML = levelRowHTML();
    ui.row = holder.firstChild;
    view.appendChild(ui.row);
    ui.row.insertAdjacentHTML('afterend', dialogHTML());
    placeLevelRow();
    bind();
    fetch('hs-sports.json', { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw new Error('hs-sports.json ' + r.status);
      return r.json();
    }).then(function (d) {
      DATA = d && typeof d === 'object' ? d : { schools: [] };
      apply();
      if (state.level !== 'pro-college') track('hs_sports_view');
    }).catch(function () {
      DATA = { schools: [], counties: [] };
      apply();
    });
    apply();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
