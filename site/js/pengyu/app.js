// Pengyu on the page: the splash once per session, then Today, Pengu, History and Settings,
// plus the full-screen plan view behind "Plan my week". Everything is saved only in this
// browser (js/pengyu/state.js).

import * as S from './state.js';
import { renderToday, leaveToday } from './route.js';
import { renderShop } from './shop.js';
// A namespace import, so one missing name cannot stop the app from starting if a launch still pairs
// this file with an older history.js (an older offline copy refreshed its files one at a time).
import * as History from './history.js';
import { renderPlanFlow, takeFocusRequest, resetPlanDraft } from './plan.js';
import { penguFigure } from './art.js';
import { reducedMotion } from './motion.js';
import { h, icon, appFooter } from './ui.js';
import { toast } from '../fx.js';

// Each label may break once, between its two parts, when large text needs a second line.
const TABS = [
  { id: 'today', label: ['To', 'day'], icon: 'i-today' },
  { id: 'pengu', label: ['Pen', 'gu'], icon: 'i-pengu' },
  { id: 'history', label: ['His', 'tory'], icon: 'i-history' },
  { id: 'settings', label: ['Set', 'tings'], icon: 'i-shield' },
];

// Settings: where the data lives, then the same data controls as History.
function renderSettings(root, rerender, data) {
  root.append(
    h('div', { class: 'py-view-head' }, h('h1', { class: 'py-view-title' }, 'Settings'), penguFigure(S.look(), { cls: 'py-head-art', pose: 'bust' })),
    h('p', { class: 'small muted' }, 'Your plans and progress stay in this browser. No account, cloud sync, tracking or ads.'));
  if (History.renderData) History.renderData(root, rerender, { ...data });
  root.append(appFooter());
}

// The PENGYU splash: shown at once by boot.js on a session's first visit, gone after about 900ms
// (300ms with reduced motion), or at the first tap or key.
function splash() {
  const root = document.documentElement;
  const el = document.getElementById('py-splash');
  try { sessionStorage.setItem('pengyu.splash', '1'); } catch { /* storage blocked */ }
  if (!el || !root.classList.contains('is-splash')) { if (el) el.remove(); return; }
  let gone = false;
  const leave = () => {
    if (gone) return;
    gone = true;
    el.classList.add('is-leaving');
    setTimeout(() => { root.classList.remove('is-splash'); el.remove(); }, reducedMotion() ? 150 : 280);
  };
  el.addEventListener('pointerdown', leave);
  window.addEventListener('keydown', leave, { once: true });
  setTimeout(leave, reducedMotion() ? 300 : 900);
}

