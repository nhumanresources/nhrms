/* Legibility layer for the Academy theme.
   Measures the colour actually rendered behind each piece of text and tags the
   element data-accent="dark" | "light" only when the text fails contrast there.
   Presentation only: nothing is collected, stored or sent anywhere. */
(function () {
  'use strict';

  var DARK_LIMIT = 0.25;
  var MIN_CONTRAST = 3;
  var ACCENT = '.text-secondary, .text-gradient-warm, .text-gradient';
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, LINK: 1, META: 1, TITLE: 1, PATH: 1, CIRCLE: 1, RECT: 1, LINE: 1, POLYGON: 1, POLYLINE: 1, DEFS: 1, GRADIENT: 1, STOP: 1, G: 1, SVG: 1, BR: 1, HR: 1, IMG: 1, CANVAS: 1, IFRAME: 1, INPUT: 1, TEXTAREA: 1, SELECT: 1, OPTION: 1 };

  function colorsIn(value) {
    var out = [];
    if (!value) return out;
    var re = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)/g;
    var m;
    while ((m = re.exec(value))) {
      out.push([+m[1], +m[2], +m[3], m[4] === undefined ? 1 : parseFloat(m[4])]);
    }
    return out;
  }

  function luminance(c) {
    function f(v) {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    }
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
  }

  function contrast(a, b) {
    var l1 = luminance(a), l2 = luminance(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }

  function hasDirectText(el) {
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3 && n.textContent.trim()) return true;
    }
    return false;
  }

  /* Composites every painted layer at the element's centre, top down, so
     translucent chips (bg-white/20) read as what they really sit on. */
  function backdropOf(el) {
    var r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return null;
    var cx = r.left + r.width / 2;
    var cy = r.top + r.height / 2;
    if (cx < 0 || cy < 0 || cx > window.innerWidth || cy > window.innerHeight) return null;

    var cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || parseFloat(cs.opacity) < 0.15) return null;

    var stack = document.elementsFromPoint(cx, cy);
    var acc = [0, 0, 0], a = 0;
    for (var i = 0; i < stack.length; i++) {
      var s = stack[i];
      if (s !== el && el.contains(s)) continue;
      var sc = getComputedStyle(s);
      var c = colorsIn(sc.backgroundColor)[0];
      if (!c || c[3] === 0) {
        /* A gradient-only panel (the footer, dark call-to-action bands) has a
           transparent background colour: read the average of its gradient. */
        var g = colorsIn(sc.backgroundImage);
        if (!g.length) continue;
        c = [0, 0, 0, 0];
        for (var k = 0; k < g.length; k++) {
          c[0] += g[k][0] / g.length; c[1] += g[k][1] / g.length;
          c[2] += g[k][2] / g.length; c[3] += g[k][3] / g.length;
        }
        if (c[3] === 0) continue;
      }
      acc[0] = c[0] * c[3] + acc[0] * (1 - c[3]);
      acc[1] = c[1] * c[3] + acc[1] * (1 - c[3]);
      acc[2] = c[2] * c[3] + acc[2] * (1 - c[3]);
      a += c[3] * (1 - a);
      if (a >= 0.95) break;
    }
    return a >= 0.2 ? acc : null;
  }

  function tag() {
    var els = document.querySelectorAll('#root *');
    var again = false;
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (SKIP[el.tagName]) continue;
      if (!hasDirectText(el)) continue;

      /* The top menu and its phone drawer carry their own explicit colours;
         its translucent panel over the slider misreads as a dark backdrop. */
      if (el.closest('nav.fixed')) {
        if (el.hasAttribute('data-accent')) el.removeAttribute('data-accent');
        continue;
      }

      var back = backdropOf(el);
      if (!back) continue;

      var want = luminance(back) < DARK_LIMIT ? 'dark' : 'light';
      var current = el.getAttribute('data-accent');
      if (current) {
        /* Already corrected for this kind of backdrop: keep it. Re-measuring the
           corrected colour would pass, untag it and make the text blink away. */
        if (current === want) continue;
        el.removeAttribute('data-accent');
        again = true;
        continue;
      }

      var cs = getComputedStyle(el);
      var fg = colorsIn(cs.color)[0];
      if (!fg) continue;

      if (contrast(fg, back) >= MIN_CONTRAST) continue;
      el.setAttribute('data-accent', want);
    }
    if (again) setTimeout(schedule, 60);
  }

  var queued = false;
  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () {
      queued = false;
      tag();
    });
  }

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);

  var debounce;
  new MutationObserver(function () {
    clearTimeout(debounce);
    debounce = setTimeout(schedule, 120);
  }).observe(document.documentElement, { childList: true, subtree: true });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', schedule);
  } else {
    schedule();
  }
  setTimeout(schedule, 400);
  setTimeout(schedule, 1200);
  setTimeout(schedule, 2500);
})();
