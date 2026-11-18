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

    requestAnimationFrame(() => {
      const stickyHeader = document.querySelector('.topbar');
      const scrollTarget = expanded ? card : button;
      const top = scrollTarget.getBoundingClientRect().top + window.scrollY - stickyHeader.offsetHeight - 16;
      window.scrollTo({ top: Math.max(0, top), behavior: 'auto' });
    });
  });
});

const mobileReport = document.querySelector('#mobile-allure');
const mobileReportContent = document.querySelector('#mobile-report-content');
const mobileReportQuery = window.matchMedia('(max-width: 640px)');
let mobileReportLoaded = false;

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function statusLabel(status = 'unknown') {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

async function loadMobileReport() {
  if (!mobileReport || !mobileReportQuery.matches || mobileReportLoaded) return;
  mobileReport.hidden = false;
  try {
    const [summaryResponse, resultsResponse] = await Promise.all([
      fetch('/allure-report/summary.json'),
      fetch('/allure-report/test-results.json')
    ]);
    if (!summaryResponse.ok || !resultsResponse.ok) throw new Error('Report data is unavailable.');
    const [summary, results] = await Promise.all([summaryResponse.json(), resultsResponse.json()]);
    const tests = Object.values(results.byId || {}).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    mobileReportLoaded = true;
    renderMobileReportList(summary, tests);
  } catch (error) {
    mobileReportContent.innerHTML = `<p class="mobile-report-error">Could not load the compact report. <a href="/allure-report/index.html" target="_blank" rel="noreferrer">Open the full report</a>.</p>`;
  }
}

function renderMobileReportList(summary, tests, filter = 'all') {
  const stats = summary.stats || {};
  const filteredTests = tests.filter((test) => filter === 'all' || test.status === filter);
  mobileReportContent.innerHTML = `
    <section class="mobile-report-summary" aria-label="Run summary">
      <div><strong>${Number(stats.total) || tests.length}</strong><span>Tests</span></div>
      <div class="passed"><strong>${Number(stats.passed) || 0}</strong><span>Passed</span></div>
      <div class="failed"><strong>${Number(stats.failed) || 0}</strong><span>Failed</span></div>
    </section>
    <div class="mobile-report-filters" role="group" aria-label="Filter tests">
      ${[['all', 'All'], ['failed', 'Failed'], ['passed', 'Passed']].map(([key, label]) => `<button type="button" data-filter="${key}" class="${filter === key ? 'is-active' : ''}">${label}${key === 'all' ? ` (${tests.length})` : key === 'failed' ? ` (${Number(stats.failed) || 0})` : ` (${Number(stats.passed) || 0})`}</button>`).join('')}
    </div>
    <p class="mobile-report-count">Showing ${filteredTests.length} of ${tests.length} tests</p>
    <ol class="mobile-test-list">${filteredTests.map((test) => `
      <li><button class="mobile-test-item" type="button" data-test-id="${escapeHtml(test.id)}">
        <span class="mobile-test-status ${escapeHtml(test.status)}" aria-label="${escapeHtml(statusLabel(test.status))}">${test.status === 'passed' ? '✓' : test.status === 'failed' ? '!' : '•'}</span>
        <span class="mobile-test-name">${escapeHtml(test.name)}</span>
        <span class="mobile-test-duration">${Number(test.duration) || 0} ms</span>
      </button></li>`).join('') || '<li class="mobile-report-empty">No tests match this filter.</li>'}</ol>`;

  mobileReportContent.querySelectorAll('[data-filter]').forEach((button) => button.addEventListener('click', () => {
    renderMobileReportList(summary, tests, button.dataset.filter);
  }));
  mobileReportContent.querySelectorAll('[data-test-id]').forEach((button) => button.addEventListener('click', () => renderMobileTest(button.dataset.testId, summary, tests, filter)));
}

async function renderMobileTest(id, summary, tests, filter) {
  mobileReportContent.innerHTML = '<p class="mobile-report-loading">Loading test details…</p>';
  try {
    const response = await fetch(`/allure-report/data/test-results/${encodeURIComponent(id)}.json`);
    if (!response.ok) throw new Error('Test details are unavailable.');
    const test = await response.json();
    const parameters = (test.parameters || []).filter((item) => !item.hidden);
    const steps = (test.steps || []).filter((step) => step.type !== 'attachment');
    const attachments = (test.attachments || []).filter((item) => item.link && item.link.id);
    mobileReportContent.innerHTML = `
      <button class="mobile-report-back" type="button">← All tests</button>
      <article class="mobile-test-detail">
        <span class="mobile-detail-status ${escapeHtml(test.status)}">${escapeHtml(statusLabel(test.status))} · ${Number(test.duration) || 0} ms</span>
        <h5>${escapeHtml(test.name)}</h5>
        ${parameters.length ? `<section><h6>Request details</h6><dl>${parameters.map((item) => `<div><dt>${escapeHtml(item.name)}</dt><dd>${escapeHtml(item.value)}</dd></div>`).join('')}</dl></section>` : ''}
        ${steps.length ? `<section><h6>Checks</h6><ol class="mobile-step-list">${steps.map((step) => `<li><span class="mobile-test-status ${escapeHtml(step.status)}">${step.status === 'passed' ? '✓' : '!'}</span><span>${escapeHtml(step.name)}</span></li>`).join('')}</ol></section>` : ''}
        ${test.error && (test.error.message || test.error.trace) ? `<section class="mobile-test-error"><h6>Failure details</h6><pre>${escapeHtml(test.error.message || test.error.trace)}</pre></section>` : ''}
        ${attachments.length ? `<section><h6>Request and response data</h6><div class="mobile-attachment-list">${attachments.map((item, index) => `<details><summary>${escapeHtml(item.link.name || `Attachment ${index + 1}`)}</summary><pre data-attachment-id="${escapeHtml(item.link.id)}" data-attachment-ext="${escapeHtml(item.link.ext || '.txt')}">Loading…</pre></details>`).join('')}</div></section>` : ''}
      </article>`;
    mobileReportContent.querySelector('.mobile-report-back').addEventListener('click', () => renderMobileReportList(summary, tests, filter));
    mobileReportContent.querySelectorAll('.mobile-attachment-list details').forEach((details) => details.addEventListener('toggle', async () => {
      if (!details.open) return;
      const output = details.querySelector('[data-attachment-id]');
      if (!output || output.dataset.loaded) return;
      output.dataset.loaded = 'true';
      try {
        const attachmentResponse = await fetch(`/allure-report/data/attachments/${encodeURIComponent(output.dataset.attachmentId)}${encodeURIComponent(output.dataset.attachmentExt)}`);
        if (!attachmentResponse.ok) throw new Error('Attachment unavailable.');
        output.textContent = await attachmentResponse.text();
      } catch { output.textContent = 'Could not load this attachment.'; }
    }));
  } catch {
    mobileReportContent.innerHTML = '<p class="mobile-report-error">Could not load this test. <button class="mobile-report-back" type="button">Back to tests</button></p>';
    mobileReportContent.querySelector('.mobile-report-back').addEventListener('click', () => renderMobileReportList(summary, tests, filter));
  }
}

mobileReportQuery.addEventListener('change', () => {
  if (mobileReportQuery.matches && !document.querySelector('#api-details').hidden) loadMobileReport();
});
document.querySelector('#api-details').addEventListener('toggle', loadMobileReport);
document.querySelector('[aria-controls="api-details"]').addEventListener('click', () => {
  if (mobileReportQuery.matches) requestAnimationFrame(loadMobileReport);
});

function setTabSelection(tab, tabs) {
  tabs.forEach((item) => {
    const selected = item === tab;
    item.classList.toggle('is-active', selected);
    item.setAttribute('aria-selected', String(selected));
    item.tabIndex = selected ? 0 : -1;
    const panel = document.getElementById(item.getAttribute('aria-controls'));
    if (panel) panel.hidden = !selected;
  });
}

document.querySelectorAll('.manual-tabs, .example-tabs').forEach((tabList) => {
  const tabs = [...tabList.querySelectorAll('[role="tab"]')];
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => setTabSelection(tab, tabs));
    tab.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1
        : (index + (event.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length;
      tabs[nextIndex].focus();
      setTabSelection(tabs[nextIndex], tabs);
    });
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
