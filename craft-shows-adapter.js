// Adapter: map verified CRAFT_SHOWS into the shared seasonal-shaped list the renderer reads.
(function () {
  var src = (typeof CRAFT_SHOWS !== 'undefined' && Array.isArray(CRAFT_SHOWS)) ? CRAFT_SHOWS : [];
  window.SEASONAL = src.map(function (x) {
    var when = [x.dates, x.hours].filter(Boolean).join(' · ');
    return {
      id: x.id,
      type: x.type,
      name: x.name,
      location: x.venue,
      when: when,
      sort: x.date,
      end: x.end && x.end > x.date ? x.end : '',
      link: x.link,
      added: x.added,
      summary: x.summary,
      dates: x.dates,
      hours: x.hours,
      admission: x.admission,
      price: x.price,
      area: x.area,
      town: x.town
    };
  });
})();
