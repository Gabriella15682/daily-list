/* =========================================================
   每日清单 · 交互逻辑
   ========================================================= */

/* ---------------- 工具 ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.prototype.slice.call(r.querySelectorAll(s));
const pad = n => String(n).padStart(2, '0');
const WD = ['日', '一', '二', '三', '四', '五', '六'];
const DAY_MS = 86400000;

const toKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromKey = k => { const p = k.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); };
const addDays = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; };
const diffDays = (a, b) => Math.round((fromKey(a) - fromKey(b)) / DAY_MS);
const TODAY = () => toKey(new Date());
const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

function startOfWeek(d) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  return addDays(x, -((x.getDay() + 6) % 7));
}
function fmtMD(k) { const d = fromKey(k); return `${d.getMonth() + 1}月${d.getDate()}日`; }
function fmtTitle(k) { const d = fromKey(k); return `${d.getMonth() + 1}月${d.getDate()}日 周${WD[d.getDay()]}`; }
function weekdayCN(i) { return '一二三四五六日'[(i + 6) % 7]; }

/* ---------------- 图标（线性，24 视窗） ---------------- */
const HABIT_ICONS = {
  sunrise: '<path d="M17 18a5 5 0 0 0-10 0"/><path d="M12 2v6"/><path d="M4.2 10.2l1.4 1.4"/><path d="M1 18h2"/><path d="M21 18h2"/><path d="M18.4 11.6l1.4-1.4"/><path d="M23 22H1"/><path d="M8 6l4-4 4 4"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
  activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
  droplet: '<path d="M12 2.7l5.7 5.6a8 8 0 1 1-11.4 0z"/>',
  type: '<polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/>',
  lotus: '<circle cx="12" cy="4" r="2"/><path d="M12 7v5"/><path d="M6 17c2-2 4-3 6-3s4 1 6 3"/><path d="M4 20c2.5-1 5.3-1.5 8-1.5s5.5.5 8 1.5"/>',
  ledger: '<rect x="3" y="4" width="18" height="16" rx="2"/><line x1="7" y1="9" x2="17" y2="9"/><line x1="7" y1="13" x2="12" y2="13"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  dumbbell: '<path d="M6.5 6.5v11"/><path d="M17.5 6.5v11"/><path d="M4 9v6"/><path d="M20 9v6"/><path d="M6.5 12h11"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  brush: '<path d="M14.5 4.5l5 5"/><path d="M20 3l1 1-9.5 12.5-5-5L20 3z"/><path d="M9.5 14.5L3 21"/>',
  leaf: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10z"/><path d="M2 21c0-3 1.9-5.4 5.1-6C9.5 14.5 12 13 13 12"/>',
  pill: '<path d="M10.5 20.5a5 5 0 0 1-7-7l7-7a5 5 0 0 1 7 7l-7 7z"/><line x1="8" y1="8" x2="16" y2="16"/>',
  code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
  walk: '<circle cx="13" cy="4" r="2"/><path d="M13 6l-2 5 3 3 .5 6"/><path d="M11 11l-4 1"/><path d="M14.5 14l3 2"/>',
  bike: '<circle cx="5.5" cy="17.5" r="3.5"/><circle cx="18.5" cy="17.5" r="3.5"/><path d="M5.5 17.5L9 6h4l5.5 11.5"/><path d="M9 6h3"/><path d="M10 12h6"/>',
  zzz: '<path d="M3 9h8l-8 8h8"/><path d="M14 3h7l-7 7h7"/>',
  coffee: '<path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/><line x1="6" y1="2" x2="6" y2="4"/><line x1="10" y1="2" x2="10" y2="4"/><line x1="14" y1="2" x2="14" y2="4"/>',
  smile: '<circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
  star: '<polygon points="12 2 15.1 8.6 22 9.5 17 14.4 18.2 21.5 12 18.2 5.8 21.5 7 14.4 2 9.5 8.9 8.6 12 2"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>',
  phoneoff: '<path d="M10.7 13.3a16 16 0 0 0 3.5 3.2l2.3-2.3a2 2 0 0 1 2-.5c1 .4 2.1.7 3.2.8a2 2 0 0 1 1.8 2v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.5-3.1"/><path d="M6.6 10a15.7 15.7 0 0 1-1.4-3.6A2 2 0 0 1 7 4.2h3a2 2 0 0 1 2 1.8c.1 1 .4 2.1.8 3.1"/><line x1="2" y1="2" x2="22" y2="22"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="M4.9 4.9l1.4 1.4"/><path d="M17.7 17.7l1.4 1.4"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="M4.9 19.1l1.4-1.4"/><path d="M17.7 6.3l1.4-1.4"/>',
  alarm: '<circle cx="12" cy="13" r="7"/><path d="M12 9v4l2.5 2"/><path d="M5 3L2 6"/><path d="M19 3l3 3"/>',
  award: '<circle cx="12" cy="8" r="5"/><path d="M8.2 12.3L7 22l5-3 5 3-1.2-9.7"/>',
  gift: '<rect x="3" y="8" width="18" height="13" rx="1"/><path d="M3 12h18"/><path d="M12 8v13"/><path d="M12 8S10.5 3 8 3a2.5 2.5 0 0 0 0 5h8a2.5 2.5 0 0 0 0-5c-2.5 0-4 5-4 5z"/>',
  apple: '<path d="M12 7c-2-2.5-6.5-2-7.5 2C3.6 13 7 19 9 19c1 0 1.5-.6 3-.6s2 .6 3 .6c2 0 5.4-6 4.5-10-1-4-5.5-4.5-7.5-2z"/><path d="M12 7c0-2 1-3.5 3-4.5"/>',
  briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M2 13h20"/>',
  bag: '<path d="M6 2l-2 5v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7l-2-5z"/><path d="M4 7h16"/><path d="M16 11a4 4 0 0 1-8 0"/>',
  home: '<path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>'
};
const ICON_KEYS = Object.keys(HABIT_ICONS);

const TONES = [
  { c: '#4772FA', b: 'rgba(71,114,250,.12)' },
  { c: '#34C759', b: 'rgba(52,199,89,.12)' },
  { c: '#FF9500', b: 'rgba(255,149,0,.12)' },
  { c: '#FF7A45', b: 'rgba(255,122,69,.12)' },
  { c: '#8A63D2', b: 'rgba(138,99,210,.12)' },
  { c: '#00A6A6', b: 'rgba(0,166,166,.12)' }
];

