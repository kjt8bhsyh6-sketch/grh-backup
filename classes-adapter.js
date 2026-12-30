// Adapter: map the verified Classes directory into the shared list shape.
// Studios have no event date; sort is set to today only so the shared upcoming filter keeps them.
// The renderer then clears date fields so no date is shown.
(function () {
  var today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Detroit' });
  var groups = (typeof CLASSES_GROUPS !== 'undefined' && CLASSES_GROUPS) || [];
  var labelOf = {};
  groups.forEach(function (g) { labelOf[g.id] = g.fullLabel || g.label; });
  var src = (typeof CLASSES_STUDIOS !== 'undefined' && Array.isArray(CLASSES_STUDIOS)) ? CLASSES_STUDIOS : [];
  window.SEASONAL = src.map(function (x) {
    return {
      id: x.id,
      type: labelOf[x.group] || x.group,
      name: x.name,
      location: x.area,
      when: '',
      sort: today,
      end: '',
      link: x.url,
      added: '',
      group: x.group,
      groupLabel: labelOf[x.group] || x.group,
      area: x.area,
      offerings: x.offerings,
      verifiedAt: x.verifiedAt
    };
  });
})();
