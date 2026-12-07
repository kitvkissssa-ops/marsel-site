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

const svg = get('interior');
const defs = svg.querySelector('defs');
const parts = [];
const scene = document.querySelector('.pinned');
const roomEl = document.querySelector('.room');
let assemblyInitialized = false;

function node(name, attrs, parent) {
  const el = document.createElementNS(svg.namespaceURI,name);
  for(const [key,value] of Object.entries(attrs)) el.setAttribute(key,value);
  parent.append(el);
  return el;
}
function piece(name, file, path, start, end, x, y, fade = 0, parent = svg) {
  const clip = node('clipPath', {id:name}, defs);
  node('path', {d:path}, clip);
  const carrier = node('g', {'data-piece':name}, parent);
  const cutout = node('g', {'clip-path':'url(#'+name+')'}, carrier);
  node('image', {href:'interior/'+file+'.webp', width:1672, height:941, preserveAspectRatio:'none'}, cutout);
  if (end > start) parts.push({carrier,start,end,x,y,fade});
}
const rect = (x,y,w,h) => `M${x} ${y}h${w}v${h}h-${w}Z`;

function initDesktopAssemblyLayers() {
  if (assemblyInitialized || window.innerWidth <= 768) return;
  assemblyInitialized = true;

  node('image', {href:'interior/room.webp', width:1672, height:941, preserveAspectRatio:'none'}, svg);
  piece('splash','joinery','M597 464H724V408H1071V464H1556V556H597Z',.49,.82,0,147);
  piece('pantry','joinery','M250 181H602L610 192L601 201L598 713V741H258L255 714V197Z',.08,.31,0,42,.25);
  const bays = [597,769,1061,1228,1401,1595];
  const starts = [.105,.15,.175,.14,.09];
  starts.forEach((start,i) => {
    piece('base'+i,'joinery',rect(bays[i],566,bays[i+1]-bays[i],175),start,start+.18,0,44,.25);
  });
  piece('counter','joinery','M596 557L611 551H1571L1597 557V567H596Z',.28,.43,0,12,.23);
  piece('upper','joinery','M1212 263L1218 261H1481L1476 272V470H1217V274Z',.235,.45,0,48,.24);

  const island = node('g', {'data-piece':'island'}, svg);
  const blur = node('filter',{id:'shadowBlur',x:'-30%',y:'-100%',width:'160%',height:'300%'},defs);
  node('feGaussianBlur',{stdDeviation:8},blur);
  node('ellipse',{cx:843,cy:859,rx:490,ry:12,fill:'#261a10',opacity:.46,filter:'url(#shadowBlur)'},island);
  const islandBody = 'M340.8 615.6L414 589.3H1250.2L1331 615.4V865.7H1310L1296 853.5H376L359.8 866H340.8Z';
  const tap = 'M836 591L837.6 584L837 579Q835 575 837.1 572L837.6 564L836.5 562L837.6 560V520Q838 493 848.2 491.5Q858.8 488 862 515L863 525H856.8L856 516Q854 497 850 497Q844.5 495 843.7 520V560L844.7 562L843.5 565L844.8 574H868.7V569L870.6 564H864L862.6 563V560.4H870.5L872 558.2L873.9 560.4H881L883 562L881.4 564H874L874 569Q879 575 875.2 583V591H869.5V582L868.7 579.4H845L843.6 584V591Z M837.6 575.2H823V574H820.8V575.6H813.5V573.9H809Q805 576.8 808.3 580H813V578.8H821V580H823V578.9H838Z';
  piece('island-surface','kitchen',islandBody+' '+tap,0,0,0,0,0,island);
  parts.push({carrier:island,start:.31,end:.80,x:1380,y:0,fade:0});
  [566,837,1106].forEach((x,i) => {
    const path = `M${x-.85} 0h1.7v277l3.4 3v9l3 4q27 6 28 32q1 23 -18 31q-16 5 -30 0q-22 -8 -20 -31q1 -24 28 -32l3 -4v-9l2 -3Z`;
    piece('lamp'+i,'kitchen',path,.51+i*.028,.79+i*.028,0,-364);
  });
  const bounds = node('clipPath',{id:'room-bounds'},defs);
  node('rect',{width:1672,height:941},bounds);
  const movingLayers = Array.from(svg.children).filter(el => el.tagName.toLowerCase() === 'g');
  const roomLayers = node('g',{'clip-path':'url(#room-bounds)'},svg);
  movingLayers.forEach(layer => roomLayers.append(layer));
  draw();
}

