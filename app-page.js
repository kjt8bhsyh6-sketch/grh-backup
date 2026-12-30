/* /app only: masthead date, and the nav Sign in button drives the profile sheet
   from profiles.js (the injected pill stays visually hidden). */
(function () {
  var dateEl = document.getElementById("app-mast-date");
  if (dateEl) {
    try {
      dateEl.textContent = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Detroit",
        weekday: "short",
        month: "short",
        day: "numeric"
      }).format(new Date());
    } catch (e) {}
  }

  var navStrip = document.querySelector(".app-nav");
  var navWrap = navStrip && navStrip.parentElement;
  if (navStrip && navWrap && navWrap.classList.contains("section-nav-wrap")) {
    var fade = 56;
    var syncFade = function () {
      var max = navStrip.scrollWidth - navStrip.clientWidth;
      navWrap.classList.toggle("is-no-scroll", max <= 1);
      navWrap.classList.toggle("is-scroll-end", max > 1 && navStrip.scrollLeft >= max - 1);
    };
    var revealActive = function () {
      if (!window.matchMedia("(max-width: 699px)").matches) return;
      var active = navStrip.querySelector('[aria-current="page"]');
      if (!active) return;
      var max = Math.max(0, navStrip.scrollWidth - navStrip.clientWidth);
      var left = active.offsetLeft;
      var right = left + active.offsetWidth;
      var viewLeft = navStrip.scrollLeft;
      var clearRight = viewLeft + navStrip.clientWidth - fade;
      var fullyClear = left >= viewLeft - 1 && right <= clearRight + 1;
      var fullyVisibleAtEnd = max > 1 && viewLeft >= max - 1 && left >= viewLeft - 1 && right <= viewLeft + navStrip.clientWidth + 1;
      if (fullyClear || fullyVisibleAtEnd) {
        syncFade();
        return;
      }
      var target = left - (navStrip.clientWidth - active.offsetWidth) / 2;
      var minForClear = right - (navStrip.clientWidth - fade);
      if (target < minForClear) target = minForClear;
      if (target > left) target = left;
      navStrip.scrollLeft = Math.max(0, Math.min(max, target));
      syncFade();
    };
    navStrip.addEventListener("scroll", syncFade, { passive: true });
    window.addEventListener("resize", function () {
      revealActive();
      syncFade();
    });
    revealActive();
    syncFade();
  }

  var nav = document.getElementById("nav-account");
  if (!nav) return;

  function sync() {
    var pill = document.querySelector("header > .mp-pill");
    if (!pill) return;
    var signed = pill.classList.contains("mp-av");
    var txt = signed ? "Profile" : "Sign in";
    var lbl = pill.getAttribute("aria-label") || "Sign in or create a profile";
    if (nav.textContent !== txt) nav.textContent = txt;
    if (nav.getAttribute("aria-label") !== lbl) nav.setAttribute("aria-label", lbl);
  }

  nav.addEventListener("click", function () {
    var pill = document.querySelector("header > .mp-pill");
    if (pill) pill.click();
  });

  var hdr = document.querySelector("header");
  if (hdr && typeof MutationObserver !== "undefined") {
    new MutationObserver(sync).observe(hdr, { childList: true, subtree: true, attributes: true, characterData: true });
  }
  sync();
})();
