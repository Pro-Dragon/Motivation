/**
 * ============================================================
 *  RISE — application logic
 *  Depends on QUOTES from js/quotes.js (load that file first)
 * ============================================================
 */
(() => {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------------
     DOM references
  --------------------------------------------------------- */
  const $ = (id) => document.getElementById(id);

  const els = {
    quote: $('quoteText'),
    author: $('quoteAuthor'),
    eyebrow: $('eyebrow'),
    counter: $('counter'),
    nextBtn: $('nextBtn'),
    favBtn: $('favBtn'),
    copyBtn: $('copyBtn'),
    shareBtn: $('shareBtn'),
    soundBtn: $('soundBtn'),
    clock: $('clock'),
    sessionTimer: $('sessionTimer'),
    cursorGlow: $('cursorGlow'),
    toast: $('toast'),
    particlesCanvas: $('particles'),
  };

  const EYEBROWS = [
    'Daily Dose of Discipline',
    'For the Relentless',
    'Read. Absorb. Execute.',
    'No Excuses Today',
    'Built in the Dark',
    'Fuel for the Grind',
    'Earn Tomorrow Today',
    'Stay Hungry',
  ];

  /* ---------------------------------------------------------
     Persisted state
  --------------------------------------------------------- */
  const STORE = {
    totalViewed: 'rise_total_viewed',
    favorites: 'rise_favorites',
    sound: 'rise_sound',
  };

  let totalViewed = Number(localStorage.getItem(STORE.totalViewed) || 0);
  let favorites = safeParse(localStorage.getItem(STORE.favorites), []);
  let soundOn = localStorage.getItem(STORE.sound) === 'on';

  function safeParse(json, fallback) {
    try {
      const v = JSON.parse(json);
      return Array.isArray(v) ? v : fallback;
    } catch {
      return fallback;
    }
  }

  /* ---------------------------------------------------------
     Quote engine
  --------------------------------------------------------- */
  let lastIndex = -1;
  let currentQuote = null;
  let isAnimating = false;

  function pickIndex() {
    if (QUOTES.length <= 1) return 0;
    let idx;
    do {
      idx = Math.floor(Math.random() * QUOTES.length);
    } while (idx === lastIndex);
    lastIndex = idx;
    return idx;
  }

  function wordCount(text) {
    return text.trim().split(/\s+/).length;
  }

  function lengthClass(text) {
    const n = wordCount(text);
    if (n <= 8) return 'len-short';
    if (n <= 16) return 'len-medium';
    return 'len-long';
  }

  function buildWordSpans(text) {
    els.quote.innerHTML = '';
    const words = text.trim().split(/\s+/);
    const frag = document.createDocumentFragment();

    words.forEach((word, i) => {
      const outer = document.createElement('span');
      outer.className = 'word';
      const inner = document.createElement('span');
      inner.className = 'word-inner';
      inner.textContent = word;
      inner.style.animationDelay = reducedMotion ? '0s' : `${Math.min(i * 32, 900)}ms`;
      outer.appendChild(inner);
      frag.appendChild(outer);
      if (i < words.length - 1) frag.appendChild(document.createTextNode(' '));
    });

    els.quote.appendChild(frag);
    els.quote.classList.remove('len-short', 'len-medium', 'len-long');
    els.quote.classList.add(lengthClass(text));
  }

  function renderEyebrow() {
    const text = EYEBROWS[Math.floor(Math.random() * EYEBROWS.length)];
    els.eyebrow.textContent = text;
    els.eyebrow.classList.remove('refresh');
    void els.eyebrow.offsetWidth; // restart animation
    els.eyebrow.classList.add('refresh');
  }

  function renderCounter() {
    els.counter.innerHTML =
      `Quotes Absorbed&nbsp;&middot;&nbsp;<span class="counter-num">${String(totalViewed).padStart(3, '0')}</span>`;
  }

  function renderFavState() {
    const isFav = currentQuote && favorites.includes(currentQuote.text);
    els.favBtn.classList.toggle('is-active', !!isFav);
    els.favBtn.setAttribute('aria-pressed', String(!!isFav));
  }

  function renderContent() {
    buildWordSpans(currentQuote.text);
    els.author.textContent = currentQuote.author ? `— ${currentQuote.author}` : '— Unknown';

    const wc = wordCount(currentQuote.text);
    const delay = reducedMotion ? 0 : Math.min(wc * 32, 900) + 350;
    els.author.style.animationDelay = `${delay}ms`;
    els.author.classList.remove('author-in');
    void els.author.offsetWidth;
    els.author.classList.add('author-in');

    renderEyebrow();
    renderFavState();
  }

  function showNextQuote({ initial = false } = {}) {
    if (isAnimating) return;
    isAnimating = true;

    const idx = pickIndex();
    currentQuote = QUOTES[idx];
    totalViewed += 1;
    localStorage.setItem(STORE.totalViewed, String(totalViewed));
    renderCounter();
    playTick();

    if (initial || reducedMotion) {
      renderContent();
      isAnimating = false;
      return;
    }

    els.quote.classList.add('quote-out');
    els.author.classList.add('quote-out');

    window.setTimeout(() => {
      renderContent();
      els.quote.classList.remove('quote-out');
      els.author.classList.remove('quote-out');
      isAnimating = false;
    }, 260);
  }

  /* ---------------------------------------------------------
     Toast
  --------------------------------------------------------- */
  let toastTimer = null;
  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => els.toast.classList.remove('show'), 2200);
  }

  /* ---------------------------------------------------------
     Actions: favorite / copy / share
  --------------------------------------------------------- */
  function toggleFavorite() {
    if (!currentQuote) return;
    const i = favorites.indexOf(currentQuote.text);
    if (i === -1) {
      favorites.push(currentQuote.text);
      showToast('Saved to favorites');
    } else {
      favorites.splice(i, 1);
      showToast('Removed from favorites');
    }
    localStorage.setItem(STORE.favorites, JSON.stringify(favorites));
    renderFavState();
  }

  async function copyQuote() {
    if (!currentQuote) return;
    const text = `"${currentQuote.text}" — ${currentQuote.author || 'Unknown'}`;
    try {
      await navigator.clipboard.writeText(text);
      showToast('Copied to clipboard');
    } catch {
      showToast('Could not copy — select and copy manually');
    }
  }

  async function shareQuote() {
    if (!currentQuote) return;
    const text = `"${currentQuote.text}" — ${currentQuote.author || 'Unknown'}`;
    if (navigator.share) {
      try {
        await navigator.share({ text, title: 'RISE' });
      } catch {
        /* user cancelled — no toast needed */
      }
    } else {
      try {
        await navigator.clipboard.writeText(text);
        showToast('Quote copied — share it with the world');
      } catch {
        showToast('Could not share on this device');
      }
    }
  }

  /* ---------------------------------------------------------
     Ambient sound (Web Audio, synthesized — no audio files)
  --------------------------------------------------------- */
  let audioCtx = null;
  let droneNodes = null;

  function ensureAudioCtx() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
    }
    return audioCtx;
  }

  function startDrone() {
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();

    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    master.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 1.2);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 600;
    filter.connect(master);

    const freqs = [98, 147.5, 196];
    const oscs = freqs.map((f) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      const g = ctx.createGain();
      g.gain.value = 1 / freqs.length;
      osc.connect(g).connect(filter);
      osc.start();
      return osc;
    });

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.06;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 120;
    lfo.connect(lfoGain).connect(filter.frequency);
    lfo.start();

    droneNodes = { master, oscs, lfo };
  }

  function stopDrone() {
    if (!droneNodes || !audioCtx) return;
    const { master, oscs, lfo } = droneNodes;
    const now = audioCtx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(0, now + 0.6);
    window.setTimeout(() => {
      oscs.forEach((o) => o.stop());
      lfo.stop();
    }, 700);
    droneNodes = null;
  }

  function playTick() {
    if (!soundOn) return;
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(720, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.12);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.05, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  function setSoundState(on) {
    soundOn = on;
    localStorage.setItem(STORE.sound, on ? 'on' : 'off');
    els.soundBtn.classList.toggle('is-active', on);
    els.soundBtn.setAttribute('aria-pressed', String(on));
    if (on) startDrone(); else stopDrone();
  }

  /* ---------------------------------------------------------
     HUD: clock + session timer
  --------------------------------------------------------- */
  const sessionStart = Date.now();

  function pad(n) { return String(n).padStart(2, '0'); }

  function formatHMS(totalSeconds) {
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = Math.floor(totalSeconds % 60);
    return `${pad(h)}:${pad(m)}:${pad(s)}`;
  }

  function tickClock() {
    const now = new Date();
    els.clock.textContent = formatHMS(now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds());
    const elapsed = Math.floor((Date.now() - sessionStart) / 1000);
    els.sessionTimer.textContent = formatHMS(elapsed);
  }

  /* ---------------------------------------------------------
     Mouse-follow glow + subtle parallax
  --------------------------------------------------------- */
  let targetX = 50, targetY = 40, curX = 50, curY = 40;
  let pointerActive = false;

  function onPointerMove(e) {
    pointerActive = true;
    document.body.classList.add('has-pointer');
    const x = (e.clientX / window.innerWidth) * 100;
    const y = (e.clientY / window.innerHeight) * 100;
    targetX = x;
    targetY = y;
  }

  function parallaxLoop() {
    if (!reducedMotion) {
      curX += (targetX - curX) * 0.06;
      curY += (targetY - curY) * 0.06;
      document.documentElement.style.setProperty('--mx', `${curX}%`);
      document.documentElement.style.setProperty('--my', `${curY}%`);

      if (pointerActive) {
        const dx = (curX - 50) / 50;
        const dy = (curY - 50) / 50;
        document.querySelectorAll('.beam').forEach((b, i) => {
          const depth = 6 + i * 3;
          b.style.translate = `${dx * depth}px ${dy * depth}px`;
        });
      }
    }
    requestAnimationFrame(parallaxLoop);
  }

  /* ---------------------------------------------------------
     Floating dust particles (canvas)
  --------------------------------------------------------- */
  function initParticles() {
    const canvas = els.particlesCanvas;
    const ctx = canvas.getContext('2d');
    let w, h, particles, dpr;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.width = window.innerWidth * dpr;
      h = canvas.height = window.innerHeight * dpr;
      canvas.style.width = window.innerWidth + 'px';
      canvas.style.height = window.innerHeight + 'px';
    }

    function makeParticles() {
      const count = Math.min(70, Math.floor((window.innerWidth * window.innerHeight) / 22000));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: (Math.random() * 1.4 + 0.4) * dpr,
        baseOpacity: Math.random() * 0.5 + 0.15,
        speedY: (Math.random() * 0.18 + 0.04) * dpr,
        driftX: (Math.random() - 0.5) * 0.12 * dpr,
        phase: Math.random() * Math.PI * 2,
      }));
    }

    resize();
    makeParticles();

    let raf = null;
    let t = 0;

    function draw() {
      t += 0.01;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#f3d9a4';
      particles.forEach((p) => {
        p.y -= p.speedY;
        p.x += p.driftX + Math.sin(t + p.phase) * 0.05 * dpr;
        if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;

        const flicker = p.baseOpacity * (0.7 + 0.3 * Math.sin(t * 1.5 + p.phase));
        ctx.globalAlpha = flicker;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    }

    function drawStatic() {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#f3d9a4';
      particles.forEach((p) => {
        ctx.globalAlpha = p.baseOpacity;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    }

    if (reducedMotion) {
      drawStatic();
    } else {
      draw();
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (raf) cancelAnimationFrame(raf);
      } else if (!reducedMotion) {
        draw();
      }
    });

    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (raf) cancelAnimationFrame(raf);
        resize();
        makeParticles();
        if (reducedMotion) drawStatic(); else draw();
      }, 150);
    });
  }

  /* ---------------------------------------------------------
     Keyboard shortcuts
  --------------------------------------------------------- */
  function onKeydown(e) {
    const tag = (document.activeElement && document.activeElement.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    if (e.code === 'Space') {
      e.preventDefault();
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      showNextQuote();
    }
  }

  /* ---------------------------------------------------------
     Wire up
  --------------------------------------------------------- */
  function init() {
    renderCounter();
    els.soundBtn.classList.toggle('is-active', false);
    els.soundBtn.setAttribute('aria-pressed', 'false');
    soundOn = false; // always start muted regardless of saved pref (browser autoplay policies require a click)

    showNextQuote({ initial: true });

    els.nextBtn.addEventListener('click', () => showNextQuote());
    els.favBtn.addEventListener('click', toggleFavorite);
    els.copyBtn.addEventListener('click', copyQuote);
    els.shareBtn.addEventListener('click', shareQuote);
    els.soundBtn.addEventListener('click', () => setSoundState(!soundOn));

    document.addEventListener('keydown', onKeydown);
    window.addEventListener('mousemove', onPointerMove, { passive: true });

    tickClock();
    window.setInterval(tickClock, 1000);

    if (!reducedMotion) {
      requestAnimationFrame(parallaxLoop);
      initParticles();
    } else {
      initParticles(); // draws a static frame
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
