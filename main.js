// Fahaam Qureshi - portfolio behaviour. Plain JS, no build step.
// Everything here is progressive: the page reads fine without it.

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const fxEnabled = document.documentElement.classList.contains('fx');
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Slide a pill element under a target (nav and tabs).
function placePill(pill, target) {
  if (!pill || !target) return;
  pill.style.width = `${target.offsetWidth}px`;
  pill.style.transform = `translateX(${target.offsetLeft}px)`;
  pill.style.opacity = '1';
}

/* ---------- Sound: optional soft UI ticks, off by default (Web Audio, no files) ---------- */
const sound = (() => {
  let ctx = null;
  let on = false;
  try { on = localStorage.getItem('fq-sound') === 'on'; } catch (e) { /* private mode */ }
  const play = (freq, dur, gain) => {
    if (!on) return;
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.6, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  };
  const btn = document.querySelector('.snd');
  if (btn && finePointer) {
    btn.hidden = false;
    btn.setAttribute('aria-pressed', String(on));
    btn.addEventListener('click', () => {
      on = !on;
      btn.setAttribute('aria-pressed', String(on));
      try { localStorage.setItem('fq-sound', on ? 'on' : 'off'); } catch (e) { /* ignore */ }
      play(on ? 880 : 520, 0.09, 0.05);
    });
  }
  return { tick: () => play(1800, 0.03, 0.025), click: () => play(640, 0.07, 0.05) };
})();
if (finePointer) {
  document.querySelectorAll('.nav-links a, .tabs button, .index li').forEach((el) => el.addEventListener('pointerenter', sound.tick));
  document.addEventListener('pointerdown', (e) => { if (e.target.closest('a, button, [data-href]')) sound.click(); });
}

/* ---------- Nav: the pill follows the section in view ---------- */
(function scrollSpy() {
  const links = [...document.querySelectorAll('.nav-links a')];
  const pill = document.querySelector('.nav-pill');
  const sections = links.map((a) => document.querySelector(a.getAttribute('href')));
  let current;
  const update = () => {
    const line = innerHeight * 0.35;
    let active = null;
    sections.forEach((sec, i) => { if (sec && sec.getBoundingClientRect().top <= line) active = links[i]; });
    if (active === current) return;
    current = active;
    links.forEach((a) => a.classList.toggle('active', a === active));
    if (active) placePill(pill, active); else if (pill) pill.style.opacity = '0';
  };
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', () => { current = undefined; update(); });
  update();
})();

/* ---------- Clocks: local time in Islamabad ---------- */
(function clocks() {
  const els = [document.getElementById('clock'), document.getElementById('clock-hero')].filter(Boolean);
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', hour: '2-digit', minute: '2-digit' });
  const set = () => { const t = fmt.format(new Date()); els.forEach((el) => { el.textContent = t; }); };
  set();
  setInterval(set, 15000);
})();

/* ---------- Hero: the hand-drawn underline writes itself in ---------- */
const scribble = document.querySelector('.scribble');
let scribbled = false;
function drawScribble() {
  if (scribbled || !scribble) return;
  scribbled = true;
  scribble.classList.add('draw');
}
if (!fxEnabled) setTimeout(drawScribble, reduceMotion ? 0 : 750);
setTimeout(drawScribble, 3200); // fail-safe

/* ---------- Scroll reveal: one entrance per container, non-uniform delays ---------- */
const STAGGER = [0, 70, 120, 160, 190, 215, 235, 250];
(function reveal() {
  if (reduceMotion || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    const el = e.target;
    el.classList.add('in');
    io.unobserve(el);
    setTimeout(() => el.classList.remove('reveal', 'in'), 1400); // hand back to normal hover styles
  }), { rootMargin: '0px 0px -10% 0px' });
  const groups = ['.proof > div', '.sec-head', '.feat', '.index', '.exp', '.stack > div', '.contact-inner > *'];
  groups.forEach((sel) => {
    document.querySelectorAll(sel).forEach((el, i, all) => {
      if (el.getBoundingClientRect().top < innerHeight * 0.9) return; // already on screen at load
      const siblingsShareParent = all.length > 1 && all[0].parentElement === el.parentElement;
      el.style.setProperty('--d', `${siblingsShareParent ? STAGGER[Math.min(i, STAGGER.length - 1)] : 0}ms`);
      el.classList.add('reveal');
      io.observe(el);
    });
  });
})();

