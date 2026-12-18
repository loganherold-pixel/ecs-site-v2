'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const header = $('.mast');
const menu = $('.menu');
const nav = $('#primary');
const links = all('#primary a');
const sections = links.map(link => $(link.hash));

function setNav(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
  menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  $('button.menu use').setAttribute('href', open ? '#cross' : '#menu');
}
menu.addEventListener('click', event => {
  const open = !nav.classList.contains('open');
  setNav(open);
  if (open && event.detail === 0) links[0].focus();
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target) && nav.classList.contains('open')) setNav(false);
});
document.addEventListener('focusin', event => {
  if (!header.contains(event.target) && nav.classList.contains('open')) setNav(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setNav(false);
    menu.focus();
  }
});
function highlightSection() {
  const threshold = header.offsetHeight + 0.2 * window.innerHeight;
  const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 3;
  let current = 0;
  sections.forEach((section, index) => {
    if (section.getBoundingClientRect().top <= threshold || atEnd) current = index;
  });
  if (links[current].hasAttribute('aria-current')) return;
  links.forEach(link => link.removeAttribute('aria-current'));
  links[current].setAttribute('aria-current', 'location');
}
window.addEventListener('scroll', highlightSection, { passive: true });
window.addEventListener('resize', highlightSection);
highlightSection();

const release = $('#release');
$('[data-release]').addEventListener('click', event => {
  if (!release.showModal) return;
  event.preventDefault();
  release.showModal();
});
$('.close').addEventListener('click', () => release.close());
$('dialog a').addEventListener('click', () => release.close());
release.addEventListener('click', event => {
  if (event.target !== release) return;
  const r = release.getBoundingClientRect();
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) release.close();
});

// Keep the first scene visible until the requested image is decoded.
const scenes = all('.scene');
const sceneLabels = ['Lakeshore', 'On the trail', 'Forest camp'];
let scene = 0;
async function shiftScene(offset) {
  scene = (scene + offset + scenes.length) % scenes.length;
  const next = scenes[scene];
  if (!next.src) next.src = next.dataset.image;
  try { await next.decode(); } catch {
    if (scenes[scene] === next) scene = scenes.findIndex(img => img.classList.contains('selected'));
    return;
  }
  if (scenes[scene] !== next) return;
  scenes.forEach(img => {
    img.classList.toggle('selected', img === next);
    img.setAttribute('aria-hidden', img !== next);
  });
  $('.counter strong').textContent = String(scene + 1).padStart(2, '0');
  $('.counter i').style.transform = 'translateX(' + scene * 100 + '%)';
  $('.location span').textContent = sceneLabels[scene];
}
$('.prev').addEventListener('click', () => shiftScene(-1));
$('.next').addEventListener('click', () => shiftScene(1));
let touch;
$('.hero').addEventListener('touchstart', e => { touch = e.touches.length === 1 ? e.touches[0] : null; }, {passive:true});
$('.hero').addEventListener('touchend', e => {
  if (!touch) return;
  const dx = e.changedTouches[0].clientX - touch.clientX;
  const dy = e.changedTouches[0].clientY - touch.clientY;
  if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) shiftScene(dx < 0 ? 1 : -1);
  touch = null;
}, {passive:true});

const tabs = all('[role=tab]');
const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
function activate(index, focus = false) {
  tabs.forEach((tab, i) => {
    tab.tabIndex = i === index ? 0 : -1;
    tab.setAttribute('aria-selected', i === index);
    panels[i].hidden = i !== index;
  });
  if (focus) tabs[index].focus({preventScroll:true});
}
tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => {
    activate(i);
    if ($('#features').getBoundingClientRect().top > header.offsetHeight + 16) {
      $('#features').scrollIntoView();
    }
  });
  tab.addEventListener('keydown', event => {
    const dest = {
      ArrowRight: (i + 1) % tabs.length,
      ArrowLeft: (i + tabs.length - 1) % tabs.length,
      Home: 0, End: tabs.length - 1
    }[event.key];
    if (dest === undefined) return;
    event.preventDefault();
    activate(dest, true);
  });
});

// Also support inbound links to the previous homepage sections.
function followSection() {
  const hash = location.hash.slice(1);
  const legacy = { pricing:'availability', download:'availability', about:'features', support:'faq' };
  const panelIndex = panels.findIndex(panel => panel.id === hash);
  if (panelIndex !== -1) {
    activate(panelIndex);
    $('#features').scrollIntoView();
    return;
  }
  const target = document.getElementById(Object.hasOwn(legacy, hash) ? legacy[hash] : hash);
  if (target?.tagName === 'DETAILS') target.open = true;
  if (target && (target.id !== hash || target.open)) target.scrollIntoView();
}
window.addEventListener('hashchange', followSection);
window.addEventListener('load', followSection);
all('a[href^="#"]').forEach(link => link.addEventListener('click', () => {
  const target = document.getElementById(link.hash.slice(1));
  if (target?.tagName === 'DETAILS') target.open = true;
}));

const start = $('#start');
const tank = 32;
const mpg = 12;
function calculate() {
  const gallons = start.valueAsNumber;
  const via = $('input[name=drive]:checked').value === 'stop';
  const direct = gallons - 84 / mpg;
  const toppedOff = tank - 12 / mpg;
  const fill = tank - (gallons - (90 - 12) / mpg);
  const arrival = via ? toppedOff : direct;
  const difference = (toppedOff - direct).toFixed(1);
  $('#gallons').textContent = gallons + ' of ' + tank + ' gal';
  start.setAttribute('aria-valuetext', gallons + ' of ' + tank + ' gallons');
  $('.trip').classList.toggle('refuel', via);
  $('#arrival').textContent = arrival.toFixed(1) + ' gal';
  $('.tank i').style.width = arrival / tank * 100 + '%';
  $('#comparison').textContent = via
    ? 'Add ' + fill.toFixed(1) + ' gal at the stop. Arrive with ' + difference + ' gal more.'
    : 'Add a stop to arrive with ' + difference + ' more gallons.';
}
start.addEventListener('input', calculate);
all('input[name=drive]').forEach(input => input.addEventListener('change', calculate));
window.addEventListener('pageshow', calculate);
calculate();
