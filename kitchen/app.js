const get = id => document.getElementById(id);
const c = window.client;

function resolveBrandName(defaultBrand) {
  try {
    const search = window.location.search || (window.location.hash.includes('?') ? window.location.hash.slice(window.location.hash.indexOf('?')) : '');
    const params = new URLSearchParams(search);
    let raw = params.get('brand');
    if (!raw) {
      const m = search.match(/(?:^|[?&])brand=([^&#]*)/);
      if (m) raw = decodeURIComponent(m[1].replace(/\+/g, ' '));
    } else {
      try { raw = decodeURIComponent(raw); } catch (e) {}
    }
    const clean = (raw || '').trim().slice(0, 60);
    return clean || defaultBrand;
  } catch (e) {
    return defaultBrand;
  }
}

const defaultBrand = c.brand || 'Ателье кухонь';
const activeBrand = resolveBrandName(defaultBrand);
const replaceBrand = text => String(text || '').replaceAll('Ателье кухонь', activeBrand);

function applyDynamicBrand() {
  document.title = activeBrand + ' — Кухни на заказ';
  document.querySelectorAll('[data-brand]').forEach(el => { el.textContent = activeBrand; });
  const aboutTitle = get('aboutTitle');
  if (aboutTitle) aboutTitle.textContent = replaceBrand(c.aboutTitle || ('О студии «' + defaultBrand + '»'));
  const aboutEl = get('about');
  if (aboutEl) aboutEl.textContent = replaceBrand(c.about);

  if (activeBrand !== 'Ателье кухонь' && document.body) {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (node.nodeValue && node.nodeValue.includes('Ателье кухонь')) {
        node.nodeValue = node.nodeValue.replaceAll('Ателье кухонь', activeBrand);
      }
    }
  }
}

document.documentElement.style.setProperty('--accent', c.accent);
applyDynamicBrand();
document.addEventListener('DOMContentLoaded', applyDynamicBrand);

const scene = document.querySelector('.pinned');
const heroCamera = get('heroCamera');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const labels = [activeBrand, '01 / Фасады', '02 / Столешница', '03 / Свет и детали', 'Готовая кухня'];
const stages = [0, .14, .38, .62, .86];
// Плавные ракурсы собранной кухни при скролле на десктопе (с первого кадра сразу показана готовая кухня)
const cameraAngles = [
  'scale(1) translate3d(0%, 0%, 0)',
  'scale(1.13) translate3d(4%, 2%, 0)',
  'scale(1.18) translate3d(-2%, -5%, 0)',
  'scale(1.12) translate3d(0%, 4.5%, 0)',
  'scale(1.03) translate3d(0%, 0%, 0)'
];

function draw() {
  const isMobile = window.innerWidth <= 768;
  const range = get('assembly').offsetHeight - scene.offsetHeight;
  const p = (motion.matches || isMobile) ? 0 : Math.max(0, Math.min(1, -get('assembly').getBoundingClientRect().top / Math.max(1, range)));
  const i = isMobile ? 0 : stages.findLastIndex(s => p >= s);
  scene.dataset.stage = i;
  if (heroCamera) {
    heroCamera.style.transform = (isMobile || motion.matches) ? 'none' : cameraAngles[i];
  }
  get('phase').textContent = c.phases[i][1];
  get('detail').textContent = isMobile ? 'Проектируем и изготавливаем кухни на заказ под точные размеры вашей комнаты.' : c.phases[i][2];
  get('label').textContent = labels[i];
  const fade = i ? Math.min(1, (p - stages[i]) / .028) : 1;
  const away = i < 4 ? Math.min(1, (stages[i + 1] - p) / .028) : 1;
  document.querySelector('.copy').style.opacity = isMobile ? 1 : Math.min(fade, away);
}
let pending = false;
function schedule() { if (!pending) { pending = true; requestAnimationFrame(() => { pending = false; draw(); }); } }
addEventListener('scroll', schedule, { passive: true });
addEventListener('resize', schedule);
motion.addEventListener('change', draw);
const scrollHintEl = document.querySelector('.scrollHint');
if (scrollHintEl) {
  scrollHintEl.onclick = e => {
    e.preventDefault();
    scrollTo({ top: get('assembly').offsetTop + .2 * (get('assembly').offsetHeight - scene.offsetHeight), behavior: 'smooth' });
  };
}
draw();


function add(tag, parent, text) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  parent.append(el);
  return el;
}
get('aboutDetail').textContent = c.aboutDetail || '';
for (const [selector, items] of [['.works', c.projects], ['.swatches', c.materials]]) {
  const container = document.querySelector(selector);
  items.forEach(([image, title, description], index) => {
    const figure = add('figure', container);
    const photo = add('img', figure);
    photo.loading = 'lazy';
    photo.decoding = 'async';
    photo.src = 'images/' + image + '.webp';
    if (selector === '.works') {
      photo.srcset = `images/${image}-small.webp 720w, images/${image}.webp 1440w`;
      photo.sizes = '(max-width: 768px) 96vw, 50vw';
    }
    photo.alt = title;
    let caption = add('figcaption', figure);
    if (selector === '.works') {
      figure.className = 'work w' + index;
      add('span', caption, String(index + 1).padStart(2, '0')).className = 'num';
      caption = add('div', caption);
    }
    add('h3', caption, title);
    if (description) add('p', caption, description);
  });
}
c.steps.forEach(([title, description], index) => {
  const row = add('li', document.querySelector('.process ol'));
  add('span', row, String(index + 1).padStart(2, '0'));
  const copy = add('div', row);
  add('h3', copy, title);
  if (description) add('p', copy, description);
});
for(const [value,prefix] of [[c.phone,'tel:'],[c.email,'mailto:']]) {
  if(value) add('a',get('contacts'),value).href = prefix+value;
}
const menu = get('menu');
function toggleMenu(open) {
  menu.setAttribute('aria-expanded',String(open));
  get('navigation').classList.toggle('open',open);
}
menu.onclick = () => toggleMenu(menu.getAttribute('aria-expanded')==='false');
get('navigation').onclick = () => toggleMenu(false);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && menu.getAttribute('aria-expanded')==='true'){toggleMenu(false);menu.focus()}
});
if (c.phone) {
  const phone = document.querySelector('.phone-number');
  phone.replaceChildren();
  add('a', phone, c.phone).href = 'tel:' + c.phone.replace(/[^+0-9]/g, '');
  get('demo-phone-note').hidden = true;
}