/* ---------- Proof: digits roll into place ---------- */
(function rollingDigits() {
  const nums = document.querySelectorAll('[data-count]');
  if (!nums.length || reduceMotion) return;
  nums.forEach((el) => {
    const final = el.textContent.trim();
    el.setAttribute('aria-label', final);
    el.textContent = '';
    let k = 0;
    [...final].forEach((ch) => {
      if (/\d/.test(ch)) {
        const roll = document.createElement('span');
        roll.className = 'roll';
        roll.setAttribute('aria-hidden', 'true');
        const col = document.createElement('span');
        col.className = 'col';
        for (let d = 0; d <= 9; d++) { const s = document.createElement('span'); s.textContent = d; col.appendChild(s); }
        col.dataset.to = ch;
        col.style.setProperty('--d', `${STAGGER[Math.min(k++, STAGGER.length - 1)]}ms`);
        roll.appendChild(col);
        el.appendChild(roll);
      } else {
        const s = document.createElement('span');
        s.setAttribute('aria-hidden', 'true');
        s.textContent = ch;
        el.appendChild(s);
      }
    });
  });
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    e.target.querySelectorAll('.col').forEach((col) => { col.style.transform = `translateY(${-Number(col.dataset.to) * 10}%)`; });
  }), { threshold: 0.6 });
  nums.forEach((n) => io.observe(n));
})();

/* ---------- Featured cards: whole card is a link, spotlight, cursor tip ---------- */
(function cards() {
  document.querySelectorAll('[data-href]').forEach((card) => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('a, button')) return; // real links inside keep working
      if (window.getSelection && String(window.getSelection())) return; // let people select text
      const href = card.dataset.href;
      if (href.startsWith('#')) document.querySelector(href).scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
      else window.location.href = href;
    });
  });
  if (!finePointer) return;

  document.querySelectorAll('.feat, .stack > div').forEach((el) => {
    el.classList.add('spot');
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  // Magnetic buttons: a few pixels toward the pointer.
  if (!reduceMotion) {
    document.querySelectorAll('.btn').forEach((btn) => {
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        btn.style.setProperty('--tx', `${(e.clientX - r.left - r.width / 2) * 0.16}px`);
        btn.style.setProperty('--ty', `${(e.clientY - r.top - r.height / 2) * 0.28}px`);
      });
      btn.addEventListener('pointerleave', () => { btn.style.setProperty('--tx', '0px'); btn.style.setProperty('--ty', '0px'); });
    });
  }

  // Cursor tip: follows the pointer with a little lag (decorative, so it eases).
  const tip = document.querySelector('.tip');
  let tx = 0, ty = 0, x = 0, y = 0, raf = 0, active = null;
  const loop = () => {
    x += (tx - x) * 0.25; y += (ty - y) * 0.25;
    tip.style.setProperty('--tx', `${x}px`); tip.style.setProperty('--ty', `${y}px`);
    raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.3 ? requestAnimationFrame(loop) : 0;
  };
  document.addEventListener('pointermove', (e) => {
    tx = e.clientX + 16; ty = e.clientY + 18;
    const over = e.target.closest('[data-tip]');
    const show = over && !e.target.closest('a, button');
    if (show && over !== active) { tip.textContent = over.dataset.tip; x = tx; y = ty; }
    active = show ? over : null;
    tip.classList.toggle('on', Boolean(show));
    if (!raf) raf = requestAnimationFrame(loop);
  }, { passive: true });
})();

/* ---------- Index: category filter + floating preview ---------- */
(function projectIndex() {
  const list = document.querySelector('.tabs');
  const rows = [...document.querySelectorAll('.index li')];
  if (!list) return;
  const tabs = list.querySelectorAll('[role="tab"]');
  const pill = list.querySelector('.tab-pill');
  list.classList.add('ready');
  const selected = () => list.querySelector('[aria-selected="true"]');
  const place = () => placePill(pill, selected());
  place();
  addEventListener('resize', place);
  if (document.fonts) document.fonts.ready.then(place);

  tabs.forEach((tab) => tab.addEventListener('click', () => {
    tabs.forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
    placePill(pill, tab);
    const f = tab.dataset.filter;
    let k = 0;
    rows.forEach((row) => {
      const show = f === 'all' || row.dataset.cat === f;
      row.hidden = !show;
      if (show && !reduceMotion && row.animate) {
        row.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
          { duration: 220, delay: STAGGER[Math.min(k++, STAGGER.length - 1)] * 0.6, easing: 'cubic-bezier(.23,1,.32,1)', fill: 'backwards' });
      }
    });
  }));

  if (!finePointer) return;
  const box = document.querySelector('.ix-preview');
  const img = box.querySelector('img');
  let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
  const loop = () => {
    x += (tx - x) * 0.18; y += (ty - y) * 0.18;
    box.style.setProperty('--px', `${x}px`); box.style.setProperty('--py', `${y}px`);
    raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.3 ? requestAnimationFrame(loop) : 0;
  };
  rows.forEach((row) => {
    row.addEventListener('pointerenter', (e) => {
      if (!row.dataset.preview) { box.classList.remove('on'); return; }
      if (!box.classList.contains('on')) { x = tx = e.clientX + 24; y = ty = e.clientY - 80; } // snap before the first fade-in
      box.style.setProperty('--px', `${x}px`); box.style.setProperty('--py', `${y}px`);
      img.src = row.dataset.preview;
      box.classList.add('on');
    });
    row.addEventListener('pointermove', (e) => {
      tx = e.clientX + 24; ty = e.clientY - 80;
      if (!raf) raf = requestAnimationFrame(loop);
    });
  });
  document.querySelector('.index').addEventListener('pointerleave', () => box.classList.remove('on'));
})();

