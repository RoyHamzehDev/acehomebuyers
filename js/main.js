/* ==========================================================================
   Ace Home Buyers — main.js
   Everything you're likely to edit lives in CONFIG at the top of this file.
   No build step, no dependencies.
   ========================================================================== */
(function () {
  'use strict';

  /* ======================================================================
     CONFIG — edit here
     ====================================================================== */
  var CONFIG = {
    /* ---- Forms (Web3Forms — same service as Sofi Home Buyers) ----------
       TODO: create an Ace access key at https://web3forms.com (enter the
       inbox that should receive Ace leads) and paste it here. The key is
       public by design: it only says which inbox to email; it can't read
       anything. All four forms (seller, agent, wholesaler, contact) use it. */
    WEB3FORMS_ACCESS_KEY: 'YOUR-ACE-WEB3FORMS-ACCESS-KEY',
    WEB3FORMS_ENDPOINT: 'https://api.web3forms.com/submit',
    FROM_NAME: 'Ace Home Buyers website',

    /* ---- Stat tiles ("What we do") --------------------------------------
       TODO: put real numbers here. While value is null the tile shows "XX".
       Numbers count up when scrolled into view (instantly with reduced motion). */
    stats: {
      homes:  { value: null, prefix: '',  suffix: '+' },  // homes purchased
      days:   { value: null, prefix: '',  suffix: ''  },  // average days to close
      fees:   { value: null, prefix: '$', suffix: ''  },  // fees/commissions charged to sellers
      counties: { value: null, prefix: '', suffix: '' }   // NJ counties you buy in (max 21)
    },

    /* ---- Where we buy (New Jersey only) ---------------------------------
       TODO: all 21 counties are on by default. Delete any you don't buy in;
       the county map and the list under it both read from this. */
    counties: ['Atlantic', 'Bergen', 'Burlington', 'Camden', 'Cape May', 'Cumberland', 'Essex',
               'Gloucester', 'Hudson', 'Hunterdon', 'Mercer', 'Middlesex', 'Monmouth', 'Morris',
               'Ocean', 'Passaic', 'Salem', 'Somerset', 'Sussex', 'Union', 'Warren'],

    /* ---- Net sheet calculator defaults ---------------------------------
       TODO: sanity-check these against what you see in NJ. */
    netSheet: {
      price: 450000, priceMin: 75000, priceMax: 1500000, priceStep: 5000,
      payoff: 200000,          // $ remaining mortgage
      agentPct: 5.5,           // % listing + buyer agent commissions
      closingPct: 2,           // % NJ realty transfer fee (seller-paid) + attorney, title, closing
      prepPct: 1,              // % prep / staging / photos
      concessionsPct: 2,       // % buyer credits / concessions
      carrying: 6000,          // $ mortgage, taxes, insurance, utilities while listed
      repairs: 15000,          // $ repairs a buyer's inspection will ask for
      offerPct: 80             // % — Ace cash offer as a share of sale price (TODO: your real range)
    },

    /* ---- Partner earnings estimator defaults --------------------------- */
    earnings: {
      agent:      { value: 450000, deals: 6, pct: 2.5, pctLabel: 'Your commission' },
      wholesaler: { value: 350000, deals: 6, pct: 4,   pctLabel: 'Your assignment fee' },
      valueMin: 75000, valueMax: 1500000, valueStep: 5000
    }
  };

  /* ======================================================================
     Helpers
     ====================================================================== */
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  var money = function (n) { return (n < 0 ? '−' : '') + usd.format(Math.abs(Math.round(n))); };
  var num = function (el, fallback) { var v = parseFloat(String(el && el.value).replace(/[^0-9.\-]/g, '')); return isFinite(v) ? v : (fallback || 0); };
  var setFill = function (range) {
    var min = +range.min || 0, max = +range.max || 100;
    range.style.setProperty('--fill', ((range.value - min) / (max - min) * 100) + '%');
  };

  /* ======================================================================
     Header, mobile menu, address jump, reveal, year
     ====================================================================== */
  function initHeader() {
    var header = $('.site-header');
    if (!header) return;
    var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  function initMobileMenu() {
    var toggle = $('.nav__toggle');
    var menu = $('#mobile-menu');
    if (!toggle || !menu) return;
    function setOpen(open) {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      menu.classList.toggle('is-open', open);
      document.body.classList.toggle('menu-open', open);
      if (open) { var first = $('a', menu); if (first) first.focus(); }
    }
    toggle.addEventListener('click', function () { setOpen(toggle.getAttribute('aria-expanded') !== 'true'); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) { setOpen(false); toggle.focus(); }
    });
    var mq = window.matchMedia('(min-width: 64em)');
    var onMq = function () { if (mq.matches) setOpen(false); };
    if (mq.addEventListener) mq.addEventListener('change', onMq); else mq.addListener(onMq);
  }

  /* Off-screen sections use content-visibility:auto (fast first paint on phones),
     so their heights are estimates until rendered. Before any in-page jump we
     render everything once, so the jump lands exactly on its target. */
  function renderAllSections() { document.documentElement.classList.add('cv-off'); }

  function initAnchors() {
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href*="#"]');
      if (!a) return;
      var url = new URL(a.href, location.href);
      if (url.pathname === location.pathname && url.hash) renderAllSections();
    }, true);
    // Arrived with a hash (e.g. index.html#offer from another page): re-aim after full render
    if (location.hash.length > 1) {
      renderAllSections();
      var target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (target) requestAnimationFrame(function () { target.scrollIntoView(); });
    }
  }

  function initAddressJump() {
    $$('[data-address-jump]').forEach(function (form) {
      form.addEventListener('submit', function (e) {
        var target = $('#offer');
        if (!target) return; // no offer form on this page → GET goes to index.html?address=…#offer
        e.preventDefault();
        renderAllSections();
        var value = form.elements.address.value.trim();
        var field = $('#offer [name="address"]');
        if (field && value) field.value = value;
        var next = $('#offer [name="name"]') || field;
        var pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
        // When the scroll ends: snap into place if anything shifted (late font swap, etc.), then focus.
        // Focusing mid-scroll would cancel a smooth scroll in Chrome, so this waits for the end.
        var done = false;
        var finish = function () {
          if (done) return; done = true;
          window.removeEventListener('scrollend', finish);
          if (Math.abs(target.getBoundingClientRect().top - pad) > 8) window.scrollTo(0, window.scrollY + target.getBoundingClientRect().top - pad);
          if (next) next.focus({ preventScroll: true });
        };
        var go = function () {
          // two frames: lets the newly rendered sections report real heights before the target is computed
          requestAnimationFrame(function () {
            requestAnimationFrame(function () {
              if ('onscrollend' in window && !reduceMotion) window.addEventListener('scrollend', finish);
              setTimeout(finish, reduceMotion ? 0 : 1800); // fallback for browsers without scrollend
              target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
            });
          });
        };
        // Don't aim before web fonts have swapped in (they change text heights)
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(go, go); else go();
      });
    });
    var addr = new URLSearchParams(location.search).get('address');
    var offerAddr = $('#offer [name="address"]');
    if (addr && offerAddr) offerAddr.value = addr;
  }

  function initReveal() {
    var items = $$('.reveal');
    if (!items.length) return;
    if (reduceMotion || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    items.forEach(function (el) { io.observe(el); });
  }

  function initYear() { $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); }); }

  /* ======================================================================
     Stats: values from CONFIG.stats; "XX" until set. Count-up on view.
     The final value is written immediately so nothing ever shows 0.
     ====================================================================== */
  function initStats() {
    var els = $$('[data-stat]');
    if (!els.length) return;
    els.forEach(function (el) {
      var s = CONFIG.stats[el.getAttribute('data-stat')];
      if (!s || s.value === null || s.value === undefined) { el.textContent = 'XX'; return; }
      el.textContent = s.prefix + s.value.toLocaleString('en-US') + s.suffix;
      el.setAttribute('data-ready', '1');
    });
    var ready = els.filter(function (el) { return el.hasAttribute('data-ready'); });
    if (reduceMotion || !('IntersectionObserver' in window) || !ready.length) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target);
        var el = entry.target, s = CONFIG.stats[el.getAttribute('data-stat')], end = s.value, t0 = null, dur = 1200;
        if (end === 0) return;
        var step = function (t) {
          if (!t0) t0 = t;
          var p = Math.min(1, (t - t0) / dur), eased = 1 - Math.pow(1 - p, 3);
          el.textContent = s.prefix + Math.round(end * eased).toLocaleString('en-US') + s.suffix;
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    }, { threshold: 0.5 });
    ready.forEach(function (el) { io.observe(el); });
  }

  /* ======================================================================
     Before/after sliders: pointer (mouse + touch + pen) + keyboard.
     A visually hidden range input carries focus, keys and screen readers.
     ====================================================================== */
  function initCompare() {
    $$('.compare').forEach(function (box) {
      var range = $('input[type="range"]', box);
      var set = function (pct) {
        pct = Math.max(0, Math.min(100, pct));
        box.style.setProperty('--pos', pct + '%');
        range.value = pct;
        range.setAttribute('aria-valuetext', Math.round(pct) + '% before, ' + Math.round(100 - pct) + '% after');
      };
      var fromEvent = function (e) { var r = box.getBoundingClientRect(); set((e.clientX - r.left) / r.width * 100); };
      var dragging = false;
      box.addEventListener('pointerdown', function (e) {
        if (e.button !== undefined && e.button !== 0) return;
        dragging = true; box.setPointerCapture(e.pointerId); fromEvent(e);
      });
      box.addEventListener('pointermove', function (e) { if (dragging) fromEvent(e); });
      var stop = function () { dragging = false; };
      box.addEventListener('pointerup', stop);
      box.addEventListener('pointercancel', stop);
      range.addEventListener('input', function () { set(+range.value); });
      set(+range.value || 50);
    });
  }

  /* ======================================================================
     Net sheet calculator
     ====================================================================== */
  function initNetSheet() {
    var root = $('#netsheet-form');
    if (!root) return;
    var c = CONFIG.netSheet;
    var f = root.elements;
    var price = f.price;
    price.min = c.priceMin; price.max = c.priceMax; price.step = c.priceStep; price.value = c.price;
    f.payoff.value = c.payoff; f.agentPct.value = c.agentPct; f.closingPct.value = c.closingPct;
    f.prepPct.value = c.prepPct; f.concessionsPct.value = c.concessionsPct; f.carrying.value = c.carrying;
    f.repairs.value = c.repairs; f.offerPct.value = c.offerPct;
    $('#ns-min').textContent = money(c.priceMin).replace('.00', '');
    $('#ns-max').textContent = money(c.priceMax);

    var out = function (id, v) { var el = $('#' + id); if (el) el.textContent = money(v); };
    var neg = function (id, v) { var el = $('#' + id); if (el) el.textContent = v ? '−' + usd.format(Math.round(v)) : '$0'; };

    function calc() {
      var P = num(price), pay = num(f.payoff);
      var agent = P * num(f.agentPct) / 100, closing = P * num(f.closingPct) / 100, prep = P * num(f.prepPct) / 100,
          conc = P * num(f.concessionsPct) / 100, carry = num(f.carrying), rep = num(f.repairs);
      var trad = P - agent - closing - prep - conc - carry - rep - pay;
      var offer = P * num(f.offerPct) / 100;
      var ace = offer - pay;

      $('#ns-price-out').textContent = money(P);
      setFill(price);
      out('t-price', P); out('a-price', offer);
      neg('t-agent', agent); neg('t-closing', closing); neg('t-prep', prep); neg('t-conc', conc);
      neg('t-carry', carry); neg('t-rep', rep); neg('t-pay', pay); neg('a-pay', pay);
      out('t-net', trad); out('a-net', ace); out('t-net-big', trad); out('a-net-big', ace);

      var diff = ace - trad, head = $('#ns-diff'), body = $('#ns-diff-note');
      if (Math.abs(diff) < 500) {
        head.textContent = 'About even: within ' + money(500) + ' either way.';
        body.textContent = 'At these numbers the cash sale costs you nothing extra, and you skip repairs, showings and the wait.';
      } else if (diff > 0) {
        head.textContent = 'Ace nets you ' + money(diff) + ' more.';
        body.textContent = 'Once repairs, carrying costs and fees come out, the cash sale comes out ahead, and it closes on your date.';
      } else {
        head.textContent = 'Listing nets about ' + money(-diff) + ' more, on paper.';
        body.textContent = 'That gap buys you no repairs, no showings, no buyer financing to fall through, and a date you pick. If you have the time and cash to list, listing may be the right call. We will tell you that.';
      }
    }
    root.addEventListener('input', calc);
    root.addEventListener('submit', function (e) { e.preventDefault(); });
    calc();
  }

  /* ======================================================================
     Partner earnings estimator
     ====================================================================== */
  function initEarnings() {
    var root = $('#earnings-form');
    if (!root) return;
    var c = CONFIG.earnings, f = root.elements;
    f.value.min = c.valueMin; f.value.max = c.valueMax; f.value.step = c.valueStep;
    function load(role) {
      var d = c[role];
      f.value.value = d.value; f.deals.value = d.deals; f.pct.value = d.pct;
      $('#earn-pct-label').textContent = d.pctLabel + ' (% of price)';
      calc();
    }
    function calc() {
      var v = num(f.value), per = v * num(f.pct) / 100, year = per * num(f.deals);
      $('#earn-value-out').textContent = money(v);
      setFill(f.value);
      $('#earn-per').textContent = money(per);
      $('#earn-year').textContent = money(year);
    }
    root.addEventListener('input', function (e) { if (e.target.name === 'role') load(e.target.value); else calc(); });
    root.addEventListener('submit', function (e) { e.preventDefault(); });
    load((root.querySelector('[name="role"]:checked') || {}).value || 'agent');
  }

  /* ======================================================================
     New Jersey county tile map — highlighted from CONFIG.counties
     Tiles sit roughly where each county is: north at the top, shore on the right.
     ====================================================================== */
  var NJ_TILES = [
    ['Sussex',2,0], ['Passaic',3,0], ['Bergen',4,0],
    ['Warren',1,1], ['Morris',2,1], ['Essex',3,1], ['Hudson',4,1],
    ['Hunterdon',1,2], ['Somerset',2,2], ['Union',3,2],
    ['Mercer',2,3], ['Middlesex',3,3],
    ['Camden',1,4], ['Burlington',2,4], ['Monmouth',3,4],
    ['Salem',0,5], ['Gloucester',1,5], ['Atlantic',2,5], ['Ocean',3,5],
    ['Cumberland',1,6], ['Cape May',2,6]
  ];
  var NJ_REGIONS = [
    ['North Jersey', ['Bergen', 'Essex', 'Hudson', 'Morris', 'Passaic', 'Sussex', 'Union', 'Warren']],
    ['Central Jersey', ['Hunterdon', 'Mercer', 'Middlesex', 'Monmouth', 'Ocean', 'Somerset']],
    ['South Jersey', ['Atlantic', 'Burlington', 'Camden', 'Cape May', 'Cumberland', 'Gloucester', 'Salem']]
  ];

  function initMap() {
    var host = $('#nj-map');
    if (!host) return;
    var norm = function (c) { return String(c).toLowerCase().replace(/\s+county$/, '').trim(); };
    var active = CONFIG.counties.map(norm);
    var isOn = function (c) { return active.indexOf(norm(c)) > -1; };
    var W = 100, H = 50, G = 6, NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + (5 * (W + G) - G) + ' ' + (7 * (H + G) - G));
    svg.setAttribute('class', 'tilemap');
    svg.setAttribute('role', 'img');
    var on = NJ_TILES.filter(function (t) { return isOn(t[0]); }).map(function (t) { return t[0]; });
    svg.setAttribute('aria-label', 'Map of New Jersey counties. ' + (on.length === NJ_TILES.length ? 'We buy in all 21 counties.' : 'We buy in ' + (on.join(', ') || 'none listed yet') + ' county.'));
    NJ_TILES.forEach(function (t) {
      var g = document.createElementNS(NS, 'g');
      if (isOn(t[0])) g.setAttribute('class', 'is-active');
      var r = document.createElementNS(NS, 'rect');
      r.setAttribute('x', t[1] * (W + G)); r.setAttribute('y', t[2] * (H + G));
      r.setAttribute('width', W); r.setAttribute('height', H); r.setAttribute('rx', 8);
      var tx = document.createElementNS(NS, 'text');
      tx.setAttribute('x', t[1] * (W + G) + W / 2); tx.setAttribute('y', t[2] * (H + G) + H / 2);
      tx.setAttribute('aria-hidden', 'true');
      tx.textContent = t[0];
      g.appendChild(r); g.appendChild(tx); svg.appendChild(g);
    });
    host.innerHTML = '';
    host.appendChild(svg);
    // No grey tiles → the "Call us" legend item would explain nothing
    var offKey = $('.map-legend .off');
    if (offKey && on.length === NJ_TILES.length) offKey.parentNode.hidden = true;

    var list = $('#county-list');
    if (!list) return;
    list.innerHTML = NJ_REGIONS.map(function (reg) {
      var mine = reg[1].filter(isOn);
      return '<div><h4>' + reg[0] + '</h4><p>' + (mine.length ? mine.join(' · ') : 'Call us') + '</p></div>';
    }).join('');
  }

  /* ======================================================================
     Team bios: hover on pointer devices, tap/click/keyboard everywhere
     ====================================================================== */
  function initTeam() {
    $$('.team-card__toggle').forEach(function (btn) {
      var card = btn.closest('.team-card');
      btn.addEventListener('click', function () {
        var open = btn.getAttribute('aria-expanded') !== 'true';
        btn.setAttribute('aria-expanded', String(open));
        btn.firstChild.nodeValue = open ? 'Close ' : 'Bio ';
        card.classList.toggle('is-open', open);
      });
    });
  }

  /* ======================================================================
     FAQ accordion
     ====================================================================== */
  function initFaq() {
    $$('.faq__btn').forEach(function (btn) {
      var panel = document.getElementById(btn.getAttribute('aria-controls'));
      btn.addEventListener('click', function () {
        var open = btn.getAttribute('aria-expanded') !== 'true';
        btn.setAttribute('aria-expanded', String(open));
        panel.classList.toggle('is-open', open);
      });
    });
  }

  /* ======================================================================
     Video testimonial modal
     ====================================================================== */
  function initVideoModal() {
    var dlg = $('#video-modal');
    if (!dlg || typeof dlg.showModal !== 'function') return;
    var holder = $('.modal__media', dlg), missing = $('.modal__missing', dlg);
    var title = $('#video-modal-title'), place = $('#video-modal-place');
    function close() { dlg.close(); }
    dlg.addEventListener('close', function () { var v = $('video', holder); if (v) { v.pause(); v.remove(); } });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); }); // backdrop
    $('.modal__close', dlg).addEventListener('click', close);
    $$('[data-video]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        title.textContent = btn.getAttribute('data-name') || '';
        place.textContent = btn.getAttribute('data-place') || '';
        missing.hidden = true;
        var v = document.createElement('video');
        v.controls = true; v.playsInline = true; v.preload = 'metadata';
        var poster = btn.getAttribute('data-poster'); if (poster) v.poster = poster;
        v.addEventListener('error', function () { v.remove(); missing.hidden = false; }, true);
        var src = document.createElement('source');
        src.src = btn.getAttribute('data-video'); src.type = 'video/mp4';
        src.addEventListener('error', function () { v.remove(); missing.hidden = false; });
        v.appendChild(src);
        holder.insertBefore(v, missing);
        dlg.showModal();
        var p = v.play(); if (p && p.catch) p.catch(function () { /* autoplay blocked or no file: controls stay visible */ });
      });
    });
  }

  /* ======================================================================
     Lead forms → Web3Forms (same pattern as Sofi Home Buyers)
     - JSON POST via fetch; inline success/error; no page reload
     - Falls back to a normal POST + redirect back here if fetch fails
     - Honeypot: Web3Forms "botcheck" checkbox
     - Every submission carries form_type + source_page
     ====================================================================== */
  var TYPE_LABEL = { seller: 'Seller', agent: 'Agent', wholesaler: 'Wholesaler', contact: 'Contact' };
  var ICON = function (id) { return '<svg class="icon" aria-hidden="true"><use href="#' + id + '"/></svg>'; };

  function formatPhone(v) {
    var d = v.replace(/\D/g, '');
    if (d.length === 11 && d[0] === '1') d = d.slice(1);
    d = d.slice(0, 10);
    if (d.length < 4) return d;
    if (d.length < 7) return '(' + d.slice(0, 3) + ') ' + d.slice(3);
    return '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6);
  }

  function fieldError(el, msg) {
    var wrap = el.closest('.field') || el.parentNode;
    var err = $('.field__error', wrap);
    if (!err) {
      err = document.createElement('span');
      err.className = 'field__error';
      err.id = (el.id || el.name) + '-error';
      wrap.appendChild(err);
    }
    err.textContent = msg || '';
    if (msg) {
      el.setAttribute('aria-invalid', 'true');
      var ids = (el.getAttribute('aria-describedby') || '').split(' ').filter(Boolean);
      if (ids.indexOf(err.id) < 0) { ids.push(err.id); el.setAttribute('aria-describedby', ids.join(' ')); }
    } else {
      el.removeAttribute('aria-invalid');
    }
  }

  function validateField(el) {
    var v = (el.type === 'checkbox') ? el.checked : el.value.trim();
    var label = el.getAttribute('data-label') || el.name;
    if (el.required && !v) {
      return el.type === 'checkbox' ? 'Please check this box so we can contact you about your request.'
           : el.tagName === 'SELECT' ? 'Please choose an option.'
           : label + ' is required.';
    }
    if (!v) return '';
    if (el.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'Enter a valid email, like name@example.com.';
    if (el.type === 'tel' && v.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '').length !== 10) return 'Enter a 10-digit US phone number.';
    if (el.type === 'url' && !/^https?:\/\/\S+\.\S+/.test(v)) return 'Enter a full link starting with https://';
    return '';
  }

  function setStatus(form, kind, html) {
    var box = $('.form-status', form);
    if (!box) { box = document.createElement('div'); box.className = 'form-status'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); $('.form-actions', form).appendChild(box); }
    if (!kind) { box.hidden = true; box.innerHTML = ''; return; }
    box.className = 'form-status form-status--' + kind;
    box.innerHTML = ICON(kind === 'success' ? 'i-check-circle' : kind === 'error' ? 'i-close' : 'i-clock') + '<span>' + html + '</span>';
    box.hidden = false;
  }

  function showDone(form) {
    var done = form.parentNode.querySelector('.form-done');
    if (!done) { setStatus(form, 'success', 'Got it. We will be in touch shortly.'); return; }
    form.hidden = true;
    done.hidden = false;
    done.focus();
  }

  function addHidden(form, name, value) {
    var el = form.querySelector('input[type="hidden"][name="' + name + '"]');
    if (!el) { el = document.createElement('input'); el.type = 'hidden'; el.name = name; form.appendChild(el); }
    el.value = value;
    return el;
  }

  function initForms() {
    var keyMissing = !CONFIG.WEB3FORMS_ACCESS_KEY || /^YOUR-/.test(CONFIG.WEB3FORMS_ACCESS_KEY);
    var page = (location.pathname.split('/').pop() || 'index.html');

    $$('form[data-lead-form]').forEach(function (form) {
      var type = form.getAttribute('data-lead-form');
      form.setAttribute('novalidate', '');
      form.action = CONFIG.WEB3FORMS_ENDPOINT;
      form.method = 'POST';
      // Hidden fields used by the no-fetch fallback POST (and mirrored in the JSON body)
      addHidden(form, 'access_key', CONFIG.WEB3FORMS_ACCESS_KEY);
      addHidden(form, 'from_name', CONFIG.FROM_NAME);
      addHidden(form, 'form_type', type);
      addHidden(form, 'source_page', page + (form.id ? '#' + form.id : ''));
      addHidden(form, 'subject', 'New ' + TYPE_LABEL[type] + ' lead from acehomebuyers.co');
      addHidden(form, 'redirect', '');

      // Phone formatting as you type
      $$('input[type="tel"]', form).forEach(function (el) {
        el.addEventListener('input', function () {
          var atEnd = el.selectionStart === el.value.length;
          el.value = formatPhone(el.value);
          if (atEnd) el.setSelectionRange(el.value.length, el.value.length);
        });
      });
      // Re-validate a field once it has been flagged
      form.addEventListener('input', function (e) { if (e.target.getAttribute('aria-invalid') === 'true') fieldError(e.target, validateField(e.target)); });
      form.addEventListener('change', function (e) { if (e.target.getAttribute('aria-invalid') === 'true') fieldError(e.target, validateField(e.target)); });
      form.addEventListener('focusout', function (e) { var t = e.target; if (t.matches && t.matches('[required], [type="email"], [type="tel"], [type="url"]') && (t.value || t.getAttribute('aria-invalid'))) fieldError(t, validateField(t)); });

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        setStatus(form, null);

        // Honeypot: real people never see or tick this
        var bot = form.querySelector('[name="botcheck"]');
        if (bot && bot.checked) { showDone(form); return; }

        // Validate
        var firstBad = null;
        $$('input:not([type="hidden"]):not([name="botcheck"]), select, textarea', form).forEach(function (el) {
          var msg = validateField(el); fieldError(el, msg);
          if (msg && !firstBad) firstBad = el;
        });
        if (firstBad) {
          setStatus(form, 'error', 'Please fix the highlighted fields.');
          firstBad.focus();
          return;
        }
        if (keyMissing) {
          setStatus(form, 'info', 'This form is not connected yet. Add the Web3Forms access key in <code>js/main.js</code> (see README).');
          return;
        }

        // Build a readable payload: "Label": value
        var payload = {
          access_key: CONFIG.WEB3FORMS_ACCESS_KEY,
          from_name: CONFIG.FROM_NAME,
          form_type: type,
          source_page: page + (form.id ? '#' + form.id : ''),
          botcheck: false
        };
        var lead = '';
        $$('input:not([type="hidden"]):not([name="botcheck"]), select, textarea', form).forEach(function (el) {
          var label = el.getAttribute('data-label') || el.name;
          if (el.type === 'checkbox') {
            if (el.name === 'consent') {
              payload['SMS/call consent'] = el.checked ? 'Yes, checked at ' + new Date().toISOString() : 'No';
              var lbl = form.querySelector('label[for="' + el.id + '"]');
              payload['Consent wording shown'] = lbl ? lbl.textContent.replace(/\s+/g, ' ').trim() : '';
            } else payload[label] = el.checked ? 'Yes' : 'No';
          } else if (el.type === 'email') {
            payload.email = el.value.trim(); // Web3Forms shows this as "Email" and uses it as Reply-To
          } else if (el.value.trim()) {
            payload[label] = el.value.trim();
          }
          if (!lead && (el.name === 'address' || el.name === 'name')) lead = el.value.trim();
        });
        payload.subject = 'New ' + TYPE_LABEL[type] + ' lead' + (lead ? ': ' + lead : '') + ' (acehomebuyers.co)';
        payload['Page URL'] = location.href.split('#')[0];

        var btn = $('button[type="submit"]', form), btnHTML = btn.innerHTML;
        btn.disabled = true; btn.setAttribute('aria-busy', 'true');
        btn.innerHTML = '<span class="spinner" aria-hidden="true"></span> Sending…';

        var ctl = window.AbortController ? new AbortController() : null;
        var timer = ctl ? setTimeout(function () { ctl.abort(); }, 20000) : null;

        fetch(CONFIG.WEB3FORMS_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload),
          signal: ctl ? ctl.signal : undefined
        })
          .then(function (r) { return r.json().catch(function () { return { success: false, message: 'Unexpected response (' + r.status + ')' }; }); })
          .then(function (d) {
            if (d && d.success) { form.reset(); showDone(form); return; }
            // Service answered with an error: show it, don't loop into a fallback
            setStatus(form, 'error', 'We could not send that' + (d && d.message ? ' (' + d.message + ')' : '') + '. Please try again, or email <a href="mailto:info@acehomebuyers.co">info@acehomebuyers.co</a>.');
          })
          .catch(function () {
            // Network/CORS failure: fall back to a normal POST that returns here (same as Sofi)
            if (location.protocol === 'file:') {
              setStatus(form, 'error', 'Could not reach the form service. Check your connection and try again.');
              return;
            }
            form.querySelector('[name="redirect"]').value = location.href.split(/[?#]/)[0] + '?sent=' + type + '#' + (form.id || '');
            HTMLFormElement.prototype.submit.call(form);
          })
          .then(function () {
            if (timer) clearTimeout(timer);
            btn.disabled = false; btn.removeAttribute('aria-busy'); btn.innerHTML = btnHTML;
          });
      });
    });

    // Returning from the fallback POST
    var sent = new URLSearchParams(location.search).get('sent');
    if (sent) { var f = $('form[data-lead-form="' + sent + '"]'); if (f) showDone(f); }

    // contact.html?as=seller|agent|wholesaler → preselect "I am a…"
    var as = new URLSearchParams(location.search).get('as');
    var asSel = $('select[name="as"]');
    if (as && asSel) {
      var opt = $$('option', asSel).filter(function (o) { return o.value.toLowerCase() === as.toLowerCase(); })[0];
      if (opt) asSel.value = opt.value;
    }
  }

  /* ======================================================================
     Boot
     ====================================================================== */
  initHeader();
  initMobileMenu();
  initAnchors();
  initAddressJump();
  initYear();
  initStats();
  initCompare();
  initNetSheet();
  initEarnings();
  initMap();
  initTeam();
  initFaq();
  initVideoModal();
  initForms();
  initReveal();
})();