const svgIcon = (name, sw = 2) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${HABIT_ICONS[name] || HABIT_ICONS.book}</svg>`;

const SVG = {
  chevronDown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
  repeat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>'
};

/* ---------------- 状态 ---------------- */
const LS_KEY = 'daily_list_v1';
const MAX_HABITS = 10;

let state;
const ui = {
  tab: 'today',
  viewDate: TODAY(),
  showCompleted: false,
  openRow: null,
  openHabitRow: null,
  suppressClick: false,
  actionTodoId: null,
  editingTodoId: null,
  editingHabitId: null,
  habitIcon: ICON_KEYS[0],
  newHabitFreq: 'daily',
  newHabitWeekdays: [],
  todoRepeat: { type: 'none', weekdays: [], dayOfMonth: new Date().getDate() },
  todoPriority: 'medium',
  calYear: new Date().getFullYear(),
  calMonth: new Date().getMonth(),
  habitFilter: 'all',
  selectedDay: TODAY(),
  lastCheckinAt: 0,
  newTodoId: null,
  popTodoId: null,
  toastTimer: null,
  celebrateTimer: null
};
let lastScrollY = 0;

/* ---------------- 数据持久化 ---------------- */
function loadState() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s || !Array.isArray(s.todos) || !Array.isArray(s.habits)) return null;
    s.checkins = s.checkins || [];
    s.skips = s.skips || {};
    s.meta = s.meta || {};
    s.settings = Object.assign({ reminderEnabled: false, remindTime: '21:00', vibrate: true }, s.settings || {});
    return s;
  } catch (e) { return null; }
}

function saveState() { localStorage.setItem(LS_KEY, JSON.stringify(state)); }

function seedState() {
  const now = new Date();
  const today = toKey(now);
  const todos = [];
  const hist = 14;
  const seriesStart = toKey(addDays(now, -hist));

  for (let i = hist; i >= 1; i--) {
    const k = toKey(addDays(now, -i));
    todos.push({
      id: 'seed-report-' + k, title: '提交周报', note: '', date: k, time: '09:30',
      priority: 'medium', status: i % 4 === 0 ? 0 : 1,
      repeat: { type: 'daily', weekdays: [], dayOfMonth: 0 }, seriesId: 'seed-report', seriesStart,
      carried: false, createdAt: Date.now() - i * DAY_MS, completedAt: null
    });
    if (i % 2 === 0) {
      todos.push({
        id: uid(), title: i % 4 === 0 ? '整理待办' : '阅读 30 分钟', note: '', date: k, time: '',
        priority: 'low', status: 1, repeat: { type: 'none', weekdays: [], dayOfMonth: 0 },
        seriesId: null, seriesStart: null, carried: false,
        createdAt: Date.now() - i * DAY_MS + 3600000, completedAt: Date.now() - i * DAY_MS + 7200000
      });
    }
  }

  todos.push({ id: uid(), title: '买牛奶', note: '', date: today, time: '', priority: 'high', status: 0, repeat: { type: 'none' }, seriesId: null, seriesStart: null, carried: false, createdAt: Date.now() - 4000, completedAt: null });
  todos.push({ id: 'seed-report-today', title: '提交周报', note: '', date: today, time: '09:30', priority: 'medium', status: 0, repeat: { type: 'daily', weekdays: [], dayOfMonth: 0 }, seriesId: 'seed-report', seriesStart, carried: false, createdAt: Date.now() - 3000, completedAt: null });
  todos.push({ id: uid(), title: '预约体检', note: '记得带医保卡', date: today, time: '', priority: 'low', status: 0, repeat: { type: 'none' }, seriesId: null, seriesStart: null, carried: false, createdAt: Date.now() - 2000, completedAt: null });
  todos.push({ id: uid(), title: '回复邮件', note: '', date: today, time: '', priority: 'medium', status: 1, repeat: { type: 'none' }, seriesId: null, seriesStart: null, carried: false, createdAt: Date.now() - 1000, completedAt: Date.now() - 600 });
  todos.push({ id: uid(), title: '整理书桌', note: '', date: toKey(addDays(now, -1)), time: '', priority: 'medium', status: 0, repeat: { type: 'none' }, seriesId: null, seriesStart: null, carried: false, createdAt: Date.now() - DAY_MS, completedAt: null });

  const habits = [
    { id: 'h-read', name: '阅读 30 分钟', icon: 'book', freq: { type: 'daily', weekdays: [] }, startDate: toKey(addDays(now, -30)), tone: 0, createdAt: Date.now() - 30 * DAY_MS },
    { id: 'h-run', name: '运动 30 分钟', icon: 'activity', freq: { type: 'weekly', weekdays: [1, 3, 5] }, startDate: toKey(addDays(now, -30)), tone: 1, createdAt: Date.now() - 30 * DAY_MS },
    { id: 'h-wake', name: '早起', icon: 'sunrise', freq: { type: 'daily', weekdays: [] }, startDate: toKey(addDays(now, -6)), tone: 2, createdAt: Date.now() - 6 * DAY_MS }
  ];

  const checkins = [];
  const ck = (habitId, k, isMakeup) => checkins.push({ id: uid(), habitId, date: k, isMakeup: !!isMakeup, at: Date.now() - Math.abs(diffDays(today, k)) * DAY_MS });
  for (let i = 1; i <= 12; i++) ck('h-read', toKey(addDays(now, -i)), false);
  [15, 17, 20, 23, 25].forEach(i => ck('h-read', toKey(addDays(now, -i)), i > 20));
  for (let i = 1; i <= 14; i++) {
    const d = addDays(now, -i);
    if ([1, 3, 5].indexOf(d.getDay()) >= 0) ck('h-run', toKey(d), false);
  }
  for (let i = 2; i <= 5; i++) ck('h-wake', toKey(addDays(now, -i)), false);

  return {
    todos, habits, checkins, skips: {},
    settings: { reminderEnabled: false, remindTime: '21:00', vibrate: true },
    meta: { lastRollover: '', seeded: true }
  };
}

/* ---------------- 业务计算 ---------------- */
function hasCheckin(habitId, k) { return state.checkins.some(c => c.habitId === habitId && c.date === k); }
function checkinOf(habitId, k) { return state.checkins.find(c => c.habitId === habitId && c.date === k); }

function habitDueOn(h, k) {
  if (k < h.startDate) return false;
  if (!h.freq || h.freq.type === 'daily') return true;
  const wd = fromKey(k).getDay();
  return (h.freq.weekdays || []).indexOf(wd) >= 0;
}

function repeatLabel(r) {
  if (!r || !r.type || r.type === 'none') return '';
  if (r.type === 'daily') return '每天重复';
  if (r.type === 'weekday') return '工作日重复';
  if (r.type === 'weekly') {
    const ds = (r.weekdays || []).slice().sort((a, b) => a - b);
    if (!ds.length) return '每周重复';
    return '每周' + ds.map(d => '日一二三四五六'[d]).join('、');
  }
  if (r.type === 'monthly') return `每月 ${r.dayOfMonth || 1} 日`;
  return '';
}

function repeatMatches(r, d) {
  const wd = d.getDay();
  switch (r.type) {
    case 'daily': return true;
    case 'weekday': return wd >= 1 && wd <= 5;
    case 'weekly': return (r.weekdays || []).indexOf(wd) >= 0;
    case 'monthly': return d.getDate() === (r.dayOfMonth || 1);
    default: return false;
  }
}

function materialize(k) {
  const d = fromKey(k);
  const templates = {};
  state.todos.forEach(t => {
    if (!t.repeat || t.repeat.type === 'none' || !t.seriesId) return;
    if (state.skips[t.seriesId + '|' + k]) return;
    if (k < (t.seriesStart || t.date)) return;
    const cur = templates[t.seriesId];
    if (!cur || t.date < cur.date) templates[t.seriesId] = t;
  });
  Object.keys(templates).forEach(sid => {
    const tpl = templates[sid];
    if (!repeatMatches(tpl.repeat, d)) return;
    if (state.todos.some(x => x.seriesId === sid && x.date === k)) return;
    state.todos.push({
      id: uid(), title: tpl.title, note: tpl.note, date: k, time: tpl.time,
      priority: tpl.priority, status: 0, repeat: JSON.parse(JSON.stringify(tpl.repeat)),
      seriesId: sid, seriesStart: tpl.seriesStart || tpl.date, carried: false,
      createdAt: Date.now(), completedAt: null
    });
  });
}

function rollover() {
  const today = TODAY();
  if (state.meta.lastRollover === today) return 0;
  let count = 0;
  state.todos.forEach(t => {
    const isRepeat = t.repeat && t.repeat.type !== 'none';
    if (t.date < today && t.status !== 1 && !isRepeat) {
      t.date = today;
      t.carried = true;
      count++;
    }
  });
  state.meta.lastRollover = today;
  if (count) saveState();
  return count;
}

function habitStreak(h) {
  const today = TODAY();
  if (today < h.startDate) return 0;
  const set = new Set(state.checkins.filter(c => c.habitId === h.id).map(c => c.date));
  let count = 0;
  let d = fromKey(today);
  for (let i = 0; i < 1200; i++) {
    const k = toKey(d);
    if (k < h.startDate) break;
    if (habitDueOn(h, k)) {
      if (set.has(k)) count++;
      else if (k !== today) break;
    }
    d = addDays(d, -1);
  }
  return count;
}

function rangeStats(startKey, endKey) {
  const list = state.todos.filter(t => t.date >= startKey && t.date <= endKey);
  const done = list.filter(t => t.status === 1).length;
  return { total: list.length, done, rate: list.length ? Math.round(done / list.length * 100) : 0 };
}

function dayHeat(k, habitId) {
  if (k > TODAY()) return null;
  const habits = state.habits.filter(h => h.startDate <= k && (habitId === 'all' || h.id === habitId) && habitDueOn(h, k));
  if (!habits.length) return null;
  const done = habits.filter(h => hasCheckin(h.id, k)).length;
  if (done === 0) return 0;
  if (done === habits.length) return 2;
  return 1;
}

/* ---------------- 渲染：今日 ---------------- */
function updateFab() {
  const fab = $('#fab');
  const show = ui.tab === 'today' && ui.viewDate === TODAY();
  fab.hidden = !show;
  fab.classList.toggle('hide', !show || $('#pageToday').scrollTop > 24);
  lastScrollY = $('#pageToday').scrollTop;
}

function renderToday() {
  const k = ui.viewDate;
  const isToday = k === TODAY();
  const dayTodos = state.todos.filter(t => t.date === k);

  $('#dateTitle').textContent = fmtTitle(k);
  let sub = '今天';
  const dif = diffDays(k, TODAY());
  if (dif === -1) sub = '昨天 · 仅可补卡';
  else if (dif < -1) sub = `${-dif} 天前 · 仅可补卡`;
  else if (dif === 1) sub = '明天 · 仅预览';
  else if (dif > 1) sub = `${dif} 天后 · 仅预览`;
  $('#dateSub').textContent = sub;

  const canEdit = isToday;
  $('#addTodo').hidden = !canEdit;
  $('#addHabit').hidden = !canEdit;
  $('#backTodayRow').hidden = isToday;
  updateFab();
  $('#todoSectionTitle').textContent = isToday ? '今日待办' : (dif < 0 ? '当日待办' : '未来待办');

  /* 概览 */
  const pendingTodos = dayTodos.filter(t => t.status !== 1);
  const doneTodos = dayTodos.filter(t => t.status === 1);
  const dueHabits = state.habits.filter(h => habitDueOn(h, k));
  const doneHabits = dueHabits.filter(h => hasCheckin(h.id, k));

  $('#todoDone').textContent = doneTodos.length;
  $('#todoTotal').textContent = dayTodos.length;
  $('#todoPct').textContent = dayTodos.length ? Math.round(doneTodos.length / dayTodos.length * 100) + '%' : '0%';
  $('#todoBar').style.width = dayTodos.length ? Math.round(doneTodos.length / dayTodos.length * 100) + '%' : '0%';

  $('#habitDone').textContent = doneHabits.length;
  $('#habitTotal').textContent = dueHabits.length;
  $('#habitPct').textContent = dueHabits.length ? Math.round(doneHabits.length / dueHabits.length * 100) + '%' : '0%';
  $('#habitBar').style.width = dueHabits.length ? Math.round(doneHabits.length / dueHabits.length * 100) + '%' : '0%';

  const unfinished = pendingTodos.length + (dueHabits.length - doneHabits.length);
  const tip = $('#overviewTip');
  tip.classList.remove('done');
  if (!dayTodos.length && !dueHabits.length) {
    tip.textContent = isToday ? '今天还没有安排，点 + 添加吧' : '这天没有任何安排';
  } else if (unfinished === 0) {
    tip.textContent = isToday ? '今日全部完成，厉害！' : '这天全部完成';
    tip.classList.add('done');
  } else {
    tip.textContent = `还有 ${unfinished} 项待完成`;
  }

  /* 提醒条 */
  $('#remindBanner').hidden = !isToday || state.settings.reminderEnabled;

  /* 待办列表 */
  const pending = pendingTodos.slice().sort((a, b) => {
    const ta = a.time || '99:99';
    const tb = b.time || '99:99';
    if (ta !== tb) return ta < tb ? -1 : 1;
    return (a.createdAt || 0) - (b.createdAt || 0);
  });
  const completed = doneTodos.slice().sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0));

  let html = pending.map(todoRowHTML).join('');
  if (completed.length) {
    html += `<button class="done-head ${ui.showCompleted ? 'open' : ''}" data-done-toggle="1">
      <span>已完成 ${completed.length} 项</span>${SVG.chevronDown}
    </button>`;
    if (ui.showCompleted) html += completed.map(todoRowHTML).join('');
  }
  $('#todoCard').innerHTML = html;
  const noTodos = dayTodos.length === 0;
  $('#todoCard').hidden = noTodos;
  $('#todoEmpty').hidden = !noTodos;
  if (noTodos) {
    $('#todoEmpty .empty-title').textContent = isToday ? '今天还没有安排' : '这天没有待办';
    $('#todoEmpty .empty-sub').textContent = isToday ? '点右下角 + 添加第一件事' : '切换日期查看其他安排';
  }

  /* 习惯列表 */
  const shownHabits = state.habits.filter(h => h.startDate <= k);
  $('#habitCard').innerHTML = shownHabits.map(h => habitRowHTML(h, k)).join('');
  $('#habitCard').hidden = shownHabits.length === 0;
  $('#habitEmpty').hidden = shownHabits.length !== 0;
  if (!state.habits.length) {
    $('#habitEmpty .empty-title').textContent = '还没有习惯';
    $('#habitEmpty .empty-sub').textContent = '添加一个想坚持的小事';
  } else if (!shownHabits.length) {
    $('#habitEmpty .empty-title').textContent = '这天还没有习惯';
    $('#habitEmpty .empty-sub').textContent = '习惯尚未开始';
  }

  ui.openRow = null;
  ui.openHabitRow = null;
  $('#todayFoot').textContent = `共 ${dayTodos.length} 项待办 · 数据已保存在本机`;
}

function todoRowHTML(t) {
  const p = t.priority || 'medium';
  const priLabel = { high: '高', medium: '中', low: '低' }[p] || '';
  const done = t.status === 1;
  const rl = repeatLabel(t.repeat);
  const meta = [];
  if (t.carried) meta.push('<span class="tag-carry">顺延</span>');
  if (rl) meta.push(`<span class="meta-item">${SVG.repeat}${esc(rl)}</span>`);
  return `<div class="todo-row pri-${p} ${done ? 'done' : ''} ${t.id === ui.newTodoId ? 'new' : ''}" data-id="${t.id}">
    <div class="row-actions">
      <button class="act-postpone" data-act="postpone">顺延</button>
      <button class="act-delete" data-act="delete">删除</button>
    </div>
    <div class="todo-inner">
      <span class="cb ${done ? 'on' : ''} ${t.id === ui.popTodoId ? 'pop' : ''}" role="checkbox" aria-checked="${done}" data-toggle="1">${SVG.check}</span>
      <div class="todo-main">
        <div class="todo-title">${esc(t.title)}</div>
        ${(meta.length || t.note) ? `<div class="todo-meta">${meta.join('')}</div>` : ''}
        ${t.note ? `<div class="todo-note">${esc(t.note)}</div>` : ''}
      </div>
      <div class="todo-right">
        ${t.time ? `<span class="todo-time">${esc(t.time)}</span>` : ''}
        <span class="todo-pri ${p}"><i class="dot"></i>${priLabel}</span>
      </div>
    </div>
  </div>`;
}

function habitRowHTML(h, k) {
  const checked = hasCheckin(h.id, k);
  const due = habitDueOn(h, k);
  const isPast = k < TODAY();
  const isFuture = k > TODAY();
  const makeupAllowed = isPast && diffDays(TODAY(), k) <= 7;
  const streak = habitStreak(h);
  const tone = TONES[h.tone == null ? 0 : h.tone % TONES.length];

  let btn;
  if (!due) btn = `<span class="checkin-btn disabled">${k === TODAY() ? '今日无需打卡' : '当天无需打卡'}</span>`;
  else if (isFuture) btn = '<span class="checkin-btn disabled">未来日期</span>';
  else if (checked) btn = `<button class="checkin-btn on" data-checkin="${h.id}">✓ 已打卡</button>`;
  else if (isPast && !makeupAllowed) btn = '<span class="checkin-btn disabled">不支持补卡</span>';
  else if (isPast) btn = `<button class="checkin-btn makeup" data-checkin="${h.id}">补卡</button>`;
  else btn = `<button class="checkin-btn" data-checkin="${h.id}">打卡</button>`;

  const freqLabel = h.freq && h.freq.type === 'weekly'
    ? '每周' + (h.freq.weekdays || []).slice().sort((a, b) => a - b).map(d => '日一二三四五六'[d]).join('、')
    : '每天';

  const streakHTML = streak >= 3
    ? `<span class="streak warm">${streak >= 7 ? '<span class="fire">🔥</span>' : ''}${streak} 天</span>`
    : `<span class="streak">${streak} 天</span>`;

  return `<div class="habit-swipe">
    <div class="habit-actions"><button class="habit-delete" data-delete-habit="${h.id}">删除</button></div>
    <div class="habit-row" data-habit="${h.id}">
    <span class="habit-ico" style="color:${tone.c};background:${tone.b}">${svgIcon(h.icon, 1.8)}</span>
    <div class="habit-main">
      <div class="habit-name">${esc(h.name)}</div>
      <div class="habit-sub">${freqLabel}${checked && isPast ? ' · 已补卡' : ''}</div>
    </div>
    ${streakHTML}
    ${btn}
    </div>
  </div>`;
}

/* ---------------- 渲染：统计 ---------------- */
function ringHTML(rate) {
  const r = 24, c = 2 * Math.PI * r;
  const off = c * (1 - clamp(rate, 0, 100) / 100);
  return `<svg viewBox="0 0 60 60">
    <circle class="ring-track" cx="30" cy="30" r="${r}" fill="none" stroke-width="6"/>
    <circle class="ring-bar" cx="30" cy="30" r="${r}" fill="none" stroke-width="6" stroke-linecap="round"
      stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}"/>
  </svg><span class="ring-text">${rate}%</span>`;
}

function setDelta(el, cur, prev, label) {
  const d = cur - prev;
  el.classList.remove('up', 'down');
  if (d > 0) { el.classList.add('up'); el.textContent = `↑ ${d}% ${label}`; }
  else if (d < 0) { el.classList.add('down'); el.textContent = `↓ ${Math.abs(d)}% ${label}`; }
  else { el.textContent = `持平 · ${label}`; }
}

function renderStats() {
  const now = new Date();
  const todayK = TODAY();

  const ws = startOfWeek(now);
  const curW = rangeStats(toKey(ws), todayK);
  const prevW = rangeStats(toKey(addDays(ws, -7)), toKey(addDays(ws, -1)));

  const ms = new Date(now.getFullYear(), now.getMonth(), 1);
  const curM = rangeStats(toKey(ms), todayK);
  const prevMs = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevLastDay = new Date(now.getFullYear(), now.getMonth(), 0).getDate();
  const prevSameDay = Math.min(now.getDate(), prevLastDay);
  const prevMEnd = new Date(now.getFullYear(), now.getMonth() - 1, prevSameDay);
  const prevM = rangeStats(toKey(prevMs), toKey(prevMEnd));

  $('#weekRing').innerHTML = ringHTML(curW.rate);
  $('#monthRing').innerHTML = ringHTML(curM.rate);
  setDelta($('#weekDelta'), curW.rate, prevW.rate, '较上周');
  setDelta($('#monthDelta'), curM.rate, prevM.rate, '较上月');
  $('#weekSub').textContent = `${curW.done}/${curW.total} 项 · 截至今日`;
  $('#monthSub').textContent = `${curM.done}/${curM.total} 项 · 截至今日`;

  renderFilterChips();
  renderCalendar();
  renderStreaks();
}

function renderFilterChips() {
  const chips = [`<button class="chip ${ui.habitFilter === 'all' ? 'sel' : ''}" data-filter="all">全部</button>`]
    .concat(state.habits.map(h => `<button class="chip ${ui.habitFilter === h.id ? 'sel' : ''}" data-filter="${h.id}">${esc(h.name)}</button>`));
  $('#habitFilter').innerHTML = chips.join('');
}

function renderCalendar() {
  const y = ui.calYear, m = ui.calMonth;
  $('#monthLabel').textContent = `${y}年${m + 1}月`;
  const now = new Date();
  $('#nextMonth').disabled = (y > now.getFullYear()) || (y === now.getFullYear() && m >= now.getMonth());

  const first = new Date(y, m, 1);
  const lead = (first.getDay() + 6) % 7;
  const days = new Date(y, m + 1, 0).getDate();
  const todayK = TODAY();
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push('<div class="cal-cell blank"></div>');
  for (let d = 1; d <= days; d++) {
    const k = `${y}-${pad(m + 1)}-${pad(d)}`;
    const heat = dayHeat(k, ui.habitFilter);
    const isFuture = k > todayK;
    const sel = k === ui.selectedDay;
    cells.push(`<button class="cal-cell ${sel ? 'sel' : ''} ${k === todayK ? 'today' : ''} ${isFuture ? 'future' : ''}" data-day="${k}"><span class="cal-num">${d}</span><span class="dot ${heat == null ? 'no-heat' : 'heat-' + heat}"></span></button>`);
  }
  $('#calGrid').innerHTML = cells.join('');
  renderDayDetail();
}

function renderDayDetail() {
  const k = ui.selectedDay;
  const el = $('#dayDetail');
  if (!k) { el.innerHTML = ''; return; }
  const habits = state.habits.filter(h => h.startDate <= k && (ui.habitFilter === 'all' || h.id === ui.habitFilter) && habitDueOn(h, k));
  const head = `<div class="day-detail-head"><span>${fmtMD(k)} 周${WD[fromKey(k).getDay()]}</span><span>${habits.length} 个习惯</span></div>`;
  if (!habits.length) {
    el.innerHTML = head + `<div class="empty" style="padding:20px 16px"><div class="empty-title">当天没有习惯安排</div></div>`;
    return;
  }
  const rows = habits.map(h => {
    const c = checkinOf(h.id, k);
    let status = '<span class="detail-status">未打卡</span>';
    if (c) status = `<span class="detail-status ok">${c.isMakeup ? '补卡' : '已打卡'}</span>`;
    else if (k === TODAY()) status = '<span class="detail-status miss">待打卡</span>';
    else if (k < TODAY() && diffDays(TODAY(), k) <= 7) status = '<span class="detail-status miss">可补卡</span>';
    const tone = TONES[h.tone == null ? 0 : h.tone % TONES.length];
    return `<div class="detail-row">
      <span class="habit-ico" style="color:${tone.c};background:${tone.b}">${svgIcon(h.icon, 1.8)}</span>
      <span class="detail-name">${esc(h.name)}</span>
      ${status}
    </div>`;
  });
  el.innerHTML = head + `<div class="card">${rows.join('')}</div>`;
}

function renderStreaks() {
  const list = state.habits.map(h => ({ h, s: habitStreak(h) })).sort((a, b) => b.s - a.s);
  $('#streakEmpty').hidden = list.length !== 0;
  $('#streakList').hidden = list.length === 0;
  if (!list.length) { $('#streakList').innerHTML = ''; return; }
  const max = Math.max(30, ...list.map(x => x.s));
  $('#streakList').innerHTML = list.map(({ h, s }) => {
    const w = clamp(s / max * 100, s > 0 ? 4 : 0, 100);
    return `<div class="streak-item">
      <div class="streak-top"><span class="name">${esc(h.name)}</span><span class="val ${s === 0 ? 'zero' : ''}">${s > 30 ? '30+ 天' : s + ' 天'}</span></div>
      <div class="streak-track"><i style="width:${w}%;background:${TONES[(h.tone || 0) % TONES.length].c}"></i></div>
    </div>`;
  }).join('');
}

/* ---------------- 渲染：我的 ---------------- */
function renderMe() {
  $('#remindSwitch').classList.toggle('on', !!state.settings.reminderEnabled);
  $('#remindValue').textContent = state.settings.reminderEnabled ? '已开启' : '已关闭';
  $('#remindTimeValue').textContent = state.settings.remindTime;
  $('#habitCountValue').textContent = `${state.habits.length} / ${MAX_HABITS}`;
}

/* ---------------- 总渲染 ---------------- */
function render() {
  renderToday();
  renderStats();
  renderMe();
}

/* ---------------- Toast / 弹窗 ---------------- */
function showToast(msg, actionLabel, actionFn) {
  const t = $('#toast');
  $('#toastText').textContent = msg;
  const btn = $('#toastAction');
  if (actionLabel && actionFn) {
    btn.hidden = false;
    btn.textContent = actionLabel;
    btn.onclick = () => { hideToast(); actionFn(); };
  } else {
    btn.hidden = true;
    btn.onclick = null;
  }
  t.classList.add('show');
  clearTimeout(ui.toastTimer);
  ui.toastTimer = setTimeout(hideToast, actionLabel ? 3000 : 1600);
}
function hideToast() { $('#toast').classList.remove('show'); }

function showCelebrate(text) {
  const el = $('#celebrate');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(ui.celebrateTimer);
  ui.celebrateTimer = setTimeout(() => el.classList.remove('show'), 900);
}

function openDialog(opts) {
  return new Promise(resolve => {
    const mask = $('#dialogMask');
    $('#dialogTitle').textContent = opts.title || '';
    if (opts.html) $('#dialogMsg').innerHTML = opts.html;
    else $('#dialogMsg').textContent = opts.message || '';
    $('#dialogMsg').classList.toggle('left', !!opts.left);
    const btns = $('#dialogBtns');
    btns.innerHTML = '';
    btns.classList.toggle('stack', (opts.buttons || []).length > 2);
    (opts.buttons || [{ label: '知道了', value: true, primary: true }]).forEach(b => {
      const btn = document.createElement('button');
      btn.textContent = b.label;
      if (b.danger) btn.className = 'danger';
      else if (b.primary) btn.className = 'primary';
      btn.onclick = () => {
        let val = b.value;
        if (typeof val === 'function') val = val();
        closeDialog();
        resolve(val);
      };
      btns.appendChild(btn);
    });
    mask.classList.add('show');
  });
}
function closeDialog() { $('#dialogMask').classList.remove('show'); }

function openSheet(id) {
  closeSheets();
  $('#mask').classList.add('show');
  const s = $('#' + id);
  s.classList.add('open');
  s.setAttribute('aria-hidden', 'false');
}
function closeSheets() {
  ['todoSheet', 'habitSheet', 'actionSheet', 'timeSheet'].forEach(id => {
    const s = $('#' + id);
    s.classList.remove('open');
    s.setAttribute('aria-hidden', 'true');
  });
  $('#mask').classList.remove('show');
}

/* ---------------- 待办表单 ---------------- */
function renderRepeatChips() {
  const opts = [['none', '不重复'], ['daily', '每天'], ['weekday', '工作日'], ['weekly', '每周'], ['monthly', '每月']];
  $('#repeatTypeChips').innerHTML = opts.map(([v, label]) =>
    `<button class="chip ${ui.todoRepeat.type === v ? 'sel' : ''}" data-repeat="${v}">${label}</button>`).join('');
  $('#repeatWeeklyRow').hidden = ui.todoRepeat.type !== 'weekly';
  $('#repeatMonthlyRow').hidden = ui.todoRepeat.type !== 'monthly';
  $('#repeatWeekdays').innerHTML = [1, 2, 3, 4, 5, 6, 0].map(d =>
    `<button class="${(ui.todoRepeat.weekdays || []).indexOf(d) >= 0 ? 'sel' : ''}" data-wd="${d}">${'日一二三四五六'[d]}</button>`).join('');
}

function renderPriority() {
  $$('#priorityOpts .pri-opt').forEach(b => b.classList.toggle('sel', b.dataset.pri === ui.todoPriority));
}

function openTodoSheet(todo) {
  ui.editingTodoId = todo ? todo.id : null;
  $('#todoSheetTitle').textContent = todo ? '编辑待办' : '新建待办';
  $('#todoTitleInput').value = todo ? todo.title : '';
  $('#todoDateInput').value = todo ? todo.date : TODAY();
  $('#todoDateInput').min = TODAY();
  $('#todoDateInput').max = toKey(addDays(new Date(), 365));
  $('#todoTimeInput').value = (todo && todo.time) || '';
  $('#todoNoteInput').value = (todo && todo.note) || '';
  $('#noteCount').textContent = ((todo && todo.note) || '').length;
  ui.todoPriority = (todo && todo.priority) || 'medium';
  const r = (todo && todo.repeat && todo.repeat.type !== 'none') ? todo.repeat : null;
  ui.todoRepeat = {
    type: r ? r.type : 'none',
    weekdays: r && r.weekdays ? r.weekdays.slice() : [],
    dayOfMonth: (r && r.dayOfMonth) || new Date().getDate()
  };
  $('#repeatDayOfMonth').innerHTML = Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join('');
  $('#repeatDayOfMonth').value = ui.todoRepeat.dayOfMonth;
  $('#todoTimeClear').hidden = !$('#todoTimeInput').value;
  renderRepeatChips();
  renderPriority();
  updateTodoSaveState();
  openSheet('todoSheet');
  setTimeout(() => { try { $('#todoTitleInput').focus(); } catch (e) {} }, 340);
}

function updateTodoSaveState() {
  $('#todoSave').disabled = !$('#todoTitleInput').value.trim();
}

function saveTodo() {
  const title = $('#todoTitleInput').value.trim();
  if (!title) { showToast('请输入事项标题'); return; }
  if (ui.todoRepeat.type === 'weekly' && !ui.todoRepeat.weekdays.length) {
    showToast('请至少选择一天'); return;
  }
  const date = $('#todoDateInput').value || TODAY();
  const time = $('#todoTimeInput').value || '';
  const note = $('#todoNoteInput').value.trim();
  const repeat = {
    type: ui.todoRepeat.type,
    weekdays: ui.todoRepeat.weekdays.slice(),
    dayOfMonth: ui.todoRepeat.type === 'monthly' ? Number($('#repeatDayOfMonth').value) : 0
  };

  if (ui.editingTodoId) {
    const t = state.todos.find(x => x.id === ui.editingTodoId);
    if (t) {
      t.title = title; t.date = date; t.time = time; t.note = note;
      t.priority = ui.todoPriority; t.repeat = repeat;
      if (repeat.type !== 'none') {
        if (!t.seriesId) { t.seriesId = uid(); t.seriesStart = date; }
      } else {
        t.seriesId = null; t.seriesStart = null;
      }
    }
    saveState();
    closeSheets();
    render();
    showToast('已保存');
  } else {
    const isRepeat = repeat.type !== 'none';
    const newId = uid();
    state.todos.push({
      id: newId, title, note, date, time, priority: ui.todoPriority, status: 0,
      repeat, seriesId: isRepeat ? uid() : null, seriesStart: isRepeat ? date : null,
      carried: false, createdAt: Date.now(), completedAt: null
    });
    saveState();
    closeSheets();
    if (date !== ui.viewDate) { ui.viewDate = date; }
    ui.newTodoId = newId;
    render();
    showToast('已添加');
    pulseSync();
    setTimeout(() => { ui.newTodoId = null; }, 400);
  }
}

/* ---------------- 习惯表单 ---------------- */
function renderIconGrid() {
  $('#iconGrid').innerHTML = ICON_KEYS.map(k =>
    `<button class="icon-item ${ui.habitIcon === k ? 'sel' : ''}" data-icon="${k}" aria-label="${k}">${svgIcon(k, 1.8)}</button>`).join('');
}

function renderHabitForm() {
  $$('#freqChips .chip').forEach(b => b.classList.toggle('sel', b.dataset.freq === ui.newHabitFreq));
  $('#freqWeeklyRow').hidden = ui.newHabitFreq !== 'weekly';
  $('#habitWeekdays').innerHTML = [1, 2, 3, 4, 5, 6, 0].map(d =>
    `<button class="${ui.newHabitWeekdays.indexOf(d) >= 0 ? 'sel' : ''}" data-hwd="${d}">${'日一二三四五六'[d]}</button>`).join('');
  renderIconGrid();
  updateHabitSaveState();
}

function updateHabitSaveState() {
  $('#habitSave').disabled = !$('#habitNameInput').value.trim();
}

function openHabitSheet(habit) {
  const editing = !!habit;
  if (!editing && state.habits.length >= MAX_HABITS) {
    showToast(`最多添加 ${MAX_HABITS} 个习惯`);
    return;
  }
  ui.editingHabitId = editing ? habit.id : null;
  $('#habitSheetTitle').textContent = editing ? '编辑习惯' : '新建习惯';
  $('#habitNameInput').value = editing ? habit.name : '';
  ui.habitIcon = editing ? habit.icon : ICON_KEYS[0];
  ui.newHabitFreq = editing ? habit.freq.type : 'daily';
  ui.newHabitWeekdays = editing ? (habit.freq.weekdays || []).slice() : [];
  $('#habitStartInput').value = editing ? habit.startDate : TODAY();
  $('#habitStartInput').min = editing ? habit.startDate : TODAY();
  renderHabitForm();
  openSheet('habitSheet');
  setTimeout(() => { try { $('#habitNameInput').focus(); } catch (e) {} }, 340);
}

function saveHabit() {
  const name = $('#habitNameInput').value.trim();
  if (!name) { showToast('请输入习惯名称'); return; }
  if (ui.newHabitFreq === 'weekly' && !ui.newHabitWeekdays.length) {
    showToast('请至少选择一天'); return;
  }
  const start = $('#habitStartInput').value || TODAY();
  const editing = state.habits.find(h => h.id === ui.editingHabitId);
  if (editing) {
    editing.name = name;
    editing.icon = ui.habitIcon;
    editing.freq = { type: ui.newHabitFreq, weekdays: ui.newHabitWeekdays.slice() };
    editing.startDate = start;
  } else {
    if (state.habits.length >= MAX_HABITS) { showToast(`最多添加 ${MAX_HABITS} 个习惯`); return; }
    state.habits.push({
      id: uid(), name, icon: ui.habitIcon,
      freq: { type: ui.newHabitFreq, weekdays: ui.newHabitWeekdays.slice() },
      startDate: start, tone: state.habits.length % TONES.length, createdAt: Date.now()
    });
  }
  saveState();
  closeSheets();
  ui.viewDate = TODAY();
  render();
  showToast(editing ? '已保存习惯' : '已添加习惯');
  pulseSync();
}

async function deleteHabit(id) {
  const h = state.habits.find(x => x.id === id);
  if (!h) return;
  if (ui.viewDate !== TODAY()) { showToast('请回到今天后管理习惯'); return; }
  const ok = await openDialog({
    title: '删除习惯',
    message: `删除“${h.name}”后将同时删除其打卡记录，且不可恢复。`,
    buttons: [{ label: '取消', value: false }, { label: '删除', value: true, danger: true }]
  });
  if (!ok) return;
  state.habits = state.habits.filter(x => x.id !== id);
  state.checkins = state.checkins.filter(c => c.habitId !== id);
  if (ui.habitFilter === id) ui.habitFilter = 'all';
  saveState();
  render();
  showToast('已删除习惯');
}

function closeHabitRow(row) {
  if (!row) return;
  row.style.transform = '';
  if (ui.openHabitRow === row) ui.openHabitRow = null;
}

function openHabitRowEl(row) {
  if (ui.openHabitRow && ui.openHabitRow !== row) closeHabitRow(ui.openHabitRow);
  row.style.transform = 'translateX(-60px)';
  ui.openHabitRow = row;
}

/* ---------------- 打卡 ---------------- */
function latestCheckinDate(h) {
  const list = state.checkins.filter(c => c.habitId === h.id).map(c => c.date).sort();
  return list.length ? list[list.length - 1] : null;
}

async function onCheckin(habitId, k) {
  const now = Date.now();
  if (now - ui.lastCheckinAt < 300) return;
  ui.lastCheckinAt = now;

  const h = state.habits.find(x => x.id === habitId);
  if (!h) return;
  if (k > TODAY()) { showToast('未来日期不可打卡'); return; }
  if (k < h.startDate) { showToast('习惯尚未开始'); return; }
  if (!habitDueOn(h, k)) { showToast('当日无需打卡'); return; }
  if (k < TODAY() && diffDays(TODAY(), k) > 7) { showToast('仅支持近 7 天内补卡'); return; }

  const exist = checkinOf(h.id, k);
  if (exist) {
    const isLatest = latestCheckinDate(h) === k;
    const msg = isLatest
      ? '撤销后连续天数可能中断，确认撤销？'
      : `确认撤销${fmtMD(k)}的${exist.isMakeup ? '补卡' : '打卡'}？`;
    const ok = await openDialog({
      title: '撤销打卡',
      message: msg,
      buttons: [{ label: '取消', value: false }, { label: '确认撤销', value: true, danger: true }]
    });
    if (!ok) return;
    state.checkins = state.checkins.filter(c => !(c.habitId === h.id && c.date === k));
    saveState();
    render();
    showToast('已撤销打卡');
    pulseSync();
    return;
  }

  const isMakeup = k !== TODAY();
  state.checkins.push({ id: uid(), habitId: h.id, date: k, isMakeup, at: Date.now() });
  if (state.settings.vibrate !== false && navigator.vibrate) { try { navigator.vibrate(12); } catch (e) {} }
  saveState();
  render();
  pulseSync();
  const streak = habitStreak(h);
  if (!isMakeup) {
    showCelebrate(`✓ ${h.name} 已打卡`);
  } else {
    showToast(`补卡成功 · 连续 ${streak} 天`);
  }
}

/* ---------------- 待办操作 ---------------- */
function toggleTodo(id) {
  if (ui.viewDate !== TODAY()) { showToast('历史日期仅可查看'); return; }
  const t = state.todos.find(x => x.id === id);
  if (!t) return;
  t.status = t.status === 1 ? 0 : 1;
  t.completedAt = t.status === 1 ? Date.now() : null;
  if (t.status === 1 && state.settings.vibrate !== false && navigator.vibrate) { try { navigator.vibrate(12); } catch (e) {} }
  if (t.status === 1) {
    ui.popTodoId = t.id;
    setTimeout(() => { ui.popTodoId = null; }, 400);
  }
  saveState();
  render();
  if (t.status === 1) pulseSync();
}

function closeRow(row) {
  if (!row) return;
  const inner = row.querySelector('.todo-inner');
  if (inner) inner.style.transform = '';
  if (ui.openRow === row) ui.openRow = null;
}

function openRowEl(row) {
  if (ui.openRow && ui.openRow !== row) closeRow(ui.openRow);
  row.querySelector('.todo-inner').style.transform = 'translateX(-120px)';
  ui.openRow = row;
}

function openActionSheet(id) {
  const t = state.todos.find(x => x.id === id);
  if (!t) return;
  if (ui.viewDate !== TODAY()) { showToast('历史日期仅可查看'); return; }
  ui.actionTodoId = id;
  $('#actionTitle').textContent = t.title.length > 12 ? t.title.slice(0, 12) + '…' : t.title;
  openSheet('actionSheet');
}

async function deleteTodo(id) {
  const t = state.todos.find(x => x.id === id);
  if (!t) return;
  const isSeries = t.repeat && t.repeat.type !== 'none' && t.seriesId;
  if (isSeries) {
    const res = await openDialog({
      title: '删除重复事项',
      message: '这是一条重复事项，请选择删除范围。',
      buttons: [
        { label: '仅删除本次', value: 'one' },
        { label: '删除全部', value: 'all', danger: true },
        { label: '取消', value: null }
      ]
    });
    if (!res) return;
    if (res === 'one') {
      state.skips[t.seriesId + '|' + t.date] = true;
      state.todos = state.todos.filter(x => x.id !== t.id);
    } else {
      state.todos = state.todos.filter(x => x.seriesId !== t.seriesId);
    }
  } else {
    const ok = await openDialog({
      title: '删除事项',
      message: '删除后不可恢复，是否删除？',
      buttons: [{ label: '取消', value: false }, { label: '删除', value: true, danger: true }]
    });
    if (!ok) return;
    state.todos = state.todos.filter(x => x.id !== id);
  }
  saveState();
  render();
  showToast('已删除');
}

function postponeTodo(id) {
  const t = state.todos.find(x => x.id === id);
  if (!t) return;
  if (t.repeat && t.repeat.type !== 'none') { showToast('重复事项会自动生成，无需顺延'); return; }
  const oldDate = t.date;
  const target = toKey(addDays(fromKey(t.date), 1)) < TODAY() ? TODAY() : toKey(addDays(fromKey(t.date), 1));
  t.date = target;
  t.carried = target === TODAY() && oldDate < TODAY();
  saveState();
  render();
  showToast(target === toKey(addDays(new Date(), 1)) ? '已顺延到明天' : `已顺延到${fmtMD(target)}`, '撤销', () => {
    const tt = state.todos.find(x => x.id === id);
    if (tt) { tt.date = oldDate; saveState(); render(); }
  });
}

/* ---------------- 事件绑定 ---------------- */
function bindEvents() {
  /* TabBar */
  $$('.tab').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));
  function switchTab(tab) {
    ui.tab = tab;
    $$('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    $('#pageToday').hidden = tab !== 'today';
    $('#pageStats').hidden = tab !== 'stats';
    $('#pageMe').hidden = tab !== 'me';
    updateFab();
    if (tab === 'today') { renderToday(); }
    if (tab === 'stats') { renderStats(); }
    if (tab === 'me') { renderMe(); }
  }

  /* 日期切换 */
  function shiftDay(n) {
    const min = toKey(addDays(new Date(), -60));
    const max = toKey(addDays(new Date(), 7));
    const next = toKey(addDays(fromKey(ui.viewDate), n));
    if (next < min || next > max) return;
    ui.viewDate = next;
    ui.showCompleted = false;
    materialize(next);
    saveState();
    renderToday();
  }
  $('#prevDay').addEventListener('click', () => shiftDay(-1));
  $('#nextDay').addEventListener('click', () => shiftDay(1));
  $('#backToday').addEventListener('click', () => {
    ui.viewDate = TODAY();
    ui.showCompleted = false;
    materialize(TODAY());
    saveState();
    renderToday();
  });

  /* 日期区横滑 */
  let dh = null;
  const header = $('#dateHeader');
  header.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    dh = { x: e.clientX, y: e.clientY };
  });
  header.addEventListener('pointerup', e => {
    if (!dh) return;
    const dx = e.clientX - dh.x, dy = e.clientY - dh.y;
    dh = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) shiftDay(dx > 0 ? -1 : 1);
  });

  $('#pageToday').addEventListener('scroll', () => {
    const y = $('#pageToday').scrollTop;
    $('#dateHeader').classList.toggle('scrolled', y > 4);
    const show = ui.viewDate === TODAY();
    let hide = !show;
    if (show) {
      if (y <= 24) hide = false;
      else hide = y > lastScrollY + 2;
    }
    $('#fab').classList.toggle('hide', hide);
    lastScrollY = y;
  });

  /* 概览提示条 */
  $('#remindBannerBtn').addEventListener('click', () => {
    switchTab('me');
    showToast('在「我的」中开启提醒');
  });

  /* 新建 */
  $('#addTodo').addEventListener('click', () => openTodoSheet(null));
  $('#fab').addEventListener('click', () => openTodoSheet(null));
  $('#addHabit').addEventListener('click', () => openHabitSheet());

  /* 待办列表：点击 / 勾选 / 折叠 / 左滑按钮 */
  const todoCard = $('#todoCard');
  todoCard.addEventListener('click', e => {
    if (ui.suppressClick) { ui.suppressClick = false; return; }
    const act = e.target.closest('[data-act]');
    if (act) {
      const row = act.closest('.todo-row');
      closeRow(row);
      if (act.dataset.act === 'postpone') postponeTodo(row.dataset.id);
      else if (act.dataset.act === 'delete') deleteTodo(row.dataset.id);
      return;
    }
    const doneHead = e.target.closest('[data-done-toggle]');
    if (doneHead) { ui.showCompleted = !ui.showCompleted; renderToday(); return; }
    const row = e.target.closest('.todo-row');
    if (!row) return;
    if (ui.openRow === row) { closeRow(row); return; }
    if (e.target.closest('.cb')) { toggleTodo(row.dataset.id); return; }
    const t = state.todos.find(x => x.id === row.dataset.id);
    if (!t) return;
    if (ui.viewDate !== TODAY()) { showToast('历史日期仅可查看'); return; }
    openTodoSheet(t);
  });

  /* 左滑 + 长按 */
  let sw = null;
  todoCard.addEventListener('pointerdown', e => {
    if (e.button != null && e.button !== 0) return;
    if (e.target.closest('.row-actions')) return;
    const row = e.target.closest('.todo-row');
    if (!row) return;
    if (ui.openRow && ui.openRow !== row) closeRow(ui.openRow);
    const inner = row.querySelector('.todo-inner');
    const base = row === ui.openRow ? -120 : 0;
    sw = { row, inner, base, startX: e.clientX, startY: e.clientY, dx: 0, horiz: false, long: false, timer: null };
    inner.style.transition = 'none';
    sw.timer = setTimeout(() => {
      if (!sw || sw.horiz || Math.abs(sw.dx) > 6) return;
      sw.long = true;
      openActionSheet(row.dataset.id);
    }, 550);
  });
  document.addEventListener('pointermove', e => {
    if (!sw) return;
    const dx = e.clientX - sw.startX;
    const dy = e.clientY - sw.startY;
    sw.dx = dx;
    if (!sw.horiz && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      sw.horiz = true;
      clearTimeout(sw.timer);
    }
    if (sw.horiz) {
      const x = clamp(sw.base + dx, -140, 0);
      sw.inner.style.transform = `translateX(${x}px)`;
      if (e.cancelable) e.preventDefault();
    }
  }, { passive: false });
  document.addEventListener('pointerup', () => {
    if (!sw) return;
    const s = sw; sw = null;
    clearTimeout(s.timer);
    s.inner.style.transition = '';
    if (s.long) { ui.suppressClick = true; setTimeout(() => { ui.suppressClick = false; }, 350); return; }
    if (s.horiz) {
      if (s.base + s.dx < -45) openRowEl(s.row); else closeRow(s.row);
      ui.suppressClick = true;
      setTimeout(() => { ui.suppressClick = false; }, 60);
    }
  });
  document.addEventListener('pointercancel', () => {
    if (!sw) return;
    clearTimeout(sw.timer);
    sw.inner.style.transition = '';
    if (sw.base === -120) sw.inner.style.transform = 'translateX(-120px)';
    sw = null;
  });

  /* 习惯打卡 / 编辑 / 删除 */
  const habitCard = $('#habitCard');
  habitCard.addEventListener('click', e => {
    if (ui.suppressClick) { ui.suppressClick = false; return; }
    const del = e.target.closest('[data-delete-habit]');
    if (del) {
      const wrap = del.closest('.habit-swipe');
      closeHabitRow(wrap ? wrap.querySelector('.habit-row') : null);
      deleteHabit(del.dataset.deleteHabit);
      return;
    }
    const btn = e.target.closest('[data-checkin]');
    if (btn) { onCheckin(btn.dataset.checkin, ui.viewDate); return; }
    const row = e.target.closest('.habit-row');
    if (!row) return;
    if (ui.openHabitRow === row) { closeHabitRow(row); return; }
    if (ui.openHabitRow) closeHabitRow(ui.openHabitRow);
    if (ui.viewDate !== TODAY()) { showToast('请回到今天后管理习惯'); return; }
    const h = state.habits.find(x => x.id === row.dataset.habit);
    if (h) openHabitSheet(h);
  });

  let hs = null;
  habitCard.addEventListener('pointerdown', e => {
    if (e.button != null && e.button !== 0) return;
    if (e.target.closest('.checkin-btn, .habit-actions')) return;
    const row = e.target.closest('.habit-row');
    if (!row) return;
    if (ui.openHabitRow && ui.openHabitRow !== row) closeHabitRow(ui.openHabitRow);
    const base = row === ui.openHabitRow ? -60 : 0;
    hs = { row, base, startX: e.clientX, startY: e.clientY, dx: 0, horiz: false, long: false, timer: null };
    row.style.transition = 'none';
    hs.timer = setTimeout(() => {
      if (!hs || hs.horiz || Math.abs(hs.dx) > 6) return;
      hs.long = true;
      deleteHabit(row.dataset.habit);
    }, 550);
  });
  document.addEventListener('pointermove', e => {
    if (!hs) return;
    const dx = e.clientX - hs.startX;
    const dy = e.clientY - hs.startY;
    hs.dx = dx;
    if (!hs.horiz && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      hs.horiz = true;
      clearTimeout(hs.timer);
    }
    if (hs.horiz) {
      const x = clamp(hs.base + dx, -70, 0);
      hs.row.style.transform = `translateX(${x}px)`;
      if (e.cancelable) e.preventDefault();
    }
  }, { passive: false });
  document.addEventListener('pointerup', () => {
    if (!hs) return;
    const s = hs; hs = null;
    clearTimeout(s.timer);
    s.row.style.transition = '';
    if (s.long) { ui.suppressClick = true; setTimeout(() => { ui.suppressClick = false; }, 350); return; }
    if (s.horiz) {
      if (s.base + s.dx < -30) openHabitRowEl(s.row); else closeHabitRow(s.row);
      ui.suppressClick = true;
      setTimeout(() => { ui.suppressClick = false; }, 60);
    }
  });
  document.addEventListener('pointercancel', () => {
    if (!hs) return;
    clearTimeout(hs.timer);
    hs.row.style.transition = '';
    closeHabitRow(hs.row);
    hs = null;
  });

  /* 待办弹层 */
  $('#mask').addEventListener('click', closeSheets);
  $('#todoCancel').addEventListener('click', closeSheets);
  $('#todoSave').addEventListener('click', saveTodo);
  $('#todoTitleInput').addEventListener('input', updateTodoSaveState);
  $('#todoTitleInput').addEventListener('keydown', e => { if (e.key === 'Enter') saveTodo(); });
  $('#todoTimeInput').addEventListener('change', () => { $('#todoTimeClear').hidden = !$('#todoTimeInput').value; });
  $('#todoTimeClear').addEventListener('click', () => { $('#todoTimeInput').value = ''; $('#todoTimeClear').hidden = true; });
  $('#todoNoteInput').addEventListener('input', () => { $('#noteCount').textContent = $('#todoNoteInput').value.length; });
  $('#repeatTypeChips').addEventListener('click', e => {
    const b = e.target.closest('[data-repeat]');
    if (!b) return;
    ui.todoRepeat.type = b.dataset.repeat;
    if (ui.todoRepeat.type === 'weekly' && !ui.todoRepeat.weekdays.length) {
      ui.todoRepeat.weekdays = [new Date().getDay()];
    }
    renderRepeatChips();
  });
  $('#repeatWeekdays').addEventListener('click', e => {
    const b = e.target.closest('[data-wd]');
    if (!b) return;
    const d = Number(b.dataset.wd);
    const i = ui.todoRepeat.weekdays.indexOf(d);
    if (i >= 0) ui.todoRepeat.weekdays.splice(i, 1);
    else ui.todoRepeat.weekdays.push(d);
    renderRepeatChips();
  });
  $('#priorityOpts').addEventListener('click', e => {
    const b = e.target.closest('[data-pri]');
    if (!b) return;
    ui.todoPriority = b.dataset.pri;
    renderPriority();
  });

  /* 习惯弹层 */
  $('#habitCancel').addEventListener('click', closeSheets);
  $('#habitSave').addEventListener('click', saveHabit);
  $('#habitNameInput').addEventListener('input', updateHabitSaveState);
  $('#freqChips').addEventListener('click', e => {
    const b = e.target.closest('[data-freq]');
    if (!b) return;
    ui.newHabitFreq = b.dataset.freq;
    if (ui.newHabitFreq === 'weekly' && !ui.newHabitWeekdays.length) {
      ui.newHabitWeekdays = [new Date().getDay()];
    }
    renderHabitForm();
  });
  $('#habitWeekdays').addEventListener('click', e => {
    const b = e.target.closest('[data-hwd]');
    if (!b) return;
    const d = Number(b.dataset.hwd);
    const i = ui.newHabitWeekdays.indexOf(d);
    if (i >= 0) ui.newHabitWeekdays.splice(i, 1);
    else ui.newHabitWeekdays.push(d);
    renderHabitForm();
  });
  $('#iconGrid').addEventListener('click', e => {
    const b = e.target.closest('[data-icon]');
    if (!b) return;
    ui.habitIcon = b.dataset.icon;
    renderIconGrid();
  });

  /* 操作菜单 */
  $('#actionCancel').addEventListener('click', closeSheets);
  $('#actionSheet').addEventListener('click', async e => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const id = ui.actionTodoId;
    closeSheets();
    if (b.dataset.act === 'edit') {
      const t = state.todos.find(x => x.id === id);
      if (t) openTodoSheet(t);
    } else if (b.dataset.act === 'postpone') {
      postponeTodo(id);
    } else if (b.dataset.act === 'delete') {
      deleteTodo(id);
    }
  });

  /* 统计页 */
  $('#prevMonth').addEventListener('click', () => {
    ui.calMonth--;
    if (ui.calMonth < 0) { ui.calMonth = 11; ui.calYear--; }
    ui.selectedDay = '';
    renderCalendar();
  });
  $('#nextMonth').addEventListener('click', () => {
    const now = new Date();
    if (ui.calYear === now.getFullYear() && ui.calMonth >= now.getMonth()) return;
    ui.calMonth++;
    if (ui.calMonth > 11) { ui.calMonth = 0; ui.calYear++; }
    ui.selectedDay = '';
    renderCalendar();
  });
  $('#habitFilter').addEventListener('click', e => {
    const b = e.target.closest('[data-filter]');
    if (!b) return;
    ui.habitFilter = b.dataset.filter;
    renderFilterChips();
    renderCalendar();
  });
  $('#calGrid').addEventListener('click', e => {
    const b = e.target.closest('[data-day]');
    if (!b) return;
    ui.selectedDay = b.dataset.day;
    renderCalendar();
  });

  /* 我的 */
  $('#remindRow').addEventListener('click', () => {
    state.settings.reminderEnabled = !state.settings.reminderEnabled;
    saveState();
    renderMe();
    renderToday();
    showToast(state.settings.reminderEnabled ? `已开启每日 ${state.settings.remindTime} 提醒` : '已关闭提醒');
  });
  $('#remindRow').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#remindRow').click(); } });

  $('#remindTimeRow').addEventListener('click', openTimeSheet);

  $('#previewRemind').addEventListener('click', () => {
    const k = TODAY();
    const todos = state.todos.filter(t => t.date === k && t.status !== 1).length;
    const habits = state.habits.filter(h => habitDueOn(h, k) && !hasCheckin(h.id, k)).length;
    let msg;
    if (todos === 0 && habits === 0) msg = '今日事项已全部完成，不会发送提醒。';
    else msg = `今日还有 ${todos} 项待办未完成、${habits} 个习惯未打卡。`;
    if (!state.settings.reminderEnabled) msg += '\n（当前提醒为关闭状态）';
    else msg += `\n提醒时间：每天 ${state.settings.remindTime}`;
    openDialog({ title: '提醒预览', message: msg, buttons: [{ label: '知道了', value: true, primary: true }] });
  });

  $('#clearData').addEventListener('click', async () => {
    const ok = await openDialog({
      title: '清空全部数据',
      message: '将删除所有待办、习惯与打卡记录，且不可恢复。',
      buttons: [{ label: '取消', value: false }, { label: '确认清空', value: true, danger: true }]
    });
    if (!ok) return;
    state = {
      todos: [], habits: [], checkins: [], skips: {},
      settings: state.settings, meta: { lastRollover: TODAY(), cleared: true }
    };
    saveState();
    ui.viewDate = TODAY();
    ui.showCompleted = false;
    ui.habitFilter = 'all';
    ui.selectedDay = TODAY();
    render();
    showToast('已清空全部数据');
  });

  $('#feedbackRow').addEventListener('click', async () => {
    const res = await openDialog({
      title: '意见反馈',
      html: `<div class="left">遇到问题或有建议？写下你的想法：</div><textarea id="fbText" maxlength="200" placeholder="说点什么…"></textarea>`,
      buttons: [
        { label: '取消', value: null },
        { label: '提交', primary: true, value: () => { const el = $('#fbText'); return el ? el.value.trim() : ''; } }
      ]
    });
    if (res === null || res === undefined) return;
    if (!res) { showToast('请先填写反馈内容'); return; }
    showToast('感谢反馈，我们会认真查看');
  });

  $('#aboutRow').addEventListener('click', () => {
    openDialog({
      title: '关于每日清单',
      html: `<div class="left">每日清单 v1.0.0<br/>一款极简的每日事项管理与习惯打卡工具。<br/><br/>待办与打卡一体，用最少操作完成记录，用可视化数据支撑坚持。</div>`,
      buttons: [{ label: '好的', value: true, primary: true }]
    });
  });

  $('#privacyRow').addEventListener('click', () => {
    openDialog({
      title: '隐私政策',
      left: true,
      html: `<div class="left">1. 本应用仅在本机保存你的待办、习惯与打卡数据，不会上传至任何服务器。<br/><br/>