const motion=matchMedia('(prefers-reduced-motion: reduce)');
const labels=[activeBrand,'01 / Фасады','02 / Столешница','03 / Свет и детали','Готовая кухня'];
const stages=[0,.095,.32,.54,.86];
function draw(){
 const isMobile = window.innerWidth <= 768;
 const range=get('assembly').offsetHeight-scene.offsetHeight;
 const p=(motion.matches || isMobile)?1:Math.max(0,Math.min(1,-get('assembly').getBoundingClientRect().top/Math.max(1,range)));
 if (!isMobile && p > 0.01 && !assemblyInitialized) {
   initDesktopAssemblyLayers();
 }
 if (roomEl) {
   roomEl.classList.toggle('is-interactive', !isMobile && assemblyInitialized && p > 0.01);
 }
 for(const part of parts){
   const phase=Math.max(0,Math.min(1,(p-part.start)/(part.end-part.start)));
   // Zero speed at both ends, with a longer deceleration into place.
   const t = phase * phase * (6 - 8 * phase + 3 * phase * phase);
   if (part.fade) {
     const reveal = Math.min(1, phase / part.fade);
     part.carrier.style.opacity = reveal * reveal * (3 - 2 * reveal);
   }
   part.carrier.style.visibility=t===0?'hidden':'visible';
   part.carrier.setAttribute('transform','translate('+((1-t)*part.x)+' '+((1-t)*part.y)+')');
 }
 const i=isMobile ? 0 : stages.findLastIndex(s=>p>=s);
 scene.dataset.stage=i;
 get('phase').textContent=c.phases[i][1];
 get('detail').textContent=isMobile ? 'Проектируем и изготавливаем кухни на заказ под точные размеры вашей комнаты.' : c.phases[i][2];
 get('label').textContent=labels[i];
 const quoteBtn = get('quote');
 if (quoteBtn) quoteBtn.hidden = isMobile || i !== 4;
 const fade=i ? Math.min(1,(p-stages[i])/.024):1;
 const away=i<4?Math.min(1,(stages[i+1]-p)/.024):1;
 document.querySelector('.copy').style.opacity=isMobile ? 1 : Math.min(fade,away);
 svg.setAttribute('preserveAspectRatio',(!isMobile && innerWidth<innerHeight)?'xMidYMid meet':'xMidYMid slice');
}
let pending=false;
function schedule(){if(!pending){pending=true;requestAnimationFrame(()=>{pending=false;draw()})}}
addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);motion.addEventListener('change',draw);
document.querySelector('.scrollHint').onclick=e=>{e.preventDefault();initDesktopAssemblyLayers();scrollTo({top:get('assembly').offsetTop+.18*(get('assembly').offsetHeight-scene.offsetHeight),behavior:'smooth'})};
draw();
// На десктопе подгружаем кадры скролл-анимации в фоне уже после отрисовки первого экрана
if (window.innerWidth > 768 && !motion.matches) {
  const preloadIdle = window.requestIdleCallback || ((cb) => setTimeout(cb, 250));
  preloadIdle(() => initDesktopAssemblyLayers());
}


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

// Модальная форма «Рассчитать стоимость»
function setupCalcModal() {
  const modal = get('calc-modal');
  const formView = get('calc-form-view');
  const successView = get('calc-success-view');
  const form = get('calc-form');
  const errorEl = get('calc-error');
  const closeBtn = get('calc-close');
  const doneBtn = get('calc-done');
  if (!modal || !form) return;

  function openCalc() {
    form.reset();
    if (errorEl) errorEl.hidden = true;
    formView.hidden = false;
    successView.hidden = true;
    applyDynamicBrand();
    if (typeof modal.showModal === 'function') modal.showModal();
    else modal.setAttribute('open', '');
    const nameInput = get('calc-name');
    if (nameInput) setTimeout(() => nameInput.focus(), 40);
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
    formView.hidden = true;
    successView.hidden = false;
    if (doneBtn) doneBtn.focus();
  });
}
setupCalcModal();
