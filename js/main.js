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
       Ace's own access key (set up at https://web3forms.com). The key is
       public by design: it only says which inbox to email; it can't read
       anything. All four forms (seller, agent, wholesaler, contact) use it. */
    WEB3FORMS_ACCESS_KEY: '8423baf0-d574-4f84-aa54-c4b9a386eaa3',
    WEB3FORMS_ENDPOINT: 'https://api.web3forms.com/submit',
    FROM_NAME: 'ACE Home Buyers website',

    /* ---- Stat tiles ("What we do") --------------------------------------
       Numbers count up when scrolled into view (instantly with reduced motion).
       While value is null the tile shows "XX". */
    stats: {
      homes:  { value: 150, prefix: '',  suffix: '+' },  // homes purchased
      days:   { value: 30,  prefix: '',  suffix: ' days' },  // average time to close
      fees:   { value: 0,    prefix: '$', suffix: ''  },  // fees/commissions charged to sellers ($0)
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
      asIsPct: 20              // % taken off the sale price for an as-is cash offer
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
     so their heights are estimates until rendered. Every in-page jump goes through
     jumpTo(): render everything, wait for fonts + two frames so heights are real,
     smooth-scroll, then snap into place if anything still moved. */
  function renderAllSections() { document.documentElement.classList.add('cv-off'); }

  function jumpTo(target, focusEl) {
    renderAllSections();
    var pad = function () { return parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0; };
    var done = false;
    var finish = function () {
      if (done) return; done = true;
      window.removeEventListener('scrollend', finish);
      var off = target.getBoundingClientRect().top - pad();
      if (Math.abs(off) > 8) window.scrollTo(0, window.scrollY + off);
      // Move keyboard/screen-reader focus to the destination (focusing mid-scroll would cancel it)
      var f = focusEl || target;
      if (!focusEl && !f.hasAttribute('tabindex')) f.setAttribute('tabindex', '-1');
      f.focus({ preventScroll: true });
    };
    var started = false;
    var go = function () {
      if (started) return; started = true;
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          if ('onscrollend' in window && !reduceMotion) window.addEventListener('scrollend', finish);
          setTimeout(finish, reduceMotion ? 0 : 1800);   // fallback for browsers without scrollend
          target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
        });
      });
    };
    // Wait for web fonts if they're close (they change text heights), but never more than 300 ms:
    // the snap in finish() corrects any shift from a font that arrives later.
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go, go);
    setTimeout(go, 300);
  }

  function initAnchors() {
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a[href*="#"]');
      if (!a) return;
      var url = new URL(a.href, location.href);
      if (url.pathname !== location.pathname || url.search !== location.search || url.hash.length < 2) return;
      var target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (!target) return;
      e.preventDefault();
      if (history.pushState) history.pushState(null, '', url.hash); else location.hash = url.hash;
      jumpTo(target);
    });
    // Arrived with a hash (e.g. index.html#offer from another page): re-aim after full render
    if (location.hash.length > 1) {
      var t = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (t) {
        renderAllSections();
        // Arriving at a section should land instantly (CSS scroll-behavior:smooth would make it glide)
        var aim = function () { requestAnimationFrame(function () { requestAnimationFrame(function () {
          var root = document.documentElement, prev = root.style.scrollBehavior;
          root.style.scrollBehavior = 'auto'; t.scrollIntoView(); root.style.scrollBehavior = prev;
        }); }); };
        // Aim right away (don't wait on a slow font server), then re-aim whenever fonts or the
        // page finish loading and nudge the layout, unless the visitor has already scrolled.
        var userMoved = false, markMoved = function () { userMoved = true; };
        ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (ev) { window.addEventListener(ev, markMoved, { once: true, passive: true }); });
        var reaim = function () {
          if (userMoved) return;
          var pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
          if (Math.abs(t.getBoundingClientRect().top - pad) > 8) aim();
        };
        aim();
        if (document.fonts) {
          if (document.fonts.ready) document.fonts.ready.then(reaim, reaim);
          if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', reaim);
        }
        window.addEventListener('load', function () { setTimeout(reaim, 300); });
      }
    }
  }

  function initAddressJump() {
    $$('[data-address-jump]').forEach(function (form) {
      form.addEventListener('submit', function (e) {
        var target = $('#offer');
        if (!target) return; // no offer form on this page: the GET goes to index.html?address=...#offer
        e.preventDefault();
        var value = form.elements.address.value.trim();
        var field = $('#offer [name="address"]');
        if (field && value) field.value = value;
        jumpTo(target, $('#offer [name="name"]') || field);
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

  /* ---------- Hero background video ----------------------------------
     Starts after the page has loaded (never competes with first paint),
     pauses when the hero is off screen, and is skipped entirely for
     reduced-motion or data-saver visitors (they keep the still poster). */
  function initHeroVideo() {
    var v = $('[data-hero-video]');
    if (!v) return;
    var saveData = navigator.connection && navigator.connection.saveData;
    if (reduceMotion || saveData) return;
    var play = function () { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); };
    var start = function () {
      // lighter file on phones
      v.src = (window.innerWidth < 768 && v.getAttribute('data-src-mobile')) || v.getAttribute('data-src');
      v.preload = 'auto';
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          entries.forEach(function (e) { if (e.isIntersecting) play(); else v.pause(); });
        }, { threshold: 0.1 }).observe(v.closest('.hero') || v);
      } else play();
    };
    // wait until the page has loaded and the browser is idle, so the video never competes with startup
    var whenIdle = function () { if ('requestIdleCallback' in window) requestIdleCallback(start, { timeout: 3000 }); else setTimeout(start, 1500); };
    if (document.readyState === 'complete') whenIdle();
    else window.addEventListener('load', whenIdle);
  }

  /* ---------- Verified closings marquee ---------------------------------
     Duplicates the cards once (hidden from assistive tech) so the row loops
     seamlessly. Pauses on hover/focus or with the visible Pause button.
     Reduced motion / no JS: a normal swipeable row. */
  function initMarquee() {
    $$('[data-marquee]').forEach(function (box) {
      var track = $('.marquee__track', box);
      var toggle = box.parentNode.querySelector('.marquee__toggle');
      if (!track || reduceMotion) return;
      var originals = $$(':scope > li', track);
      // Measure after the row has a real width. A 0-width measurement copies
      // the items too many times and the loop then races across the screen.
      var tries = 0;
      var start = function () {
        if (box.getAttribute('data-ready')) return;
        if (!track.scrollWidth && tries++ < 30) { requestAnimationFrame(start); return; }
        box.setAttribute('data-ready', '1');
        var addCopy = function () { originals.forEach(function (li) {
          var c = li.cloneNode(true);
          c.setAttribute('aria-hidden', 'true');
          // clickable rows (seller videos) keep copies mouse-clickable; others are fully inert
          if (box.getAttribute('data-marquee') !== 'clickable') c.setAttribute('inert', '');
          $$('a, button, [tabindex]', c).forEach(function (el) { el.setAttribute('tabindex', '-1'); });
          track.appendChild(c);
        }); };
        // one 'group' must be at least as wide as the screen, then the group is doubled for the -50% loop
        var groups = 1;
        var oneGroup = function () { return track.scrollWidth / groups; };
        while (oneGroup() * groups < box.clientWidth && groups < 6) {
          var before = track.scrollWidth;
          addCopy();
          groups++;
          if (track.scrollWidth <= before) break;
        }
        var groupSize = track.children.length;
        for (var g = 0; g < groupSize / originals.length; g++) addCopy();
        var setSpeed = function () { box.style.setProperty('--marquee-duration', Math.max(30, (track.scrollWidth / 2) / 40) + 's'); };
        setSpeed();
        requestAnimationFrame(setSpeed);
        window.addEventListener('resize', setSpeed, { passive: true });
        box.classList.add('is-running');
        if (toggle) {
          toggle.hidden = false;
          toggle.addEventListener('click', function () {
            var paused = toggle.getAttribute('aria-pressed') !== 'true';
            toggle.setAttribute('aria-pressed', String(paused));
            box.classList.toggle('is-paused', paused);
            toggle.querySelector('span').textContent = paused ? 'Play' : 'Pause';
          });
        }
      };
      requestAnimationFrame(function () { requestAnimationFrame(start); });
    });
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
      if (!s) return;
      if (s.value === null || s.value === undefined) { el.textContent = s.prefix + 'XX' + s.suffix; return; }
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
      // Always hand the pointer back when a drag ends, so later taps elsewhere register normally
      var stop = function (e) {
        dragging = false;
        if (e && e.pointerId !== undefined && box.hasPointerCapture && box.hasPointerCapture(e.pointerId)) box.releasePointerCapture(e.pointerId);
      };
      box.addEventListener('pointerup', stop);
      box.addEventListener('pointercancel', stop);
      box.addEventListener('lostpointercapture', function () { dragging = false; });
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
    f.repairs.value = c.repairs; f.asIsPct.value = c.asIsPct;
    $('#ns-min').textContent = money(c.priceMin).replace('.00', '');
    $('#ns-max').textContent = money(c.priceMax);

    var out = function (id, v) { var el = $('#' + id); if (el) el.textContent = money(v); };
    var neg = function (id, v) { var el = $('#' + id); if (el) el.textContent = v ? '−' + usd.format(Math.round(v)) : '$0'; };

    function calc() {
      var P = num(price), pay = num(f.payoff);
      var agent = P * num(f.agentPct) / 100, closing = P * num(f.closingPct) / 100, prep = P * num(f.prepPct) / 100,
          conc = P * num(f.concessionsPct) / 100, carry = num(f.carrying), rep = num(f.repairs);
      var trad = P - agent - closing - prep - conc - carry - rep - pay;
      var offer = P * (1 - num(f.asIsPct) / 100);
      var costs = agent + closing + prep + conc + carry + rep;   // what a traditional sale takes out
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
        body.textContent = 'And with ACE Home Buyers you skip ' + money(costs) + ' in fees, repairs, and months of waiting.';
      } else if (diff > 0) {
        head.textContent = 'With ACE Home Buyers you keep ' + money(diff) + ' more.';
        body.textContent = 'And you skip ' + money(costs) + ' in fees, repairs, and months of waiting.';
      } else {
        head.textContent = 'A traditional sale nets about ' + money(-diff) + ' more, on paper.';
        body.textContent = 'With ACE Home Buyers you skip ' + money(costs) + ' in fees, repairs, and months of waiting, with no buyer financing to fall through and a date you pick.';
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
     3D New Jersey county map (SVG is pre-built by scripts/build-nj-map.mjs)
     - counties in CONFIG.counties are sky blue, the rest muted
     - hover/focus lifts a county + shows its name; click/tap/Enter highlights it in the list
     - arrow keys move between counties (one tab stop for the whole map)
     - gentle mouse-follow tilt on desktop only, off with reduced motion
     ====================================================================== */
  var NJ_REGIONS = [
    ['North Jersey', ['Bergen', 'Essex', 'Hudson', 'Morris', 'Passaic', 'Sussex', 'Union', 'Warren']],
    ['Central Jersey', ['Hunterdon', 'Mercer', 'Middlesex', 'Monmouth', 'Ocean', 'Somerset']],
    ['South Jersey', ['Atlantic', 'Burlington', 'Camden', 'Cape May', 'Cumberland', 'Gloucester', 'Salem']]
  ];

  function initMap() {
    var host = $('#nj-map');
    if (!host) return;
    var svg = $('svg', host), stage = $('.nj3d__stage', host), tip = $('.nj3d__tip', host);
    var lift = $('.njmap__lift', host), status = $('#county-status');
    var paths = $$('.njmap__county', host);
    if (!svg || !paths.length) return;
    var NS = 'http://www.w3.org/2000/svg';
    var norm = function (c) { return String(c).toLowerCase().replace(/\s+county$/, '').trim(); };
    var active = CONFIG.counties.map(norm);
    var isOn = function (c) { return active.indexOf(norm(c)) > -1; };

    paths.forEach(function (p) {
      var name = p.getAttribute('data-county'), on = isOn(name);
      p.classList.toggle('is-active', on);
      p.setAttribute('aria-label', name + ' County: ' + (on ? 'buying now' : 'call us'));
    });
    var onCount = paths.filter(function (p) { return p.classList.contains('is-active'); }).length;
    var offKey = $('.map-legend .off');
    if (offKey) offKey.parentNode.hidden = onCount === paths.length;   // no grey counties → hide "Call us"

    // County list under the map, grouped by region
    var list = $('#county-list');
    if (list) {
      list.innerHTML = NJ_REGIONS.map(function (reg) {
        var mine = reg[1].filter(isOn);
        return '<div><h3>' + reg[0] + '</h3><p>' + (mine.length
          ? mine.map(function (c) { return '<span class="county" data-county="' + c + '">' + c + '</span>'; }).join(' · ')
          : 'Call us') + '</p></div>';
      }).join('');
    }

    // Lift + tooltip
    function raise(p) {
      lift.innerHTML = '';
      var ghost = document.createElementNS(NS, 'path'), up = document.createElementNS(NS, 'path');
      ghost.setAttribute('d', p.getAttribute('d')); ghost.setAttribute('class', 'ghost');
      up.setAttribute('d', p.getAttribute('d')); up.setAttribute('class', 'raised');
      up.style.fill = getComputedStyle(p).fill;
      lift.appendChild(ghost); lift.appendChild(up);
      var name = p.getAttribute('data-county');
      tip.innerHTML = name + ' County' + (isOn(name) ? '' : ' <small>· call us</small>');
      var r = p.getBoundingClientRect(), h = host.getBoundingClientRect();
      tip.style.left = (r.left + r.width / 2 - h.left) + 'px';
      tip.style.top = (r.top - h.top) + 'px';
      tip.hidden = false;
    }
    function lower() { lift.innerHTML = ''; tip.hidden = true; }

    function select(p) {
      var name = p.getAttribute('data-county'), already = p.classList.contains('is-selected');
      paths.forEach(function (x) { x.classList.remove('is-selected'); });
      $$('.county', list || document).forEach(function (x) { x.classList.remove('is-selected'); });
      if (already) { if (status) status.textContent = ''; return; }
      p.classList.add('is-selected');
      var item = list && $('.county[data-county="' + name + '"]', list);
      if (item) item.classList.add('is-selected');
      if (status) status.textContent = name + ' County: ' + (isOn(name) ? 'we are buying here.' : 'call us, we may still be able to help.');
      raise(p);
    }

    svg.addEventListener('pointerover', function (e) { if (e.target.classList.contains('njmap__county')) raise(e.target); });
    svg.addEventListener('pointerleave', function () { if (!svg.contains(document.activeElement)) lower(); });
    svg.addEventListener('click', function (e) { if (e.target.classList.contains('njmap__county')) select(e.target); });
    paths.forEach(function (p) {
      p.addEventListener('focus', function () { raise(p); });
      p.addEventListener('blur', function () { setTimeout(function () { if (!svg.contains(document.activeElement)) lower(); }, 0); });
    });
    // One tab stop; arrows move through counties (alphabetical), Enter/Space selects, Esc clears
    svg.addEventListener('keydown', function (e) {
      var i = paths.indexOf(document.activeElement);
      if (i < 0) return;
      var next = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = paths[(i + 1) % paths.length];
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = paths[(i - 1 + paths.length) % paths.length];
      else if (e.key === 'Home') next = paths[0];
      else if (e.key === 'End') next = paths[paths.length - 1];
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(paths[i]); return; }
      else if (e.key === 'Escape') { paths.forEach(function (x) { x.classList.remove('is-selected'); }); $$('.county').forEach(function (x) { x.classList.remove('is-selected'); }); lower(); return; }
      if (next) {
        e.preventDefault();
        paths[i].setAttribute('tabindex', '-1'); next.setAttribute('tabindex', '0'); next.focus();
      }
    });

    // Closed-home pins: label on hover/focus; tap toggles on touch
    var pins = $$('.njpin', host);
    function showPin(pin) {
      pins.forEach(function (x) { x.classList.toggle('is-on', x === pin); });
      lift.innerHTML = '';
      tip.innerHTML = pin.getAttribute('data-title') + ' <small>· ' + pin.getAttribute('data-status') + '</small>';
      var r = $('.njpin__head', pin).getBoundingClientRect(), h = host.getBoundingClientRect();
      tip.style.left = (r.left + r.width / 2 - h.left) + 'px';
      tip.style.top = (r.top - h.top - 4) + 'px';
      tip.hidden = false;
    }
    function hidePin() { pins.forEach(function (x) { x.classList.remove('is-on'); }); tip.hidden = true; }
    pins.forEach(function (pin) {
      pin.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') showPin(pin); });
      pin.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch' && document.activeElement !== pin) hidePin(); });
      pin.addEventListener('focus', function () { showPin(pin); });
      pin.addEventListener('blur', hidePin);
      // second tap on the same pin closes it (state read before focus opens it)
      var wasOn = false;
      pin.addEventListener('pointerdown', function (e) { wasOn = e.pointerType === 'touch' && pin.classList.contains('is-on'); });
      pin.addEventListener('click', function (e) { if (e.detail && wasOn) { hidePin(); pin.blur(); } else showPin(pin); });
    });

    // Desktop only: tilt follows the mouse a few degrees
    var fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var card = host.closest('.map-card') || host;
    if (fine && !reduceMotion && stage) {
      var raf = 0, rx = 40, ry = 0;
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var dx = (e.clientX - r.left) / r.width - 0.5, dy = (e.clientY - r.top) / r.height - 0.5;
        rx = 40 - dy * 6; ry = dx * 6;                     // ±3°
        if (!raf) raf = requestAnimationFrame(function () {
          raf = 0;
          stage.style.setProperty('--rx', rx.toFixed(2) + 'deg');
          stage.style.setProperty('--ry', ry.toFixed(2) + 'deg');
        });
      });
      card.addEventListener('pointerleave', function () {
        stage.style.removeProperty('--rx'); stage.style.removeProperty('--ry');
      });
    }
  }

  /* ======================================================================
     Team bios: hover on pointer devices, tap/click/keyboard everywhere
     ====================================================================== */
  function initTeam() {
    // Old-style cards (Bio button) keep working; new cards use a full-photo hit area
    $$('.team-card__toggle').forEach(function (btn) {
      var card = btn.closest('.team-card');
      btn.addEventListener('click', function () {
        var open = btn.getAttribute('aria-expanded') !== 'true';
        btn.setAttribute('aria-expanded', String(open));
        btn.firstChild.nodeValue = open ? 'Close ' : 'Bio ';
        card.classList.toggle('is-open', open);
      });
    });
    var hits = $$('.team-card__hit');
    hits.forEach(function (btn) {
      var card = btn.closest('.team-card');
      btn.addEventListener('click', function () {
        var open = btn.getAttribute('aria-expanded') !== 'true';
        hits.forEach(function (o) { if (o !== btn) { o.setAttribute('aria-expanded', 'false'); o.closest('.team-card').classList.remove('is-open'); } });
        btn.setAttribute('aria-expanded', String(open));
        card.classList.toggle('is-open', open);
      });
      // on touch screens the open bio sits on top: tapping it closes the card
      var bio = card.querySelector('.team-card__bio');
      if (bio) bio.addEventListener('click', function () {
        if (!card.classList.contains('is-open')) return;
        btn.setAttribute('aria-expanded', 'false'); card.classList.remove('is-open'); btn.focus({ preventScroll: true });
      });
    });
  }


  /* ======================================================================
     FAQ accordion
     ====================================================================== */
  function initFaq() {
    var btns = $$('.faq__btn');
    var set = function (btn, open) {
      btn.setAttribute('aria-expanded', String(open));
      var panel = document.getElementById(btn.getAttribute('aria-controls'));
      if (panel) panel.classList.toggle('is-open', open);
    };
    btns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var open = btn.getAttribute('aria-expanded') !== 'true';
        // one answer at a time: opening this one closes whichever was open
        if (open) btns.forEach(function (other) { if (other !== btn && other.getAttribute('aria-expanded') === 'true') set(other, false); });
        set(btn, open);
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
        dlg.classList.toggle('modal--portrait', btn.hasAttribute('data-portrait'));
        var who = btn.getAttribute('data-name');
        title.textContent = who || 'Seller story';            // still labels the dialog for screen readers
        place.textContent = btn.getAttribute('data-place') || '';
        title.parentNode.hidden = !who;                       // no name → no caption bar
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
            setStatus(form, 'error', 'We could not send that' + (d && d.message ? ' (' + d.message + ')' : '') + '. Please try again, or email <a href="mailto:info@AceHomeBuyersUSA.com">info@AceHomeBuyersUSA.com</a>.');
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
  initHeroVideo();
  initMarquee();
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