/* ---------- Copy email: icon morphs to a check, toast confirms ---------- */
(function copyEmail() {
  const btn = document.querySelector('.copy');
  const toast = document.querySelector('.toast');
  if (!btn || !navigator.clipboard) return;
  btn.hidden = false;
  let timer = 0;
  btn.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(btn.dataset.copy); } catch (e) { window.location.href = `mailto:${btn.dataset.copy}`; return; }
    btn.classList.add('done');
    btn.querySelector('.copy-t').textContent = 'Copied';
    toast.textContent = 'Email copied to clipboard';
    toast.classList.add('on');
    clearTimeout(timer);
    timer = setTimeout(() => {
      btn.classList.remove('done');
      btn.querySelector('.copy-t').textContent = 'Copy';
      toast.classList.remove('on');
    }, 2200);
  });
})();

/* ---------- Deep dive: exploded view driven by scroll ----------
   Assembled -> pulled apart into labelled parts -> each part lit in turn -> back together. */
(function explodedView() {
  const sec = document.getElementById('inside');
  if (!sec) return;
  const parts = [...sec.querySelectorAll('.xl')];
  const planes = parts.map((p) => p.querySelector('.plane'));
  const labels = parts.map((p) => p.querySelector('.xl-label'));
  const steps = [...sec.querySelectorAll('.steps li')];
  const SIDE = [-1, 1, -0.4, 1, -1];
  let lit = -2;
  const light = (i) => {
    if (i === lit) return;
    lit = i;
    parts.forEach((p, k) => p.classList.toggle('on', k === i));
    steps.forEach((s, k) => s.classList.toggle('on', k === i));
  };
  const pose = (amt) => {
    parts.forEach((p, i) => {
      const o = i - 2;
      // Each element gets its own transform (cheaper than one shared CSS variable on the parent).
      p.style.transform = `translate(${SIDE[i] * 22 * amt}px, ${o * (10 + 82 * amt)}px)`;
      planes[i].style.transform = `rotateX(58deg) rotateZ(${45 + o * 4 * amt}deg)`;
      labels[i].style.opacity = amt.toFixed(3);
    });
  };

  const scrolly = !reduceMotion && matchMedia('(min-width: 861px)').matches;
  if (!scrolly) {
    pose(1);
    light(0);
    [...parts, ...steps].forEach((el, k) => el.addEventListener('pointerenter', () => light(k % parts.length)));
    return;
  }
  sec.classList.add('scrolly');
  let ticking = false;
  const update = () => {
    ticking = false;
    const r = sec.getBoundingClientRect();
    const t = clamp01(-r.top / (r.height - innerHeight));
    let amt;
    if (t < 0.1) amt = 0;                                       // assembled
    else if (t < 0.3) amt = easeInOut((t - 0.1) / 0.2);        // pull apart
    else if (t < 0.8) amt = 1;                                  // exploded, parts lit one by one
    else if (t < 0.92) amt = 1 - easeInOut((t - 0.8) / 0.12);  // back together
    else amt = 0;
    pose(amt);
    light(t >= 0.3 && t < 0.8 ? Math.min(4, Math.floor((t - 0.3) / 0.1)) : -1);
    sec.classList.toggle('whole', t >= 0.9);
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  update();
})();

/* ---------- canvasui effects (fine pointer, motion allowed) ---------- */
const heroInner = document.getElementById('hero-inner');

function loadEffects() {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'effects.js';
    s.onload = () => (window.CUI ? resolve(window.CUI) : reject(new Error('effects missing')));
    s.onerror = reject;
    document.head.appendChild(s);
  });
}
function whenVisible(el, fn) {
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) { io.disconnect(); fn(); }
  }, { rootMargin: '200px' });
  io.observe(el);
}
function hiddenCanvas() {
  const c = document.createElement('canvas');
  c.style.display = 'none';
  return c;
}
function overlayCanvas(parent) {
  const c = document.createElement('canvas');
  c.className = 'fx-canvas';
  c.setAttribute('aria-hidden', 'true');
  parent.appendChild(c);
  return c;
}
function safe(name, fn) {
  try { return fn(); } catch (err) { console.warn(`[fx] ${name} failed`, err); return null; }
}