function setupHeaderTheme() {
  const header = document.querySelector('header');
  const lightSections = ['layouts', 'studio', 'steps'].map(get);
  let observer;
  function observeSections() {
    observer?.disconnect();
    const edge = header.offsetHeight;
    const update = () => {
      header.classList.toggle('light', lightSections.some(section => {
        const bounds = section.getBoundingClientRect();
        return bounds.top < edge + 1 && bounds.bottom > edge;
      }));
    };
    // Watch a one-pixel strip directly below the fixed header.
    observer = new IntersectionObserver(update, {
      rootMargin: '-' + edge + 'px 0px -' + Math.max(0,innerHeight-edge-1) + 'px 0px'
    });
    lightSections.forEach(section => observer.observe(section));
    update();
  }
  new ResizeObserver(observeSections).observe(header);
  window.addEventListener('resize', observeSections);
  observeSections();
}
setupHeaderTheme();

const options = document.querySelector('.plan-options');
const diagrams = document.querySelectorAll('#drawing figure');
options.addEventListener('click', event => {
  const button = event.target.closest('[data-plan]');
  if (!button || button.getAttribute('aria-pressed') === 'true') return;
  for (const choice of options.children) {
    choice.setAttribute('aria-pressed', String(choice === button));
  }
  get('drawing').classList.toggle('instant-swap', event.detail === 0);
  diagrams.forEach((diagram,index) => {
    const active = index === Number(button.dataset.plan);
    diagram.hidden = !active;
    diagram.setAttribute('aria-hidden', String(!active));
  });
});


const drawerNotes = [
  get('drawer-note').textContent,
  'В среднем ящике тарелки стоят стопками. При полном выдвижении виден задний ряд, поэтому за маленькой тарелкой не приходится тянуться через большую.',
  'Нижний ящик глубже остальных. Кастрюли можно вложить одна в другую, а сковороды расположить ручками вдоль ящика.'
];
document.querySelectorAll('[data-drawer]').forEach(point => {
  point.setAttribute('aria-controls','drawer-note');
  point.onclick = () => {
    point.parentElement.querySelector('[aria-pressed=true]').setAttribute('aria-pressed','false');
    point.setAttribute('aria-pressed','true');
    get('drawer-note').textContent = drawerNotes[Number(point.dataset.drawer)];
  };
});

