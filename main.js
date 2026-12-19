// Project filter tabs (work without the effects) and lazy setup of the canvasui effects.

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

// Move a pill element under the given target (used by the tabs and the nav).
function placePill(pill, target) {
  if (!pill || !target) return;
  pill.style.width = `${target.offsetWidth}px`;
  pill.style.transform = `translateX(${target.offsetLeft}px)`;
  pill.style.opacity = '1';
}

(function filterTabs() {
  const list = document.querySelector('.tabs');
  const tabs = list.querySelectorAll('[role="tab"]');
  const pill = list.querySelector('.tab-pill');
  const items = document.querySelectorAll('[data-cat]');
  list.classList.add('js');
  const selected = () => list.querySelector('[aria-selected="true"]');
  placePill(pill, selected());
  addEventListener('resize', () => placePill(pill, selected()));
  document.fonts && document.fonts.ready.then(() => placePill(pill, selected()));

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabs.forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
      placePill(pill, tab);
      const filter = tab.dataset.filter;
      let i = 0;
      items.forEach((el) => {
        el.hidden = filter !== 'all' && el.dataset.cat !== filter;
        if (!el.hidden && el.classList.contains('card') && !reduceMotion) {
          el.classList.remove('enter', 'reveal'); void el.offsetWidth; // restart the animation
          el.style.setProperty('--d', `${i++ * 0.06}s`);
          el.classList.add('enter');
        }
      });
      window.dispatchEvent(new Event('resize')); // let the glass lens re-measure
    });
  });
})();

// Nav: a pill slides to the section in view.
(function scrollSpy() {
  const links = [...document.querySelectorAll('.nav-links a')];
  const pill = document.querySelector('.nav-pill');
  const sections = links.map((a) => document.querySelector(a.getAttribute('href')));
  let current = null;
  const update = () => {
    const y = innerHeight * 0.35;
    let active = null;
    sections.forEach((sec, i) => { if (sec && sec.getBoundingClientRect().top <= y) active = links[i]; });
    if (active === current) return;
    current = active;
    links.forEach((a) => a.classList.toggle('active', a === active));
    if (active) placePill(pill, active); else if (pill) pill.style.opacity = '0';
  };
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', () => { current = null; update(); });
  update();
})();

// Scroll reveal: sections fade up in a short stagger as they enter the viewport.
(function reveal() {
  if (reduceMotion || !('IntersectionObserver' in window)) return;
  const groups = ['.proof > div', '.section-head', '#featured-grid > .card', '.more li', '#exp-title', '.exp li', '#stack-title', '.stack > div', '.contact-inner > *'];
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      el.classList.add('in');
      io.unobserve(el);
      // Hand control back to the normal styles (hover lift etc.) once the reveal is done.
      setTimeout(() => el.classList.remove('reveal', 'in'), 1400);
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  groups.forEach((sel) => document.querySelectorAll(sel).forEach((el, i) => {
    if (el.getBoundingClientRect().top < innerHeight) return; // already on screen: leave it
    el.style.setProperty('--d', `${Math.min(i, 6) * 0.07}s`);
    el.classList.add('reveal');
    io.observe(el);
  }));
})();

// Proof numbers count up once, when they come into view.
(function countUp() {
  const nums = document.querySelectorAll('[data-count]');
  if (reduceMotion || !nums.length) return;
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    const el = e.target, end = Number(el.dataset.count), suffix = el.dataset.suffix || '';
    const start = performance.now(), dur = 1400;
    const tick = (t) => {
      const p = Math.min(1, (t - start) / dur), eased = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(end * eased).toLocaleString('en-US') + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }), { threshold: 0.6 });
  nums.forEach((n) => io.observe(n));
})();

// Local time in Islamabad, in the footer.
(function clock() {
  const el = document.getElementById('clock');
  if (!el) return;
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', hour: '2-digit', minute: '2-digit' });
  const set = () => { el.textContent = fmt.format(new Date()); };
  set(); setInterval(set, 15000);
})();

// Pointer details: spotlight on cards, magnetic buttons. Mouse and trackpad only.
(function pointerDetails() {
  if (!finePointer) return;
  document.querySelectorAll('.card, .stack > div').forEach((el) => {
    el.classList.add('spot');
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });
  if (reduceMotion) return;
  document.querySelectorAll('.btn').forEach((btn) => {
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      btn.style.setProperty('--tx', `${(e.clientX - r.left - r.width / 2) * 0.18}px`);
      btn.style.setProperty('--ty', `${(e.clientY - r.top - r.height / 2) * 0.3}px`);
    });
    btn.addEventListener('pointerleave', () => { btn.style.setProperty('--tx', '0px'); btn.style.setProperty('--ty', '0px'); });
  });
})();

// Exploded view: scroll drives how far the layers spread and which one is lit.
(function explodedView() {
  const sec = document.getElementById('inside');
  if (!sec) return;
  const layers = [...sec.querySelectorAll('.xl')];
  const steps = [...sec.querySelectorAll('.steps li')];
  const light = (i) => {
    layers.forEach((l, k) => l.classList.toggle('on', k === i));
    steps.forEach((s, k) => s.classList.toggle('on', k === i));
  };
  const wide = matchMedia('(min-width: 861px)').matches;
  if (reduceMotion || !wide) {
    // Static, already exploded. Hover a step or layer to light it.
    [...layers, ...steps].forEach((el) => el.addEventListener('pointerenter', () => light(Number(el.dataset.i))));
    light(0);
    return;
  }
  sec.classList.add('scrolly');
  const stack = sec.querySelector('.stack3d');
  let last = -1;
  const update = () => {
    const r = sec.getBoundingClientRect();
    const total = r.height - innerHeight;
    const t = Math.min(1, Math.max(0, -r.top / total));
    const p = Math.min(1, t / 0.35);                 // first 35%: pull apart
    const eased = 1 - Math.pow(1 - p, 3);
    stack.style.setProperty('--p', eased.toFixed(3));
    sec.style.setProperty('--p', eased.toFixed(3));
    const i = p < 1 ? -1 : Math.min(4, Math.floor((t - 0.35) / 0.13)); // then light layers top to bottom
    if (i !== last) { last = i; light(i); }
  };
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();
})();

const fxEnabled = document.documentElement.classList.contains('fx');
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

// Run fn once the element is near the viewport, so off-screen effects cost nothing.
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
  const failSafe = setTimeout(() => heroInner.classList.remove('pre'), 1500);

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
        onRevealed: () => setTimeout(() => { heat && heat.destroy(); heatOut.remove(); }, 50),
      }));
      setTimeout(() => heat && heat.setOptions({ loading: false }), 450);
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
  });
}