export function initPengyu() {
  const root = document.getElementById('py-app');
  const main = document.getElementById('main');
  if (!root) return;
  splash();
  let tab = 'today';
  let shown = '';   // the tab drawn last, so a tab that is opened again starts with its steps closed
  let planning = false;
  // What a tab opens with: an unlock to preview on Pengu ("Preview on Pengu"), the postcard's preview in
  // History ("Preview your postcard"), or a picked backup waiting for its Restore question in Settings.
  let preview = '';
  let day = S.today();
  let greet = S.greeting();
  const bust = () => penguFigure(S.look(), { cls: 'py-toast-art', pose: 'bust' });

  function go(id, { show = '' } = {}) {
    if (tab === id && !planning && !show) return;
    tab = id;
    planning = false;
    preview = show;
    render();
    window.scrollTo(0, 0);
  }
  function openPlan() {
    planning = true;
    render();
    window.scrollTo(0, 0);
    document.getElementById('py-step-title')?.focus({ preventScroll: true });
  }

  // The tab bar is built once, so focus stays on the tab that was pressed.
  const navButtons = {};
  const nav = document.getElementById('py-nav');
  if (nav) {
    nav.append(h('ul', { class: 'tabbar-list' }, TABS.map((t) => {
      navButtons[t.id] = h('button', { class: 'tabbar-btn', type: 'button', onclick: () => go(t.id) }, icon(t.icon), h('span', {}, t.label[0], h('wbr'), t.label[1]));
      return h('li', {}, navButtons[t.id]);
    })));
  }

  function onReset() {
    tab = 'today';
    planning = false;
    resetPlanDraft();
    render();
    window.scrollTo(0, 0);
    toast('Pengyu is reset', 'Plan a new week whenever you’re ready.', bust());
  }
  // A restored backup shows its Today straight away.
  function onRestore(summary) {
    tab = 'today';
    planning = false;
    resetPlanDraft();
    render();
    window.scrollTo(0, 0);
    toast('Backup restored.', `${summary.weeks === 1 ? '1 week' : `${summary.weeks} weeks`}, ${summary.fish} Fish.`, bust());
  }

  function render() {
    if (planning && S.planFor(S.planningWeek())) planning = false;   // the plan was made: back to Today
    const showPlan = planning && tab === 'today';
    if (showPlan || tab !== 'today') leaveToday();
    if (main) main.classList.toggle('is-planning', showPlan);
    root.textContent = '';
    if (!S.storageOk()) {
      root.append(h('div', { class: 'banner', role: 'alert' },
        h('span', { class: 'banner-icon' }, icon('i-alert')),
        h('p', {}, 'This browser isn’t saving right now, so your week resets when you leave. A regular (not private) window, or allowing site data, fixes it.')));
    }
    const view = h('div', { class: `py-view py-view-${showPlan ? 'plan' : tab}` });
    root.append(view);
    // A reset or restore step left open on one tab does not follow the player to another.
    const data = { onReset, onRestore, fresh: shown !== tab && preview !== 'restore' };
    shown = tab;
    if (showPlan) renderPlanFlow(view, render, { onExit: () => go('today') });
    else if (tab === 'pengu') { renderShop(view, render, { preview, fresh: data.fresh }); preview = ''; }
    else if (tab === 'history') { History.renderHistory(view, render, { ...data, postcard: preview === 'postcard' }); preview = ''; }
    else if (tab === 'settings') { renderSettings(view, render, data); preview = ''; }
    else {
      renderToday(view, render, {
        onShop: (id = '') => go('pengu', { show: id }),
        onPlan: openPlan,
        onHistory: () => go('history'),
        onPostcard: () => go('history', { show: 'postcard' }),
        // A backup picked in the Home Screen tip: checked, then Settings asks before anything is replaced.
        onRestoreFile: async (file) => { if (History.checkRestoreFile && await History.checkRestoreFile(file)) go('settings', { show: 'restore' }); },
        focus: takeFocusRequest(),
      });
    }
    for (const t of TABS) {
      if (t.id === tab) navButtons[t.id]?.setAttribute('aria-current', 'page');
      else navButtons[t.id]?.removeAttribute('aria-current');
    }
  }

  // When a free streak cover kicks in, Pengu says so once, kindly.
  function covers() {
    const weeks = S.announceCovers();
    // Said only while it is true: after a longer break the streak may already be over.
    if (!weeks.length || (S.coverKeptStreak && !S.coverKeptStreak())) return;
    toast('Your week streak is safe.', 'Pengu used this month’s free cover.', bust());
  }

  S.subscribe(render);
  render();
  S.noteAppOpened();
  // After the splash, if it is showing, so the note is seen.
  setTimeout(covers, document.documentElement.classList.contains('is-splash') ? 1100 : 0);

  // A new day or week can change everything on screen; the greeting follows the hour.
  const refresh = () => {
    if (S.today() !== day) { day = S.today(); greet = S.greeting(); render(); covers(); return; }
    if (S.greeting() !== greet) {
      greet = S.greeting();
      const el = root.querySelector('.py-greet');
      if (el) el.textContent = greet;
    }
  };
  setInterval(refresh, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { S.noteAppOpened(); refresh(); } });
  // Another tab saved: show its save here at once (every change also reads it again first).
  window.addEventListener('storage', (e) => { if (e.key === null || e.key === 'pengyu.v1') S.sync(); });
}
