const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav');
const brand = document.querySelector('.brand');

brand.addEventListener('click', (event) => {
  event.preventDefault();
  window.scrollTo({ top: 0, behavior: 'auto' });
  history.pushState(null, '', '#home');
});

toggle.addEventListener('click', () => {
  const open = toggle.getAttribute('aria-expanded') === 'true';
  toggle.setAttribute('aria-expanded', String(!open));
  toggle.setAttribute('aria-label', open ? 'Open navigation' : 'Close navigation');
  nav.classList.toggle('open', !open);
});

nav.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', (event) => {
    const target = document.querySelector(link.hash);
    if (target) {
      event.preventDefault();
      const header = document.querySelector('.topbar');
      const top = target.getBoundingClientRect().top + window.scrollY - header.offsetHeight - 16;
      window.scrollTo({ top: Math.max(0, top), behavior: 'auto' });
      history.pushState(null, '', link.hash);
    }

    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open navigation');
    nav.classList.remove('open');
    nav.querySelectorAll('a').forEach((item) => {
      item.classList.toggle('selected', item === link);
      if (item === link) item.setAttribute('aria-current', 'location');
      else item.removeAttribute('aria-current');
    });
  });
});

document.querySelectorAll('.project-action').forEach((button) => {
  button.addEventListener('click', () => {
    const card = button.closest('.project-card');
    const panel = document.getElementById(button.getAttribute('aria-controls'));
    const expanded = button.getAttribute('aria-expanded') === 'true';
    button.setAttribute('aria-expanded', String(!expanded));
    card.classList.toggle('expanded', !expanded);
    panel.hidden = expanded;
    button.querySelector('span').textContent = expanded ? 'View Details' : 'Hide Details';
    button.querySelector('b').textContent = expanded ? '↓' : '↑';
  });
});

const sectionLinks = [...nav.querySelectorAll('a')];
const header = document.querySelector('.topbar');
let activeFrame = false;

function syncActiveNavigation() {
  const headerBottom = header.getBoundingClientRect().bottom;
  const usableHeight = Math.max(1, window.innerHeight - headerBottom);
  const currentSelected = sectionLinks.find((link) => link.classList.contains('selected')) || sectionLinks[0];
  let current = currentSelected;
  let bestVisibility = 0;

  for (const link of sectionLinks) {
    const section = document.querySelector(link.hash);
    if (!section) continue;

    const rect = section.getBoundingClientRect();
    const visibleHeight = Math.max(0, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, headerBottom));
    const comparisonHeight = Math.min(rect.height, usableHeight);
    const visibility = comparisonHeight > 0 ? visibleHeight / comparisonHeight : 0;

    if (visibility > bestVisibility) {
      bestVisibility = visibility;
      current = link;
    }
  }

  const atPageEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  if (atPageEnd) current = sectionLinks[sectionLinks.length - 1];

  sectionLinks.forEach((link) => {
    const active = link === current;
    link.classList.toggle('selected', active);
    if (active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

window.addEventListener('scroll', () => {
  if (activeFrame) return;
  activeFrame = true;
  requestAnimationFrame(() => {
    syncActiveNavigation();
    activeFrame = false;
  });
}, { passive: true });
window.addEventListener('resize', syncActiveNavigation);
window.addEventListener('hashchange', syncActiveNavigation);
window.addEventListener('load', syncActiveNavigation);
syncActiveNavigation();
