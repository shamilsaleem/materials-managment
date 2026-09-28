(function () {
  'use strict';

  /* Theme toggle -------------------------------------------------------- */
  var themeToggle = document.getElementById('themeToggle');
  if (themeToggle) {
    var syncThemeControl = function () {
      var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      themeToggle.setAttribute('aria-pressed', isDark ? 'true' : 'false');
      themeToggle.setAttribute('aria-label', isDark ? 'Use light mode' : 'Use dark mode');
    };
    syncThemeControl();
    themeToggle.addEventListener('click', function () {
      var root = document.documentElement;
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) { }
      syncThemeControl();
    });
  }

  /* Mobile nav ------------------------------------------------------------ */
  var navToggle = document.getElementById('navToggle');
  var navLinks = document.getElementById('navLinks');
  if (navToggle && navLinks) {
    navToggle.addEventListener('click', function () {
      var isOpen = navLinks.classList.toggle('is-open');
      navToggle.classList.toggle('is-active', isOpen);
      navToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
  }

  /* Generic show/hide toggle for [data-toggle="targetId"] ---------------- */
  document.querySelectorAll('[data-toggle]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var targetId = btn.getAttribute('data-toggle');
      var target = document.getElementById(targetId);
      if (target) target.classList.toggle('is-open');
    });
  });

  /* Button ripple (material press feedback) ------------------------------ 
  document.querySelectorAll('.btn').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      var rect = btn.getBoundingClientRect();
      var ripple = document.createElement('span');
      var size = Math.max(rect.width, rect.height);
      ripple.className = 'ripple';
      ripple.style.width = ripple.style.height = size + 'px';
      ripple.style.left = (e.clientX - rect.left - size / 2) + 'px';
      ripple.style.top = (e.clientY - rect.top - size / 2) + 'px';
      btn.appendChild(ripple);
      window.setTimeout(function () { ripple.remove(); }, 500);
    });
  }); */

  /* Chapter page: material type toggles file vs. text fields -------------- */
  var materialType = document.getElementById('materialType');
  if (materialType) {
    var fileGroup = document.getElementById('materialFileGroup');
    var textGroup = document.getElementById('materialTextGroup');
    var fileInput = document.getElementById('materialFile');
    var textInput = document.getElementById('materialText');

    var syncMaterialFields = function () {
      var isText = materialType.value === 'text';
      if (fileGroup) fileGroup.style.display = isText ? 'none' : '';
      if (textGroup) textGroup.style.display = isText ? '' : 'none';
      if (fileInput) fileInput.required = !isText;
      if (textInput) textInput.required = isText;
    };

    materialType.addEventListener('change', syncMaterialFields);
    syncMaterialFields();
  }

  /* Revision page: filter tabs -------------------------------------------- */
  var filterTabs = document.querySelectorAll('.filter-tab');
  if (filterTabs.length) {
    var items = document.querySelectorAll('.revision-item');
    filterTabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        filterTabs.forEach(function (t) { t.classList.remove('active'); });
        tab.classList.add('active');
        var filter = tab.getAttribute('data-filter');
        items.forEach(function (row) {
          var show = filter === 'all' || row.getAttribute('data-status') === filter;
          row.style.display = show ? '' : 'none';
        });
      });
    });
  }

  /* Home page: calendar prev/next navigation ------------------------------ */
  var calendar = document.getElementById('calendar');
  if (calendar) {
    var year = parseInt(calendar.getAttribute('data-year'), 10);
    var month = parseInt(calendar.getAttribute('data-month'), 10); // 0-indexed
    var goToMonth = function (y, m) {
      if (m < 0) { m = 11; y -= 1; }
      if (m > 11) { m = 0; y += 1; }
      window.location.href = '/?year=' + y + '&month=' + m;
    };
    var prevBtn = document.getElementById('calendarPrev');
    var nextBtn = document.getElementById('calendarNext');
    if (prevBtn) prevBtn.addEventListener('click', function () { goToMonth(year, month - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { goToMonth(year, month + 1); });
  }
})();

document.getElementById('goToDate').addEventListener('submit', function (e) {
  e.preventDefault();

  const date = document.getElementById('dateInput').value;

  if (date) {
    window.location.href = `/newspaper/${date}`;
  }
});
