(function () {
  'use strict';

  document.documentElement.classList.add('page-transition-enter');

  const themeToggle = document.querySelector('.theme-toggle');
  function getSavedTheme() {
    try {
      return localStorage.getItem('findit-theme') === 'dark' ? 'dark' : 'light';
    } catch (error) {
      console.error('Unable to read the saved FindIt theme preference.', error);
      return 'light';
    }
  }

  let theme = getSavedTheme();
  document.documentElement.dataset.theme = theme;
  function updateThemeToggle() {
    if (!themeToggle) return;
    const isDark = document.documentElement.dataset.theme === 'dark';
    const label = isDark ? 'Light' : 'Dark';
    themeToggle.querySelector('.theme-icon').textContent = isDark ? '☀' : '☾';
    themeToggle.querySelector('.theme-label').textContent = label;
    themeToggle.setAttribute('aria-label', 'Switch to ' + label.toLowerCase() + ' theme');
    themeToggle.title = 'Switch to ' + label.toLowerCase() + ' theme';
    themeToggle.setAttribute('aria-pressed', String(isDark));
  }

  updateThemeToggle();
  window.addEventListener('storage', function (event) {
    if (event.key !== 'findit-theme' && event.key !== null) return;
    theme = event.newValue === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    updateThemeToggle();
  });
  window.addEventListener('pageshow', function () {
    theme = getSavedTheme();
    document.documentElement.dataset.theme = theme;
    updateThemeToggle();
  });
  window.addEventListener('pageshow', function (event) {
    if (!event.persisted) return;
    document.documentElement.classList.remove('page-leaving', 'page-transition-enter');
  });

  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = theme;
      updateThemeToggle();
      try {
        localStorage.setItem('findit-theme', theme);
      } catch (error) {
        console.error('Unable to save the FindIt theme preference.', error);
      }
    });
  }

  function navigateWithTransition(destination) {
    if (document.documentElement.classList.contains('page-leaving')) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      window.location.assign(destination);
      return;
    }

    document.documentElement.classList.remove('page-transition-enter');
    void document.body.offsetWidth;
    document.documentElement.classList.add('page-leaving');
    window.setTimeout(function () {
      window.location.assign(destination);
    }, 90);
  }

  const navToggle = document.querySelector('.nav-toggle');
  const navLinks = document.querySelector('.nav-links');
  if (navToggle && navLinks) {
    navToggle.addEventListener('click', function () {
      const isOpen = navLinks.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(isOpen));
      navToggle.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
    });
    document.addEventListener('click', function (event) {
      if (!navLinks.contains(event.target) && !navToggle.contains(event.target)) {
        navLinks.classList.remove('is-open');
        navToggle.setAttribute('aria-expanded', 'false');
        navToggle.setAttribute('aria-label', 'Open navigation menu');
      }
    });
  }

  const revealSelector = '.section-heading, .stats-intro, .stat, .item-card, .step-card, .features-copy, .feature-list article, .cta-inner, .page-hero-inner, .filter-panel, .form-aside, .form-card, .detail-layout, .auth-decoration, .auth-card, .report-banner-inner';
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) {
          entry.target.classList.remove('is-revealed');
          return;
        }
        entry.target.classList.add('is-revealed');
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });

    function observeRevealElements(root) {
      const elements = [];
      if (root.nodeType === 1 && root.matches(revealSelector)) elements.push(root);
      if (root.querySelectorAll) elements.push.apply(elements, root.querySelectorAll(revealSelector));

      elements.forEach(function (element) {
        if (element.classList.contains('scroll-reveal')) return;
        element.classList.add('scroll-reveal');

        const siblings = Array.from(element.parentElement.children).filter(function (sibling) {
          return sibling.matches(revealSelector);
        });
        const order = siblings.indexOf(element);
        element.style.setProperty('--reveal-delay', Math.min(order, 2) * 35 + 'ms');
        revealObserver.observe(element);
      });
    }

    function revealVisibleElements() {
      const viewportWidth = document.documentElement.clientWidth;
      const viewportHeight = window.innerHeight - 35;
      document.querySelectorAll('.scroll-reveal:not(.is-revealed)').forEach(function (element) {
        const bounds = element.getBoundingClientRect();
        if (bounds.bottom > 0 && bounds.top < viewportHeight &&
            bounds.right > 0 && bounds.left < viewportWidth) {
          element.classList.add('is-revealed');
        }
      });
    }

    document.documentElement.classList.add('has-scroll-reveal');
    observeRevealElements(document.body);

    window.addEventListener('pageshow', function (event) {
      if (event.persisted) {
        document.querySelectorAll('.scroll-reveal').forEach(function (element) {
          element.classList.remove('is-revealed');
          revealObserver.unobserve(element);
          revealObserver.observe(element);
        });
      }
      window.requestAnimationFrame(revealVisibleElements);
    });

    const revealMutationObserver = new MutationObserver(function (mutations) {
      mutations.forEach(function (mutation) {
        mutation.addedNodes.forEach(observeRevealElements);
      });
      window.requestAnimationFrame(revealVisibleElements);
    });
    revealMutationObserver.observe(document.body, { childList: true, subtree: true });
  }

  document.addEventListener('click', function (event) {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
        link.hasAttribute('download') ||
        (link.target && link.target.toLowerCase() !== '_self')) return;

    let destination;
    try {
      destination = new URL(link.href, window.location.href);
    } catch (error) {
      console.error('Unable to prepare the FindIt page transition.', error);
      return;
    }

    if (destination.protocol !== window.location.protocol ||
        (destination.protocol !== 'file:' && destination.origin !== window.location.origin) ||
        (destination.pathname === window.location.pathname && destination.search === window.location.search) ||
        document.documentElement.classList.contains('page-leaving')) return;

    event.preventDefault();
    navigateWithTransition(destination.href);
  });

  function escapeHTML(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (character) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character];
    });
  }

  function getReports() {
    try {
      const reports = JSON.parse(localStorage.getItem('findit-reports') || '[]');
      return Array.isArray(reports) ? reports : [];
    } catch (error) {
      console.error('Unable to read FindIt demo reports from local storage.', error);
      return [];
    }
  }

  function getAllItems() {
    return (window.FindItData || []).concat(getReports());
  }

  function isUserReport(item) {
    return typeof item.id === 'string' && item.id.indexOf('report-') === 0;
  }

  function hasPhoto(item) {
    const legacyFallbacks = ['images/backpack-photo.jpg', 'images/campus-bag.svg'];
    return Boolean(item.image) && !(isUserReport(item) && legacyFallbacks.includes(item.image));
  }

  function itemIcon(item) {
    const name = String(item.name || '').toLowerCase();
    if (/headphone|earbud/.test(name)) return '🎧';
    if (/key/.test(name)) return '🔑';
    if (/bottle/.test(name)) return '🧴';
    if (/notebook|book/.test(name)) return '📓';
    if (/laptop|computer/.test(name)) return '💻';
    if (/bag|backpack|tote/.test(name)) return '🎒';

    return {
      'Accessories': '✨',
      'Electronics': '🔌',
      'Books & stationery': '📓',
      'Clothing': '👕',
      'Bags': '🎒',
      'Keys': '🔑'
    }[item.category] || '📦';
  }

  function itemVisual(item, eager) {
    if (!hasPhoto(item)) {
      return '<div class="item-photo-placeholder" role="img" aria-label="No photo provided for ' + escapeHTML(item.name) + '">' +
        '<span aria-hidden="true">' + itemIcon(item) + '</span></div>';
    }
    return '<img src="' + escapeHTML(item.image) + '" alt="' + escapeHTML(item.name) + '"' +
      (eager ? '' : ' loading="lazy"') + '>';
  }

  function formatDate(dateString) {
    if (!dateString) return 'Date not provided';
    const date = new Date(dateString + 'T12:00:00');
    if (Number.isNaN(date.getTime())) return escapeHTML(dateString);
    return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(date);
  }

  function itemCard(item) {
    const statusClass = item.status === 'Found' ? 'status-found' : 'status-lost';
    const detailsUrl = 'item-details.html?id=' + encodeURIComponent(item.id);
    const removeButton = isUserReport(item)
      ? '<button class="remove-report-button" type="button" data-remove-report="' + escapeHTML(item.id) + '" aria-label="Remove your report for ' + escapeHTML(item.name) + '">Remove</button>'
      : '';
    return '<article class="item-card">' +
      '<a class="item-image-wrap" href="' + detailsUrl + '" aria-label="View ' + escapeHTML(item.name) + '">' +
      itemVisual(item, false) +
      '<span class="status-pill ' + statusClass + '">' + escapeHTML(item.status) + '</span></a>' +
      '<div class="item-card-content"><div class="item-card-top"><h3>' + escapeHTML(item.name) + '</h3><span class="category-tag">' + escapeHTML(item.category) + '</span></div>' +
      '<div class="item-meta"><span><span aria-hidden="true">⌖</span>' + escapeHTML(item.location) + '</span></div>' +
      '<div class="item-card-footer"><span class="item-date">' + formatDate(item.date) + '</span><div class="card-actions"><a class="card-link" href="' + detailsUrl + '">View details <span>→</span></a>' + removeButton + '</div></div></div></article>';
  }

  document.addEventListener('click', function (event) {
    const button = event.target.closest('[data-remove-report]');
    if (!button) return;

    const reportId = button.dataset.removeReport;
    if (!reportId || reportId.indexOf('report-') !== 0) return;

    let reports;
    try {
      reports = JSON.parse(localStorage.getItem('findit-reports') || '[]');
      if (!Array.isArray(reports)) throw new Error('Stored report data is not a list.');
    } catch (error) {
      console.error('Unable to read FindIt reports before removal.', error);
      window.alert('Reports could not be loaded from this browser. Please try again.');
      return;
    }

    const report = reports.find(function (item) { return item.id === reportId; });
    if (!report) return;
    if (!window.confirm('Remove "' + report.name + '" from your reports? This cannot be undone.')) return;

    try {
      localStorage.setItem('findit-reports', JSON.stringify(reports.filter(function (item) {
        return item.id !== reportId;
      })));
    } catch (error) {
      console.error('Unable to remove the FindIt demo report.', error);
      window.alert('This report could not be removed from browser storage. Please try again.');
      return;
    }

    if (window.location.pathname.endsWith('item-details.html')) {
      navigateWithTransition('browse.html');
      return;
    }
    window.dispatchEvent(new Event('findit:reports-updated'));
  });

  const homeItems = document.getElementById('home-items');
  if (homeItems) {
    function renderHomeItems() {
      const recent = getAllItems().slice().sort(function (a, b) { return b.date.localeCompare(a.date); }).slice(0, 3);
      homeItems.innerHTML = recent.map(itemCard).join('');
    }
    renderHomeItems();
    window.addEventListener('findit:reports-updated', renderHomeItems);
  }

  window.FindIt = {
    escapeHTML: escapeHTML,
    formatDate: formatDate,
    getAllItems: getAllItems,
    isUserReport: isUserReport,
    itemVisual: itemVisual,
    itemCard: itemCard,
    navigateWithTransition: navigateWithTransition
  };
}());
