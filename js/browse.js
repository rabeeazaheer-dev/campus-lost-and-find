(function () {
  'use strict';

  const search = document.getElementById('item-search');
  const category = document.getElementById('category-filter');
  const status = document.getElementById('status-filter');
  const grid = document.getElementById('browse-items');
  if (search && category && status && grid) {
    const count = document.getElementById('results-count');
    const empty = document.getElementById('empty-state');
    const resetButtons = [document.getElementById('clear-filters'), document.getElementById('empty-reset')];

    function render() {
      const term = search.value.trim().toLowerCase();
      const filtered = window.FindIt.getAllItems().filter(function (item) {
        const searchable = [item.name, item.category, item.location, item.description].join(' ').toLowerCase();
        return (!term || searchable.includes(term)) &&
          (!category.value || item.category === category.value) &&
          (!status.value || item.status === status.value);
      }).sort(function (a, b) { return b.date.localeCompare(a.date); });
      grid.innerHTML = filtered.map(window.FindIt.itemCard).join('');
      count.textContent = filtered.length + (filtered.length === 1 ? ' item found' : ' items found');
      empty.hidden = filtered.length > 0;
      grid.hidden = filtered.length === 0;
    }

    [search, category, status].forEach(function (control) {
      control.addEventListener(control === search ? 'input' : 'change', render);
    });
    window.addEventListener('findit:reports-updated', render);
    resetButtons.forEach(function (button) {
      if (button) button.addEventListener('click', function () {
        search.value = '';
        category.value = '';
        status.value = '';
        render();
        search.focus();
      });
    });
    render();
  }

  const detail = document.getElementById('item-detail');
  if (detail) {
    const id = new URLSearchParams(window.location.search).get('id');
    const item = window.FindIt.getAllItems().find(function (entry) { return entry.id === id; });
    if (!item) {
      document.title = 'Item Not Found — FindIt';
      detail.innerHTML = '<div class="empty-state"><span>⌕</span><h2>We couldn’t find that item</h2><p>It may have been removed or the link may be incorrect.</p><a class="button button-primary" href="browse.html">Browse all items</a></div>';
      return;
    }
    document.title = window.FindIt.escapeHTML(item.name) + ' — FindIt';
    const statusClass = item.status === 'Found' ? 'status-found' : 'status-lost';
    detail.innerHTML = '<div class="detail-image">' + window.FindIt.itemVisual(item, true) + '<span class="status-pill ' + statusClass + '">' + window.FindIt.escapeHTML(item.status) + '</span></div>' +
      '<div class="detail-copy"><span class="eyebrow">CAMPUS ITEM REPORT</span><h1>' + window.FindIt.escapeHTML(item.name) + '</h1><span class="detail-category">' + window.FindIt.escapeHTML(item.category) + '</span>' +
      '<div class="detail-meta"><div><span>LOCATION</span><strong>' + window.FindIt.escapeHTML(item.location) + '</strong></div><div><span>DATE REPORTED</span><strong>' + window.FindIt.formatDate(item.date) + '</strong></div></div>' +
      '<h2>About this item</h2><p>' + window.FindIt.escapeHTML(item.description) + '</p>' +
      '<div class="claim-box"><p>' + (item.status === 'Found' ? 'Think this might be yours? Send a claim request to start a safe pickup.' : 'Recognize this item? Reach out to help its owner find it.') + '</p><button class="button button-primary claim-button" type="button">' + (item.status === 'Found' ? 'Claim this item' : 'I have information') + ' <span>→</span></button>' +
      (window.FindIt.isUserReport(item) ? '<button class="button remove-report-detail" type="button" data-remove-report="' + window.FindIt.escapeHTML(item.id) + '">Remove my report</button>' : '') +
      '<p class="detail-notice" role="status" aria-live="polite" hidden></p></div></div>';

    const claimButton = detail.querySelector('.claim-button');
    const notice = detail.querySelector('.detail-notice');
    claimButton.addEventListener('click', function () {
      let user = null;
      try {
        user = JSON.parse(localStorage.getItem('findit-demo-user') || 'null');
      } catch (error) {
        console.error('Unable to read FindIt demo account state.', error);
      }
      if (!user || !user.email) {
        window.FindIt.navigateWithTransition('login.html?returnTo=' + encodeURIComponent(window.location.pathname.split('/').pop() + window.location.search));
        return;
      }
      notice.hidden = false;
      notice.textContent = 'Thanks, ' + (user.name || 'there') + '! Your demo claim request is ready. In the full version, the reporter would be notified.';
      claimButton.textContent = 'Request noted';
      claimButton.disabled = true;
    });
  }
}());
