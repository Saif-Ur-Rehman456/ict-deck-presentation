(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var sections = Array.prototype.slice.call(document.querySelectorAll('[data-slide]'));
  var rail = document.querySelector('.rail');
  var progressBar = document.getElementById('progressBar');
  var motionBtn = document.getElementById('motionToggle');

  /* ---------- rail ---------- */
  sections.forEach(function (sec, i) {
    var b = document.createElement('button');
    b.className = 'rail__item' + (i === 0 ? ' is-active' : '');
    b.setAttribute('data-target', '#' + sec.id);
    b.setAttribute('aria-label', 'Go to slide ' + (i + 1));
    b.innerHTML = '<span>' + (i < 10 ? '0' + i : i) + '</span>';
    b.addEventListener('click', function () {
      sec.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    });
    rail.appendChild(b);
  });
  var railItems = Array.prototype.slice.call(rail.children);

  /* ---------- split into words ---------- */
  document.querySelectorAll('[data-words]').forEach(function (el) {
    var words = el.textContent.trim().split(/\s+/);
    el.textContent = '';
    words.forEach(function (w, i) {
      var wrap = document.createElement('span');
      wrap.className = 'word';
      var inner = document.createElement('span');
      inner.textContent = w;
      inner.style.setProperty('--wi', i);
      wrap.appendChild(inner);
      el.appendChild(wrap);
      el.appendChild(document.createTextNode(' '));
    });
  });

  /* ---------- bar fills ---------- */
  document.querySelectorAll('.bar__fill').forEach(function (f) {
    f.style.setProperty('--w', f.getAttribute('data-width') || 0);
  });

  /* ---------- reveal observer ---------- */
  var revealObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target;
      if (el.hasAttribute('data-reveal')) el.classList.add('is-in');
      if (el.classList.contains('chart')) el.classList.add('is-in');
      if (el.classList.contains('timeline')) el.classList.add('is-in');
      if (el.classList.contains('bar-row')) el.classList.add('is-in');
      if (el.hasAttribute('data-count')) el.classList.add('is-in');
      revealObs.unobserve(el);
    });
  }, { threshold: 0.18, rootMargin: '0px 0px -8% 0px' });

  document.querySelectorAll('[data-reveal], .chart, .timeline, .bar-row, [data-words]').forEach(function (el) {
    revealObs.observe(el);
  });

  /* stagger children of lists */
  document.querySelectorAll('.steps, .econ-notes, .takeaway__grid, .numbers, .organ-grid').forEach(function (list) {
    Array.prototype.forEach.call(list.children, function (child, i) {
      child.style.setProperty('--i', Math.min(i, 8));
    });
  });

  /* ---------- counters ---------- */
  var counterObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target, target = parseFloat(el.getAttribute('data-count'));
      var dec = parseInt(el.getAttribute('data-decimals') || '0', 10);
      var t0 = performance.now(), dur = 1600;
      function step(now) {
        var p = Math.min((now - t0) / dur, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = (target * eased).toFixed(dec);
        if (p < 1) requestAnimationFrame(step);
        else el.textContent = target.toFixed(dec);
      }
      requestAnimationFrame(step);
      counterObs.unobserve(el);
    });
  }, { threshold: 0.6 });
  document.querySelectorAll('[data-count]').forEach(function (el) { counterObs.observe(el); });

  /* ---------- chart ---------- */
  (function buildChart() {
    var line = document.getElementById('linePath');
    var area = document.getElementById('areaPath');
    var dots = document.getElementById('dots');
    if (!line || !area || !dots) return;
    var values = [2.0, 2.7, 3.4, 4.1, 5.0, 5.6];
    var x0 = 60, x1 = 860, y0 = 330, yTop = 40, max = 6;
    var pts = values.map(function (v, i) {
      return {
        x: x0 + (x1 - x0) * (i / (values.length - 1)),
        y: y0 - (v / max) * (y0 - yTop)
      };
    });
    function smooth(points) {
      var d = 'M' + points[0].x.toFixed(1) + ' ' + points[0].y.toFixed(1);
      for (var i = 0; i < points.length - 1; i++) {
        var p0 = points[i - 1] || points[i], p1 = points[i];
        var p2 = points[i + 1], p3 = points[i + 2] || p2;
        var c1x = p1.x + (p2.x - p0.x) / 6, c1y = p1.y + (p2.y - p0.y) / 6;
        var c2x = p2.x - (p3.x - p1.x) / 6, c2y = p2.y - (p3.y - p1.y) / 6;
        d += ' C' + c1x.toFixed(1) + ' ' + c1y.toFixed(1) + ',' + c2x.toFixed(1) + ' ' + c2y.toFixed(1) + ',' + p2.x.toFixed(1) + ' ' + p2.y.toFixed(1);
      }
      return d;
    }
    var d = smooth(pts);
    line.setAttribute('d', d);
    area.setAttribute('d', d + ' L' + pts[pts.length - 1].x + ' ' + y0 + ' L' + pts[0].x + ' ' + y0 + ' Z');
    var len = line.getTotalLength();
    line.style.setProperty('--len', len);
    pts.forEach(function (p, i) {
      var c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); c.setAttribute('r', 5);
      c.setAttribute('class', 'dot');
      c.style.transitionDelay = (0.7 + i * 0.12) + 's';
      dots.appendChild(c);
      var t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      t.setAttribute('x', p.x); t.setAttribute('y', p.y - 16);
      t.setAttribute('text-anchor', 'middle');
      t.setAttribute('fill', 'rgba(255,255,255,.55)');
      t.setAttribute('font-size', '12');
      t.setAttribute('font-family', 'Inter Tight, sans-serif');
      t.textContent = values[i].toFixed(1);
      t.setAttribute('opacity', '0');
      t.style.transition = 'opacity .6s ease ' + (1 + i * 0.12) + 's';
      dots.appendChild(t);
      var chartEl = document.getElementById('chart');
      new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) t.setAttribute('opacity', '1');
      }, { threshold: 0.4 }).observe(chartEl);
    });
  })();

  /* ---------- packets along path ---------- */
  (function packets() {
    var path = document.getElementById('packetPath');
    if (!path) return;
    var circles = [
      { el: document.getElementById('packetA'), off: 0 },
      { el: document.getElementById('packetB'), off: 0.34 },
      { el: document.getElementById('packetC'), off: 0.67 }
    ].filter(function (c) { return c.el; });
    if (!circles.length) return;
    var len = path.getTotalLength();
    var visible = false;
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { threshold: 0.1 }).observe(path);
    var start = performance.now();
    function tick(now) {
      if (visible && !reduce) {
        var p = ((now - start) / 4200) % 1;
        circles.forEach(function (c, i) {
          var t = (p + c.off) % 1;
          var pt = path.getPointAtLength(t * len);
          c.el.setAttribute('cx', pt.x);
          c.el.setAttribute('cy', pt.y);
          c.el.setAttribute('opacity', String(0.25 + 0.75 * Math.sin(Math.PI * t)));
        });
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  })();

  /* ---------- parallax ---------- */
  var parallaxEls = Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
  function parallax() {
    if (reduce) return;
    var vh = window.innerHeight;
    parallaxEls.forEach(function (img) {
      var r = img.parentElement.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      var amt = parseFloat(img.getAttribute('data-parallax')) || 0.1;
      var mid = r.top + r.height / 2 - vh / 2;
      img.style.transform = 'translate3d(0,' + (-mid * amt).toFixed(2) + 'px,0)';
    });
  }

  /* ---------- scroll: progress + active slide ---------- */
  var ticking = false;
  function onScroll() {
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    var p = max > 0 ? window.scrollY / max : 0;
    progressBar.style.width = (p * 100).toFixed(2) + '%';
    var best = 0, bestDist = Infinity;
    sections.forEach(function (s, i) {
      var r = s.getBoundingClientRect();
      var d = Math.abs(r.top + r.height / 2 - window.innerHeight / 2);
      if (d < bestDist) { bestDist = d; best = i; }
    });
    railItems.forEach(function (b, i) { b.classList.toggle('is-active', i === best); });
    parallax();
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------- keyboard ---------- */
  function goTo(i) {
    var idx = Math.max(0, Math.min(sections.length - 1, i));
    sections[idx].scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }
  function currentIndex() {
    var best = 0, bestDist = Infinity;
    sections.forEach(function (s, i) {
      var r = s.getBoundingClientRect();
      var d = Math.abs(r.top);
      if (d < bestDist) { bestDist = d; best = i; }
    });
    return best;
  }
  window.addEventListener('keydown', function (e) {
    var k = e.key;
    if (k === 'ArrowDown' || k === 'PageDown' || k === ' ') { e.preventDefault(); goTo(currentIndex() + 1); }
    else if (k === 'ArrowUp' || k === 'PageUp') { e.preventDefault(); goTo(currentIndex() - 1); }
    else if (k === 'Home') { e.preventDefault(); goTo(0); }
    else if (k === 'End') { e.preventDefault(); goTo(sections.length - 1); }
  });

  /* ---------- cursor ---------- */
  var dot = document.querySelector('.cursor__dot');
  var ring = document.querySelector('.cursor__ring');
  if (dot && ring && window.matchMedia('(hover:hover)').matches) {
    var mx = window.innerWidth / 2, my = window.innerHeight / 2, rx = mx, ry = my;
    window.addEventListener('mousemove', function (e) {
      mx = e.clientX; my = e.clientY;
      dot.style.left = mx + 'px'; dot.style.top = my + 'px';
    }, { passive: true });
    (function loop() {
      rx += (mx - rx) * 0.16; ry += (my - ry) * 0.16;
      ring.style.left = rx + 'px'; ring.style.top = ry + 'px';
      requestAnimationFrame(loop);
    })();
    document.querySelectorAll('a, button, .organ, .def, .tradeoff__side, .statement__strip img').forEach(function (el) {
      el.addEventListener('mouseenter', function () { document.body.classList.add('is-hover'); });
      el.addEventListener('mouseleave', function () { document.body.classList.remove('is-hover'); });
    });
  }

  /* ---------- tilt ---------- */
  document.querySelectorAll('[data-tilt]').forEach(function (card) {
    card.addEventListener('mousemove', function (e) {
      var r = card.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - 0.5;
      var py = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = 'perspective(900px) rotateY(' + (px * 7).toFixed(2) + 'deg) rotateX(' + (-py * 7).toFixed(2) + 'deg) translateY(-4px)';
    });
    card.addEventListener('mouseleave', function () { card.style.transform = ''; });
  });

  /* ---------- motion toggle ---------- */
  var motionOff = false;
  if (motionBtn) {
    motionBtn.addEventListener('click', function () {
      motionOff = !motionOff;
      document.body.classList.toggle('motion-off', motionOff);
      motionBtn.textContent = 'Motion: ' + (motionOff ? 'off' : 'on');
      motionBtn.setAttribute('aria-pressed', String(motionOff));
    });
  }

  /* ---------- restart ---------- */
  var restart = document.getElementById('restartBtn');
  if (restart) restart.addEventListener('click', function () { goTo(0); });

  /* ---------- particle canvases ---------- */
  function network(canvas, opts) {
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = 0, h = 0, nodes = [];
    var mouse = { x: -999, y: -999 };
    function resize() {
      var r = canvas.getBoundingClientRect();
      w = r.width; h = r.height;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = Math.round(Math.min(110, Math.max(38, (w * h) / 16000)));
      nodes = [];
      for (var i = 0; i < count; i++) {
        nodes.push({
          x: Math.random() * w, y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.22, vy: (Math.random() - 0.5) * 0.22,
          r: Math.random() * 1.6 + 0.6
        });
      }
    }
    window.addEventListener('resize', resize);
    resize();
    canvas.addEventListener('mousemove', function (e) {
      var r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    });
    canvas.addEventListener('mouseleave', function () { mouse.x = -999; mouse.y = -999; });
    var running = true;
    new IntersectionObserver(function (es) { running = es[0].isIntersecting; }, { threshold: 0 }).observe(canvas);
    (function frame() {
      if (running && !motionOff && !reduce) {
        ctx.clearRect(0, 0, w, h);
        for (var i = 0; i < nodes.length; i++) {
          var n = nodes[i];
          n.x += n.vx; n.y += n.vy;
          if (n.x < 0 || n.x > w) n.vx *= -1;
          if (n.y < 0 || n.y > h) n.vy *= -1;
          var dx = n.x - mouse.x, dy = n.y - mouse.y;
          var md = Math.sqrt(dx * dx + dy * dy);
          if (md < 160 && md > 1) { n.x += (dx / md) * 0.5; n.y += (dy / md) * 0.5; }
          for (var j = i + 1; j < nodes.length; j++) {
            var m = nodes[j];
            var ax = n.x - m.x, ay = n.y - m.y;
            var d2 = ax * ax + ay * ay;
            if (d2 < 19000) {
              var a = (1 - d2 / 19000) * (opts.linkAlpha || 0.18);
              ctx.strokeStyle = 'rgba(' + (opts.linkRGB || '160,170,255') + ',' + a.toFixed(3) + ')';
              ctx.lineWidth = 0.6;
              ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(m.x, m.y); ctx.stroke();
            }
          }
        }
        for (var k = 0; k < nodes.length; k++) {
          var q = nodes[k];
          var near = Math.hypot(q.x - mouse.x, q.y - mouse.y) < 150;
          ctx.beginPath();
          ctx.arc(q.x, q.y, q.r + (near ? 0.9 : 0), 0, Math.PI * 2);
          ctx.fillStyle = near ? 'rgba(94,242,214,.95)' : (opts.dotColor || 'rgba(200,205,230,.6)');
          ctx.fill();
        }
      }
      requestAnimationFrame(frame);
    })();
  }
  network(document.getElementById('coverCanvas'), { linkAlpha: 0.16, linkRGB: '150,160,255' });
  network(document.getElementById('endCanvas'), { linkAlpha: 0.3, linkRGB: '94,242,214', dotColor: 'rgba(94,242,214,.7)' });

  /* ---------- smooth anchor links ---------- */
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var el = document.querySelector(a.getAttribute('href'));
      if (!el) return;
      e.preventDefault();
      el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    });
  });
})();