function setupViewer() {
  const viewer = get('viewer');
  const image = viewer.querySelector('img');
  const projects = Array.from(document.querySelectorAll('.work'));
  let current = 0;
  function show(index) {
    current = (index + projects.length) % projects.length;
    const project = projects[current];
    image.src = project.querySelector('img').src;
    image.alt = project.querySelector('img').alt;
    get('viewer-title').textContent = project.querySelector('h3').textContent;
    viewer.querySelector('p').textContent = project.querySelector('p')?.textContent || '';
  }
  projects.forEach((project,index) => {
    const photo = project.querySelector('img');
    const trigger = document.createElement('button');
    trigger.className = 'open-photo';
    trigger.setAttribute('aria-label','Увеличить фото: ' + photo.alt);
    photo.replaceWith(trigger);
    trigger.append(photo);
    trigger.onclick = () => { show(index); viewer.showModal() };
  });
  viewer.querySelector('.dismiss').onclick = () => viewer.close();
  const [prev,next] = viewer.querySelectorAll('.viewer-nav button');
  prev.onclick = () => show(current-1);
  next.onclick = () => show(current+1);
  viewer.onkeydown = event => {
    if (event.key === 'ArrowLeft') prev.click();
    if (event.key === 'ArrowRight') next.click();
  };
  let start;
  image.addEventListener('touchstart', e => { start = e.touches.length === 1 ? e.touches[0] : null }, {passive:true});
  image.addEventListener('touchend', e => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX-start.clientX;
    if (Math.abs(dx)>55 && Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-start.clientY)) show(current-Math.sign(dx));
    start = null;
  });
}
setupViewer();

function setupEntrances() {
  if (!('IntersectionObserver' in window)) return;
  const groups = new Map();
  const preload = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      preload.unobserve(target);
      groups.get(target).prepare();
    }
  }, {rootMargin:'850px 0px'});

  const reveal = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      reveal.unobserve(target);
      groups.get(target).start();
    }
  }, {rootMargin:'0px 0px -9% 0px'});

  function prepareWords(heading) {
    let index = 0;
    for (const node of Array.from(heading.childNodes)) {
      if (node.nodeType !== Node.TEXT_NODE) continue;
      const fragment = document.createDocumentFragment();
      for (const token of node.textContent.split(/(\s+)/)) {
        if (!token.trim()) { fragment.append(token); continue }
        const word = add('span', fragment, token);
        word.className = 'reveal-word';
        word.style.setProperty('--delay', index++ * 45 + 'ms');
      }
      node.replaceWith(fragment);
    }
  }

  function register(trigger, elements) {
    const members = elements.filter(Boolean);
    const photo = members.find(el => el.tagName === 'IMG');
    let ready;
    function prepare() {
      if (!photo || ready) return ready;
      photo.loading = 'eager';
      ready = photo.decode().then(() => true, () => false);
      return ready;
    }
    for (const member of members) {
      if (member === photo) member.classList.add('photo-reveal');
      else prepareWords(member);
      member.classList.add('reveal-pending');
    }
    groups.set(trigger, {prepare, async start() {
      const decoded = await prepare();
      for (const member of members) {
        if (member === photo && !decoded) member.classList.remove('reveal-pending');
        else member.classList.replace('reveal-pending', 'revealed');
      }
    }});
    if (photo) preload.observe(trigger);
    reveal.observe(trigger);
  }

  for (const group of document.querySelectorAll('.work,.swatches figure,.storage,.essay')) {
    const photo = group.querySelector('img');
    const heading = group.querySelector('h2,h3');
    const trigger = group.matches('.essay') && heading ? heading : photo;
    register(trigger, [photo, heading]);
  }
  for (const heading of document.querySelectorAll('#study h2,#study h3')) {
    if (!heading.classList.contains('reveal-pending')) register(heading, [heading]);
  }
}
setupEntrances();

