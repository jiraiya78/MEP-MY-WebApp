(function () {
  'use strict';

  var CTA_LABELS = {
    utility: 'Open utility →',
    design: 'Open design tool →',
    reference: 'Open reference →',
  };

  var CARD_CLASSES = {
    utility: 'utility-card',
    design: 'utility-card utility-card--design',
    reference: 'utility-card utility-card--reference',
  };

  function renderCard(entry, variant) {
    var card = document.createElement('a');
    card.className = CARD_CLASSES[variant] || CARD_CLASSES.utility;
    card.href = entry.path;
    card.innerHTML =
      '<span class="utility-card__icon">' + entry.icon + '</span>' +
      '<span class="utility-card__name">' + entry.name + '</span>' +
      '<span class="utility-card__desc">' + entry.description + '</span>' +
      '<span class="utility-card__cta">' + (CTA_LABELS[variant] || CTA_LABELS.utility) + '</span>';
    return card;
  }

  function renderGrid(gridId, items, variant) {
    var grid = document.getElementById(gridId);
    if (!grid) return;
    items.forEach(function (entry) {
      grid.appendChild(renderCard(entry, variant));
    });
  }

  renderGrid('utility-grid', UTILITIES, 'utility');
  renderGrid('design-grid', DESIGN, 'design');
  renderGrid('reference-grid', REFERENCES, 'reference');
})();
