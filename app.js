(function () {
  'use strict';

  var hero = document.getElementById('hero');
  var stage = document.getElementById('stage');
  var nav = document.getElementById('nav');
  var root = document.documentElement;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var T = 7400;

  /* ------------------------------------------------------------------
     word metrics: width per em and baseline offset, measured live
     ------------------------------------------------------------------ */
  var meas = document.createElement('div');
  meas.setAttribute('aria-hidden', 'true');
  meas.style.cssText = 'position:absolute;left:-9999px;top:0;white-space:nowrap;visibility:hidden;' +
    'font-family:Inter,sans-serif;font-weight:700;font-size:100px;line-height:1;letter-spacing:-0.045em;';
  meas.textContent = 'Kulshrestha';
  document.body.appendChild(meas);

  var baselineEm = 0.864;
  (function () {
    try {
      var ctx = document.createElement('canvas').getContext('2d');
      if (!ctx) return;
      ctx.font = '700 100px Inter, sans-serif';
      var m = ctx.measureText('Kulshrestha');
      var A = m.fontBoundingBoxAscent;
      var D = m.fontBoundingBoxDescent;
      if (typeof A === 'number' && typeof D === 'number' && A > 0 && D > 0) {
        baselineEm = ((100 - (A + D)) / 2 + A) / 100;
      }
    } catch (e) { /* keep fallback */ }
  })();

  /* ------------------------------------------------------------------
     layout
     ------------------------------------------------------------------ */
  function layout() {
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var heroW = hero.clientWidth;
    var heroH = hero.clientHeight;
    var stageW = Math.max(heroW, heroH * 16 / 9);
    var stageH = stageW * 9 / 16;

    root.style.setProperty('--vw', vw + 'px');
    root.style.setProperty('--vh', vh + 'px');
    root.style.setProperty('--stage-w', stageW.toFixed(2) + 'px');
    root.style.setProperty('--stage-h', stageH.toFixed(2) + 'px');
    root.style.setProperty('--u', (vw < 820 ? 1 : Math.min(vw / 1440, vh / 900)).toFixed(4) + 'px');

    // letter-spacing adds a trailing gap after the last letter: use the visible width
    var wPerEm = Math.max(1, meas.getBoundingClientRect().width / 100 - 0.045);

    var portrait = vh > vw * 1.2;
    var baseline = (portrait ? 0.362 : 0.43) * stageH;

    var heroTop = hero.getBoundingClientRect().top;
    var stageTop = heroTop + (heroH - stageH) / 2;
    var navBottom = nav.getBoundingClientRect().bottom - stageTop;
    var gap = baseline - (navBottom + 0.035 * vh);
    if (gap < 40) gap = 40;

    var kickRatio = 0.86;
    var word = Math.min(
      (stageW * 0.625) / wPerEm,
      (vw * 0.92) / wPerEm,
      gap / (0.727 + 1.32 * kickRatio)
    );
    word = Math.max(28, Math.round(word * 10) / 10);

    root.style.setProperty('--baseline', baseline.toFixed(2) + 'px');
    root.style.setProperty('--word', word + 'px');
    root.style.setProperty('--kicker', (word * kickRatio).toFixed(2) + 'px');
    root.style.setProperty('--word-offset', (word * baselineEm).toFixed(2) + 'px');
  }

  layout();

  var resizeTimer = 0;
  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(layout, 60);
  }
  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('orientationchange', onResize, { passive: true });

  /* ------------------------------------------------------------------
     scroll: parallax on the pinned hero, nav state, pause when covered
     ------------------------------------------------------------------ */
  function initScroll() {
    var sections = [
      { id: 'about', el: document.getElementById('about') },
      { id: 'work', el: document.getElementById('work') },
      { id: 'contact', el: document.getElementById('contact') }
    ];
    var links = Array.prototype.slice.call(document.querySelectorAll('.pill-link'));
    var lastSp = -1;
    var heroHidden = false;
    var pending = false;
    var activeId = 'top';

    function setActive(id) {
      if (id === activeId) return;
      activeId = id;
      links.forEach(function (a) {
        var on = a.getAttribute('data-target') === id;
        a.classList.toggle('is-active', on);
        if (on) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
      });
    }

    function setHeroHidden(hide) {
      if (hide === heroHidden) return;
      heroHidden = hide;
      hero.classList.toggle('is-off', hide);
      var vids = document.querySelectorAll('video');
      var i;
      if (hide) {
        for (i = 0; i < vids.length; i++) { try { vids[i].pause(); } catch (e) {} }
      } else if (rainStarted) {
        var on = document.querySelector('.rain.on');
        if (on) { var pr = on.play(); if (pr && pr.catch) pr.catch(function () {}); }
      }
    }

    function update() {
      pending = false;
      var vh = window.innerHeight || 1;
      var y = window.pageYOffset || document.documentElement.scrollTop || 0;
      var p = Math.min(1, Math.max(0, y / vh));
      if (p !== lastSp) {
        lastSp = p;
        root.style.setProperty('--sp', p.toFixed(4));
      }
      setHeroHidden(y > vh * 1.02);
      nav.classList.toggle('is-scrolled', y > vh * 0.3);

      var id = 'top';
      for (var i = 0; i < sections.length; i++) {
        if (!sections[i].el) continue;
        if (sections[i].el.getBoundingClientRect().top <= vh * 0.45) id = sections[i].id;
      }
      setActive(id);
    }

    function onScroll() {
      if (pending) return;
      pending = true;
      requestAnimationFrame(update);
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    update();
  }

  if (reduced) {
    hero.classList.remove('intro');
    hero.classList.add('reduced', 'done');
    document.documentElement.classList.remove('intro');
    initScroll();
    return;
  }

  /* ------------------------------------------------------------------
     animations
     ------------------------------------------------------------------ */
  function off(t) { return t * 1000 / T; }   // seconds -> keyframe offset

  function kf(t, props, easing) {
    var f = { offset: off(t) };
    for (var k in props) f[k] = props[k];
    if (easing) f.easing = easing;
    return f;
  }

  var animations = [];

  function anim(el, frames) {
    if (!el) return null;
    var a = el.animate(frames, { duration: T, fill: 'both', easing: 'linear' });
    a.pause();
    a.currentTime = 0;
    animations.push(a);
    return a;
  }

  var doorL = document.querySelector('.door-l');
  var doorR = document.querySelector('.door-r');
  var opening = document.getElementById('opening');
  var tilt = document.getElementById('tilt');
  var topShade = document.getElementById('topShade');
  var layerBack = document.getElementById('layerBack');
  var layerMid = document.getElementById('layerMid');
  var layerFront = document.getElementById('layerFront');
  var headline = document.getElementById('headline');
  var kicker = document.getElementById('kicker');
  var letters = Array.prototype.slice.call(document.querySelectorAll('.ltr'));

  /* doors */
  anim(doorL, [
    { offset: 0, transform: 'translateX(0)', easing: 'linear' },
    kf(0.02, { transform: 'translateX(0)' }, 'cubic-bezier(.1,.2,.8,1)'),
    kf(1.13, { transform: 'translateX(-101%)' }),
    { offset: 1, transform: 'translateX(-101%)' }
  ]);
  anim(doorR, [
    { offset: 0, transform: 'translateX(0)', easing: 'linear' },
    kf(0.02, { transform: 'translateX(0)' }, 'cubic-bezier(.4,.6,.9,1)'),
    kf(1.24, { transform: 'translateX(101%)' }),
    { offset: 1, transform: 'translateX(101%)' }
  ]);

  /* tilt video blend + opening fade */
  anim(tilt, [
    { offset: 0, opacity: 0, easing: 'linear' },
    kf(1.19, { opacity: 0 }, 'ease-in-out'),
    kf(1.47, { opacity: 1 }),
    { offset: 1, opacity: 1 }
  ]);
  anim(opening, [
    { offset: 0, opacity: 1, easing: 'linear' },
    kf(2.45, { opacity: 1 }, 'cubic-bezier(.45,0,.55,1)'),
    kf(2.95, { opacity: 0 }),
    { offset: 1, opacity: 0 }
  ]);

  /* nav */
  anim(nav, [
    { offset: 0, opacity: 0, transform: 'translateY(-6px)', easing: 'linear' },
    kf(2.45, { opacity: 0, transform: 'translateY(-6px)' }, 'ease-out'),
    kf(2.75, { opacity: 1, transform: 'translateY(0)' }),
    { offset: 1, opacity: 1, transform: 'translateY(0)' }
  ]);

  /* kicker */
  anim(kicker, [
    { offset: 0, opacity: 0, transform: 'translateY(0.5em)', easing: 'linear' },
    kf(2.45, { opacity: 0, transform: 'translateY(0.5em)' }, 'cubic-bezier(.2,.65,.3,1)'),
    kf(3.10, { opacity: 1, transform: 'translateY(0)' }),
    { offset: 1, opacity: 1, transform: 'translateY(0)' }
  ]);

  /* letters, left to right */
  letters.forEach(function (el, i) {
    var t0 = 2.45 + i * 0.054;
    anim(el, [
      { offset: 0, opacity: 0, transform: 'translateY(0.14em)', easing: 'linear' },
      kf(t0, { opacity: 0, transform: 'translateY(0.14em)' }, 'cubic-bezier(.2,.65,.3,1)'),
      kf(t0 + 0.70, { opacity: 1, transform: 'translateY(0)' }),
      { offset: 1, opacity: 1, transform: 'translateY(0)' }
    ]);
  });

  /* top shade */
  anim(topShade, [
    { offset: 0, opacity: 0, easing: 'linear' },
    kf(2.90, { opacity: 0 }, 'ease-in-out'),
    kf(3.70, { opacity: 1 }),
    { offset: 1, opacity: 1 }
  ]);

  /* back layer */
  anim(layerBack, [
    { offset: 0, transform: 'translateY(0)', easing: 'linear' },
    kf(2.90, { transform: 'translateY(0)' }, 'cubic-bezier(.45,0,.35,1)'),
    kf(4.30, { transform: 'translateY(-1.5%)' }),
    { offset: 1, transform: 'translateY(-1.5%)' }
  ]);

  /* mid layer: rises over the word's feet, then sinks back */
  anim(layerMid, [
    { offset: 0, transform: 'translateY(0)', easing: 'linear' },
    kf(2.90, { transform: 'translateY(0)' }, 'cubic-bezier(.45,0,.3,1)'),
    kf(4.30, { transform: 'translateY(-4%)' }, 'linear'),
    kf(4.60, { transform: 'translateY(-4%)' }, 'cubic-bezier(.45,0,.55,1)'),
    kf(6.90, { transform: 'translateY(0)' }),
    { offset: 1, transform: 'translateY(0)' }
  ]);

  /* headline block */
  anim(headline, [
    { offset: 0, transform: 'translateY(6%)', easing: 'linear' },
    kf(3.00, { transform: 'translateY(6%)' }, 'cubic-bezier(.3,0,.4,1)'),
    kf(4.80, { transform: 'translateY(0)' }),
    { offset: 1, transform: 'translateY(0)' }
  ]);

  /* front layer (the man) */
  anim(layerFront, [
    { offset: 0, transform: 'translateY(66%)', easing: 'linear' },
    kf(3.35, { transform: 'translateY(66%)' }, 'cubic-bezier(.2,.5,.2,1)'),
    kf(6.00, { transform: 'translateY(-2.5%)' }, 'cubic-bezier(.45,0,.55,1)'),
    kf(7.30, { transform: 'translateY(0)' }),
    { offset: 1, transform: 'translateY(0)' }
  ]);

  /* ------------------------------------------------------------------
     tilt video playback: whole clip inside 1.25s - 2.85s
     ------------------------------------------------------------------ */
  var tiltBase = 3.15;
  var tiltDone = false;

  // if a browser blocks the muted autoplay, try again on the first touch or click
  function retryPlay() {
    var t = performance.now() - startTs;
    if (startTs && t > 1250 && t < 2850 && !tiltDone && tilt.paused) {
      tilt.playbackRate = tiltBase;
      var p = tilt.play();
      if (p && p.catch) p.catch(function () {});
    }
  }
  document.addEventListener('pointerdown', retryPlay, { passive: true });
  tilt.addEventListener('loadedmetadata', function () {
    if (tilt.duration && isFinite(tilt.duration)) tiltBase = tilt.duration / 1.6;
  });

  function driveTilt(t, now, prev) {
    if (tiltDone) return;
    var dur = (tilt.duration && isFinite(tilt.duration)) ? tilt.duration : 5.04;
    if (t >= 1250 && t <= 2850) {
      if (tilt.paused) {
        tilt.playbackRate = tiltBase;
        var p = tilt.play();
        if (p && p.catch) p.catch(function () {});
      }
      var target = Math.min(dur, ((t - 1250) / 1600) * dur);
      var dt = Math.max(1 / 120, (now - prev) / 1000);
      var want = (target - tilt.currentTime) / dt;
      var lo = tiltBase * 0.85;
      var hi = tiltBase * 1.2;
      tilt.playbackRate = Math.max(lo, Math.min(hi, isFinite(want) ? want : tiltBase));
    } else if (t > 2850) {
      tiltDone = true;
      tilt.pause();
      try { tilt.currentTime = Math.max(0, dur - 0.02); } catch (e) {}
    }
  }

  /* ------------------------------------------------------------------
     rain loop on the back layer
     ------------------------------------------------------------------ */
  var rains = [document.getElementById('rainA'), document.getElementById('rainB')];
  var rainActive = 0;
  var rainStarted = false;
  var RAIN_LOOP = 3.6;
  var RAIN_SWAP_AT = RAIN_LOOP - 0.75; // 2.85 s

  function startRain() {
    if (rainStarted) return;
    rainStarted = true;
    document.removeEventListener('pointerdown', retryPlay);
    var a = rains[0];
    try { a.currentTime = 0; } catch (e) {}
    a.classList.add('on');
    var p = a.play();
    if (p && p.catch) p.catch(function () {});
    rainActive = 0;
  }

  function swapRain() {
    var cur = rains[rainActive];
    var next = rains[1 - rainActive];
    try { next.currentTime = 0; } catch (e) {}
    next.classList.add('on');
    var p = next.play();
    if (p && p.catch) p.catch(function () {});
    cur.classList.remove('on');
    rainActive = 1 - rainActive;
    setTimeout(function () {
      try { cur.pause(); } catch (e) {}
    }, 800);
  }

  rains.forEach(function (v) {
    v.addEventListener('timeupdate', function () {
      if (!rainStarted) return;
      if (v !== rains[rainActive]) return;
      if (v.currentTime >= RAIN_SWAP_AT) swapRain();
    });
  });

  /* ------------------------------------------------------------------
     master clock
     ------------------------------------------------------------------ */
  var started = false;
  var raf = 0;
  var startTs = 0;
  var prevTs = 0;

  function tick(now) {
    if (!startTs) { startTs = now; prevTs = now; }
    var t = now - startTs;

    for (var i = 0; i < animations.length; i++) {
      animations[i].currentTime = t > T ? T : t;
    }
    driveTilt(t, now, prevTs);
    prevTs = now;

    if (t >= 2400) startRain();

    if (t >= T) {
      finish();
      return;
    }
    raf = requestAnimationFrame(tick);
  }

  function finish() {
    for (var i = 0; i < animations.length; i++) animations[i].cancel();
    animations.length = 0;
    hero.classList.remove('intro');
    hero.classList.add('done');
    document.documentElement.classList.remove('intro');
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  function start() {
    if (started) return;
    started = true;
    try { layout(); } catch (e) {}
    raf = requestAnimationFrame(tick);
  }

  /* ------------------------------------------------------------------
     readiness: images + fonts + tilt video, then 120 ms, failsafe 5 s
     ------------------------------------------------------------------ */
  var critImgs = Array.prototype.slice.call(document.querySelectorAll('img[data-critical]'));

  var imgsReady = Promise.all(critImgs.map(function (img) {
    if (img.decode) {
      return img.decode().catch(function () {
        return new Promise(function (res) {
          if (img.complete) return res();
          img.onload = img.onerror = function () { res(); };
        });
      });
    }
    return new Promise(function (res) {
      if (img.complete) return res();
      img.onload = img.onerror = function () { res(); };
    });
  })).catch(function () {});

  var fontsReady = (document.fonts && document.fonts.ready)
    ? document.fonts.ready.then(function () { layout(); }).catch(function () {})
    : Promise.resolve();

  var tiltReady = new Promise(function (res) {
    var done = false;
    function ok() { if (done) return; done = true; layout(); res(); }
    if (tilt.readyState >= 3) return ok();
    tilt.addEventListener('canplaythrough', ok, { once: true });
    tilt.addEventListener('loadeddata', function () { setTimeout(ok, 400); }, { once: true });
    tilt.addEventListener('error', ok, { once: true });
    setTimeout(ok, 4000);
  });

  Promise.all([imgsReady, fontsReady, tiltReady]).then(function () {
    setTimeout(start, 120);
  }).catch(function () {
    setTimeout(start, 120);
  });

  setTimeout(start, 5000);

  initScroll();
})();
