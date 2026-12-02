/* RECIRCA — site behaviour. Small, dependency-free. */
(function () {
  var doc = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- header shadow on scroll ---------- */
  var hdr = document.querySelector('.hdr');
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      if (hdr) hdr.classList.toggle('scrolled', window.scrollY > 8);
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- mobile menu ---------- */
  var burger = document.querySelector('.burger');
  function setMenu(open) {
    document.body.classList.toggle('menu-open', open);
    if (burger) {
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }
  }
  if (burger) {
    burger.addEventListener('click', function () {
      setMenu(!document.body.classList.contains('menu-open'));
    });
    document.querySelectorAll('.nav a').forEach(function (a) {
      a.addEventListener('click', function () { setMenu(false); });
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
    window.matchMedia('(min-width: 981px)').addEventListener('change', function (m) { if (m.matches) setMenu(false); });
  }

  /* ---------- counters ---------- */
  function fmt(n, dec) {
    try { return n.toLocaleString('en-IN', { minimumFractionDigits: dec, maximumFractionDigits: dec }); }
    catch (e) { return n.toFixed(dec); }
  }
  function runCount(el) {
    if (el.dataset.done) return;
    el.dataset.done = '1';
    var end = parseFloat(el.dataset.count);
    var dec = parseInt(el.dataset.dec || '0', 10);
    var pre = el.dataset.pre || '';
    var suf = el.dataset.suf || '';
    if (reduce) { el.textContent = pre + fmt(end, dec) + suf; return; }
    var t0 = null, dur = 1400;
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = pre + fmt(end * e, dec) + suf;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* ---------- reveal + scene play/pause ---------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('.rv'));
  var scenes = Array.prototype.slice.call(document.querySelectorAll('.scene'));
  var counters = Array.prototype.slice.call(document.querySelectorAll('[data-count]'));
  var views = Array.prototype.slice.call(document.querySelectorAll('[data-inview]'));

  if (!('IntersectionObserver' in window) || reduce) {
    revealEls.forEach(function (el) { el.classList.add('in'); });
    scenes.forEach(function (el) { el.classList.add('on'); });
    views.forEach(function (el) { el.classList.add('in-view'); });
    counters.forEach(runCount);
  } else {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          ro.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.01 });
    revealEls.forEach(function (el) { ro.observe(el); });

    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { en.target.classList.toggle('on', en.isIntersecting); });
    }, { rootMargin: '80px 0px 80px 0px', threshold: 0 });
    scenes.forEach(function (el) { so.observe(el); });

    var vo = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in-view'); vo.unobserve(en.target); }
      });
    }, { threshold: 0.25 });
    views.forEach(function (el) { vo.observe(el); });

    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { runCount(en.target); co.unobserve(en.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { co.observe(el); });

    /* safety net: never leave content hidden */
    window.addEventListener('load', function () {
      setTimeout(function () {
        revealEls.forEach(function (el) {
          var r = el.getBoundingClientRect();
          if (r.top < window.innerHeight && r.bottom > 0) el.classList.add('in');
        });
      }, 400);
    });
  }

  /* ---------- form delivery (FormSubmit → maisonpanch405@gmail.com) ---------- */
  var FS = 'https://formsubmit.co/ajax/maisonpanch405@gmail.com';
  function sendForm(data) {
    data._captcha = 'false';
    data._template = 'table';
    return fetch(FS, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(data)
    }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); });
  }

  /* ---------- newsletter ---------- */
  document.querySelectorAll('.nform').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = f.querySelector('input[type="email"]');
      var msg = f.parentNode.querySelector('.msg');
      var btn = f.querySelector('button');
      var v = (input.value || '').trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
        if (msg) { msg.textContent = 'Enter a valid email address, like name@restaurant.in'; msg.classList.add('err'); }
        input.focus();
        return;
      }
      if (msg) { msg.classList.remove('err'); msg.textContent = 'Subscribing…'; }
      btn.disabled = true;
      sendForm({ _subject: 'New Recirca newsletter subscriber', email: v, page: location.pathname })
        .then(function (res) {
          if (res.ok && String(res.j.success) === 'true') {
            msg.textContent = 'Subscribed. The first Recirca update arrives on the 1st of next month.';
            f.reset();
          } else {
            msg.textContent = 'Thanks! Your sign-up is in. (We’re just switching on our mailing list — you’ll hear from us soon.)';
            f.reset();
          }
        })
        .catch(function () {
          msg.textContent = 'Couldn’t reach our server. Email maisonpanch405@gmail.com or message us on WhatsApp.';
          msg.classList.add('err');
        })
        .then(function () { btn.disabled = false; });
    });
  });

  /* ---------- enquiry form: restaurant / buyer ---------- */
  var tabR = document.getElementById('tab-restaurant');
  var tabB = document.getElementById('tab-buyer');
  var eform = document.getElementById('enquiry');
  if (tabR && tabB && eform) {
    var copy = {
      restaurant: {
        org: 'Restaurant or kitchen name', vol: 'Used oil per week',
        opts: ['Under 10 litres', '10–25 litres', '25–50 litres', 'Over 50 litres'], sel: 1,
        btn: 'Request a pickup',
        ok: 'Request received. We’ll confirm your first pickup slot on WhatsApp within one working day.'
      },
      buyer: {
        org: 'Company name', vol: 'Monthly volume needed',
        opts: ['Under 1 tonne', '1–5 tonnes', '5–20 tonnes', 'Over 20 tonnes'], sel: 1,
        btn: 'Request a trial quantity',
        ok: 'Request received. We’ll email current grade specs and available volumes within two working days.'
      }
    };
    var side = 'restaurant';
    var orgL = document.getElementById('org-label');
    var volL = document.getElementById('vol-label');
    var vol = document.getElementById('f-vol');
    var sub = document.getElementById('f-submit');
    var emsg = document.getElementById('e-msg');
    function render(s) {
      side = s;
      var c = copy[s];
      tabR.setAttribute('aria-selected', String(s === 'restaurant'));
      tabB.setAttribute('aria-selected', String(s === 'buyer'));
      orgL.textContent = c.org;
      volL.textContent = c.vol;
      vol.innerHTML = '';
      c.opts.forEach(function (o, i) {
        var op = document.createElement('option');
        op.textContent = o;
        if (i === c.sel) op.selected = true;
        vol.appendChild(op);
      });
      sub.querySelector('.lbl').textContent = c.btn;
      emsg.textContent = '';
      emsg.classList.remove('err');
    }
    tabR.addEventListener('click', function () { render('restaurant'); });
    tabB.addEventListener('click', function () { render('buyer'); });
    var want = (location.hash || '').replace('#', '') || (new URLSearchParams(location.search).get('side') || '');
    render(want === 'buyer' ? 'buyer' : 'restaurant');
    window.addEventListener('hashchange', function () {
      var h = location.hash.replace('#', '');
      if (h === 'buyer' || h === 'restaurant') render(h);
    });
    eform.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = document.getElementById('f-name').value.trim();
      var org = document.getElementById('f-org').value.trim();
      var phone = document.getElementById('f-phone').value.trim();
      if (!name || !org || !phone) {
        emsg.textContent = 'Add your name, ' + (side === 'buyer' ? 'company' : 'restaurant') + ' and a phone number so we can reply.';
        emsg.classList.add('err');
        return;
      }
      var val = function (id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; };
      emsg.classList.remove('err');
      emsg.textContent = 'Sending…';
      sub.disabled = true;
      sendForm({
        _subject: (side === 'buyer' ? 'Recirca buyer enquiry — ' : 'Recirca pickup request — ') + org,
        type: side === 'buyer' ? 'Fuel buyer' : 'Restaurant pickup',
        name: name, organisation: org, phone: phone,
        email: val('f-email'), city: val('f-city'), volume: val('f-vol'), note: val('f-note')
      }).then(function () {
        eform.reset(); render(side);
        emsg.textContent = copy[side].ok;
      }).catch(function () {
        emsg.textContent = 'Couldn’t send right now. Please WhatsApp +91 70990 33446 or email maisonpanch405@gmail.com.';
        emsg.classList.add('err');
      }).then(function () { sub.disabled = false; });
    });
  }

  /* ---------- copy buttons ---------- */
  document.querySelectorAll('.copy').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = b.getAttribute('data-copy');
      var done = function () { var o = b.textContent; b.textContent = 'Copied'; setTimeout(function () { b.textContent = o; }, 1500); };
      try {
        navigator.clipboard.writeText(t).then(done, function () {
          var r = document.createRange(); r.selectNodeContents(b.previousElementSibling);
          var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
        });
      } catch (err) { /* noop */ }
    });
  });


  /* =========== v2 motion: progress, parallax, video, ride =========== */
  var conn = navigator.connection || {};
  var lowData = /(^|-)2g/.test(conn.effectiveType || '');
  var coarse = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 900;
  var prog = document.querySelector('.progress');
  var pars = Array.prototype.slice.call(document.querySelectorAll('[data-par]'));
  var ride = document.querySelector('.ride');
  var rideFigs = ride ? ride.querySelectorAll('.scenes figure') : [];
  var rideCaps = ride ? ride.querySelectorAll('.cap article') : [];
  var rideTicks = ride ? ride.querySelectorAll('.ticks li') : [];
  var visPar = new Set();
  if ('IntersectionObserver' in window && !reduce && !coarse) {
    var po = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) visPar.add(e.target); else visPar.delete(e.target); });
    }, { rootMargin: '120px 0px' });
    pars.forEach(function (el) { po.observe(el); });
  }
  var mticking = false;
  function frame() {
    mticking = false;
    var vh = window.innerHeight, sy = window.scrollY;
    if (prog) {
      var max = document.documentElement.scrollHeight - vh;
      prog.style.setProperty('--sp', max > 0 ? (sy / max).toFixed(4) : 0);
    }
    if (!reduce && visPar.size) {
      /* read everything first, then write: no forced layout between elements */
      var jobs = [];
      visPar.forEach(function (el) {
        var r = el.parentNode.getBoundingClientRect();
        jobs.push([el, (r.top + r.height / 2 - vh / 2) * -(parseFloat(el.getAttribute('data-par')) || 0.15)]);
      });
      for (var j = 0; j < jobs.length; j++) jobs[j][0].style.transform = 'translate3d(0,' + jobs[j][1].toFixed(1) + 'px,0)';
    }
    if (ride && !reduce) {
      var rr = ride.getBoundingClientRect();
      var total = rr.height - vh;
      var p = Math.min(1, Math.max(0, -rr.top / total));
      ride.style.setProperty('--rp', p.toFixed(4));
      var n = rideFigs.length || 1;
      var idx = Math.min(n - 1, Math.floor(p * n));
      var local = p * n - idx;
      ride.style.setProperty('--lp', local.toFixed(3));
      for (var i = 0; i < n; i++) {
        if (rideFigs[i]) rideFigs[i].classList.toggle('on', i === idx);
        if (rideCaps[i]) rideCaps[i].classList.toggle('on', i === idx);
        if (rideTicks[i]) rideTicks[i].classList.toggle('on', i <= idx);
      }
    }
  }
  function req() { if (!mticking) { mticking = true; requestAnimationFrame(frame); } }
  window.addEventListener('scroll', req, { passive: true });
  window.addEventListener('resize', req);
  if (ride && reduce) { rideFigs.forEach && Array.prototype.forEach.call(rideFigs, function (f, i) { f.classList.toggle('on', i === 0); }); Array.prototype.forEach.call(rideCaps, function (c) { c.classList.add('on'); }); }
  frame();

  /* buttery wheel scrolling on laptops/desktops; phones keep native touch scrolling */
  if (!reduce && !coarse && window.Lenis) {
    var lenis = new window.Lenis({ duration: 1.1, smoothWheel: true, wheelMultiplier: 0.9 });
    lenis.on('scroll', frame);
    var raf = function (t) { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    document.querySelectorAll('a[href^="#"]').forEach(function (l) {
      l.addEventListener('click', function (e) {
        var id = l.getAttribute('href'); if (id.length < 2) return;
        var t = document.querySelector(id); if (!t) return;
        e.preventDefault(); lenis.scrollTo(t, { offset: -70 });
      });
    });
  }

  /* background videos: poster first, pick size, load near view, play only while visible */
  var vids = Array.prototype.slice.call(document.querySelectorAll('video.bgv'));
  var small = window.matchMedia('(max-width: 760px)').matches;
  var visibleV = new Set();
  if (small) vids.forEach(function (v) { if (v.dataset.mp) v.poster = v.dataset.mp; });
  function prep(v) {
    v.muted = true; v.defaultMuted = true; v.playsInline = true;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
  }
  function loadV(v) {
    if (v.dataset.loaded) return;
    v.dataset.loaded = '1';
    prep(v);
    v.preload = 'auto';
    v.src = (small && v.dataset.m) ? v.dataset.m : v.dataset.d;
    v.addEventListener('playing', function () { v.classList.add('ready'); });
    v.addEventListener('error', function () { v.classList.add('failed'); }, { once: true });
  }
  function tryPlay(v) {
    if (reduce || lowData) return;
    loadV(v);
    prep(v);
    var pr = v.play();
    if (pr && pr.catch) pr.catch(function () {
      /* autoplay blocked (low-power / data saver): retry once data is ready */
      v.addEventListener('canplay', function () { if (visibleV.has(v)) { var p2 = v.play(); if (p2 && p2.catch) p2.catch(function () {}); } }, { once: true });
    });
  }
  if (vids.length) {
    if ('IntersectionObserver' in window) {
      var vo2 = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          var v = e.target;
          if (e.isIntersecting && e.intersectionRatio >= 0.2) { visibleV.add(v); tryPlay(v); }
          else { visibleV.delete(v); if (!v.paused) v.pause(); }
        });
      }, { rootMargin: '0px', threshold: [0, 0.2, 0.5] });
      vids.forEach(function (v) { vo2.observe(v); });
    } else { vids.forEach(tryPlay); }
    /* many phones only allow playback after the first touch: kick visible videos then */
    var kick = function () { visibleV.forEach(function (v) { if (v.paused) tryPlay(v); }); };
    ['touchstart', 'pointerdown'].forEach(function (ev) {
      window.addEventListener(ev, kick, { passive: true, once: true });
    });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) kick(); });
  }
  /* hero crossfade between two clips */
  var b2 = document.querySelector('video.bgv.b2');
  if (b2 && small) { b2.remove(); b2 = null; }
  if (b2 && !reduce && !lowData) {
    tryPlay(b2);
    var b1 = b2.parentNode.querySelector('video.bgv:not(.b2)');
    setInterval(function () {
      var showing = b2.classList.toggle('show');
      var on = showing ? b2 : b1, off = showing ? b1 : b2;
      if (on) tryPlay(on);
      if (off) setTimeout(function () { off.pause(); }, 1500);
    }, 9000);
  }

  /* ---------- footer caption rotator ---------- */
  document.querySelectorAll('.lv-word').forEach(function (el) {
    var words = (el.getAttribute('data-words') || '').split('|'), k = 0;
    if (words.length < 2 || reduce) return;
    setInterval(function () {
      el.classList.add('out');
      setTimeout(function () { k = (k + 1) % words.length; el.textContent = words[k]; el.classList.remove('out'); }, 350);
    }, 1500);
  });

  /* ---------- year ---------- */
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
