/* ==========================================================================
   DAVI REZENDE CLÍNICA DIAGNÓSTICA — main.js
   Sem dependências. Anima somente transform/opacity. Respeita prefers-reduced-motion.
   ========================================================================== */
(function () {
  'use strict';

  var WA = 'https://wa.me/5531971800034';
  var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var mqHover = window.matchMedia('(hover: hover) and (pointer: fine)');
  var reduce = function () { return mqReduce.matches; };

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------------------------------------------------------------- 1. HEADER */
  var header = $('#header');
  var ticking = false;

  function onScroll() {
    if (header) header.classList.toggle('is-stuck', window.scrollY > 40);
    updateParallax();
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
  }, { passive: true });

  /* ------------------------------------------------------------ 2. MENU MOBILE */
  var nav = $('#nav');
  var navToggle = $('#navToggle');
  var navClose = $('#navClose');

  function openNav() {
    if (!nav || !navToggle) return;
    nav.classList.add('is-open');
    navToggle.setAttribute('aria-expanded', 'true');
    document.body.classList.add('is-locked');
    if (navClose) navClose.focus();
  }
  function closeNav(returnFocus) {
    if (!nav || !navToggle) return;
    nav.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('is-locked');
    if (returnFocus) navToggle.focus();
  }
  if (navToggle) {
    navToggle.addEventListener('click', function () {
      if (nav.classList.contains('is-open')) { closeNav(true); } else { openNav(); }
    });
  }
  if (navClose) navClose.addEventListener('click', function () { closeNav(true); });

  $$('#nav a').forEach(function (a) {
    a.addEventListener('click', function () {
      if (nav && nav.classList.contains('is-open')) closeNav(false);
    });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav && nav.classList.contains('is-open')) closeNav(true);
  });

  window.addEventListener('resize', function () {
    if (window.innerWidth > 1024 && nav && nav.classList.contains('is-open')) closeNav(false);
  });

  /* Foco preso dentro do menu aberto (mobile) */
  if (nav) {
    nav.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab' || !nav.classList.contains('is-open')) return;
      var focusables = $$('a[href], button:not([disabled])', nav).filter(function (el) {
        return el.offsetParent !== null;
      });
      if (!focusables.length) return;
      var first = focusables[0], last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  /* ------------------------------------------- 3. REVEAL AO ROLAR (stagger) */
  var reveals = $$('.reveal');

  // índice de stagger entre irmãos .reveal do mesmo pai
  var seen = new Map();
  reveals.forEach(function (el) {
    var p = el.parentNode;
    var i = seen.has(p) ? seen.get(p) + 1 : 0;
    seen.set(p, i);
    el.setAttribute('data-i', String(Math.min(i, 6)));
    el.style.setProperty('--i', String(Math.min(i, 6)));
  });

  // Depois da entrada, zera o delay de stagger para que hover/tilt respondam na hora.
  function clearStaggerDelay(el) {
    var i = parseInt(el.getAttribute('data-i') || '0', 10);
    window.setTimeout(function () { el.style.transitionDelay = '0s'; }, 70 * i + 850);
  }

  function showAll() {
    reveals.forEach(function (el) {
      el.classList.add('is-in');
      el.style.transitionDelay = '0s';
    });
  }

  if (reduce() || !('IntersectionObserver' in window)) {
    showAll();
  } else {
    var revObs = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          clearStaggerDelay(entry.target);
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
    reveals.forEach(function (el) { revObs.observe(el); });
  }

  /* --------------------------------------------- 4. CONTADORES (scroll-driven) */
  function formatNum(v, decimals) {
    if (decimals) return v.toFixed(decimals).replace('.', ',');
    return String(Math.round(v));
  }

  function runCounter(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    if (isNaN(target)) return;
    var decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
    var prefix = el.getAttribute('data-prefix') || '';
    var suffix = el.getAttribute('data-suffix') || '';
    var final = prefix + formatNum(target, decimals) + suffix;

    if (reduce()) { el.textContent = final; return; }

    var dur = 1600, start = null;
    el.textContent = prefix + formatNum(0, decimals) + suffix;

    function step(ts) {
      if (start === null) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = prefix + formatNum(target * eased, decimals) + suffix;
      if (p < 1) { window.requestAnimationFrame(step); }
      else { el.textContent = final; }
    }
    window.requestAnimationFrame(step);
  }

  var counters = $$('[data-count]');
  if (counters.length) {
    if (reduce() || !('IntersectionObserver' in window)) {
      counters.forEach(runCounter);
    } else {
      var cObs = new IntersectionObserver(function (entries, obs) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) { runCounter(entry.target); obs.unobserve(entry.target); }
        });
      }, { threshold: 0.5 });
      counters.forEach(function (el) { cObs.observe(el); });
    }
  }

  /* ---------------------------------------------------- 5. TILT 3D nos cards */
  if (mqHover.matches && !reduce()) {
    $$('.tilt').forEach(function (card) {
      var frame = null;

      card.addEventListener('pointermove', function (e) {
        if (frame) return;
        frame = window.requestAnimationFrame(function () {
          frame = null;
          var r = card.getBoundingClientRect();
          var x = (e.clientX - r.left) / r.width - 0.5;
          var y = (e.clientY - r.top) / r.height - 0.5;
          card.style.setProperty('--ry', (x * 8).toFixed(2) + 'deg');
          card.style.setProperty('--rx', (-y * 6).toFixed(2) + 'deg');
        });
      });

      card.addEventListener('pointerleave', function () {
        card.style.setProperty('--ry', '0deg');
        card.style.setProperty('--rx', '0deg');
      });
    });
  }

  /* -------------------------------------------- 6. PARALLAX de ornamentos */
  var parallaxEls = $$('[data-parallax]');
  function updateParallax() {
    if (reduce() || !parallaxEls.length) return;
    var vh = window.innerHeight;
    parallaxEls.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      var amount = parseFloat(el.getAttribute('data-parallax')) || 0;
      var progress = (r.top + r.height / 2 - vh / 2) / vh; // -1 .. 1
      el.style.transform = 'translate3d(0,' + (progress * amount).toFixed(1) + 'px,0)';
    });
  }
  updateParallax();

  /* ------------------------------------------------- 7. CARROSSEL DE QUOTES */
  var qTrack = $('#qTrack');
  var qPrev = $('#qPrev');
  var qNext = $('#qNext');

  function qStep(dir) {
    if (!qTrack) return;
    var card = qTrack.querySelector('.qcard');
    var w = card ? card.getBoundingClientRect().width + 20 : 340;
    qTrack.scrollBy({ left: dir * w, behavior: reduce() ? 'auto' : 'smooth' });
  }
  if (qPrev) qPrev.addEventListener('click', function () { qStep(-1); });
  if (qNext) qNext.addEventListener('click', function () { qStep(1); });
  if (qTrack) {
    qTrack.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); qStep(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); qStep(-1); }
    });
  }

  /* --------------------------------------- 8. FILTRO DO CATÁLOGO DE EXAMES */
  var catList = $('#catList');
  var catSearch = $('#catSearch');
  var catCount = $('#catCount');
  var catEmpty = $('#catEmpty');
  var catTabs = $$('.ctab');
  var catItems = catList ? $$('li', catList) : [];
  var activeCat = 'all';

  function norm(s) {
    var t = (s || '').toLowerCase();
    if (t.normalize) t = t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return t;
  }

  function filterCatalog() {
    if (!catList) return;
    var q = norm(catSearch ? catSearch.value.trim() : '');
    var shown = 0;
    catItems.forEach(function (li) {
      var okCat = activeCat === 'all' || li.getAttribute('data-cat') === activeCat;
      var okQ = !q || norm(li.textContent).indexOf(q) !== -1;
      var ok = okCat && okQ;
      li.hidden = !ok;
      if (ok) shown++;
    });
    if (catCount) {
      catCount.textContent = shown + (shown === 1 ? ' exame encontrado' : ' exames encontrados');
    }
    if (catEmpty) catEmpty.hidden = shown !== 0;
    if (catList) catList.hidden = shown === 0;
  }

  catTabs.forEach(function (btn) {
    btn.addEventListener('click', function () {
      catTabs.forEach(function (b) { b.classList.remove('is-on'); b.setAttribute('aria-pressed', 'false'); });
      btn.classList.add('is-on');
      btn.setAttribute('aria-pressed', 'true');
      activeCat = btn.getAttribute('data-cat');
      filterCatalog();
    });
  });
  if (catSearch) catSearch.addEventListener('input', filterCatalog);
  filterCatalog();

  /* ------------------------------------------------- 9. FILTRO DE CONVÊNIOS */
  var agrList = $('#agrList');
  var agrSearch = $('#agrSearch');
  var agrCount = $('#agrCount');
  var agrEmpty = $('#agrEmpty');
  var agrItems = agrList ? $$('li', agrList) : [];

  function filterAgr() {
    if (!agrList) return;
    var q = norm(agrSearch ? agrSearch.value.trim() : '');
    var shown = 0;
    agrItems.forEach(function (li) {
      var ok = !q || norm(li.textContent).indexOf(q) !== -1;
      li.hidden = !ok;
      if (ok) shown++;
    });
    if (agrCount) {
      agrCount.textContent = shown + (shown === 1 ? ' convênio encontrado' : ' convênios encontrados');
    }
    if (agrEmpty) agrEmpty.hidden = shown !== 0;
    agrList.hidden = shown === 0;
  }
  if (agrSearch) agrSearch.addEventListener('input', filterAgr);
  filterAgr();

  /* -------------------------------------------------- 10. FAQ (um por vez) */
  var faqItems = $$('#faqList .qa');
  faqItems.forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (!d.open) return;
      faqItems.forEach(function (o) { if (o !== d) o.open = false; });
    });
  });

  /* --------------------------------------- 11. FORMULÁRIO: validação + envio */
  var form = $('#contactForm');

  if (form) {
    var rules = {
      fNome: {
        err: 'eNome',
        test: function (v) { return v.trim().length >= 3 && v.trim().indexOf(' ') > 0; }
      },
      fEmail: {
        err: 'eEmail',
        test: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); }
      },
      fTel: {
        err: 'eTel',
        test: function (v) { return v.replace(/\D/g, '').length >= 10; }
      },
      fExame: {
        err: 'eExame',
        test: function (v) { return v !== ''; }
      },
      fMsg: {
        err: 'eMsg',
        test: function (v) { return v.trim().length >= 10; }
      }
    };

    function validateField(id) {
      var el = document.getElementById(id);
      if (!el) return true;
      var rule = rules[id];
      var ok = rule.test(el.value);
      var wrap = el.closest('.field');
      var err = document.getElementById(rule.err);
      if (wrap) wrap.classList.toggle('is-error', !ok);
      if (err) err.hidden = ok;
      el.setAttribute('aria-invalid', ok ? 'false' : 'true');
      return ok;
    }

    Object.keys(rules).forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('blur', function () { validateField(id); });
      el.addEventListener('input', function () {
        var wrap = el.closest('.field');
        if (wrap && wrap.classList.contains('is-error')) validateField(id);
      });
      el.addEventListener('change', function () {
        var wrap = el.closest('.field');
        if (wrap && wrap.classList.contains('is-error')) validateField(id);
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var firstBad = null;
      Object.keys(rules).forEach(function (id) {
        var ok = validateField(id);
        if (!ok && !firstBad) firstBad = document.getElementById(id);
      });

      if (firstBad) {
        firstBad.focus();
        firstBad.scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth', block: 'center' });
        return;
      }

      var nome = $('#fNome').value.trim();
      var email = $('#fEmail').value.trim();
      var tel = $('#fTel').value.trim();
      var exame = $('#fExame').value;
      var msg = $('#fMsg').value.trim();

      var texto =
        'Olá! Vim pelo site da Davi Rezende Clínica Diagnóstica.\n\n' +
        'Nome: ' + nome + '\n' +
        'E-mail: ' + email + '\n' +
        'Telefone/WhatsApp: ' + tel + '\n' +
        'Exame ou assunto: ' + exame + '\n\n' +
        'Mensagem: ' + msg;

      var url = WA + '?text=' + encodeURIComponent(texto);

      var ok = $('#formOk');
      if (ok) {
        ok.hidden = false;
        ok.scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth', block: 'center' });
      }
      window.open(url, '_blank', 'noopener');
    });
  }

  /* ------------------------------------------------------------- 12. ANO */
  var year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());

  /* --------------------- 13. Reagir a mudanças de preferência de movimento */
  var onMotionChange = function () { if (reduce()) showAll(); };
  if (mqReduce.addEventListener) { mqReduce.addEventListener('change', onMotionChange); }
  else if (mqReduce.addListener) { mqReduce.addListener(onMotionChange); }

})();