if (fxEnabled) {
  heroInner.classList.add('pre');
  // Never hold the page back: show it after 1.5 s even if effects are slow.
  const failSafe = setTimeout(() => { heroInner.classList.remove('pre'); drawScribble(); }, 1500);

  loadEffects().then((CUI) => {
    document.documentElement.classList.add('fx-ready');

    // 1. Heatmap Reveal: the hero's layout appears as heat, then burns away.
    if (heroInner.classList.contains('pre')) {
      clearTimeout(failSafe);
      heroInner.classList.remove('pre');
      const heatOut = overlayCanvas(heroInner.parentElement);
      heatOut.style.zIndex = '4';
      const heat = safe('heatmap', () => CUI.createHeatmapReveal({ content: heroInner, output: heatOut }, {
        loading: true, layer: 'overlay', background: 'transparent', duration: 1.1, intensity: 0.55, glow: 0.35, grain: 0.15,
        colors: ['#04110a', '#0a2a17', '#125530', '#16a34a', '#4ade80', '#a7f3c6', '#e9fff1', '#ffffff'],
        onRevealed: () => { drawScribble(); setTimeout(() => { if (heat) heat.destroy(); heatOut.remove(); }, 50); },
      }));
      if (!heat) drawScribble();
      setTimeout(() => heat && heat.setOptions({ loading: false }), 450);
      // Hard cap: on a slow GPU the reveal may never finish, so never leave the overlay up.
      setTimeout(() => {
        if (!heatOut.isConnected) return;
        heatOut.style.transition = 'opacity 300ms ease';
        heatOut.style.opacity = '0';
        setTimeout(() => { if (heat) heat.destroy(); heatOut.remove(); drawScribble(); }, 320);
      }, 4000);
    }

    // 2. Chrome Object: liquid-chrome FQ monogram.
    safe('chrome', () => CUI.createChromeObject({ canvas: document.getElementById('chrome') }, {
      src: 'assets/fq.svg', roughness: 0.08, flow: 0.35, flowSpeed: 0.6, dispersion: 0.35, highlight: '#4ade80',
      environmentIntensity: 1.1, cursorInfluence: 0.7, depth: 0.16, bevel: 0.7, background: '', scale: 2.7,
      floatIntensity: 0.8, rotationIntensity: 0.5, floatSpeed: 1, orbit: true, zoom: false,
    }));

    // 3. Liquid: a soft fluid trail over the dot grid behind the hero.
    const liquidHost = document.getElementById('liquid');
    safe('liquid', () => CUI.createLiquid({
      source: hiddenCanvas(), content: liquidHost.querySelector('.liquid-content'), output: overlayCanvas(liquidHost),
    }, { color: [0.18, 0.55, 0.32], intensity: 0.22, distortion: 0.6, blend: 1, radius: 0.12, force: 1.1, curl: 1.9, densityDissipation: 0.93 }));

    // 4. Glass: a lens over the featured projects that zooms into the visuals.
    const glassHost = document.getElementById('glass');
    whenVisible(glassHost, () => safe('glass', () => {
      const src = hiddenCanvas();
      glassHost.prepend(src);
      CUI.createGlass({ source: src, content: document.getElementById('featured-grid'), output: overlayCanvas(glassHost) }, {
        shape: 'circle', size: 70, ior: 1.45, aberration: 0.6, reflection: 0.6, zoom: 1.6, targets: '.shot', follow: 0.35,
      });
    }));

    // 5. Bubble: a glassy droplet trailing the cursor in the contact section.
    const contact = document.getElementById('contact');
    whenVisible(contact, () => safe('bubble', () => CUI.createBubble({
      output: document.getElementById('bubble'), source: null, content: document.getElementById('bubble-content'),
    }, { size: 34, trail: 20, iridescence: 0.7, intensity: 0.8, refraction: 60 })));
  }).catch((err) => {
    console.warn('[fx] effects unavailable', err);
    clearTimeout(failSafe);
    heroInner.classList.remove('pre');
    drawScribble();
  });
}