2. 本应用不收集你的姓名、手机号、位置等敏感个人信息。<br/><br/>
3. 卸载或清除浏览器数据后，本地记录将被删除。<br/><br/>
4. 你可以在「我的 - 清空全部数据」中随时删除所有记录。</div>`,
      buttons: [{ label: '我知道了', value: true, primary: true }]
    });
  });

  $('#agreementRow').addEventListener('click', () => {
    openDialog({
      title: '用户协议',
      html: `<div class="left">1. 本应用为「每日清单」v1.0.0，提供待办管理与习惯打卡功能，数据仅保存在本机。<br/><br/>
2. 你可以自由创建、编辑、删除自己的待办与习惯记录，请自行做好数据备份。<br/><br/>
3. 请勿将本应用用于任何违法用途。<br/><br/>
4. 继续使用即表示你已阅读并同意本协议。</div>`,
      buttons: [{ label: '我知道了', value: true, primary: true }]
    });
  });

  /* 时间选择弹层 */
  function openTimeSheet() {
    const items = [];
    for (let h = 7; h <= 23; h++) {
      ['00', '30'].forEach(mm => {
        const v = `${pad(h)}:${mm}`;
        items.push(`<button class="time-item ${state.settings.remindTime === v ? 'sel' : ''}" data-time="${v}">
          <span>${v}</span>${state.settings.remindTime === v ? SVG.check : ''}</button>`);
      });
    }
    $('#timeList').innerHTML = items.join('');
    openSheet('timeSheet');
  }
  $('#timeCancel').addEventListener('click', closeSheets);
  $('#timeList').addEventListener('click', e => {
    const b = e.target.closest('[data-time]');
    if (!b) return;
    state.settings.remindTime = b.dataset.time;
    if (!state.settings.reminderEnabled) state.settings.reminderEnabled = true;
    saveState();
    closeSheets();
    renderMe();
    renderToday();
    showToast(`提醒时间已设为 ${b.dataset.time}`);
  });

  /* 全局键盘 */
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeSheets(); }
  });
}

/* ---------------- 同步 / 离线 ---------------- */
function pulseSync() {
  const el = $('#syncLine');
  el.classList.remove('run');
  void el.offsetWidth;
  el.classList.add('run');
}

function bindNetwork() {
  const bar = $('#offlineBar');
  const update = () => bar.classList.toggle('show', !navigator.onLine);
  window.addEventListener('online', () => { update(); pulseSync(); showToast('网络已恢复，数据已同步'); });
  window.addEventListener('offline', update);
  update();
}

/* ---------------- 设备适配 ---------------- */
function fitDevice() {
  const device = $('#device');
  if (window.innerWidth <= 520) { device.style.transform = ''; return; }
  const s = Math.min((window.innerWidth - 48) / 375, (window.innerHeight - 48) / 812, 1.2);
  device.style.transform = `scale(${s})`;
}

/* ---------------- 初始化 ---------------- */
function init() {
  state = loadState();
  if (!state) { state = seedState(); saveState(); }

  const carried = rollover();
  materialize(TODAY());
  saveState();

  bindEvents();
  bindNetwork();
  render();

  const seedSkipped = state.meta.cleared;
  if (carried > 0 && !seedSkipped) {
    setTimeout(() => showToast(`已自动顺延 ${carried} 项昨日待办`), 700);
  }

  fitDevice();
  window.addEventListener('resize', fitDevice);
}

document.addEventListener('DOMContentLoaded', init);
