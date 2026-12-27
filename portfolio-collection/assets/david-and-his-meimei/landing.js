/* David and his Meimei — landing motion
   One scroll-linked value per chapter (--p) drives the layer travel in CSS.
   With motion off the page is a plain document: images, then copy. */
(function () {
  'use strict';
  var root = document.documentElement;
  var btn = document.getElementById('motion-btn');
  var chapters = Array.prototype.map.call(document.querySelectorAll('.chapter'), function (el) {
    return {
      el: el,
      stage: el.querySelector('.stage'),
      lead: el.querySelector('.lead--pair'),
      copy: el.querySelector('.copy'),
      link: document.querySelector('.rail a[data-go="' + el.id + '"]'),
      top: 0, h: 0, stageH: 0, travel: 1, fade: 0.2, fadePx: 0,
      lastP: -1, lastFade: -1, lastCf: -1, lastOut: -1, active: null, inert: null
    };
  });
  var ticking = false;
  var activeId = '';

  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function motionOn() { return root.dataset.motion !== 'off'; }
  function pad(n) { return Math.round(n * 1000) / 1000; }

  function measure() {
    for (var i = 0; i < chapters.length; i++) {
      var c = chapters[i];
      var wasStatic = !motionOn();
      c.top = c.el.getBoundingClientRect().top + window.pageYOffset;
      c.stageH = c.stage.offsetHeight;
      c.h = c.el.offsetHeight;
      c.travel = Math.max(1, c.h - c.stageH);
      if (i === 0) { c.fade = 1; c.fadePx = 0; continue; }
      var p = chapters[i - 1];
      var overlap = (p.top + p.h - p.stageH) - c.top;
      c.fadePx = clamp(overlap, 0, c.travel * 0.6);
      c.fade = clamp(c.fadePx / c.travel, 0.03, 0.6);
      if (wasStatic) c.lastP = -1;
    }
    fitPairs();
    update(true);
  }

  // Rev 10: on tall portrait phones the paired cast stands side by side across the upper
  // half, its feet resting just above the copy block — never behind the words. The CSS
  // gives each chapter its preferred ceiling; here we only shrink the pair when the height
  // left above the copy is smaller than that, and pin its baseline to the copy's top edge.
  var PAIR_CAP = { 'ch-01': [0.44, 0.96], 'ch-03': [0.40, 0.88], 'ch-05': [0.44, 0.96], 'ch-09': [0.40, 0.88] };
  function fitPairs() {
    var fit = motionOn() && window.matchMedia('(orientation: portrait) and (max-width: 820px)').matches;
    for (var i = 0; i < chapters.length; i++) {
      var c = chapters[i];
      if (!c.lead || !c.copy) continue;
      if (!fit) {
        c.el.classList.remove('pair-wash');
        c.lead.style.removeProperty('--lx');
        c.lead.style.removeProperty('--lh');
        c.lead.style.removeProperty('--ly');
        continue;
      }
      var cap = PAIR_CAP[c.el.id] || [0.42, 0.94];
      var stageH = c.stage.clientHeight;
      var base = Math.min(cap[0] * stageH, cap[1] * window.innerWidth);
      var copyH = c.copy.offsetHeight;
      var gap = 20, topPad = 58;
      var room = stageH - copyH - gap - topPad;
      if (room < 0.38 * stageH) {
        // too little clear height above the words: the pair stands in the top band and its
        // lower half dissolves into the stage wash, with the lead layer under the wash
        // the pair parks just under the header and is sized so the FACE zone of the shorter
        // character (Meimei, 72% of David's height) always clears the top of the copy
        var copyTop = stageH - copyH;
        var lh = Math.min(base, 0.46 * stageH, (copyTop - topPad - 6) / 0.5392);
        lh = Math.max(120, lh);
        c.el.classList.add('pair-wash');
        c.lead.style.setProperty('--lx', '50%');
        c.lead.style.setProperty('--lh', Math.round(lh) + 'px');
        c.lead.style.setProperty('--ly', Math.round(stageH - topPad - lh) + 'px');
      } else {
        c.el.classList.remove('pair-wash');
        c.lead.style.removeProperty('--lx');
        c.lead.style.setProperty('--lh', Math.round(Math.min(base, room)) + 'px');
        c.lead.style.setProperty('--ly', Math.round(copyH + gap) + 'px');
      }
    }
  }

  function update(force) {
    ticking = false;
    var y = window.pageYOffset;
    var vh = window.innerHeight;
    var on = motionOn();
    var nextActive = activeId;

    for (var i = 0; i < chapters.length; i++) {
      var c = chapters[i];
      if (on) {
        var p = clamp((y - c.top) / c.travel, 0, 1);
        var f = i === 0 ? 1 : clamp(p / c.fade, 0, 1);
        if (force || Math.abs(p - c.lastP) > 0.0004) {
          c.stage.style.setProperty('--p', pad(p));
          c.lastP = p;
        }
        if (force || Math.abs(f - c.lastFade) > 0.002) {
          c.stage.style.setProperty('--fade', pad(f));
          c.lastFade = f;
        }
        // The scene dissolves from one chapter into the next, but the words never sit on
        // top of each other: the outgoing copy leaves first, the incoming copy arrives
        // once its scene is more than half in.
        if (i > 0) {
          var cf = clamp((f - 0.5) / 0.5, 0, 1);
          var prev = chapters[i - 1];
          var out = clamp(1 - f * 2, 0, 1);
          if (force || Math.abs(cf - c.lastCf) > 0.002) { c.stage.style.setProperty('--cf', pad(cf)); c.lastCf = cf; }
          if (force || Math.abs(out - prev.lastOut) > 0.002) { prev.stage.style.setProperty('--out', pad(out)); prev.lastOut = out; }
        }
      } else if (c.lastP !== -1 || c.lastFade !== -1 || c.lastCf !== -1 || c.lastOut !== -1) {
        c.stage.style.removeProperty('--p');
        c.stage.style.removeProperty('--fade');
        c.stage.style.removeProperty('--cf');
        c.stage.style.removeProperty('--out');
        c.lastP = -1; c.lastFade = -1; c.lastCf = -1; c.lastOut = -1;
      }
      if (c.top + c.fadePx * 0.55 <= y + 4) nextActive = c.el.id;
    }
    if (!nextActive) nextActive = chapters[0].el.id;
    // Scenes are stacked on the same viewport: only the scene that owns the screen
    // may take clicks, hover or keyboard focus. Everything else is inert.
    for (var m = 0; m < chapters.length; m++) {
      var ch = chapters[m];
      var live = !on || ch.el.id === nextActive;
      if (live === ch.inert) continue;
      ch.inert = live;
      if (live) ch.el.removeAttribute('inert'); else ch.el.setAttribute('inert', '');
    }
    for (var q = 0; q < chapters.length; q++) {
      var cq = chapters[q];
      var isLive = cq.el.id === nextActive;
      if (isLive === cq.isLive) continue;
      cq.isLive = isLive;
      if (isLive) cq.el.setAttribute('data-live', ''); else cq.el.removeAttribute('data-live');
    }
    if (nextActive !== activeId || force) {
      activeId = nextActive;
      for (var j = 0; j < chapters.length; j++) {
        var l = chapters[j].link;
        if (!l) continue;
        if (chapters[j].el.id === activeId) l.setAttribute('aria-current', 'step');
        else l.removeAttribute('aria-current');
      }
    }
  }

  function request() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () { update(false); });
    // rAF can be throttled in background tabs and some embedded views; never let a
    // scroll go unprocessed because the frame callback did not arrive.
    window.setTimeout(function () { if (ticking) update(false); }, 90);
  }

  function chapterStart(c) {
    // Land where the arriving scene is fully visible: its top plus the dissolve.
    return Math.max(0, Math.round(motionOn() && c.id !== 'ch-01' ? c.top + c.fadePx : c.top));
  }

  function goTo(id, push) {
    var c = chapters.filter(function (x) { return x.el.id === id; })[0];
    if (!c) return false;
    var y = chapterStart(c);
    var smooth = motionOn() && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: y, behavior: smooth ? 'smooth' : 'auto' });
    if (push && history.replaceState) {
      try { history.replaceState(null, '', '#' + id); } catch (e) { /* file:// */ }
    }
    return true;
  }

  document.addEventListener('click', function (ev) {
    var a = ev.target.closest ? ev.target.closest('[data-go]') : null;
    if (!a) return;
    var id = a.getAttribute('data-go');
    if (goTo(id, true)) ev.preventDefault();
  });

  if (btn) {
    btn.addEventListener('click', function () {
      var on = !motionOn();
      root.dataset.motion = on ? 'on' : 'off';
      btn.setAttribute('aria-pressed', on ? 'false' : 'true');
      var label = btn.querySelector('.motion-btn__label');
      if (label) label.textContent = on ? 'Pause motion' : 'Play motion';
      btn.setAttribute('aria-label', on ? 'Pause motion' : 'Play motion');
      try { localStorage.setItem('meimei-motion', on ? 'on' : 'off'); } catch (e) {}
      measure();
    });
  }

  window.addEventListener('scroll', request, { passive: true });
  var rt;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(measure, 140);
  });
  window.addEventListener('orientationchange', function () { setTimeout(measure, 260); });
  window.addEventListener('load', measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

  // bring the next scenes' images in early, never all at once
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var imgs = en.target.querySelectorAll('img[loading="lazy"]');
        for (var i = 0; i < imgs.length; i++) { imgs[i].loading = 'eager'; }
        io.unobserve(en.target);
      });
    }, { rootMargin: '130% 0px 130% 0px' });
    for (var i = 1; i < chapters.length; i++) io.observe(chapters[i].el);
  } else {
    var lazy = document.querySelectorAll('img[loading="lazy"]');
    for (var k = 0; k < lazy.length; k++) lazy[k].loading = 'eager';
  }

  var has = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  if (has && has.addEventListener) has.addEventListener('change', function () { measure(); });

  measure();
  if (location.hash && chapters.some(function (c) { return '#' + c.el.id === location.hash; })) {
    window.requestAnimationFrame(function () { goTo(location.hash.slice(1), false); });
  }
  // index card preview: the collection frames this page and drives its scroll from the
  // hover clock. Same protocol the other native pages speak (portfolio-ready / portfolio-playback).
  function ready() {
    try { if (window.parent !== window) window.parent.postMessage({ type: 'portfolio-ready' }, location.origin); } catch (e) {}
  }
  if (document.readyState === 'complete') ready(); else window.addEventListener('load', ready);
  window.addEventListener('message', function (ev) {
    if (ev.origin !== location.origin || !ev.data || ev.data.type !== 'portfolio-playback') return;
    if (!ev.data.active) return;
    var max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    var p = Math.min(1, Math.max(0, Number(ev.data.progress) || 0));
    window.scrollTo(0, Math.round(max * p));
  });
})();
