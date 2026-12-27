/* David and his Meimei — brand centre behaviours
   Contrast table, copyable colour chips, section spy, contained motion demo. */
(function () {
  'use strict';
  var root = document.documentElement;
  var css = getComputedStyle(root);
  function tok(name) { return css.getPropertyValue('--' + name).trim(); }

  /* ---------- contrast table ---------- */
  function rgb(hex) {
    var h = hex.replace('#', '');
    if (h.length === 8) h = h.slice(0, 6);
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function lum(hex) {
    var c = rgb(hex).map(function (v) {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function ratio(a, b) {
    var la = lum(a), lb = lum(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  }
  function badge(ok, level) {
    return '<span class="badge badge--' + (ok ? 'pass' : 'fail') + '">' + (ok ? level : 'fails AA') + '</span>';
  }

  var rows = [
    ['cream', 'forest', 'Cream type on forest'],
    ['cream', 'night', 'Cream type on night'],
    ['gold', 'forest', 'Gold type on forest'],
    ['gold', 'garnet', 'Gold type on garnet'],
    ['gold', 'night', 'Gold type on night'],
    ['brass', 'forest', 'Brass label on forest'],
    ['brass', 'night', 'Brass label on night'],
    ['ink', 'paper', 'Ink type on paper'],
    ['ink', 'cream', 'Ink type on cream'],
    ['ink', 'gold', 'Ink type on gold'],
    ['cream', 'enamel', 'Cream type on enamel'],
    ['cream', 'garnet', 'Cream type on garnet']
  ];
  var tbody = document.getElementById('contrast-rows');
  if (tbody) {
    tbody.innerHTML = rows.map(function (r) {
      var fg = tok(r[0]), bg = tok(r[1]);
      if (!fg || !bg) return '';
      var c = ratio(fg, bg);
      var body = c >= 4.5, bodyAAA = c >= 7, large = c >= 3, largeAAA = c >= 4.5;
      return '<tr>' +
        '<td>' + r[2] + '</td>' +
        '<td><span class="pair"><span class="demo" style="background:' + bg + ';color:' + fg + '">Aa</span><span class="small muted">' + fg.toUpperCase() + ' / ' + bg.toUpperCase() + '</span></span></td>' +
        '<td class="num">' + c.toFixed(2) + ':1</td>' +
        '<td>' + badge(body, bodyAAA ? 'AAA' : 'AA') + '</td>' +
        '<td>' + badge(large, largeAAA ? 'AAA' : 'AA') + '</td>' +
        '</tr>';
    }).join('');
  }

  /* ---------- copyable chips ---------- */
  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy') ? resolve() : reject(new Error('copy refused')); }
      catch (e) { reject(e); }
      document.body.removeChild(ta);
    });
  }
  document.addEventListener('click', function (ev) {
    var chip = ev.target.closest ? ev.target.closest('.chip') : null;
    if (!chip) return;
    var hex = chip.getAttribute('data-hex');
    copy(hex).then(function () {
      chip.classList.add('is-copied');
      setTimeout(function () { chip.classList.remove('is-copied'); }, 1300);
    }, function () { /* clipboard blocked: the value is visible on the chip */ });
  });

  /* ---------- section spy ---------- */
  var links = Array.prototype.slice.call(document.querySelectorAll('.bc-side a'));
  var sections = links.map(function (a) { return document.querySelector(a.getAttribute('href')); });
  if ('IntersectionObserver' in window && sections.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var idx = sections.indexOf(en.target);
        links.forEach(function (a, i) {
          if (i === idx) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-30% 0px -60% 0px', threshold: 0 });
    sections.forEach(function (s) { if (s) spy.observe(s); });
  }

  /* ---------- contained motion demo ---------- */
  var demo = document.getElementById('demo');
  var stage = demo && demo.querySelector('.demo__stage');
  var replay = document.getElementById('demo-replay');
  var status = document.getElementById('demo-status');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var frame = 0, started = 0, running = false;
  var DURATION = 7000;

  function ease(p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
  function clamp01(v) { return Math.min(1, Math.max(0, v)); }
  function smooth(a, b, v) { var t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); }

  function paint(p) {
    stage.style.setProperty('--d', ease(p).toFixed(4));
    stage.style.setProperty('--mr', smooth(0.1, 0.42, p).toFixed(3));
    stage.style.setProperty('--sp', smooth(0.44, 0.66, p).toFixed(3));
    stage.style.setProperty('--s1', smooth(0.62, 0.76, p).toFixed(3));
    stage.style.setProperty('--s2', smooth(0.70, 0.84, p).toFixed(3));
    stage.style.setProperty('--s3', smooth(0.78, 0.94, p).toFixed(3));
  }

  function tick(now) {
    if (!running) return;
    if (!started) started = now;
    var p = clamp01((now - started) / DURATION);
    paint(p);
    if (p < 1) frame = requestAnimationFrame(tick);
    else { running = false; if (status) status.textContent = 'End state: guardian lit, spark ignited, airship assembled.'; }
  }

  function play() {
    if (!stage) return;
    cancelAnimationFrame(frame);
    running = true; started = 0;
    if (status) status.textContent = 'Playing: background drift, guardian arrival, spark, then the airship parts land one at a time.';
    frame = requestAnimationFrame(tick);
    // rAF can stall in background tabs; finish the state instead of freezing half way
    setTimeout(function () { if (running) { running = false; paint(1); if (status) status.textContent = 'End state: guardian lit, spark ignited, airship assembled.'; } }, DURATION + 400);
  }

  if (stage) {
    if (reduced) {
      paint(1);
      if (status) status.textContent = 'Reduced motion is on — showing the end state.';
      if (replay) { replay.disabled = true; replay.style.opacity = '.5'; replay.style.cursor = 'default'; }
    } else {
      paint(0);
      if (replay) replay.addEventListener('click', play);
      if ('IntersectionObserver' in window) {
        var seen = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            if (en.isIntersecting) { seen.disconnect(); play(); }
          });
        }, { threshold: 0.45 });
        seen.observe(demo);
      } else { play(); }
    }
  }

  /* ---------- F: cast sheet — pick a view ---------- */
  var sheet = document.getElementById('castsheet');
  if (sheet) {
    var chips = Array.prototype.slice.call(sheet.querySelectorAll('.castchip'));
    var stage = sheet.querySelector('.castsheet__stage');
    var fig = document.getElementById('cast-fig');
    var nameEl = document.getElementById('cast-name');
    var noteEl = document.getElementById('cast-note');
    var fileEl = document.getElementById('cast-file');
    var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var swapTimer = 0;
    var choose = function (btn) {
      if (!btn || btn.getAttribute('aria-pressed') === 'true') return;
      chips.forEach(function (c) { c.setAttribute('aria-pressed', c === btn ? 'true' : 'false'); });
      var src = btn.querySelector('img').getAttribute('src');
      var label = btn.getAttribute('data-name');
      var note = btn.getAttribute('data-note');
      var file = btn.getAttribute('data-file');
      var apply = function () {
        fig.src = src;
        fig.alt = 'Game sprite of ' + label + ', transparent background.';
        nameEl.textContent = label;
        noteEl.textContent = note;
        if (fileEl) fileEl.textContent = file;
      };
      clearTimeout(swapTimer);
      if (calm) { apply(); stage.classList.remove('is-swapping'); return; }
      stage.classList.add('is-swapping');
      swapTimer = setTimeout(function () {
        var done = function () { stage.classList.remove('is-swapping'); };
        fig.addEventListener('load', done, { once: true });
        apply();
        setTimeout(done, 420);
      }, 170);
    };
    chips.forEach(function (c, i) {
      c.addEventListener('click', function () { choose(c); });
      c.addEventListener('keydown', function (e) {
        var step = (e.key === 'ArrowRight' || e.key === 'ArrowDown') ? 1 : ((e.key === 'ArrowLeft' || e.key === 'ArrowUp') ? -1 : 0);
        if (!step) return;
        e.preventDefault();
        var n = chips[(i + step + chips.length) % chips.length];
        n.focus();
        choose(n);
      });
    });
  }

})();
