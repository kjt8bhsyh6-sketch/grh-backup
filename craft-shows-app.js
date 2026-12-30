// Craft Shows page controller (craft-shows.html): renders verified craft-shows.js listings
// matching approved Mockup v1 — full GRH area, Type + Admission filters, 4 Area pills,
// + Submit a craft show CTA, Info buttons (no affiliate/FTC text), split preview pane & phone sheet.
(function () {
  'use strict';

  var C = (typeof CONFIG !== 'undefined' && CONFIG) || {};
  var NEW_DAYS = C.NEW_DAYS || 7;
  var SITE_BASE = (C.SITE_URL || location.href.split(/[?#]/)[0].replace(/[^/]*$/, '')).replace(/\/?$/, '/');
  var PAGE_URL = SITE_BASE + 'craft-shows';

  var VER = '';
  (function () {
    var link = document.querySelector('link[rel="stylesheet"][href*="grh.css"]');
    var m = link && /\?v=([^&"']+)/.exec(link.getAttribute('href') || '');
    if (m) VER = '?v=' + m[1];
  })();

  function h(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  var URL_OK = /^https?:\/\/[^\s\u0000-\u001f\u007f]+$/i;
  function safeUrl(u) {
    var s = String(u == null ? '' : u).trim();
    return URL_OK.test(s) ? s : '#';
  }

  var qs = new URLSearchParams(location.search);
  var qt = qs.get('today');
  var today = /^\d{4}-\d{2}-\d{2}$/.test(qt || '')
    ? qt
    : new Date().toLocaleDateString('en-CA', { timeZone: 'America/Detroit' });

  var MON_L = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var MON_S = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var WD_L = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var WD_S = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  function parseYMD(ymd) {
    var p = String(ymd || '').split('-').map(Number);
    return { y: p[0], m: p[1], d: p[2] };
  }
  function utcDow(ymd) {
    var p = parseYMD(ymd);
    return new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay();
  }
  function fmtLongDate(ymd) {
    var p = parseYMD(ymd);
    return WD_L[utcDow(ymd)] + ', ' + MON_L[p.m - 1] + ' ' + p.d + ', ' + p.y;
  }
  function fmtUpdated(ymd) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd || '')) return 'Updated regularly';
    var p = parseYMD(ymd);
    return 'Last updated ' + MON_S[p.m - 1] + ' ' + p.d + ', ' + p.y;
  }
  function isNew(item) {
    if (!item.added) return false;
    var diff = (Date.parse(today) - Date.parse(item.added)) / 864e5;
    return diff >= 0 && diff < NEW_DAYS;
  }

  var AREAS = [
    'Grand Rapids',
    'Grandville & Wyoming',
    'Nearby Kent County',
    'Holland & Lakeshore',
  ];
  var TYPES = ['Artisan Market', 'Craft Bazaar', 'Craft Fair', 'Craft Show', 'Makers Market'];

  // Filter upcoming verified shows only
  var rawList = (typeof CRAFT_SHOWS !== 'undefined' && Array.isArray(CRAFT_SHOWS)) ? CRAFT_SHOWS : [];
  var ALL_SHOWS = rawList
    .filter(function (x) {
      if (!x || !x.name || !x.date) return false;
      var end = x.end || x.date;
      return end >= today;
    })
    .map(function (x) {
      var id = x.id || ('craft-' + (typeof GRICS !== 'undefined' ? GRICS.slug(x.date + '-' + x.name) : x.date));
      return {
        id: id,
        name: String(x.name),
        date: String(x.date),
        end: String(x.end || x.date),
        dates: String(x.dates || x.date),
        hours: String(x.hours || ''),
        venue: String(x.venue || ''),
        town: String(x.town || ''),
        area: AREAS.indexOf(x.area) >= 0 ? x.area : 'Grand Rapids',
        type: String(x.type || 'Craft Show'),
        admission: x.admission === 'Free' ? 'Free' : 'Admission',
        price: String(x.price || ''),
        summary: String(x.summary || ''),
        link: safeUrl(x.link),
        added: String(x.added || ''),
        search: [x.name, x.venue, x.town, x.area, x.type, x.summary, x.dates].join(' '),
      };
    })
    .sort(function (a, b) {
      return a.date < b.date ? -1 : a.date > b.date ? 1 : a.name.localeCompare(b.name);
    });

  // Inject JSON-LD Event blocks for verified upcoming craft shows
  if (ALL_SHOWS.length) {
    try {
      var ld = {
        '@context': 'https://schema.org',
        '@graph': ALL_SHOWS.map(function (s) {
          var ev = {
            '@type': 'Event',
            name: s.name,
            startDate: s.date,
            endDate: s.end,
            eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
            eventStatus: 'https://schema.org/EventScheduled',
            location: {
              '@type': 'Place',
              name: s.venue || s.town || 'Grand Rapids area',
              address: { '@type': 'PostalAddress', addressLocality: s.town || 'Grand Rapids', addressRegion: 'MI', addressCountry: 'US' },
            },
          };
          if (s.summary) ev.description = s.summary;
          if (s.link && s.link !== '#') ev.url = s.link;
          return ev;
        }),
      };
      var sc = document.createElement('script');
      sc.type = 'application/ld+json';
      sc.textContent = JSON.stringify(ld);
      document.head.appendChild(sc);
    } catch (e) { /* ignore */ }
  }

  function norm(str) {
    return String(str || '').toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/['\u2019`\u00b4]s\b/g, '')
      .replace(/['\u2019`\u00b4.]/g, '')
      .replace(/\bsaint\b/g, 'st')
      .replace(/[^a-z0-9]+/g, ' ').trim();
  }
  var STOPWORDS = /^(a|an|the|at|in|on|of|for|to)$/;
  function queryTokens(raw) {
    var q = norm(raw);
    if (!q) return [];
    var parts = q.split(' ').filter(Boolean);
    var filtered = parts.filter(function (w) { return !STOPWORDS.test(w); });
    return filtered.length ? filtered : parts;
  }

  var state = { q: '', type: '', adm: '', area: 'All Areas', selectedId: qs.get('event') || '' };
  var toastTimer = null;
  function showToast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2400);
  }

  function renderMasthead() {
    var header = document.querySelector('header.masthead');
    if (!header) return;
    var p = parseYMD(today);
    var slimDate = WD_S[utcDow(today)] + ',<br>' + MON_S[p.m - 1] + ' ' + p.d;
    var count = ALL_SHOWS.length;
    var liveLine = count === 0
      ? 'Full GR Happenings area · Organizers welcome to submit upcoming shows'
      : count + ' verified upcoming ' + (count === 1 ? 'craft show' : 'craft shows') + ' · Full GR Happenings area';
    var updated = typeof CRAFT_SHOWS_UPDATED !== 'undefined' ? fmtUpdated(CRAFT_SHOWS_UPDATED) : 'Updated regularly';

    header.innerHTML =
      '<div class="wrap">' +
        '<div class="mast-utility">' +
          '<p class="updated-line">' + h(updated) + '</p>' +
        '</div>' +
        '<div class="mast-hero">' +
          '<div class="mast-type">' +
            '<p class="mast-kicker reveal">West Michigan · Concerts · Sports · Craft Shows · Classes · Seasonal</p>' +
            '<h1 class="mast-title reveal reveal-2"><span class="mast-line">Grand Rapids</span><span class="mast-line mast-line-2">Happenings</span></h1>' +
            '<p class="mast-sub-row reveal reveal-3"><span class="mast-subtitle" id="mast-subtitle">Craft Shows</span><span class="mast-edition">' + h(fmtLongDate(today)) + '</span></p>' +
            '<p class="hero-live" id="hero-live">' + h(liveLine) + '</p>' +
            '<span class="m-slim-date">' + slimDate + '</span>' +
            '<button type="button" class="m-filters-btn" id="m-filters-btn" aria-haspopup="dialog" aria-expanded="false" aria-controls="filters"><svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"></path></svg> <span>Filters</span><span class="m-badge" hidden></span></button>' +
            '<a class="hdr-submit hdr-submit-top" href="submit.html?category=craft-show" aria-label="+ Submit an event"><span aria-hidden="true">+ Submit</span></a>' +
            '<button type="button" class="m-search-btn" id="m-search-btn" aria-label="Search" aria-expanded="false" aria-controls="hero-search-slot"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg></button>' +
            '<div class="hero-search-slot" id="hero-search-slot">' +
              '<div class="search-bar" role="search">' +
                '<label class="field-label" for="f-q">Search</label>' +
                '<div class="search-input-wrap">' +
                  '<svg class="search-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg>' +
                  '<input type="search" id="f-q" class="search-input" data-filter="q" placeholder="Craft show, place, area…" enterkeyhint="search" autocomplete="off" aria-describedby="search-hint">' +
                '</div>' +
                '<p class="search-hint" id="search-hint">Searches events, places, and types (matches St. = Saint, ignores accents and "the").</p>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<figure class="city-plate plate-reveal">' +
            '<div class="city-plate-mat">' +
              '<img src="assets/brand/cityscape.png' + h(VER) + '" width="403" height="310" alt="">' +
            '</div>' +
            '<figcaption><span>Grand Rapids</span><span>Michigan</span></figcaption>' +
          '</figure>' +
        '</div>' +
        '<div class="section-nav-wrap"><nav class="section-nav rule-reveal" aria-label="Section">' +
          '<a href="index.html' + h(VER) + '">Concerts</a>' +
          '<a href="sports.html' + h(VER) + '">Sports</a>' +
          '<a href="craft-shows.html' + h(VER) + '" aria-current="page">Craft Shows</a>' +
          '<a href="classes.html' + h(VER) + '">Classes</a>' +
          '<a href="seasonal.html' + h(VER) + '">Seasonal</a>' +
          '<a href="app.html' + h(VER) + '"><span class="nav-app-desk">App</span><span class="nav-app-mob">Apps</span></a>' +
          '<a class="hdr-submit" href="submit.html?category=craft-show">+ Submit an event</a>' +
          '<button type="button" class="nav-account" id="nav-account" aria-label="Sign in or create a profile">Sign in</button>' +
        '</nav></div>' +
        '<div class="hdr-submit-row"><a class="hdr-submit" href="submit.html?category=craft-show">+ Submit an event</a></div>' +
        '<nav class="social-links social-desk" aria-label="GR Happenings on social media"><a class="social-link" href="https://www.instagram.com/grhappenings/" target="_blank" rel="noopener noreferrer me" aria-label="GR Happenings on Instagram (opens in a new tab)"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true" focusable="false"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.4" cy="6.6" r="1.15" fill="currentColor" stroke="none"/></svg></a><a class="social-link" href="https://www.facebook.com/profile.php?id=61595836930078" target="_blank" rel="noopener noreferrer me" aria-label="GR Happenings on Facebook (opens in a new tab)"><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true" focusable="false"><path d="M13.5 21.9v-8.2h2.77l.41-3.2H13.5V8.46c0-.93.26-1.56 1.59-1.56h1.7V4.04c-.29-.04-1.3-.13-2.48-.13-2.45 0-4.13 1.5-4.13 4.25v2.34H7.42v3.2h2.76v8.2h3.32z"/></svg></a><a class="social-link" href="https://x.com/GRHappen17" target="_blank" rel="noopener noreferrer me" aria-label="Grand Rapids Happenings on X, @GRHappen17 (opens in a new tab)"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true" focusable="false"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.727-8.835L1.254 2.25H8.08l4.253 5.622L18.244 2.25zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg></a><a class="social-link" href="https://www.tiktok.com/@grhappenings" target="_blank" rel="noopener noreferrer me" aria-label="GR Happenings on TikTok (opens in a new tab)"><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true" focusable="false"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15.3a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.73a8.19 8.19 0 0 0 4.76 1.52V6.79a4.85 4.85 0 0 1-1-.1z"/></svg></a></nav>' +
        '<div class="social-strip"><nav class="social-links social-mob" aria-label="GR Happenings on social media"><a class="social-link" href="https://www.instagram.com/grhappenings/" target="_blank" rel="noopener noreferrer me" aria-label="GR Happenings on Instagram (opens in a new tab)"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true" focusable="false"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.4" cy="6.6" r="1.15" fill="currentColor" stroke="none"/></svg></a><a class="social-link" href="https://www.facebook.com/profile.php?id=61595836930078" target="_blank" rel="noopener noreferrer me" aria-label="GR Happenings on Facebook (opens in a new tab)"><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true" focusable="false"><path d="M13.5 21.9v-8.2h2.77l.41-3.2H13.5V8.46c0-.93.26-1.56 1.59-1.56h1.7V4.04c-.29-.04-1.3-.13-2.48-.13-2.45 0-4.13 1.5-4.13 4.25v2.34H7.42v3.2h2.76v8.2h3.32z"/></svg></a><a class="social-link" href="https://x.com/GRHappen17" target="_blank" rel="noopener noreferrer me" aria-label="Grand Rapids Happenings on X, @GRHappen17 (opens in a new tab)"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true" focusable="false"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.727-8.835L1.254 2.25H8.08l4.253 5.622L18.244 2.25zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg></a><a class="social-link" href="https://www.tiktok.com/@grhappenings" target="_blank" rel="noopener noreferrer me" aria-label="GR Happenings on TikTok (opens in a new tab)"><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true" focusable="false"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15.3a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.73a8.19 8.19 0 0 0 4.76 1.52V6.79a4.85 4.85 0 0 1-1-.1z"/></svg></a></nav></div>' +
      '</div>';
  }

  function spriteSvg() {
    return '<svg class="grh-sprite" aria-hidden="true" focusable="false" width="0" height="0">' +
      '<symbol id="grh-qa-star" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M12 3.2l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17.2l-5.4 2.9 1-6.1L3.2 9.7l6.1-.9z"></path></symbol>' +
      '<symbol id="grh-qa-star-fill" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.2l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17.2l-5.4 2.9 1-6.1L3.2 9.7l6.1-.9z"></path></symbol>' +
      '<symbol id="grh-qa-heart" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z"></path></symbol>' +
      '<symbol id="grh-qa-heart-fill" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z"></path></symbol>' +
      '<symbol id="grh-qa-share" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><circle cx="18" cy="5" r="2.6"></circle><circle cx="6" cy="12" r="2.6"></circle><circle cx="18" cy="19" r="2.6"></circle><path d="M8.4 10.8l7.2-4.4M8.4 13.2l7.2 4.4"></path></symbol>' +
      '<symbol id="grh-qa-cal" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><rect x="3.5" y="5" width="17" height="15.5" rx="2"></rect><path d="M3.5 10h17M8 3v4M16 3v4"></path></symbol>' +
      '<symbol id="grh-qa-map" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"></path><circle cx="12" cy="10" r="2.4"></circle></symbol>' +
    '</svg>';
  }

  function renderShell() {
    var root = document.getElementById('app-root');
    if (!root) return;
    var typeOpts = '<option value="">All types</option>' + TYPES.map(function (t) {
      return '<option value="' + h(t) + '">' + h(t) + '</option>';
    }).join('');
    var areaChips = ['All Areas'].concat(AREAS).map(function (a) {
      return '<button type="button" class="gchip area-chip" data-area="' + h(a) + '" aria-pressed="' + (a === 'All Areas' ? 'true' : 'false') + '">' +
        h(a) + ' <span class="gchip-count" data-area-count="' + h(a) + '">0</span></button>';
    }).join('');

    root.innerHTML = spriteSvg() +
      '<div class="view" id="view-craft" data-view="craft" data-noun="craft shows">' +
        '<section class="command-zone" aria-label="Search and filter craft shows">' +
          '<details class="filter-disclosure" open id="filters">' +
            '<summary>Filters</summary>' +
            '<div class="filter-panel">' +
              '<div class="filter-bar">' +
                '<div class="filter-group">' +
                  '<label class="field-label pill-prefix" for="f-type">Type:</label>' +
                  '<select id="f-type" class="filter-select">' + typeOpts + '</select>' +
                '</div>' +
                '<div class="filter-group">' +
                  '<label class="field-label pill-prefix" for="f-adm">Admission:</label>' +
                  '<select id="f-adm" class="filter-select"><option value="">Any</option><option value="Free">Free</option><option value="Admission">Admission</option></select>' +
                '</div>' +
                '<button type="button" id="f-clear" class="btn-quiet" data-clear="">Clear</button>' +
              '</div>' +
            '</div>' +
          '</details>' +
        '</section>' +
        '<p class="view-note craft-intro">Craft shows, craft fairs and makers markets across the <strong>same area GR Happenings covers</strong>: Grand Rapids and nearby Kent County towns, Grandville, Wyoming, Holland, Zeeland, Saugatuck/Douglas and the rest of West Michigan within about 25 miles, plus the area casino venues. Small neighborhood, school, church and community-center shows sit alongside larger makers markets.</p>' +
        '<div class="area-row">' +
          '<div class="area-chips" role="group" aria-label="Filter craft shows by area">' +
            '<span class="area-label" aria-hidden="true">Area</span>' +
            '<div class="area-scroll">' + areaChips + '</div>' +
          '</div>' +
          '<a class="craft-submit hdr-submit" href="submit.html?category=craft-show">+ Submit a craft show</a>' +
        '</div>' +
        '<div class="chapter-bar chapter-bar-count"><p class="result-count" id="result-count" aria-live="polite"></p></div>' +
        '<div class="split">' +
          '<section class="ledger" id="listings" aria-label="Craft show listings" tabindex="-1"></section>' +
          '<aside class="detail-pane" id="detail-pane" aria-label="Selected craft show details"></aside>' +
        '</div>' +
        '<div class="craft-submit-note">' +
          '<strong>Hosting a neighborhood, school, church, or community craft show?</strong> ' +
          '<a href="submit.html?category=craft-show">Submit your craft show here</a> — it is free to list once we verify your organizer or venue page.' +
        '</div>' +
      '</div>' +
      '<div class="sheet-back" id="craft-sheet-back" hidden></div>' +
      '<div class="detail-sheet" id="craft-sheet" role="dialog" aria-modal="true" aria-labelledby="craft-sheet-title" hidden></div>';
  }

  function matchesBase(s) {
    if (state.type && s.type !== state.type) return false;
    if (state.adm && s.admission !== state.adm) return false;
    var toks = queryTokens(state.q);
    if (toks.length) {
      var blob = norm(s.search);
      for (var i = 0; i < toks.length; i++) if (blob.indexOf(toks[i]) === -1) return false;
    }
    return true;
  }

  function markState(id) {
    if (typeof Marks === 'undefined' || !Marks.get) return '';
    return Marks.get(id) || '';
  }

  function buildDetailHtml(s, isSheet) {
    var m = markState(s.id);
    var goingOn = m === 'going';
    var intOn = m === 'interested';
    var mapBtns = (typeof GRMAP !== 'undefined' && GRMAP.buttons && s.venue) ? GRMAP.buttons(s.venue) : '';
    var infoBtn = s.link && s.link !== '#'
      ? '<a class="btn-buy sp-buy" href="' + h(s.link) + '" target="_blank" rel="noopener">Info</a>'
      : '';
    var headTag = isSheet ? '<h2 id="craft-sheet-title" class="sp-title">' + h(s.name) + '</h2>' : '<h2 class="sp-title">' + h(s.name) + '</h2>';
    var closeBtn = isSheet ? '<button type="button" class="btn-quiet craft-sheet-close" id="craft-sheet-close" aria-label="Close details">Close</button>' : '';

    return '<div class="sp-card">' +
      '<div class="sp-head">' +
        '<div>' +
          '<p class="sp-kicker">' + h(s.area) + ' · ' + h(s.type) + '</p>' +
          headTag +
        '</div>' +
        closeBtn +
      '</div>' +
      '<dl class="sp-facts">' +
        '<div><dt>Dates</dt><dd>' + h(s.dates) + (s.hours ? ' · ' + h(s.hours) : '') + '</dd></div>' +
        '<div><dt>Location</dt><dd>' + h(s.venue || s.town) + '</dd></div>' +
        '<div><dt>Admission</dt><dd>' + h(s.price || s.admission) + '</dd></div>' +
      '</dl>' +
      (s.summary ? '<p class="sp-summary">' + h(s.summary) + '</p>' : '') +
      '<div class="sp-actions">' +
        infoBtn +
        '<button type="button" class="qa-btn' + (goingOn ? ' is-on' : '') + '" data-act="going" data-id="' + h(s.id) + '" aria-pressed="' + (goingOn ? 'true' : 'false') + '"><svg class="icon-svg" viewBox="0 0 24 24" aria-hidden="true"><use href="#grh-qa-' + (goingOn ? 'star-fill' : 'star') + '"></use></svg><span>Going</span></button>' +
        '<button type="button" class="qa-btn' + (intOn ? ' is-on' : '') + '" data-act="interested" data-id="' + h(s.id) + '" aria-pressed="' + (intOn ? 'true' : 'false') + '"><svg class="icon-svg" viewBox="0 0 24 24" aria-hidden="true"><use href="#grh-qa-' + (intOn ? 'heart-fill' : 'heart') + '"></use></svg><span>Interested</span></button>' +
        '<button type="button" class="qa-btn" data-act="share" data-id="' + h(s.id) + '"><svg class="icon-svg" viewBox="0 0 24 24" aria-hidden="true"><use href="#grh-qa-share"></use></svg><span>Share</span></button>' +
      '</div>' +
      (mapBtns ? '<div class="sp-maps">' + mapBtns + '</div>' : '') +
    '</div>';
  }

  function renderDetailPane(visible) {
    var pane = document.getElementById('detail-pane');
    if (!pane) return;
    if (!visible.length) {
      pane.innerHTML = '<div class="sp-card sp-empty"><p class="sp-kicker">Craft Shows</p><h2 class="sp-title">No craft show selected</h2><p class="sp-summary">Verified upcoming craft shows across the Grand Rapids area appear here. Know of a school, church, or community craft show?</p><a class="craft-submit hdr-submit" href="submit.html?category=craft-show">+ Submit a craft show</a></div>';
      return;
    }
    var sel = visible.find(function (x) { return x.id === state.selectedId; }) || visible[0];
    state.selectedId = sel.id;
    pane.innerHTML = buildDetailHtml(sel, false);
  }

  function openSheet(s) {
    var sheet = document.getElementById('craft-sheet');
    var back = document.getElementById('craft-sheet-back');
    if (!sheet || !back) return;
    sheet.innerHTML = buildDetailHtml(s, true);
    sheet.hidden = false;
    back.hidden = false;
    var closeBtn = document.getElementById('craft-sheet-close');
    if (closeBtn) closeBtn.focus();
  }

  function closeSheet() {
    var sheet = document.getElementById('craft-sheet');
    var back = document.getElementById('craft-sheet-back');
    if (sheet) sheet.hidden = true;
    if (back) back.hidden = true;
  }

  function render() {
    var baseMatches = ALL_SHOWS.filter(matchesBase);
    // Update area chip counts
    var counts = { 'All Areas': baseMatches.length };
    AREAS.forEach(function (a) { counts[a] = 0; });
    baseMatches.forEach(function (s) { counts[s.area] = (counts[s.area] || 0) + 1; });
    document.querySelectorAll('[data-area-count]').forEach(function (el) {
      var a = el.getAttribute('data-area-count');
      el.textContent = String(counts[a] || 0);
    });
    document.querySelectorAll('.area-chip').forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-area') === state.area ? 'true' : 'false');
    });

    var visible = state.area === 'All Areas'
      ? baseMatches
      : baseMatches.filter(function (s) { return s.area === state.area; });

    var countEl = document.getElementById('result-count');
    if (countEl) {
      countEl.textContent = visible.length === 0
        ? 'Showing 0 craft shows'
        : 'Showing ' + visible.length + ' verified ' + (visible.length === 1 ? 'craft show' : 'craft shows');
    }

    var badge = document.querySelector('#m-filters-btn .m-badge');
    if (badge) {
      var active = (state.type ? 1 : 0) + (state.adm ? 1 : 0);
      badge.hidden = !active;
      badge.textContent = active ? String(active) : '';
    }

    var listings = document.getElementById('listings');
    if (!listings) return;

    if (!visible.length) {
      var hasFilters = !!(state.q || state.type || state.adm || state.area !== 'All Areas');
      listings.innerHTML =
        '<div class="empty-state craft-empty">' +
          '<h2>' + (hasFilters ? 'No craft shows match those filters' : 'No verified upcoming craft shows listed yet') + '</h2>' +
          '<p>' + (hasFilters
            ? 'Try clearing your filters or switching to All Areas.'
            : 'Winter is quiet for local craft fairs — spring and fall shows are added as soon as organizers publish their dates. Hosting a show?') + '</p>' +
          '<div class="craft-empty-actions">' +
            (hasFilters ? '<button type="button" class="btn-quiet" id="empty-clear">Clear filters</button>' : '') +
            '<a class="craft-submit hdr-submit" href="submit.html?category=craft-show">+ Submit a craft show</a>' +
          '</div>' +
        '</div>';
      renderDetailPane(visible);
      return;
    }

    if (!visible.some(function (x) { return x.id === state.selectedId; })) {
      state.selectedId = visible[0].id;
    }

    // Group visible shows by Area in canonical order
    var groupsHtml = '';
    AREAS.forEach(function (area) {
      var items = visible.filter(function (s) { return s.area === area; });
      if (!items.length) return;
      var cards = items.map(function (s) {
        var selected = s.id === state.selectedId;
        var badgeNew = isNew(s) ? '<span class="new-badge">New</span>' : '';
        var infoBtn = s.link && s.link !== '#'
          ? '<a class="btn-buy" href="' + h(s.link) + '" target="_blank" rel="noopener">Info</a>'
          : '';
        return '<article class="show-item card seasonal-item craft-item' + (selected ? ' sp-sel' : '') + '" data-id="' + h(s.id) + '" data-area="' + h(s.area) + '" data-type="' + h(s.type) + '" data-adm="' + h(s.admission) + '"' + (selected ? ' aria-current="true"' : '') + '>' +
          '<div class="show-row">' +
            '<div class="show-main">' +
              '<h3 class="show-title-h">' +
                '<button type="button" class="show-title-btn" data-select="' + h(s.id) + '">' + h(s.name) + '</button>' +
                badgeNew +
              '</h3>' +
              '<p class="show-sub"><span class="show-sub-venue">' + h(s.venue || s.town) + '</span> · <span>' + h(s.dates) + '</span></p>' +
              '<p class="row-facts">' +
                '<span class="row-fact area-fact">' + h(s.town || s.area) + '</span>' +
                '<span class="row-fact">' + h(s.type) + '</span>' +
                '<span class="row-fact">' + h(s.admission) + '</span>' +
              '</p>' +
            '</div>' +
            '<div class="show-cta">' + infoBtn + '</div>' +
          '</div>' +
        '</article>';
      }).join('');

      groupsHtml +=
        '<div class="day-group season-group" data-area="' + h(area) + '">' +
          '<div class="day-header season-header">' +
            '<div class="day-header-left"><div class="day-meta"><h2 class="day-weekday">' + h(area) + '</h2></div></div>' +
            '<span class="day-count" data-noun="craft show">' + items.length + ' ' + (items.length === 1 ? 'show' : 'shows') + '</span>' +
          '</div>' +
          cards +
        '</div>';
    });

    listings.innerHTML = '<div class="week-panel">' + groupsHtml + '</div>';
    renderDetailPane(visible);
  }

  function wire() {
    var qEl = document.getElementById('f-q');
    var typeEl = document.getElementById('f-type');
    var admEl = document.getElementById('f-adm');
    var clearEl = document.getElementById('f-clear');

    if (qEl) qEl.addEventListener('input', function () { state.q = qEl.value; render(); });
    if (typeEl) typeEl.addEventListener('change', function () { state.type = typeEl.value; render(); });
    if (admEl) admEl.addEventListener('change', function () { state.adm = admEl.value; render(); });

    function clearAll() {
      state.q = ''; state.type = ''; state.adm = ''; state.area = 'All Areas';
      if (qEl) qEl.value = '';
      if (typeEl) typeEl.value = '';
      if (admEl) admEl.value = '';
      render();
    }
    if (clearEl) clearEl.addEventListener('click', clearAll);

    // Mobile search uses the same slim-bar pattern as Concerts / Sports / Seasonal.
    var mSearch = document.getElementById('m-search-btn');
    var mast = document.querySelector('.masthead');
    if (mSearch && mast) {
      mSearch.addEventListener('click', function () {
        var open = !mast.classList.contains('m-search-open');
        mast.classList.toggle('m-search-open', open);
        mSearch.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (open && qEl) qEl.focus();
      });
    }

    var mqPhone = window.matchMedia('(max-width: 600px)');
    var mFilters = document.getElementById('m-filters-btn');
    var craftSheetOpen = false;
    var craftLastFocus = null;

    function craftFocusables() {
      var cz = document.querySelector('#view-craft .command-zone');
      if (!cz) return [];
      return Array.prototype.slice.call(
        cz.querySelectorAll('button, select, input, summary, a[href]')
      ).filter(function (x) { return x.getClientRects().length && x.tabIndex >= 0 && !x.disabled; });
    }

    function prepCraftSheet() {
      var cz = document.querySelector('#view-craft .command-zone');
      if (!cz || cz.dataset.sheetPrepped) return;
      cz.dataset.sheetPrepped = '1';
      var disc = cz.querySelector('.filter-disclosure');
      var head = document.createElement('div');
      head.className = 'sheet-head';
      head.innerHTML = '<h2 id="view-craft-sheet-title">Filters</h2><button type="button" class="sheet-close" aria-label="Close filters"><span aria-hidden="true">✕</span> Close</button>';
      disc.insertBefore(head, disc.firstChild);
      var panel = cz.querySelector('.filter-panel');
      var foot = document.createElement('div');
      foot.className = 'sheet-foot';
      foot.innerHTML = '<button type="button" class="btn-quiet sheet-clear">Clear all</button><button type="button" class="btn-primary sheet-done">Show results</button>';
      panel.appendChild(foot);
      foot.querySelector('.sheet-clear').addEventListener('click', function () { clearAll(); });
      foot.querySelector('.sheet-done').addEventListener('click', function () { closeCraftFilters(); });
      head.querySelector('.sheet-close').addEventListener('click', function () { closeCraftFilters(); });
    }

    function openCraftFilters() {
      if (!mqPhone.matches) return;
      prepCraftSheet();
      craftSheetOpen = true;
      craftLastFocus = mFilters;
      var cz = document.querySelector('#view-craft .command-zone');
      if (cz) {
        cz.setAttribute('role', 'dialog');
        cz.setAttribute('aria-modal', 'true');
        cz.setAttribute('aria-labelledby', 'view-craft-sheet-title');
        cz.classList.add('m-sheet');
      }
      document.documentElement.style.overflow = 'hidden';
      if (mFilters) mFilters.setAttribute('aria-expanded', 'true');
      var c = document.querySelector('#view-craft .sheet-close');
      if (c) c.focus();
    }

    function closeCraftFilters(silent) {
      if (!craftSheetOpen) return;
      craftSheetOpen = false;
      var cz = document.querySelector('#view-craft .command-zone');
      if (cz) {
        cz.classList.remove('m-sheet');
        cz.removeAttribute('role');
        cz.removeAttribute('aria-modal');
        cz.removeAttribute('aria-labelledby');
      }
      document.documentElement.style.overflow = '';
      if (mFilters) mFilters.setAttribute('aria-expanded', 'false');
      if (!silent && craftLastFocus && craftLastFocus.focus) craftLastFocus.focus();
    }

    if (mFilters) {
      mFilters.addEventListener('click', function () {
        if (craftSheetOpen) closeCraftFilters();
        else openCraftFilters();
      });
    }
    if (mqPhone.addEventListener) {
      mqPhone.addEventListener('change', function () { if (!mqPhone.matches) closeCraftFilters(true); });
    }

    document.addEventListener('click', function (ev) {
      var target = ev.target;
      if (!(target instanceof Element)) return;

      if (target.id === 'empty-clear') { clearAll(); return; }
      if (target.id === 'craft-sheet-close' || target.id === 'craft-sheet-back') { closeSheet(); return; }

      var areaBtn = target.closest('.area-chip');
      if (areaBtn) {
        state.area = areaBtn.getAttribute('data-area') || 'All Areas';
        render();
        return;
      }

      var actBtn = target.closest('[data-act]');
      if (actBtn) {
        var act = actBtn.getAttribute('data-act');
        var id = actBtn.getAttribute('data-id');
        var item = ALL_SHOWS.find(function (x) { return x.id === id; });
        if (!item) return;
        if (act === 'going' || act === 'interested') {
          if (typeof Marks !== 'undefined' && Marks.toggle) {
            Marks.toggle(id, act);
            render();
            if (!document.getElementById('craft-sheet').hidden) openSheet(item);
          }
        } else if (act === 'share') {
          var url = PAGE_URL + '?event=' + encodeURIComponent(id);
          if (navigator.share) {
            navigator.share({ title: item.name, text: item.dates + ' · ' + item.venue, url: url }).catch(function () {});
          } else if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(url).then(function () { showToast('Link copied'); }).catch(function () { showToast(url); });
          } else {
            showToast(url);
          }
        }
        return;
      }

      // Clicking a card selects it (and opens bottom sheet on phones <700px)
      if (target.closest('.btn-buy')) return;
      var card = target.closest('.craft-item');
      if (card) {
        var cid = card.getAttribute('data-id');
        var show = ALL_SHOWS.find(function (x) { return x.id === cid; });
        if (show) {
          state.selectedId = show.id;
          render();
          if (window.matchMedia('(max-width: 699px)').matches) openSheet(show);
        }
      }
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && craftSheetOpen) { closeCraftFilters(); return; }
      if (ev.key === 'Tab' && craftSheetOpen) {
        var focusables = craftFocusables();
        if (!focusables.length) return;
        var first = focusables[0], last = focusables[focusables.length - 1];
        if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
        else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
        return;
      }
      if (ev.key === 'Escape') closeSheet();
    });
    document.addEventListener('click', function (e) {
      if (craftSheetOpen && e.target.classList && e.target.classList.contains('m-sheet')) closeCraftFilters();
    });
  }

  renderMasthead();
  renderShell();
  wire();
  render();
})();
