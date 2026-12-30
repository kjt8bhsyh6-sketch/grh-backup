// Submit-an-event form. Posts JSON to CONFIG.SUBMIT_API_URL. Does not publish a listing.
(function () {
  var C = (typeof CONFIG !== "undefined" && CONFIG) || {};
  var form = document.getElementById("submit-form");
  var closed = document.getElementById("submit-closed");
  var intro = document.getElementById("submit-intro");
  if (!form) return;

  if (!C.SHOW_SUBMIT_EVENT || !C.SUBMIT_API_URL || !C.TURNSTILE_SITEKEY) {
    form.hidden = true;
    if (intro) intro.hidden = true;
    if (closed) closed.hidden = false;
    return;
  }

  form.hidden = false;

  // ?src=fb: arrived from a Facebook link. Recorded as source_channel "facebook"; category and name become optional.
  var fromFacebook = false;
  try { fromFacebook = (new URLSearchParams(location.search).get("src") || "").toLowerCase() === "fb"; } catch (e) {}
  if (fromFacebook) {
    var fbLine = document.getElementById("from-facebook");
    if (fbLine) fbLine.hidden = false;
    var g = document.getElementById("genre");
    if (g) { g.required = false; }
    var gl = document.getElementById("genre-label");
    if (gl) gl.innerHTML = 'Category <span class="opt-note">(optional)</span>';
    var n = document.getElementById("submitter-name");
    if (n) { n.required = false; }
    var nl = document.getElementById("name-label");
    if (nl) nl.innerHTML = 'Your name <span class="opt-note">(optional)</span>';
    var sl = document.getElementById("source-label");
    if (sl) sl.innerHTML = 'Official event or ticket link <span aria-hidden="true">*</span>';
    var lh = document.getElementById("hint-link");
    if (lh) lh.textContent = "Venue, organizer, or ticket page is best. A public Facebook event link is OK, but a person will check it.";
    var h2 = document.getElementById("submit-h");
    if (h2) h2.textContent = "Know an event we missed?";
  }
  var venue = document.getElementById("venue");
  var otherWrap = document.getElementById("venue-other-wrap");
  var otherInput = document.getElementById("venue-other");
  var otherOpt = venue.querySelector('option[value="__other__"]');
  var names = (typeof VENUES !== "undefined" && VENUES) ? Object.keys(VENUES) : [];
  names.sort(function (a, b) { return a.localeCompare(b, "en", { sensitivity: "base" }); });
  names.forEach(function (name) {
    var opt = document.createElement("option");
    opt.value = name;
    opt.textContent = name;
    venue.insertBefore(opt, otherOpt);
  });

  function syncVenue() {
    var on = venue.value === "__other__";
    otherWrap.hidden = !on;
    otherInput.required = on;
    if (!on) {
      otherInput.value = "";
      clearField(otherInput, "err-venue-other");
    }
  }
  venue.addEventListener("change", syncVenue);
  syncVenue();

  // Upcoming shows only, up to two years out, in Eastern time (the Worker enforces the same window).
  var dateInput = document.getElementById("date");
  (function () {
    var p = {};
    new Intl.DateTimeFormat("en-US", { timeZone: "America/Detroit", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    var min = p.year + "-" + p.month + "-" + p.day;
    var max = new Date(Date.UTC(+p.year, +p.month - 1, +p.day + 731)).toISOString().slice(0, 10);
    dateInput.min = min;
    dateInput.max = max;
  try {
    const cat = new URLSearchParams(location.search).get("category");
    const genreEl = document.getElementById("genre"); if (cat === "craft-show" && genreEl) genreEl.value = "Craft Show / Vendor Fair";
  } catch {}

  })();

  var priceInput = document.getElementById("price");
  function syncPrice() {
    var paid = document.querySelector('input[name="price_type"]:checked').value === "paid";
    priceInput.disabled = !paid;
    if (!paid) priceInput.value = "";
  }
  document.querySelectorAll('input[name="price_type"]').forEach(function (r) {
    r.addEventListener("change", syncPrice);
  });
  syncPrice();

  var token = "";
  var widgetId = null;
  var retry = document.getElementById("turnstile-retry");
  var slot = document.getElementById("cf-turnstile");

  function turnstileError(message) {
    var el = document.getElementById("err-turnstile");
    if (message) {
      el.hidden = false;
      el.textContent = message;
      retry.hidden = false;
      document.getElementById("turnstile-group").setAttribute("aria-describedby", "err-turnstile");
    } else {
      el.hidden = true;
      el.textContent = "";
      retry.hidden = true;
      document.getElementById("turnstile-group").removeAttribute("aria-describedby");
    }
  }

  window.grhTurnstileLoad = function () {
    if (!window.turnstile || widgetId !== null) return;
    var narrow = window.matchMedia("(max-width: 380px)").matches;
    widgetId = window.turnstile.render("#cf-turnstile", {
      sitekey: C.TURNSTILE_SITEKEY,
      size: narrow ? "compact" : "normal",
      theme: "light",
      callback: function (value) {
        token = value || "";
        turnstileError("");
      },
      "expired-callback": function () {
        token = "";
        turnstileError("The spam check expired. Try it again.");
      },
      "error-callback": function () {
        token = "";
        turnstileError("The spam check didn't finish. Try it again.");
      }
    });
  };

  retry.addEventListener("click", function () {
    token = "";
    if (widgetId !== null && window.turnstile) window.turnstile.reset(widgetId);
  });

  var script = document.createElement("script");
  script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=grhTurnstileLoad";
  script.async = true;
  script.defer = true;
  document.head.appendChild(script);

  function clearField(input, errId) {
    var el = document.getElementById(errId);
    input.removeAttribute("aria-invalid");
    el.hidden = true;
    el.textContent = "";
    var field = input.closest(".field");
    if (field) field.classList.remove("invalid");
    var hint = input.getAttribute("data-hint");
    if (hint) input.setAttribute("aria-describedby", hint);
    else input.removeAttribute("aria-describedby");
  }

  function markField(input, errId, message) {
    var el = document.getElementById(errId);
    input.setAttribute("aria-invalid", "true");
    el.hidden = false;
    el.textContent = message;
    var field = input.closest(".field");
    if (field) field.classList.add("invalid");
    var hint = input.getAttribute("data-hint");
    input.setAttribute("aria-describedby", hint ? hint + " " + errId : errId);
  }

  function httpUrl(value) {
    try {
      var u = new URL(value);
      return u.protocol === "http:" || u.protocol === "https:";
    } catch (e) {
      return false;
    }
  }

  function emailOk(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  var summary = document.getElementById("form-summary");

  function showSummary(title, text) {
    document.getElementById("form-summary-title").textContent = title;
    document.getElementById("form-summary-text").textContent = text;
    summary.hidden = false;
    summary.scrollIntoView({ block: "nearest", behavior: "auto" });
    return summary;
  }

  function hideSummary() {
    summary.hidden = true;
    document.getElementById("form-summary-title").textContent = "";
    document.getElementById("form-summary-text").textContent = "";
  }

  var fields = {
    event: document.getElementById("event-name"),
    venue: venue,
    venueOther: otherInput,
    date: document.getElementById("date"),
    time: document.getElementById("time"),
    source: document.getElementById("source"),
    genre: document.getElementById("genre"),
    name: document.getElementById("submitter-name"),
    email: document.getElementById("submitter-email")
  };

  function validate() {
    var errors = [];
    function bad(input, errId, message) {
      markField(input, errId, message);
      errors.push(errId);
    }
    function ok(input, errId) { clearField(input, errId); }

    if (!fields.event.value.trim()) bad(fields.event, "err-event", "Enter the name of the show.");
    else ok(fields.event, "err-event");

    if (!fields.venue.value) bad(fields.venue, "err-venue", "Choose a venue, or Other / new venue.");
    else ok(fields.venue, "err-venue");

    if (fields.venue.value === "__other__") {
      if (!fields.venueOther.value.trim()) bad(fields.venueOther, "err-venue-other", "Enter the venue name.");
      else ok(fields.venueOther, "err-venue-other");
    } else ok(fields.venueOther, "err-venue-other");

    if (!fields.date.value) bad(fields.date, "err-date", "Enter the date of the show.");
    else if (fields.date.min && fields.date.value < fields.date.min) bad(fields.date, "err-date", "That date has already passed. Enter an upcoming date.");
    else if (fields.date.max && fields.date.value > fields.date.max) bad(fields.date, "err-date", "That date is more than two years away. Enter a nearer date.");
    else ok(fields.date, "err-date");

    if (!fields.time.value) bad(fields.time, "err-time", "Enter the start time. Times are Eastern (America/Detroit).");
    else ok(fields.time, "err-time");

    var source = fields.source.value.trim();
    var sourceEmpty = !source;
    var sourceBad = false;
    if (!source) {
      bad(fields.source, "err-link", "Add a link to the venue or promoter page that lists this show. We verify every submission against a live source.");
      sourceBad = true;
    } else if (!httpUrl(source)) {
      bad(fields.source, "err-link", "Enter a full link that starts with http:// or https://.");
      sourceBad = true;
    } else ok(fields.source, "err-link");

    if (!fields.genre.value && !fromFacebook) bad(fields.genre, "err-genre", "Choose a genre.");
    else ok(fields.genre, "err-genre");

    if (!fields.name.value.trim() && !fromFacebook) bad(fields.name, "err-name", "Enter your name.");
    else ok(fields.name, "err-name");

    var emailBad = !emailOk(fields.email.value.trim());
    if (emailBad) bad(fields.email, "err-email", "Enter a valid email (for example name@example.com) so we can ask a follow-up if needed.");
    else ok(fields.email, "err-email");

    if (!token) {
      turnstileError("The spam check didn't finish. Try it again.");
      errors.push("err-turnstile");
    } else turnstileError("");

    if (!errors.length) {
      hideSummary();
      return true;
    }
    var text = "Your other answers are still here.";
    if (errors.length === 2 && sourceEmpty && emailBad) {
      text = "We need a primary-source link and a valid email. Your other answers are still here.";
    } else if (sourceBad && emailBad && errors.length === 2) {
      text = "We need a primary-source link and a valid email. Your other answers are still here.";
    }
    showSummary("Fix " + errors.length + (errors.length === 1 ? " item" : " items") + " before submitting", text);
    var firstBad = form.querySelector("[aria-invalid=\"true\"]");
    if (firstBad) firstBad.focus();
    else summary.focus();
    return false;
  }

  function esc(v) {
    return String(v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  var STATUS_API = String(C.SUBMIT_API_URL).replace(/\/submit-event$/, "/submit-status");

  function receiptHtml(id, state) {
    var sid = id ? '<p>Submission ID <span class="sid">' + esc(id) + "</span></p>" : "";
    if (state === "ready") {
      return '<div class="receipt ready"><h3>\u2713 Ready for review</h3>' + sid
        + "<p>Thanks \u2014 a person checks every submission before it goes live. If we can verify it, it appears after our next update.</p></div>";
    }
    if (state === "look") {
      return '<div class="receipt look"><h3>Thanks \u2014 needs a quick look</h3>' + sid
        + "<p>We'll review it by hand. If you have the venue or organizer's own event page, send that link to <a href=\"mailto:grhappenings@gmail.com\">grhappenings@gmail.com</a> and we'll check it faster.</p></div>";
    }
    return '<div class="receipt running"><h3>Got it \u2014 automated check running</h3>' + sid
      + "<p>Saved for review. Nothing is posted yet.</p></div>";
  }

  function showSuccess(id) {
    var status = document.getElementById("submit-status");
    if (intro) intro.hidden = true;
    var fbLine = document.getElementById("from-facebook");
    form.hidden = true;
    status.hidden = false;
    status.innerHTML = '<div id="receipt-card">' + receiptHtml(id, "running") + "</div>"
      + "<p>Nothing auto-publishes. If we can verify the event on a live primary source, it will appear on Grand Rapids Happenings after our next update. We may email you if we have a question.</p>"
      + '<p class="form-actions"><a class="btn" href="index.html">Back to concerts</a> <a class="btn ghost" href="submit.html">Submit another</a></p>';
    // The form (and the focused Submit button) is now hidden, so move focus to the message instead of losing it to <body>.
    status.setAttribute("tabindex", "-1");
    status.focus();
    if (fbLine && !fbLine.hidden) fbLine.hidden = false;
    if (id && /^GRH-[0-9A-F]{8}$/.test(id)) pollStatus(id, 0);
  }

  function pollStatus(id, tries) {
    if (tries >= 8) return;
    setTimeout(function () {
      fetch(STATUS_API + "?id=" + encodeURIComponent(id), { method: "GET", cache: "no-store" })
        .then(function (res) { return res.ok ? res.json() : null; })
        .then(function (data) {
          var card = document.getElementById("receipt-card");
          if (data && (data.status === "ready" || data.status === "look")) {
            if (card) card.innerHTML = receiptHtml(id, data.status);
            return;
          }
          pollStatus(id, tries + 1);
        })
        .catch(function () { pollStatus(id, tries + 1); });
    }, tries === 0 ? 1200 : 2000);
  }

  var button = form.querySelector('button[type="submit"]');
  // aria-disabled (not disabled) so keyboard focus stays on the button while the request runs.
  function setBusy(on) {
    if (on) button.setAttribute("aria-disabled", "true"); else button.removeAttribute("aria-disabled");
    button.textContent = on ? "Sending\u2026" : "Submit event";
  }
  function resetSpamCheck() {
    token = "";
    if (window.turnstile && widgetId !== null) window.turnstile.reset(widgetId);
  }
  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    if (button.getAttribute("aria-disabled") === "true") return;
    if (!validate()) return;
    setBusy(true);
    var priceType = document.querySelector('input[name="price_type"]:checked').value;
    var body = {
      event: fields.event.value.trim(),
      venue: fields.venue.value,
      venueOther: fields.venue.value === "__other__" ? fields.venueOther.value.trim() : "",
      date: fields.date.value,
      time: fields.time.value,
      source: fields.source.value.trim(),
      genre: fields.genre.value,
      priceType: priceType,
      price: priceType === "paid" ? priceInput.value.trim() : "",
      name: fields.name.value.trim(),
      email: fields.email.value.trim(),
      turnstileToken: token,
      source_channel: fromFacebook ? "facebook" : "web",
      company_website: (document.getElementById("company-website") || {}).value || ""
    };
    fetch(C.SUBMIT_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        return { ok: res.ok, status: res.status, data: data };
      });
    }).then(function (result) {
      if (result.ok && result.data && result.data.ok) {
        showSuccess(result.data.id || "");
        return;
      }
      var message = (result.data && result.data.error) || "We couldn't save this submission. Nothing was posted. Please try again in a moment.";
      if (result.status === 400 && /spam check/i.test(message)) turnstileError(message);
      if (message.indexOf("Nothing was posted") === -1) message += " Nothing was posted. Your answers are still here.";
      setBusy(false);
      resetSpamCheck();
      showSummary("Not saved", message).focus();
    }).catch(function () {
      setBusy(false);
      resetSpamCheck();
      showSummary("Not saved", "We couldn't save this submission. Nothing was posted. Please try again in a moment.").focus();
    });
  });
})();
