/* ============================================================
   Сети и Linux с нуля — приложение
   ============================================================ */
(function () {
  'use strict';

  const LESSONS = window.LESSONS || [];
  const CARDS = window.CARDS || [];
  const GLOSSARY = window.GLOSSARY || [];
  const esc = window.QuizUtil.esc;
  const fmt = window.QuizUtil.fmt;
  const shuffle = window.QuizUtil.shuffle;

  const MODULES = {
    net: { title: 'Сети', icon: '🌐', cls: '', desc: 'Модель OSI, IP и маски, TCP/UDP, порты, DNS, диагностика.' },
    linux: { title: 'Linux', icon: '🐧', cls: 'violet', desc: 'Файловая система, команды, права rwx, диски, службы, SSH.' },
    work: { title: 'Практика', icon: '🧰', cls: 'green', desc: 'Жизненные ситуации, своя лаборатория и закрепление.' }
  };

  const LEVELS = [
    { min: 0, name: 'Стажёр' },
    { min: 400, name: 'Помощник' },
    { min: 900, name: 'Специалист' },
    { min: 1500, name: 'Уверенный админ' },
    { min: 2500, name: 'Эксперт' }
  ];

  const STORE_KEY = 'itc-course-v1';
  const DESKTOP = (window.desktop && window.desktop.isDesktop) ? window.desktop : null;
  const DESKTOP_INFO = DESKTOP ? (() => {
    try { return DESKTOP.getInfo(); } catch (e) { return null; }
  })() : null;

  const ACHIEVEMENTS = [
    { id: 'first', icon: '🚀', title: 'Первый шаг', desc: 'Пройден первый урок', test: () => completedCount() >= 1 },
    { id: 'net', icon: '🛰️', title: 'Сети под контролем', desc: 'Пройдены все уроки модуля «Сети»', test: () => moduleDone('net') },
    { id: 'linux', icon: '🐧', title: 'Пингвин одобряет', desc: 'Пройдены все уроки модуля «Linux»', test: () => moduleDone('linux') },
    { id: 'perfect', icon: '💯', title: 'Без единой ошибки', desc: 'Тест на 100%', test: () => Object.keys(state.scores || {}).some(k => state.scores[k] === 100) },
    { id: 'terminal', icon: '⌨️', title: 'Руки помнят', desc: '10 заданий в виртуальном терминале', test: () => (state.terminalTasks || []).length >= 10 },
    { id: 'exam', icon: '🏁', title: 'Финальный тест', desc: 'Итоговая проверка пройдена', test: () => !!state.examPassed },
    { id: 'goal', icon: '🎯', title: 'Цель дня', desc: 'Выполнена дневная цель', test: () => todayCount() >= (state.dailyGoal || 5) },
    { id: 'week', icon: '📅', title: 'Неделя в деле', desc: '7 учебных дней', test: () => studyDays() >= 7 },
    { id: 'streak', icon: '🔥', title: 'Три дня подряд', desc: 'Учился 3 дня подряд', test: () => (state.streak || 0) >= 3 },
    { id: 'cards', icon: '🧠', title: 'Память как диск', desc: '30 карточек отмечено как известные', test: () => (state.cardsKnown || []).length >= 30 }
  ];

  /* ---------- state ---------- */
  function defaultState() {
    return {
      version: 2,
      xp: 0,
      scores: {},
      attempts: {},
      completed: {},
      cardsKnown: [],
      terminalTasks: [],
      examBest: 0,
      examPassed: false,
      streak: 0,
      lastVisit: '',
      achievements: [],
      lastLesson: null,
      activity: {},
      history: [],
      dailyGoal: 5,
      portsBest: 0,
      subnetSolved: 0,
      subnetAttempts: 0,
      createdAt: null,
      lastOpened: null,
      desktopWelcomed: false
    };
  }

  function normalizeState(data) {
    const s = Object.assign(defaultState(), data || {});
    s.scores = (s.scores && typeof s.scores === 'object') ? s.scores : {};
    s.attempts = (s.attempts && typeof s.attempts === 'object') ? s.attempts : {};
    s.completed = (s.completed && typeof s.completed === 'object') ? s.completed : {};
    s.cardsKnown = Array.isArray(s.cardsKnown) ? s.cardsKnown : [];
    s.terminalTasks = Array.isArray(s.terminalTasks) ? s.terminalTasks : [];
    s.achievements = Array.isArray(s.achievements) ? s.achievements : [];
    s.activity = (s.activity && typeof s.activity === 'object') ? s.activity : {};
    s.history = Array.isArray(s.history) ? s.history : [];
    s.dailyGoal = Math.min(20, Math.max(1, Number(s.dailyGoal) || 5));
    s.portsBest = Number(s.portsBest) || 0;
    s.subnetSolved = Number(s.subnetSolved) || 0;
    s.subnetAttempts = Number(s.subnetAttempts) || 0;
    if (!s.createdAt) s.createdAt = new Date().toISOString();
    s.lastOpened = Date.now();
    s.version = 2;
    return s;
  }

  function loadState() {
    if (DESKTOP) {
      let data = null;
      try { data = DESKTOP.loadState(); } catch (e) { data = null; }
      return normalizeState(data || {});
    }
    let data = null;
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) data = JSON.parse(raw);
    } catch (e) { /* ignore */ }
    return normalizeState(data);
  }

  let state = loadState();

  function save() {
    if (DESKTOP) {
      try { DESKTOP.saveState(state); } catch (e) { /* ignore */ }
    }
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* file:// без localStorage */ }
  }

  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function dateStr(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }

  function todayCount() {
    return Number((state.activity || {})[dateStr(new Date())]) || 0;
  }

  function studyDays() {
    return Object.keys(state.activity || {}).filter(k => (state.activity[k] || 0) > 0).length;
  }

  function totalActions() {
    return Object.keys(state.activity || {}).reduce((s, k) => s + (Number(state.activity[k]) || 0), 0);
  }

  function refreshStreak() {
    const a = state.activity || {};
    let d = new Date();
    if (!a[dateStr(d)]) d.setDate(d.getDate() - 1);
    let n = 0;
    while (a[dateStr(d)] && n < 3650) {
      n++;
      d.setDate(d.getDate() - 1);
    }
    state.streak = n;
  }

  function logActivity(type, text, meta) {
    const today = dateStr(new Date());
    state.activity = state.activity || {};
    state.activity[today] = (state.activity[today] || 0) + 1;
    state.history = state.history || [];
    state.history.unshift({
      ts: Date.now(),
      type: type,
      text: text,
      date: today,
      meta: meta || null
    });
    state.history = state.history.slice(0, 120);
    refreshStreak();
    save();
    if (document.getElementById('sidebar')) {
      renderSidebar();
      renderTopbar();
    }
    checkAchievements(false);
  }

  function lastDays(n) {
    const out = [];
    const a = state.activity || {};
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      out.push({
        date: dateStr(d),
        count: Number(a[dateStr(d)]) || 0,
        label: d.toLocaleDateString('ru-RU', { weekday: 'short' }),
        short: d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' })
      });
    }
    return out;
  }

  function whenText(ts) {
    const d = new Date(Number(ts) || Date.now());
    const today = dateStr(new Date());
    const y = new Date();
    y.setDate(y.getDate() - 1);
    const time = pad(d.getHours()) + ':' + pad(d.getMinutes());
    if (dateStr(d) === today) return 'сегодня, ' + time;
    if (dateStr(d) === dateStr(y)) return 'вчера, ' + time;
    return d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' }) + ', ' + time;
  }

  function addXp(n) {
    state.xp = (state.xp || 0) + n;
    save();
  }


  function levelInfo() {
    let idx = 0;
    for (let i = 0; i < LEVELS.length; i++) if (state.xp >= LEVELS[i].min) idx = i;
    const cur = LEVELS[idx];
    const next = LEVELS[idx + 1] || null;
    const pct = next ? Math.min(100, Math.round(((state.xp - cur.min) / (next.min - cur.min)) * 100)) : 100;
    return { idx, name: cur.name, next, pct };
  }

  function isDone(id) { return !!state.completed[id]; }
  function completedCount() { return LESSONS.filter(l => isDone(l.id)).length; }
  function moduleDone(key) {
    const ls = LESSONS.filter(l => l.module === key);
    return ls.length > 0 && ls.every(l => isDone(l.id));
  }

  let currentRoute = { name: 'home', arg: null };
  let cleanupFn = null;

  function toast(msg, kind) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.className = 'toast show ' + (kind || '');
    el.innerHTML = '<span class="t-ico">' + (kind === 'warn' ? '!' : '✓') + '</span><span>' + esc(msg) + '</span>';
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { el.className = 'toast ' + (kind || ''); }, 2800);
  }

  function checkAchievements(silent) {
    state.achievements = state.achievements || [];
    ACHIEVEMENTS.forEach(a => {
      if (!state.achievements.includes(a.id) && a.test()) {
        state.achievements.push(a.id);
        if (!silent) toast('Достижение: ' + a.title, '');
      }
    });
    save();
  }

  /* ---------- sidebar / topbar ---------- */
  function renderSidebar() {
    const sb = document.getElementById('sidebar');
    if (!sb) return;
    const sc = sb.scrollTop;
    const total = LESSONS.length;
    const done = completedCount();
    const pct = total ? Math.round((done / total) * 100) : 0;
    const lvl = levelInfo();

    const lessonGroup = Object.keys(MODULES).map(key => {
      const m = MODULES[key];
      const items = LESSONS.filter(l => l.module === key).map(l => {
        const active = currentRoute.name === 'lesson' && currentRoute.arg === l.id;
        return '<a class="nav-item ' + (active ? 'active ' : '') + (isDone(l.id) ? 'done' : '') + '" href="#/lesson/' + l.id + '">' +
          '<span class="ni-ico">' + String(l.num).padStart(2, '0') + '</span>' +
          '<span class="ni-txt">' + esc(l.title) + '</span>' +
          '<span class="ni-num">' + (isDone(l.id) ? '✓' : '') + '</span>' +
        '</a>';
      }).join('');
      return '<div class="nav-group"><div class="nav-group-title">' + m.title + '</div>' + items + '</div>';
    }).join('');

    const tools = [
      ['glossary', 'СЛ', 'Словарь простыми словами'],
      ['ports', 'ПТ', 'Тренажёр портов'],
      ['subnet', 'ПС', 'Подсети и маски'],
      ['terminal', '>_', 'Виртуальный терминал'],
      ['cards', 'КР', 'Карточки'],
      ['exam', 'Т?', 'Финальный тест'],
      ['cheat', 'ШП', 'Шпаргалка'],
      ['plan', '14', 'План на 14 дней']
    ].map(t =>
      '<a class="nav-item ' + (currentRoute.name === t[0] ? 'active' : '') + '" href="#/' + t[0] + '">' +
        '<span class="ni-ico">' + t[1] + '</span><span class="ni-txt">' + t[2] + '</span>' +
      '</a>'
    ).join('');

    sb.innerHTML =
      '<div class="brand">' +
        '<div class="brand-mark">К</div>' +
        '<div><div class="brand-title">Сети и Linux</div><div class="brand-sub">конспект для себя</div></div>' +
      '</div>' +
      '<div class="side-progress">' +
        '<div class="side-progress-top"><span>Прогресс курса</span><b>' + done + ' / ' + total + '</b></div>' +
        '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
        '<div class="level-row"><span class="level-badge">' + (lvl.idx + 1) + ' ур.</span><span>' + lvl.name + '</span><span style="margin-left:auto">' + state.xp + ' XP</span></div>' +
      '</div>' +
      '<div class="nav-group"><div class="nav-group-title">Обзор</div>' +
        '<a class="nav-item ' + (currentRoute.name === 'progress' ? 'active' : '') + '" href="#/progress">' +
          '<span class="ni-ico">ПР</span><span class="ni-txt">Мой прогресс</span><span class="ni-num">' + todayCount() + '/' + (state.dailyGoal || 5) + '</span>' +
        '</a>' +
      '</div>' +
      lessonGroup +
      '<div class="nav-group nav-tools"><div class="nav-group-title">Инструменты</div>' + tools + '</div>' +
      '<div class="side-foot">' +
        '<div class="side-note">' + (DESKTOP ? 'Прогресс сохраняется в файл на этом компьютере.' : 'Прогресс сохраняется в браузере.') + '</div>' +
        '<div class="side-note" style="color:var(--muted-2)">' + (DESKTOP ? 'Сети и Linux · v' + ((DESKTOP_INFO && DESKTOP_INFO.version) || '1.0.0') : 'Веб-версия курса') + '</div>' +
        '<button type="button" id="resetProgress">Сбросить прогресс</button>' +
      '</div>';

    sb.scrollTop = sc;
    const reset = sb.querySelector('#resetProgress');
    if (reset) reset.addEventListener('click', () => {
      if (!confirm('Сбросить весь прогресс, XP, историю и достижения?')) return;
      state = defaultState();
      state.createdAt = new Date().toISOString();
      try { localStorage.removeItem(STORE_KEY); } catch (e) { /* ignore */ }
      save();
      refreshStreak();
      toast('Прогресс сброшен');
      route();
    });
  }

  function routeTitle() {
    if (currentRoute.name === 'lesson') {
      const l = LESSONS.find(x => x.id === currentRoute.arg);
      return l ? l.title : 'Урок';
    }
    const map = { home: 'Главная', progress: 'Мой прогресс', glossary: 'Словарь', ports: 'Тренажёр портов', subnet: 'Подсети и маски', terminal: 'Виртуальный терминал', cards: 'Карточки', exam: 'Финальный тест', cheat: 'Шпаргалка', plan: 'План обучения' };
    return map[currentRoute.name] || 'Курс';
  }

  function renderTopbar() {
    const tb = document.getElementById('topbar');
    if (!tb) return;
    let crumb = '';
    if (currentRoute.name === 'lesson') {
      const l = LESSONS.find(x => x.id === currentRoute.arg);
      if (l) crumb = '<span class="crumb-module">' + MODULES[l.module].title + '</span><span class="sep">/</span><b>' + esc(l.title) + '</b>';
    } else if (currentRoute.name !== 'home') {
      crumb = '<span class="crumb-module">' + (currentRoute.name === 'progress' ? 'Обзор' : 'Инструменты') + '</span><span class="sep">/</span><b>' + esc(routeTitle()) + '</b>';
    } else {
      crumb = '<b>Курс: сети и Linux</b>';
    }

    tb.innerHTML =
      '<div class="tb-left">' +
        '<button class="hamburger" type="button" id="menuBtn" aria-label="Меню">☰</button>' +
        '<div class="crumb">' + crumb + '</div>' +
      '</div>' +
      '<div class="tb-right">' +
        (DESKTOP ? '<span class="chip desktop-chip hide-mobile" title="Прогресс хранится в файле на компьютере">локально</span>' : '') +
        '<span class="chip flame hide-mobile">серия <b>' + (state.streak || 0) + '</b> дн.</span>' +
        '<span class="chip">XP <b>' + state.xp + '</b></span>' +
      '</div>';

    const btn = tb.querySelector('#menuBtn');
    const sb = document.getElementById('sidebar');
    const ov = document.getElementById('overlay');
    if (btn) btn.addEventListener('click', () => {
      sb.classList.add('open');
      if (ov) ov.classList.add('show');
    });
  }

  function closeMenu() {
    const sb = document.getElementById('sidebar');
    const ov = document.getElementById('overlay');
    if (sb) sb.classList.remove('open');
    if (ov) ov.classList.remove('show');
  }

  /* ---------- blocks ---------- */
  const NOTE_LABELS = { tip: 'СОВЕТ', mnemonic: 'ЗАПОМНИ', warn: 'ВАЖНО', work: 'ПРАКТИКА', danger: 'ОСТОРОЖНО' };

  function renderBlock(b) {
    if (!b) return '';
    switch (b.t) {
      case 'p':
        return '<div class="block">' +
          (b.h ? '<h2>' + fmt(b.h) + '</h2>' : '') +
          '<p class="' + (b.lead ? 'lead' : '') + '">' + fmt(b.text) + '</p>' +
        '</div>';
      case 'ul':
        return '<div class="block">' + (b.h ? '<h2>' + fmt(b.h) + '</h2>' : '') +
          '<ul>' + b.items.map(i => '<li>' + fmt(i) + '</li>').join('') + '</ul></div>';
      case 'ol':
        return '<div class="block">' + (b.h ? '<h2>' + fmt(b.h) + '</h2>' : '') +
          '<ol>' + b.items.map(i => '<li>' + fmt(i) + '</li>').join('') + '</ol></div>';
      case 'note':
        return '<div class="callout ' + (b.kind || 'tip') + '">' +
          '<div class="c-label">' + (NOTE_LABELS[b.kind] || 'ЗАМЕТКА') + '</div>' +
          '<div class="c-body">' + (b.h ? '<span class="c-title">' + fmt(b.h) + '</span>' : '') +
            '<p>' + fmt(b.text) + '</p></div></div>';
      case 'table':
        return '<div class="block">' + (b.h ? '<h2>' + fmt(b.h) + '</h2>' : '') +
          '<div class="table-wrap"><table><thead><tr>' +
            b.head.map(h => '<th>' + fmt(h) + '</th>').join('') +
          '</tr></thead><tbody>' +
            b.rows.map(r => '<tr>' + r.map(c => '<td>' + fmt(c) + '</td>').join('') + '</tr>').join('') +
          '</tbody></table></div></div>';
      case 'code':
        return '<div class="code-block">' +
          '<div class="code-head"><span class="dots"><i></i><i></i><i></i></span>' +
            (b.title ? '<span>' + esc(b.title) + '</span>' : '<span>terminal</span>') +
            '<button class="copy" type="button">копировать</button>' +
          '</div>' +
          '<pre><code>' + esc(b.text) + '</code></pre>' +
        '</div>';
      case 'compare':
        return '<div class="compare">' +
          '<div class="cmp-' + (b.left.kind || 'good') + '"><h4>' + fmt(b.left.h) + '</h4><ul>' +
            b.left.items.map(i => '<li>' + fmt(i) + '</li>').join('') + '</ul></div>' +
          '<div class="cmp-' + (b.right.kind || 'bad') + '"><h4>' + fmt(b.right.h) + '</h4><ul>' +
            b.right.items.map(i => '<li>' + fmt(i) + '</li>').join('') + '</ul></div>' +
        '</div>';
      case 'steps':
        return '<div class="block">' + (b.h ? '<h2>' + fmt(b.h) + '</h2>' : '') +
          b.items.map((s, i) =>
            '<details class="step"><summary><span class="num">' + (i + 1) + '</span><span>' + fmt(s.h) + '</span><span class="plus">+</span></summary>' +
            '<div class="step-body">' + fmt(s.text) + '</div></details>'
          ).join('') + '</div>';
      case 'diagram':
        return '<figure class="lesson-figure">' +
          '<img src="assets/diagrams/' + esc(b.name) + '.svg" alt="' + esc(b.alt || b.caption || 'Схема урока') + '">' +
          (b.caption ? '<figcaption><span class="fig-mark">рис.</span> ' + fmt(b.caption) + '</figcaption>' : '') +
        '</figure>';
      case 'practice':
        return '<div class="practice-box">' +
          '<div class="practice-box-head"><span class="pb-mark">+</span><h4>' + fmt(b.h || 'Сделай сам') + '</h4></div>' +
          '<ul>' + (b.items || []).map(i => '<li>' + fmt(i) + '</li>').join('') + '</ul>' +
        '</div>';
      case 'widget':
        return window.Tools ? window.Tools.widgetHTML(b.name) : '';
      case 'kv':
        return '<div class="kv">' + b.items.map(it =>
          '<div class="kv-row"><b>' + fmt(it.k) + '</b><span>' + fmt(it.v) + '</span></div>'
        ).join('') + '</div>';
      default:
        return '';
    }
  }

  function bindCopy(root) {
    root.querySelectorAll('.copy').forEach(btn => {
      btn.addEventListener('click', () => {
        const pre = btn.closest('.code-block').querySelector('pre');
        const text = pre ? pre.innerText : '';
        const done = () => toast('Скопировано');
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
        } else {
          fallbackCopy(text, done);
        }
      });
    });
  }

  function fallbackCopy(text, done) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { toast('Не удалось скопировать', 'warn'); }
    document.body.removeChild(ta);
  }

  /* ---------- home ---------- */
  function homePage() {
    const total = LESSONS.length;
    const done = completedCount();
    const pct = total ? Math.round((done / total) * 100) : 0;
    const lvl = levelInfo();
    const next = continueLesson();
    const cardsKnown = (state.cardsKnown || []).length;
    const today = todayCount();
    const goal = state.dailyGoal || 5;
    const week = lastDays(7);
    const weekMax = Math.max(goal, ...week.map(d => d.count), 1);
    const weekBars = week.map((d, i) => {
      const h = Math.max(5, Math.round((d.count / weekMax) * 100));
      return '<div class="dweek-col' + (i === week.length - 1 ? ' today' : '') + '" title="' + esc(d.short + ' — ' + d.count) + '">' +
        '<div class="dweek-val">' + (d.count || '') + '</div>' +
        '<div class="dweek-bar"><i style="height:' + h + '%"></i></div>' +
        '<div class="dweek-label">' + esc(d.label) + '</div>' +
      '</div>';
    }).join('');

    const modules = Object.keys(MODULES).map((key, idx) => {
      const m = MODULES[key];
      const ls = LESSONS.filter(l => l.module === key);
      const d = ls.filter(l => isDone(l.id)).length;
      const p = ls.length ? Math.round((d / ls.length) * 100) : 0;
      const target = ls.find(l => !isDone(l.id)) || ls[0];
      return '<a class="card hover module-card" href="#/lesson/' + target.id + '" style="text-decoration:none;color:inherit">' +
        '<div class="mc-top"><div class="mc-ico ' + m.cls + '">' + String(idx + 1).padStart(2, '0') + '</div><span class="mc-pct">' + d + ' / ' + ls.length + '</span></div>' +
        '<h3>' + m.title + '</h3><p>' + m.desc + '</p>' +
        '<div class="mc-bar"><i style="width:' + p + '%"></i></div>' +
      '</a>';
    }).join('');

    const tools = [
      ['glossary', 'СЛ', 'Словарь', 'Все термины простыми словами'],
      ['ports', 'ПТ', 'Порты и службы', 'Тренажёр на скорость: 27 служб'],
      ['subnet', 'ПС', 'Подсети', 'Калькулятор и задачи на маски'],
      ['terminal', '>_', 'Терминал', 'Песочница Linux с заданиями'],
      ['cards', 'КР', 'Карточки', 'Повторение по системе Лейтнера'],
      ['exam', 'Т?', 'Финальный тест', '30 вопросов, 30 минут'],
      ['cheat', 'ШП', 'Шпаргалка', 'Всё главное на одной странице']
    ].map(t =>
      '<a class="card hover tool-card" href="#/' + t[0] + '" style="text-decoration:none;color:inherit">' +
        '<div class="tc-ico">' + t[1] + '</div>' +
        '<div><h3>' + t[2] + '</h3><p>' + t[3] + '</p></div>' +
        '<span class="tc-arrow">→</span>' +
      '</a>'
    ).join('');

    const ach = ACHIEVEMENTS.map(a => {
      const unlocked = (state.achievements || []).includes(a.id);
      return '<div class="card ach-card ' + (unlocked ? 'on' : 'off') + '">' +
        '<div class="ach-mark">' + (unlocked ? '✓' : '○') + '</div>' +
        '<div><div class="ach-title">' + a.title + '</div>' +
        '<div class="ach-desc">' + a.desc + '</div></div>' +
      '</div>';
    }).join('');

    return '<div class="fade-in">' +
      '<div class="hero">' +
        '<div>' +
          '<span class="hero-badge">КОНСПЕКТ · ДЛЯ СЕБЯ</span>' +
          '<h1>Сети и Linux <span class="grad">без паники</span></h1>' +
          '<p>Короткие уроки, простые аналогии, практика на своём компьютере и виртуальный терминал. Всё, что нужно понять — от «что такое пакет» до <code>chmod</code> — по-человечески, без умных слов ради умных слов.</p>' +
          '<div class="hero-actions">' +
            '<a class="btn btn-primary" href="#/lesson/' + next.id + '">' + (done ? 'Продолжить курс' : 'Начать обучение') + ' →</a>' +
            '<a class="btn" href="#/plan">План на 14 дней</a>' +
            '<a class="btn btn-ghost" href="#/cheat">Шпаргалка</a>' +
          '</div>' +
          (DESKTOP ? '<div class="hero-local">Локальное приложение · прогресс хранится в файле на компьютере</div>' : '') +
        '</div>' +
        '<div class="ring-wrap">' +
          '<div class="ring stamp" style="--p:' + pct + '"><div class="ring-in"><b>' + pct + '%</b><span>пройдено</span></div></div>' +
          '<div class="ring-label">Уровень <b>' + (lvl.idx + 1) + '</b> · ' + lvl.name + '</div>' +
        '</div>' +
      '</div>' +

      '<div class="grid grid-4">' +
        '<div class="card stat"><div class="s-ico">01</div><div><b>' + done + ' / ' + total + '</b><span>уроков пройдено</span></div></div>' +
        '<div class="card stat"><div class="s-ico">XP</div><div><b>' + state.xp + '</b><span>опыта набрано</span></div></div>' +
        '<div class="card stat"><div class="s-ico">#</div><div><b>' + (state.streak || 0) + '</b><span>дней подряд</span></div></div>' +
        '<div class="card stat"><div class="s-ico">✓</div><div><b>' + cardsKnown + ' / ' + CARDS.length + '</b><span>карточек знаю</span></div></div>' +
      '</div>' +

      '<div class="daily-card">' +
        '<div class="daily-main">' +
          '<div class="eyebrow">Цель дня</div>' +
          '<h3>' + (today >= goal ? 'Цель выполнена' : 'Осталось ' + (goal - today) + ' до цели') + '</h3>' +
          '<p>' + (today >= goal ? 'Можно отдохнуть или добить ещё одну тему. Прогресс уже записан.' : 'Одно действие — это тест, карточка, задание терминала или раунд тренажёра.') + '</p>' +
          '<div class="daily-bar"><i style="width:' + Math.min(100, Math.round(today / goal * 100)) + '%"></i></div>' +
          '<div class="daily-meta"><span><b>' + today + '</b> / ' + goal + ' действий сегодня</span><a href="#/progress">Подробная статистика →</a></div>' +
        '</div>' +
        '<div class="daily-week">' + weekBars + '</div>' +
      '</div>' +

      '<div class="section-title"><h2>Модули курса <span class="st-count">' + LESSONS.length + ' уроков</span></h2></div>' +
      '<div class="grid grid-3">' + modules + '</div>' +

      '<div class="card next-card">' +
        '<div style="display:flex;gap:14px;align-items:center">' +
          '<div class="mc-ico">' + String(next.num).padStart(2, '0') + '</div>' +
          '<div><div class="eyebrow" style="margin-bottom:3px">Следующий шаг</div>' +
          '<h3 style="font-size:16px">' + esc(next.title) + '</h3>' +
          '<div class="small muted">' + next.minutes + ' минут · ' + MODULES[next.module].title + '</div></div>' +
        '</div>' +
        '<a class="btn btn-primary btn-sm" href="#/lesson/' + next.id + '">Открыть урок →</a>' +
      '</div>' +

      '<div class="section-title"><h2>Инструменты практики</h2></div>' +
      '<div class="grid grid-3">' + tools + '</div>' +

      '<div class="section-title"><h2>Достижения <span class="st-count">' + (state.achievements || []).length + ' / ' + ACHIEVEMENTS.length + '</span></h2></div>' +
      '<div class="grid grid-4">' + ach + '</div>' +

      '<div class="footer-note"><span>' + (DESKTOP ? 'Прогресс хранится локально в папке данных приложения.' : 'Данные хранятся только в этом браузере (localStorage).') + '</span><span>Курс работает без интернета.</span></div>' +
    '</div>';
  }

  function continueLesson() {
    const last = LESSONS.find(l => l.id === state.lastLesson);
    if (last && !isDone(last.id)) return last;
    const first = LESSONS.find(l => !isDone(l.id));
    return first || last || LESSONS[0];
  }

  /* ---------- lesson ---------- */
  function lessonPage(id) {
    const l = LESSONS.find(x => x.id === id);
    if (!l) return '<div class="empty">Урок не найден. <a href="#/home">На главную</a></div>';
    const done = isDone(l.id);
    const best = (state.scores || {})[l.id] || 0;
    const idx = LESSONS.findIndex(x => x.id === id);
    const prev = LESSONS[idx - 1];
    const next = LESSONS[idx + 1];
    const m = MODULES[l.module];

    return '<div class="fade-in">' +
      '<div class="lesson-head">' +
        '<div class="eyebrow ' + (l.module === 'linux' ? 'violet' : l.module === 'work' ? 'green' : '') + '">' + m.title + ' · урок ' + l.num + '</div>' +
        '<h1>' + esc(l.title) + '</h1>' +
        '<div class="lesson-meta">' +
          '<span class="meta-chip">' + l.minutes + ' минут</span>' +
          '<span class="meta-chip">' + l.quiz.length + ' вопросов</span>' +
          '<span class="meta-chip">' + l.blocks.length + ' блоков</span>' +
          '<span class="meta-chip ' + (done ? 'done' : '') + '" id="lessonStatusChip">' + (done ? '✓ пройден · лучший ' + best + '%' : '○ не пройден') + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="goals"><h3>После урока ты сможешь</h3><ul>' + l.goals.map(g => '<li>' + fmt(g) + '</li>').join('') + '</ul></div>' +
      l.blocks.map(renderBlock).join('') +
      '<div class="divider"></div>' +
      '<div id="lessonQuiz"></div>' +
      '<div class="footer-note">' +
        (prev ? '<a class="btn btn-sm" href="#/lesson/' + prev.id + '">← ' + esc(prev.title) + '</a>' : '<span></span>') +
        (next ? '<a class="btn btn-primary btn-sm" href="#/lesson/' + next.id + '">' + esc(next.title) + ' →</a>' : '<a class="btn btn-green btn-sm" href="#/exam">Перейти к финальному тесту →</a>') +
      '</div>' +
    '</div>';
  }

  function initLesson(id) {
    const l = LESSONS.find(x => x.id === id);
    if (!l) return;
    state.lastLesson = id;
    save();
    bindCopy(document.getElementById('view'));
    if (window.Tools) window.Tools.mountWidgets(document.getElementById('view'));

    const host = document.getElementById('lessonQuiz');
    if (!host) return;
    new window.Quiz(host, l.quiz, {
      title: 'Проверка знаний',
      subtitle: l.quiz.length + ' вопросов · порог 80% · можно пересдавать',
      icon: '?',
      pass: 80,
      onFinish: (score, total) => {
        const pct = Math.round((score / total) * 100);
        const prevBest = (state.scores || {})[l.id] || 0;
        state.scores = state.scores || {};
        state.scores[l.id] = Math.max(prevBest, pct);
        state.attempts = state.attempts || {};
        state.attempts[l.id] = (state.attempts[l.id] || 0) + 1;

        if (pct >= 80) {
          const firstCompletion = !state.completed[l.id];
          if (firstCompletion) {
            state.completed[l.id] = { at: new Date().toISOString(), best: pct };
            addXp(100);
          } else if (pct > (state.completed[l.id].best || 0)) {
            state.completed[l.id].best = pct;
          }
          state.lastLesson = l.id;
          logActivity('lesson', 'Тест: ' + l.title + ' — ' + pct + '%', { lessonId: l.id, pct: pct });
          toast(firstCompletion ? 'Урок пройден! +100 XP' : 'Урок пройден! Результат сохранён.');
          const chip = document.getElementById('lessonStatusChip');
          if (chip) {
            chip.className = 'meta-chip done';
            chip.textContent = '✓ пройден · лучший ' + state.scores[l.id] + '%';
          }
        } else {
          logActivity('lesson', 'Тест: ' + l.title + ' — ' + pct + '%', { lessonId: l.id, pct: pct });
          toast('Пока ' + pct + '%. Перечитай теорию и попробуй снова.', 'warn');
        }
      }
    });
  }

  /* ---------- exam ---------- */
  function examPage() {
    return '<div class="fade-in">' +
      '<div class="tool-hero">' +
        '<div><div class="eyebrow">Итоговая проверка</div><h1 class="page-title">Финальный тест</h1>' +
        '<p class="page-sub">30 случайных вопросов из всех уроков. Без подсказок и разбора по ходу — проверка для себя. Порог 70%.</p></div>' +
        '<div class="tool-ico">?</div>' +
      '</div>' +
      '<div id="examHost">' +
        '<div class="card" style="max-width:720px;margin:0 auto">' +
          '<h3 style="font-size:16px;margin-bottom:10px">Правила</h3>' +
          '<ul style="color:var(--muted);font-size:13.5px;margin:0 0 16px;padding-left:20px">' +
            '<li>30 вопросов, 30 минут.</li>' +
            '<li>Можно менять ответ до нажатия «Далее».</li>' +
            '<li>Результат и разбор ошибок — в конце.</li>' +
            '<li>Лучший результат сохраняется. Пересдавать можно сколько угодно.</li>' +
          '</ul>' +
          (state.examBest ? '<div class="small" style="margin-bottom:14px">Твой лучший результат: <b style="color:var(--green)">' + state.examBest + '%</b>' + (state.examPassed ? ' · тест пройден' : '') + '</div>' : '') +
          '<button class="btn btn-primary" type="button" id="startExam">Начать тест →</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function initExam() {
    const host = document.getElementById('examHost');
    const startBtn = document.getElementById('startExam');
    if (!host || !startBtn) return;

    function start() {
      if (cleanupFn) { cleanupFn(); cleanupFn = null; }
      const pool = [];
      LESSONS.forEach(l => l.quiz.forEach(q => pool.push(Object.assign({}, q, { lessonTitle: l.title }))));
      const questions = shuffle(pool).slice(0, 30);

      host.innerHTML =
        '<div class="exam-bar">' +
          '<div class="small muted">Вопросы из всех модулей · отвечай внимательно</div>' +
          '<div class="timer" id="examTimer">30:00</div>' +
        '</div>' +
        '<div id="examQuiz"></div>';

      const timerEl = document.getElementById('examTimer');
      let left = 30 * 60;
      let finished = false;
      const fmtTime = s => pad(Math.floor(s / 60)) + ':' + pad(s % 60);
      timerEl.textContent = fmtTime(left);

      const quiz = new window.Quiz(document.getElementById('examQuiz'), questions, {
        title: 'Финальный тест',
        subtitle: '30 вопросов · 30 минут · порог 70%',
        icon: '?',
        instant: false,
        pass: 70,
        retry: true,
        onRetry: start,
        onFinish: (score, total) => {
          finished = true;
          clearInterval(tid);
          const pct = Math.round((score / total) * 100);
          const firstPass = pct >= 70 && !state.examPassed;
          state.examBest = Math.max(state.examBest || 0, pct);
          if (firstPass) {
            state.examPassed = true;
            addXp(300);
          }
          logActivity('exam', 'Финальный тест: ' + pct + '%', { pct: pct });
          if (firstPass) toast('Финальный тест пройден! +300 XP');
          else if (pct < 70) toast('Финальный тест: ' + pct + '%. Нужно 70%.', 'warn');
          else toast('Финальный тест: ' + pct + '%. Результат сохранён.');
          timerEl.textContent = 'Готово';
          timerEl.classList.remove('low');
        }
      });

      const tid = setInterval(() => {
        if (finished) return;
        left--;
        if (timerEl) {
          timerEl.textContent = fmtTime(Math.max(0, left));
          if (left <= 300) timerEl.classList.add('low');
        }
        if (left <= 0) {
          clearInterval(tid);
          toast('Время вышло', 'warn');
          quiz.finish();
        }
      }, 1000);

      cleanupFn = () => clearInterval(tid);
    }

    startBtn.addEventListener('click', start);
  }

  /* ---------- cheat sheet ---------- */
  function cheatPage() {
    return '<div class="fade-in cheat">' +
      '<div class="tool-hero no-print">' +
        '<div><div class="eyebrow">Всё главное</div><h1 class="page-title">Шпаргалка</h1>' +
        '<p class="page-sub">Порты, маски, права, команды и алгоритм диагностики. Можно распечатать и держать под рукой.</p></div>' +
        '<button class="btn btn-sm" type="button" id="printCheat">Печать</button>' +
      '</div>' +

      '<h2>Порты и службы</h2>' +
      '<div class="table-wrap"><table class="mini-table"><thead><tr><th>Порт</th><th>Служба</th><th>Заметка</th></tr></thead><tbody>' +
        [['22', 'SSH', 'удалённое управление Linux'], ['23', 'Telnet', 'небезопасен, открытый текст'], ['25', 'SMTP', 'отправка почты'],
         ['53', 'DNS', 'UDP/TCP'], ['67/68', 'DHCP', 'сервер / клиент'], ['80', 'HTTP', 'без шифрования'], ['110', 'POP3', 'почта'],
         ['123', 'NTP', 'время'], ['143', 'IMAP', 'почта'], ['161', 'SNMP', 'мониторинг'], ['389', 'LDAP', 'каталог'],
         ['443', 'HTTPS', 'TLS'], ['445', 'SMB', 'сетевые папки'], ['636', 'LDAPS', 'LDAP + TLS'],
         ['1433', 'MS SQL', 'база'], ['3306', 'MySQL', 'база'], ['3389', 'RDP', 'удалённый стол Windows'],
         ['5432', 'PostgreSQL', 'база'], ['5900', 'VNC', 'удалённый экран'], ['8080', 'HTTP-alt', 'прокси, Tomcat']]
          .map(r => '<tr><td><code>' + r[0] + '</code></td><td>' + r[1] + '</td><td>' + r[2] + '</td></tr>').join('') +
      '</tbody></table></div>' +

      '<div class="grid grid-2">' +
        '<div><h2>Маски и подсети</h2>' +
          '<div class="table-wrap"><table class="mini-table"><thead><tr><th>CIDR</th><th>Маска</th><th>Хостов</th></tr></thead><tbody>' +
            [['/24', '255.255.255.0', '254'], ['/25', '255.255.255.128', '126'], ['/26', '255.255.255.192', '62'],
             ['/27', '255.255.255.224', '30'], ['/28', '255.255.255.240', '14'], ['/29', '255.255.255.248', '6'], ['/30', '255.255.255.252', '2']]
              .map(r => '<tr><td><code>' + r[0] + '</code></td><td><code>' + r[1] + '</code></td><td>' + r[2] + '</td></tr>').join('') +
          '</tbody></table></div>' +
          '<div class="formula">адресов = 2^(32−prefix) · хостов = адресов − 2</div>' +
          '<p class="small muted">Частные: 10/8, 172.16/12, 192.168/16. Loopback 127/8. APIPA 169.254/16.</p>' +
        '</div>' +
        '<div><h2>Права</h2>' +
          '<div class="table-wrap"><table class="mini-table"><thead><tr><th>Режим</th><th>Буквы</th><th>Где</th></tr></thead><tbody>' +
            [['644', 'rw-r--r--', 'файлы'], ['600', 'rw-------', 'ключи, секреты'], ['755', 'rwxr-xr-x', 'каталоги, скрипты'],
             ['700', 'rwx------', '~/.ssh'], ['640', 'rw-r-----', 'конфиг для группы'], ['777', 'rwxrwxrwx', 'плохо']]
              .map(r => '<tr><td><code>' + r[0] + '</code></td><td><code>' + r[1] + '</code></td><td>' + r[2] + '</td></tr>').join('') +
          '</tbody></table></div>' +
          '<div class="formula">r=4 · w=2 · x=1 · umask 022 → 644/755</div>' +
          '<p class="small muted">Каталог: r — список, w — создавать/удалять, x — заходить. Удаление файла требует w+x на каталоге.</p>' +
        '</div>' +
      '</div>' +

      '<h2>Linux: команды</h2>' +
      '<div class="grid grid-2">' +
        '<div><h3>Файлы и навигация</h3><ul>' +
          '<li><code>pwd</code>, <code>ls -lah</code>, <code>cd -</code></li>' +
          '<li><code>cat</code>, <code>less</code>, <code>head</code>, <code>tail -f</code></li>' +
          '<li><code>touch</code>, <code>mkdir -p</code>, <code>cp -r</code>, <code>mv</code>, <code>rm -rf</code></li>' +
          '<li><code>find / -name "*.log"</code>, <code>grep -r "текст" .</code></li>' +
          '<li><code>&gt;</code>, <code>&gt;&gt;</code>, <code>2&gt;</code>, <code>|</code></li>' +
        '</ul></div>' +
        '<div><h3>Диски, права, службы</h3><ul>' +
          '<li><code>df -h</code>, <code>df -i</code>, <code>du -sh</code>, <code>lsblk -f</code></li>' +
          '<li><code>chmod 640 file</code>, <code>chown user:group file</code>, <code>umask</code></li>' +
          '<li><code>ps aux</code>, <code>top</code>, <code>kill -15 PID</code>, <code>kill -9 PID</code></li>' +
          '<li><code>systemctl status nginx</code>, <code>journalctl -u nginx -f</code></li>' +
          '<li><code>ip addr</code>, <code>ip route</code>, <code>ss -tulpn</code></li>' +
        '</ul></div>' +
      '</div>' +

      '<h2>SSH и передача файлов</h2>' +
      '<ul>' +
        '<li><code>ssh user@host</code>, <code>ssh -p 2222 user@host</code>, <code>ssh 1c</code> (из config)</li>' +
        '<li><code>ssh-keygen -t ed25519</code>, <code>ssh-copy-id user@host</code></li>' +
        '<li><code>scp file user@host:/path</code>, <code>rsync -avz dir/ user@host:/path</code></li>' +
        '<li><code>ssh -L 8080:localhost:80 user@host</code> — туннель</li>' +
      '</ul>' +

      '<h2>Диагностика: порядок</h2>' +
      '<ol style="font-size:13.5px;color:#c9d5e6">' +
        '<li>Масштаб: у одного или у всех?</li>' +
        '<li>Физика: кабель, Wi-Fi, индикаторы.</li>' +
        '<li>IP: <code>ipconfig /all</code> / <code>ip addr</code>. 169.254 → DHCP.</li>' +
        '<li>Шлюз: <code>ping gateway</code>.</li>' +
        '<li>Внешний IP: <code>ping 8.8.8.8</code>.</li>' +
        '<li>DNS: <code>nslookup ya.ru</code>.</li>' +
        '<li>Порт: <code>Test-NetConnection host -Port 443</code> / <code>ss -tulpn</code>.</li>' +
        '<li>Приложение и логи: <code>journalctl</code>, <code>tail -f</code>.</li>' +
      '</ol>' +
      '<div class="formula" style="margin-top:6px">ping 8.8.8.8 ок + ping ya.ru нет = DNS</div>' +
      '<div class="footer-note no-print"><span>Совет: распечатай и держи под рукой.</span><span>Сети и Linux</span></div>' +
    '</div>';
  }

  /* ---------- plan ---------- */
  function planPage() {
    const days = [
      { d: 1, t: 'Старт: как устроены сети', p: 'Что такое сеть, пакет, IP и роутер. Не спеши: это фундамент.', tags: ['net1', 'net2'], note: 'После теории реши 5 задач в тренажёре подсетей.' },
      { d: 2, t: 'Маски без страха', p: 'Калькулятор и задачи на /24–/30. Понимание важнее скорости.', tags: ['subnet'], note: 'Цель: 10 правильных подряд.' },
      { d: 3, t: 'TCP, UDP и порты', p: 'Рукопожатие, порты и зачем они нужны. Прогони тренажёр портов.', tags: ['net3', 'ports'], note: 'Запомни 22, 80, 443, 3389, 445, 53.' },
      { d: 4, t: 'ICMP и диагностика', p: 'Ping, TTL, traceroute. Разбери, чем ping отличается от проверки порта.', tags: ['net4'], note: 'Пропингуй свой шлюз, 8.8.8.8 и любой сайт.' },
      { d: 5, t: 'DNS, DHCP, NAT, ARP', p: 'Четыре службы, без которых нет интернета.', tags: ['net5'], note: 'Разбери свою домашнюю сеть: кто выдаёт IP, какой DNS.' },
      { d: 6, t: 'Порты и службы', p: 'Таблица портов и типовые ошибки. Тренажёр до 90%.', tags: ['net6', 'ports'], note: 'Особое внимание 23 (Telnet) и 3389 (RDP).' },
      { d: 7, t: 'Практикум по сетям', p: 'Алгоритм «интернет не работает» и жизненные ситуации. Пройди тесты модуля.', tags: ['net7', 'work1'], note: 'Расскажи алгоритм вслух своими словами — как другу.' },
      { d: 8, t: 'Linux: файловая система', p: 'Где что лежит, пути, первые команды. Открой терминал курса.', tags: ['lin1', 'terminal'], note: 'Выполни первые 3 задания терминала.' },
      { d: 9, t: 'Навигация и файлы', p: 'ls, cd, cat, touch, cp, mv, rm, find, grep.', tags: ['lin2', 'lin3', 'terminal'], note: 'Не используй rm -rf без проверки пути.' },
      { d: 10, t: 'Диски и место', p: 'df, du, lsblk и алгоритм «диск заполнен».', tags: ['lin4', 'terminal'], note: 'Разбери кейс: сервер тормозит из-за логов.' },
      { d: 11, t: 'Права доступа', p: 'rwx, chmod, chown, umask. Это пригодится каждый день.', tags: ['lin5', 'terminal'], note: 'Доведи права на файле до 640 и объясни, что это значит.' },
      { d: 12, t: 'Процессы, службы, SSH', p: 'ps, top, kill, systemctl, journalctl, ip, ss, ssh.', tags: ['lin6', 'lin7'], note: 'Отработай `systemctl status` и `ss -tulpn`.' },
      { d: 13, t: 'Жизненные ситуации и лаборатория', p: 'Разбери свои поломки и проверь сеть командами. Пройди финальный тест.', tags: ['work1', 'work2', 'exam'], note: 'Разбери ошибки теста по шпаргалке.' },
      { d: 14, t: 'Закрепление', p: 'Карточки, словарь, шпаргалка, повтор слабых уроков.', tags: ['cards', 'glossary', 'cheat'], note: 'Расскажи вслух: пакет, IP, маска, порт, права, диагностика.' }
    ];

    const html = days.map(day => {
      const tags = day.tags.map(t => {
        const l = LESSONS.find(x => x.id === t);
        const isTool = !l;
        const label = l ? l.title : ({ subnet: 'Тренажёр подсетей', ports: 'Тренажёр портов', terminal: 'Терминал', cards: 'Карточки', glossary: 'Словарь', exam: 'Финальный тест', cheat: 'Шпаргалка' }[t] || t);
        return '<a class="plan-tag" href="#/' + (l ? 'lesson/' + t : t) + '" style="text-decoration:none">' + esc(label) + '</a>';
      }).join('');
      return '<div class="plan-day">' +
        '<div class="pd-num">день<b>' + day.d + '</b></div>' +
        '<div><h3>' + esc(day.t) + '</h3><p>' + fmt(day.p) + '</p>' +
          '<div class="plan-tags">' + tags + '</div>' +
          '<div class="small muted" style="margin-top:6px">' + fmt(day.note) + '</div>' +
        '</div>' +
      '</div>';
    }).join('');

    return '<div class="fade-in">' +
      '<div class="tool-hero">' +
        '<div><div class="eyebrow">Маршрут</div><h1 class="page-title">План на 14 дней</h1>' +
        '<p class="page-sub">По одному шагу в день, 40–60 минут. Если день пропущен — просто продолжай с того места, где остановился. Важна регулярность, а не скорость. Это маршрут для себя, а не гонка.</p></div>' +
        '<div class="tool-ico">14</div>' +
      '</div>' +
      '<div class="card">' + html + '</div>' +
      '<div class="footer-note"><span>Совет: первые 7 дней — сети, вторые 7 — Linux и практика.</span><span>Прогресс уроков виден в меню слева.</span></div>' +
    '</div>';
  }

  /* ---------- progress dashboard ---------- */
  function progressPage() {
    const total = LESSONS.length;
    const done = completedCount();
    const pct = total ? Math.round((done / total) * 100) : 0;
    const lvl = levelInfo();
    const today = todayCount();
    const goal = state.dailyGoal || 5;
    const days = studyDays();
    const actions = totalActions();
    const streak = state.streak || 0;
    const cardsKnown = (state.cardsKnown || []).length;
    const terminalDone = (state.terminalTasks || []).length;
    const terminalTotal = (window.Terminal && window.Terminal.taskCount) || 12;
    const portsBest = state.portsBest || 0;
    const subnetSolved = state.subnetSolved || 0;
    const subnetAttempts = state.subnetAttempts || 0;
    const examBest = state.examBest || 0;
    const last14 = lastDays(14);
    const maxCount = Math.max(goal, ...last14.map(d => d.count), 1);

    const chart = last14.map((d, i) => {
      const h = Math.max(4, Math.round((d.count / maxCount) * 100));
      const cls = d.count >= goal ? 'goal' : (d.count > 0 ? 'has' : '');
      return '<div class="chart-col' + (i === last14.length - 1 ? ' today' : '') + '" title="' + esc(d.short + ': ' + d.count + ' действий') + '">' +
        '<div class="chart-num">' + (d.count || '') + '</div>' +
        '<div class="chart-track"><i class="' + cls + '" style="height:' + h + '%"></i></div>' +
        '<div class="chart-day">' + esc((i % 2 === 0 || i === last14.length - 1) ? d.label : '') + '</div>' +
      '</div>';
    }).join('');

    const modules = Object.keys(MODULES).map((key, idx) => {
      const m = MODULES[key];
      const ls = LESSONS.filter(l => l.module === key);
      const d = ls.filter(l => isDone(l.id)).length;
      const p = ls.length ? Math.round((d / ls.length) * 100) : 0;
      const avgList = ls.map(l => state.scores[l.id]).filter(v => typeof v === 'number');
      const avg = avgList.length ? Math.round(avgList.reduce((a, b) => a + b, 0) / avgList.length) : 0;
      return '<div class="module-progress">' +
        '<div class="mp-name"><span class="mp-ico">' + String(idx + 1).padStart(2, '0') + '</span><div><b>' + m.title + '</b><span>' + d + ' из ' + ls.length + ' уроков</span></div></div>' +
        '<div class="mp-bar"><i style="width:' + p + '%"></i></div>' +
        '<div class="mp-pct"><b>' + p + '%</b><span>тесты: ' + (avg ? avg + '%' : '—') + '</span></div>' +
      '</div>';
    }).join('');

    const quizRows = LESSONS.map(l => {
      const best = state.scores[l.id] || 0;
      const attempts = state.attempts[l.id] || 0;
      const status = isDone(l.id)
        ? '<span class="badge green">пройден</span>'
        : attempts ? '<span class="badge amber">в процессе</span>' : '<span class="badge">не начат</span>';
      return '<tr>' +
        '<td><span class="muted small">' + String(l.num).padStart(2, '0') + '</span> ' + esc(l.title) + '</td>' +
        '<td><b style="color:' + (best >= 80 ? 'var(--green)' : best ? 'var(--amber)' : 'var(--muted-2)') + '">' + (best ? best + '%' : '—') + '</b></td>' +
        '<td>' + (attempts || '—') + '</td>' +
        '<td>' + status + '</td>' +
      '</tr>';
    }).join('');

    const practice = [
      { icon: '>_', label: 'Виртуальный терминал', value: terminalDone + ' / ' + terminalTotal, pct: terminalTotal ? terminalDone / terminalTotal * 100 : 0 },
      { icon: 'КР', label: 'Карточки', value: cardsKnown + ' / ' + CARDS.length, pct: CARDS.length ? cardsKnown / CARDS.length * 100 : 0 },
      { icon: 'ПТ', label: 'Тренажёр портов', value: portsBest ? portsBest + ' из 10' : 'не пройден', pct: portsBest * 10 },
      { icon: 'ПС', label: 'Задачи по подсетям', value: subnetSolved + ' решено · ' + subnetAttempts + ' попыток', pct: subnetAttempts ? subnetSolved / subnetAttempts * 100 : 0 },
      { icon: 'Т?', label: 'Финальный тест', value: examBest ? examBest + '%' : 'не пройден', pct: examBest }
    ].map(r => '<div class="practice-row">' +
      '<div class="pr-ico">' + r.icon + '</div>' +
      '<div class="pr-body"><div class="pr-top"><b>' + r.label + '</b><span>' + r.value + '</span></div>' +
        '<div class="pr-bar"><i style="width:' + Math.min(100, Math.round(r.pct)) + '%"></i></div></div>' +
    '</div>').join('');

    const feedIcons = { lesson: 'УР', terminal: '>_', cards: 'КР', exam: 'Т?', ports: 'ПТ', subnet: 'ПС' };
    const feed = (state.history || []).length
      ? state.history.slice(0, 12).map(h => '<div class="activity-item">' +
          '<div class="ai-ico">' + (feedIcons[h.type] || '·') + '</div>' +
          '<div class="ai-body"><b>' + esc(h.text) + '</b><span>' + whenText(h.ts) + '</span></div>' +
        '</div>').join('')
      : '<div class="empty-small">Пока нет действий. Начни с любого урока или тренажёра — здесь появится история.</div>';

    const achMini = ACHIEVEMENTS.map(a => {
      const on = (state.achievements || []).includes(a.id);
      return '<div class="ach-mini' + (on ? ' on' : '') + '">' +
        '<span class="am-ico">' + (on ? '✓' : '○') + '</span>' +
        '<div><b>' + a.title + '</b><small>' + a.desc + '</small></div>' +
      '</div>';
    }).join('');

    const info = DESKTOP_INFO;
    const dataPath = info && info.progressFile ? info.progressFile : 'localStorage браузера';

    return '<div class="fade-in">' +
      '<div class="tool-hero progress-hero">' +
        '<div>' +
          '<div class="eyebrow">Личный кабинет</div>' +
          '<h1 class="page-title">Мой прогресс</h1>' +
          '<p class="page-sub">Что уже освоено, где проседает и сколько осталось. Данные обновляются после каждого урока, теста и задания.</p>' +
          '<div class="progress-toolbar">' +
            '<button class="btn btn-sm" type="button" id="exportProgress">Экспорт</button>' +
            '<button class="btn btn-sm" type="button" id="importProgress">Импорт</button>' +
            (DESKTOP ? '<button class="btn btn-sm" type="button" id="openDataFolder">Папка данных</button>' : '') +
          '</div>' +
        '</div>' +
        '<div class="ring-wrap">' +
          '<div class="ring big stamp" style="--p:' + pct + '"><div class="ring-in"><b>' + pct + '%</b><span>курс</span></div></div>' +
          '<div class="ring-label">Уровень <b>' + (lvl.idx + 1) + '</b> · ' + lvl.name + '</div>' +
        '</div>' +
      '</div>' +

      '<div class="grid grid-4">' +
        '<div class="card stat"><div class="s-ico">01</div><div><b>' + done + ' / ' + total + '</b><span>уроков пройдено</span></div></div>' +
        '<div class="card stat"><div class="s-ico">XP</div><div><b>' + state.xp + '</b><span>XP · уровень ' + (lvl.idx + 1) + '</span></div></div>' +
        '<div class="card stat"><div class="s-ico">#</div><div><b>' + days + '</b><span>учебных дней</span></div></div>' +
        '<div class="card stat"><div class="s-ico">·</div><div><b>' + actions + '</b><span>всего действий</span></div></div>' +
      '</div>' +

      '<div class="progress-split">' +
        '<div class="card chart-card">' +
          '<div class="card-head"><div><h3>Активность</h3><span>последние 14 дней</span></div><span class="badge violet">' + actions + ' действий</span></div>' +
          '<div class="chart">' + chart + '</div>' +
          '<div class="chart-legend"><span><i class="lg-cyan"></i> есть действия</span><span><i class="lg-green"></i> цель дня выполнена</span><span><i class="lg-empty"></i> пусто</span></div>' +
        '</div>' +
        '<div class="card goal-card">' +
          '<div class="goal-head"><div><div class="eyebrow">Цель дня</div><h3>' + today + ' / ' + goal + '</h3></div><span class="goal-streak">' + streak + ' дн.</span></div>' +
          '<div class="bar"><i style="width:' + Math.min(100, Math.round(today / goal * 100)) + '%"></i></div>' +
          '<p>' + (today >= goal ? 'Цель выполнена. Можно остановиться или продолжить — прогресс уже записан.' : 'До цели осталось ' + (goal - today) + '. Один тест, карточка или задание — уже шаг вперёд.') + '</p>' +
          '<div class="goal-edit"><span>Цель:</span><button type="button" data-goal="-1" aria-label="Уменьшить цель">−</button><b>' + goal + '</b><button type="button" data-goal="1" aria-label="Увеличить цель">+</button><span>действий в день</span></div>' +
        '</div>' +
      '</div>' +

      '<div class="card" style="margin-top:18px">' +
        '<div class="card-head"><div><h3>Модули</h3><span>прогресс и средний результат тестов</span></div><span class="badge">' + total + ' уроков</span></div>' +
        modules +
      '</div>' +

      '<div class="grid grid-2" style="margin-top:18px">' +
        '<div class="card">' +
          '<div class="card-head"><div><h3>Результаты тестов</h3><span>лучший результат по каждому уроку</span></div></div>' +
          '<div class="table-scroll"><div class="table-wrap" style="margin:0"><table class="mini-table"><thead><tr><th>Урок</th><th>Лучший</th><th>Попыток</th><th>Статус</th></tr></thead><tbody>' + quizRows + '</tbody></table></div></div>' +
        '</div>' +
        '<div class="card">' +
          '<div class="card-head"><div><h3>Практика</h3><span>не только теория</span></div></div>' +
          practice +
          '<div class="practice-note">Карточки и тренажёры можно проходить повторно — это не портит статистику.</div>' +
        '</div>' +
      '</div>' +

      '<div class="grid grid-2" style="margin-top:18px">' +
        '<div class="card">' +
          '<div class="card-head"><div><h3>Последние действия</h3><span>история этого курса</span></div></div>' +
          '<div class="activity-feed">' + feed + '</div>' +
        '</div>' +
        '<div class="card">' +
          '<div class="card-head"><div><h3>Достижения</h3><span>' + (state.achievements || []).length + ' из ' + ACHIEVEMENTS.length + '</span></div></div>' +
          '<div class="ach-grid">' + achMini + '</div>' +
        '</div>' +
      '</div>' +

      '<div class="card data-card">' +
        '<div class="data-head">' +
          '<div class="mc-ico">Ф</div>' +
          '<div><h3>Где хранятся данные</h3><p>' + (DESKTOP ? 'Файл прогресса лежит на этом компьютере и никуда не отправляется. Приложение сохраняет его после каждого действия.' : 'Прогресс хранится в localStorage этого браузера.') + '</p></div>' +
        '</div>' +
        '<div class="path-box"><code>' + esc(dataPath) + '</code><button type="button" class="btn btn-sm" data-copy-path>Копировать путь</button></div>' +
        '<div class="small muted" style="margin-top:8px">' + (DESKTOP ? 'Рядом создаётся резервная копия progress.backup.json. Экспорт в JSON можно перенести на другой компьютер.' : 'Для переноса используй экспорт в JSON.') + '</div>' +
      '</div>' +
    '</div>';
  }

  function applyImportedState(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      toast('Не удалось прочитать файл прогресса', 'warn');
      return;
    }
    state = normalizeState(data);
    refreshStreak();
    save();
    checkAchievements(true);
    toast('Прогресс импортирован');
    route();
  }

  function initProgress(view) {
    const exportBtn = view.querySelector('#exportProgress');
    if (exportBtn) exportBtn.addEventListener('click', async () => {
      if (DESKTOP) {
        const r = await DESKTOP.exportState(state);
        if (r && r.ok) toast('Экспортировано: ' + r.path);
        else if (r && !r.canceled) toast('Не удалось экспортировать: ' + (r.error || 'ошибка'), 'warn');
        return;
      }
      const payload = { app: 'ITC-Course', version: 2, exportedAt: new Date().toISOString(), state: state };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'progress-' + dateStr(new Date()) + '.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 3000);
      toast('Файл прогресса сохранён');
    });

    const importBtn = view.querySelector('#importProgress');
    if (importBtn) importBtn.addEventListener('click', async () => {
      if (DESKTOP) {
        const r = await DESKTOP.importState();
        if (!r || r.canceled) return;
        if (!r.ok) { toast(r.error || 'Ошибка импорта', 'warn'); return; }
        applyImportedState(r.data);
        return;
      }
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json,application/json';
      input.addEventListener('change', () => {
        const file = input.files && input.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(String(reader.result));
            applyImportedState(parsed && parsed.state ? parsed.state : parsed);
          } catch (e) {
            toast('Файл не похож на JSON', 'warn');
          }
        };
        reader.readAsText(file);
      });
      input.click();
    });

    const folder = view.querySelector('#openDataFolder');
    if (folder) folder.addEventListener('click', async () => {
      const r = await DESKTOP.openDataFolder();
      if (r && r.ok) toast('Открыта папка данных');
      else toast('Не удалось открыть папку', 'warn');
    });

    view.querySelectorAll('[data-goal]').forEach(btn => {
      btn.addEventListener('click', () => {
        const d = Number(btn.dataset.goal) || 0;
        state.dailyGoal = Math.min(20, Math.max(1, (state.dailyGoal || 5) + d));
        save();
        checkAchievements(false);
        route();
      });
    });

    const copy = view.querySelector('[data-copy-path]');
    if (copy) copy.addEventListener('click', () => {
      const path = DESKTOP_INFO && DESKTOP_INFO.progressFile ? DESKTOP_INFO.progressFile : 'localStorage';
      if (DESKTOP && DESKTOP.copyText) {
        DESKTOP.copyText(path).then(r => {
          if (r && r.ok) toast('Путь скопирован');
          else toast('Не удалось скопировать', 'warn');
        });
        return;
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(path).then(() => toast('Путь скопирован')).catch(() => toast('Не удалось скопировать', 'warn'));
      } else {
        toast('Путь: ' + path);
      }
    });
  }

  /* ---------- glossary ---------- */
  function glossaryPage() {
    const cats = ['Все'].concat(Array.from(new Set(GLOSSARY.map(g => g.cat))));
    return '<div class="fade-in">' +
      '<div class="tool-hero">' +
        '<div><div class="eyebrow">Без умных слов</div><h1 class="page-title">Словарь</h1>' +
        '<p class="page-sub">Все термины курса простыми словами. Если встретил незнакомое слово — ищи здесь, а не в интернете.</p></div>' +
        '<div class="tool-ico">СЛ</div>' +
      '</div>' +
      '<div class="glossary-toolbar">' +
        '<input class="input glossary-search" id="glossarySearch" type="search" placeholder="Найти термин: DNS, маска, порт, chmod…" autocomplete="off">' +
        '<div class="pill-row" id="glossaryCats">' +
          cats.map(c => '<button class="btn btn-sm' + (c === 'Все' ? ' btn-primary' : '') + '" type="button" data-cat="' + esc(c) + '">' + esc(c) + '</button>').join('') +
        '</div>' +
      '</div>' +
      '<div class="small muted" id="glossaryCount" style="margin:10px 0 14px"></div>' +
      '<div class="glossary-grid" id="glossaryGrid"></div>' +
      '<div class="footer-note"><span>Словарь — часть курса, а не отдельная энциклопедия.</span><span>Всего терминов: ' + GLOSSARY.length + '</span></div>' +
    '</div>';
  }

  function initGlossary(view) {
    const grid = view.querySelector('#glossaryGrid');
    const input = view.querySelector('#glossarySearch');
    const count = view.querySelector('#glossaryCount');
    const cats = view.querySelector('#glossaryCats');
    if (!grid) return;
    let cat = 'Все';

    function render() {
      const q = (input.value || '').trim().toLowerCase();
      const list = GLOSSARY.filter(g => {
        const okCat = cat === 'Все' || g.cat === cat;
        const okText = !q || (g.term + ' ' + g.simple + ' ' + g.example).toLowerCase().includes(q);
        return okCat && okText;
      });
      count.textContent = 'Найдено: ' + list.length + ' из ' + GLOSSARY.length;
      if (!list.length) {
        grid.innerHTML = '<div class="empty-small" style="grid-column:1/-1">Ничего не найдено. Попробуй другое слово или выбери категорию «Все».</div>';
        return;
      }
      grid.innerHTML = list.map(g =>
        '<div class="term-card">' +
          '<div class="term-top"><span class="term-name">' + fmt(g.term) + '</span><span class="badge">' + esc(g.cat) + '</span></div>' +
          '<div class="term-simple">' + fmt(g.simple) + '</div>' +
          '<div class="term-example"><b>Например:</b> ' + fmt(g.example) + '</div>' +
        '</div>'
      ).join('');
    }

    input.addEventListener('input', render);
    cats.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        cat = btn.dataset.cat;
        cats.querySelectorAll('button').forEach(b => b.classList.remove('btn-primary'));
        btn.classList.add('btn-primary');
        render();
      });
    });
    render();
  }

  /* ---------- route ---------- */
  function parseHash() {
    const h = (location.hash || '').replace(/^#\/?/, '');
    const parts = h.split('/');
    return { name: parts[0] || 'home', arg: parts[1] || null };
  }

  function route() {
    if (cleanupFn) { try { cleanupFn(); } catch (e) {} cleanupFn = null; }
    currentRoute = parseHash();
    const view = document.getElementById('view');
    const name = currentRoute.name;
    let html = '';

    if (name === 'lesson') html = lessonPage(currentRoute.arg);
    else if (name === 'progress') html = progressPage();
    else if (name === 'glossary') html = glossaryPage();
    else if (name === 'ports' && window.Tools) html = window.Tools.portsPage();
    else if (name === 'subnet' && window.Tools) html = window.Tools.subnetPage();
    else if (name === 'terminal' && window.Tools) html = window.Tools.terminalPage();
    else if (name === 'cards' && window.Tools) html = window.Tools.cardsPage();
    else if (name === 'exam') html = examPage();
    else if (name === 'cheat') html = cheatPage();
    else if (name === 'plan') html = planPage();
    else { currentRoute = { name: 'home', arg: null }; html = homePage(); }

    view.innerHTML = html;
    renderSidebar();
    renderTopbar();
    closeMenu();
    window.scrollTo({ top: 0, behavior: 'auto' });

    if (name === 'lesson') initLesson(currentRoute.arg);
    else if (name === 'progress') initProgress(view);
    else if (name === 'glossary') initGlossary(view);
    else if (name === 'exam') initExam();
    else if (window.Tools && ['ports', 'subnet', 'terminal', 'cards'].includes(name)) {
      window.Tools.initPage(name, view);
    }

    if (name === 'cheat') {
      const p = document.getElementById('printCheat');
      if (p) p.addEventListener('click', () => window.print());
    }

    bindCopy(view);
    document.title = routeTitle() + ' · Сети и Linux';
  }

  /* ---------- boot ---------- */
  window.App = {
    get state() { return state; },
    save: save,
    toast: toast,
    addXp: addXp,
    logActivity: logActivity,
    refreshStreak: refreshStreak,
    todayCount: todayCount,
    checkAchievements: checkAchievements,
    renderSidebar: renderSidebar,
    renderTopbar: renderTopbar,
    isDone: isDone,
    fmt: fmt,
    esc: esc,
    levelInfo: levelInfo
  };

  if (DESKTOP) document.body.classList.add('desktop');
  refreshStreak();
  save();
  checkAchievements(true);

  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.id = 'overlay';
  document.body.appendChild(overlay);
  overlay.addEventListener('click', closeMenu);

  window.addEventListener('hashchange', route);
  if (!location.hash) location.hash = '#/home';
  route();

  if (DESKTOP && !state.desktopWelcomed) {
    state.desktopWelcomed = true;
    save();
    setTimeout(() => toast('Прогресс сохраняется в файл на этом компьютере'), 1100);
  }
})();
