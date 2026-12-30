// Hosts whose listing links are dropped at output time (the host itself and every subdomain).
// Keep this list identical to NO_LINK_HOSTS in worker/src/blocked-hosts.js.
(function (root) {
  var NO_LINK_HOSTS = Object.freeze([
    'ticketmaster.com',
    'livenation.com',
    'ticketweb.com',
    'ludus.com',
    'universe.com',
    'etix.com',
    'crowdwork.com',
    'gofevo.com',
    'fevo.com',
    'mlvb.com'
  ]);
  function hostnameOf(url) {
    try {
      var parsed = new URL(String(url || ''));
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
      return String(parsed.hostname || '').trim().toLowerCase().replace(/\.+$/g, '');
    } catch (e) {
      return '';
    }
  }
  function urlIsNoLink(url) {
    var h = hostnameOf(url);
    if (!h) return false;
    for (var i = 0; i < NO_LINK_HOSTS.length; i++) {
      var d = NO_LINK_HOSTS[i];
      if (h === d || h.slice(-(d.length + 1)) === '.' + d) return true;
    }
    return false;
  }
  function publicLink(url) {
    var s = String(url == null ? '' : url).trim();
    if (!/^https?:\/\//i.test(s) || urlIsNoLink(s)) return '';
    return s;
  }
  var api = { NO_LINK_HOSTS: NO_LINK_HOSTS, hostnameOf: hostnameOf, urlIsNoLink: urlIsNoLink, publicLink: publicLink };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GRH_NO_LINK = api;
})(this);
