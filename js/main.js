/* ==========================================================================
   Ace Home Buyers — main.js
   Everything you're likely to edit lives in the CONFIG block at the top.
   ========================================================================== */
(function () {
  'use strict';

  /* ======================================================================
     CONFIG — edit here
     ====================================================================== */
  var CONFIG = {
    // (filled in stage by stage: forms, stats, states, calculator defaults)
  };

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Sticky header shadow ------------------------------------- */
  function initHeader() {
    var header = $('.site-header');
    if (!header) return;
    var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------- Mobile menu ---------------------------------------------- */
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
    window.matchMedia('(min-width: 64em)').addEventListener('change', function (mq) { if (mq.matches) setOpen(false); });
  }

  /* ---------- Hero address → offer form -------------------------------- */
  function initAddressJump() {
    $$('[data-address-jump]').forEach(function (form) {
      form.addEventListener('submit', function (e) {
        var target = $('#offer');
        if (!target) return; // no offer form on this page: let the GET submit go to index.html#offer
        e.preventDefault();
        var value = form.elements.address.value.trim();
        var field = $('#offer [name="address"]');
        if (field && value) field.value = value;
        target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
        // Land the cursor on the next empty field
        var next = $('#offer [name="name"]') || field;
        if (next) setTimeout(function () { next.focus({ preventScroll: true }); }, reduceMotion ? 0 : 500);
      });
    });
    // Arriving from another page as ?address=...#offer
    var params = new URLSearchParams(location.search);
    var addr = params.get('address');
    var offerAddr = $('#offer [name="address"]');
    if (addr && offerAddr) offerAddr.value = addr;
  }

  /* ---------- Scroll reveal -------------------------------------------- */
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
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Boot ------------------------------------------------------ */
  initHeader();
  initMobileMenu();
  initAddressJump();
  initReveal();
})();