// 3-шаговый мини-калькулятор (квиз) «Рассчитать стоимость»
function setupCalcModal() {
  const modal = get('calc-modal');
  const quizView = get('calc-quiz-view');
  const successView = get('calc-success-view');
  const form = get('calc-form');
  const errorEl = get('calc-error');
  const closeBtn = get('calc-close');
  const doneBtn = get('calc-done');
  const stepLabel = get('quiz-step-label');
  const barFill = get('quiz-bar-fill');
  const priceEl = get('quiz-estimate-price');
  const metaEl = get('quiz-estimate-meta');
  const summaryEl = get('calc-success-summary');
  if (!modal || !form || !quizView) return;

  const quizSteps = Array.from(modal.querySelectorAll('[data-quiz-step]'));
  const state = {
    layout: 'Угловая',
    basePrice: 135000,
    size: 'до 3 м',
    sizeAdd: 0,
    style: 'Современный',
    styleAdd: 0,
    messenger: 'MAX'
  };

  function updateEstimate() {
    const total = state.basePrice + state.sizeAdd + state.styleAdd;
    const formatted = total.toLocaleString('ru-RU');
    if (priceEl) priceEl.textContent = 'от ' + formatted + ' ₽';
    if (metaEl) metaEl.textContent = `${state.layout} • ${state.size} • ${state.style}`;
    return `Ориентир: от ${formatted} ₽ (${state.layout}, ${state.size}, ${state.style}) • ${state.messenger}`;
  }

  function showStep(stepNum) {
    quizSteps.forEach((el) => {
      el.hidden = Number(el.dataset.quizStep) !== stepNum;
    });
    if (stepLabel) stepLabel.textContent = `Шаг ${stepNum} из 3`;
    if (barFill) barFill.style.width = `${(stepNum / 3) * 100}%`;
    if (stepNum === 3) {
      updateEstimate();
      const nameInput = get('calc-name');
      if (nameInput) setTimeout(() => nameInput.focus(), 40);
    }
  }

  function bindChoiceGroup(selector, onSelect) {
    const buttons = Array.from(modal.querySelectorAll(selector));
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        buttons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-selected', active);
          b.setAttribute('aria-pressed', String(active));
        });
        onSelect(btn);
        updateEstimate();
      });
    });
  }

  bindChoiceGroup('[data-q-layout]', (btn) => {
    state.layout = btn.dataset.qLayout;
    state.basePrice = Number(btn.dataset.price || 135000);
  });
  bindChoiceGroup('[data-q-size]', (btn) => {
    state.size = btn.dataset.qSize;
    state.sizeAdd = Number(btn.dataset.add || 0);
  });
  bindChoiceGroup('[data-q-style]', (btn) => {
    state.style = btn.dataset.qStyle;
    state.styleAdd = Number(btn.dataset.add || 0);
  });
  bindChoiceGroup('[data-q-messenger]', (btn) => {
    state.messenger = btn.dataset.qMessenger;
  });

  const next1 = get('quiz-next-1');
  const back2 = get('quiz-back-2');
  const next2 = get('quiz-next-2');
  const back3 = get('quiz-back-3');
  if (next1) next1.addEventListener('click', () => showStep(2));
  if (back2) back2.addEventListener('click', () => showStep(1));
  if (next2) next2.addEventListener('click', () => showStep(3));
  if (back3) back3.addEventListener('click', () => showStep(2));

  function openCalc() {
    form.reset();
    if (errorEl) errorEl.hidden = true;
    quizView.hidden = false;
    successView.hidden = true;
    showStep(1);
    applyDynamicBrand();
    if (typeof modal.showModal === 'function') modal.showModal();
    else modal.setAttribute('open', '');
  }

  function closeCalc() {
    if (typeof modal.close === 'function') modal.close();
    else modal.removeAttribute('open');
  }

  document.querySelectorAll('[data-open-calc]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      toggleMenu(false);
      openCalc();
    });
  });

  if (closeBtn) closeBtn.addEventListener('click', closeCalc);
  if (doneBtn) doneBtn.addEventListener('click', closeCalc);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeCalc();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const nameVal = (get('calc-name')?.value || '').trim();
    const phoneVal = (get('calc-phone')?.value || '').trim();
    if (!nameVal || phoneVal.length < 6) {
      if (errorEl) errorEl.hidden = false;
      return;
    }
    if (errorEl) errorEl.hidden = true;
    if (summaryEl) summaryEl.textContent = updateEstimate();
    quizView.hidden = true;
    successView.hidden = false;
    if (doneBtn) doneBtn.focus();
  });
}
setupCalcModal();
