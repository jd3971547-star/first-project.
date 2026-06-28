/* =============================================================
 * Fairy Diary — Magical To-Do List
 * Vanilla JS, no frameworks. State persisted to localStorage.
 * =============================================================*/

(function () {
  'use strict';

  // ---------- State ----------
  const STORAGE_KEY = 'fairy-diary-tasks-v1';
  /** @type {{id:string,text:string,done:boolean,createdAt:number}[]} */
  let tasks = loadTasks();
  let filter = 'all'; // 'all' | 'active' | 'completed'
  let search = '';
  let editingId = null;

  // ---------- Element refs ----------
  const $ = (sel) => document.querySelector(sel);
  const listEl = $('#task-list');
  const emptyEl = $('#empty-state');
  const formEl = $('#add-form');
  const inputEl = $('#task-input');
  const searchEl = $('#search-input');
  const dateEl = $('#datetime');
  const quoteEl = $('#quote');
  const totalEl = $('#stat-total');
  const activeEl = $('#stat-active');
  const doneEl = $('#stat-completed');
  const progressFill = $('#progress-fill');
  const progressText = $('#progress-text');
  const clearBtn = $('#clear-completed');
  const filterBtns = document.querySelectorAll('.filter');

  // ---------- Storage ----------
  function loadTasks() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (_) { return []; }
  }
  function saveTasks() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }

  // ---------- Utilities ----------
  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

  // ---------- Rendering ----------
  function render() {
    const q = search.trim().toLowerCase();
    const visible = tasks.filter((t) => {
      if (filter === 'active' && t.done) return false;
      if (filter === 'completed' && !t.done) return false;
      if (q && !t.text.toLowerCase().includes(q)) return false;
      return true;
    });

    listEl.innerHTML = '';
    visible.forEach((t) => listEl.appendChild(renderTask(t)));

    emptyEl.hidden = visible.length !== 0;
    if (visible.length === 0) {
      const sub = emptyEl.querySelector('.empty-sub');
      sub.textContent = tasks.length === 0
        ? 'Plant a tiny seed of intention above and watch it bloom.'
        : 'No wishes match this spell. Try another filter or search.';
    }

    updateStats();
  }

  function renderTask(t) {
    const li = document.createElement('li');
    li.className = 'task' + (t.done ? ' completed' : '');
    li.dataset.id = t.id;

    // checkbox
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.className = 'checkbox';
    cb.checked = t.done;
    cb.setAttribute('aria-label', t.done ? 'Mark as not done' : 'Mark as done');
    cb.addEventListener('change', () => toggleTask(t.id));
    li.appendChild(cb);

    // text or editor
    if (editingId === t.id) {
      const editor = document.createElement('input');
      editor.type = 'text';
      editor.className = 'task-edit';
      editor.value = t.text;
      editor.maxLength = 160;
      editor.setAttribute('aria-label', 'Edit task');
      editor.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') commitEdit(t.id, editor.value);
        else if (e.key === 'Escape') { editingId = null; render(); }
      });
      editor.addEventListener('blur', () => commitEdit(t.id, editor.value));
      li.appendChild(editor);
      setTimeout(() => { editor.focus(); editor.select(); }, 0);
    } else {
      const span = document.createElement('span');
      span.className = 'task-text';
      span.textContent = t.text;
      span.tabIndex = 0;
      span.setAttribute('role', 'button');
      span.setAttribute('aria-label', 'Double-click or press Enter to edit');
      span.addEventListener('dblclick', () => { editingId = t.id; render(); });
      span.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { editingId = t.id; render(); }
      });
      li.appendChild(span);
    }

    // actions
    const actions = document.createElement('div');
    actions.className = 'task-actions';

    const editBtn = document.createElement('button');
    editBtn.className = 'icon-btn';
    editBtn.type = 'button';
    editBtn.innerHTML = '✎';
    editBtn.title = 'Edit';
    editBtn.setAttribute('aria-label', 'Edit task');
    editBtn.addEventListener('click', () => { editingId = t.id; render(); });
    actions.appendChild(editBtn);

    const delBtn = document.createElement('button');
    delBtn.className = 'icon-btn delete';
    delBtn.type = 'button';
    delBtn.innerHTML = '✕';
    delBtn.title = 'Delete';
    delBtn.setAttribute('aria-label', 'Delete task');
    delBtn.addEventListener('click', () => removeTaskAnimated(t.id, li));
    actions.appendChild(delBtn);

    li.appendChild(actions);
    return li;
  }

  function updateStats() {
    const total = tasks.length;
    const done = tasks.filter((t) => t.done).length;
    const active = total - done;
    totalEl.textContent = total;
    doneEl.textContent = done;
    activeEl.textContent = active;
    const pct = total === 0 ? 0 : Math.round((done / total) * 100);
    progressFill.style.width = pct + '%';
    progressText.textContent = pct + '%';
  }

  // ---------- Actions ----------
  function addTask(text) {
    const clean = text.trim();
    if (!clean) return;
    tasks.unshift({ id: uid(), text: clean, done: false, createdAt: Date.now() });
    saveTasks();
    render();
  }
  function toggleTask(id) {
    const t = tasks.find((x) => x.id === id);
    if (!t) return;
    t.done = !t.done;
    saveTasks();
    render();
  }
  function commitEdit(id, value) {
    const t = tasks.find((x) => x.id === id);
    if (!t) return;
    const clean = value.trim();
    if (clean) t.text = clean;
    editingId = null;
    saveTasks();
    render();
  }
  function removeTaskAnimated(id, li) {
    if (li) {
      li.classList.add('removing');
      setTimeout(() => {
        tasks = tasks.filter((t) => t.id !== id);
        saveTasks(); render();
      }, 280);
    } else {
      tasks = tasks.filter((t) => t.id !== id);
      saveTasks(); render();
    }
  }
  function clearCompleted() {
    const nodes = listEl.querySelectorAll('.task.completed');
    nodes.forEach((n) => n.classList.add('removing'));
    setTimeout(() => {
      tasks = tasks.filter((t) => !t.done);
      saveTasks(); render();
    }, 300);
  }

  // ---------- Events ----------
  formEl.addEventListener('submit', (e) => {
    e.preventDefault();
    addTask(inputEl.value);
    inputEl.value = '';
    inputEl.focus();
  });

  searchEl.addEventListener('input', (e) => {
    search = e.target.value;
    render();
  });

  filterBtns.forEach((b) => {
    b.addEventListener('click', () => {
      filterBtns.forEach((x) => { x.classList.remove('active'); x.setAttribute('aria-selected', 'false'); });
      b.classList.add('active'); b.setAttribute('aria-selected', 'true');
      filter = b.dataset.filter;
      render();
    });
  });

  clearBtn.addEventListener('click', clearCompleted);

  // Button ripple effect
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn');
    if (!btn) return;
    const r = btn.getBoundingClientRect();
    btn.style.setProperty('--rx', ((e.clientX - r.left) / r.width) * 100 + '%');
    btn.style.setProperty('--ry', ((e.clientY - r.top) / r.height) * 100 + '%');
    btn.classList.add('rippling');
    setTimeout(() => btn.classList.remove('rippling'), 500);
  });

  // ---------- Date/time ----------
  function updateDateTime() {
    const now = new Date();
    const date = now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
    const time = now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    dateEl.textContent = `🌙 ${date} · ${time}`;
  }
  updateDateTime();
  setInterval(updateDateTime, 30 * 1000);

  // ---------- Quotes ----------
  const QUOTES = [
    '"Believe in your sparkle — even small wings carry far."',
    '"Every wish begins with a single whisper."',
    '"Tend your garden of intentions; magic grows where you water it."',
    '"Tiny stars together light the whole sky."',
    '"A gentle step today is a giant leap in fairyland."',
    '"Done is more enchanting than perfect."',
    '"Let your to-do list bloom like wildflowers."',
    '"Even fairies make lists — that is their secret."'
  ];
  quoteEl.textContent = QUOTES[Math.floor(Math.random() * QUOTES.length)];

  // ---------- Decorations: stars, fireflies, petals ----------
  function spawnStars(n) {
    const wrap = document.querySelector('.stars');
    for (let i = 0; i < n; i++) {
      const s = document.createElement('div');
      s.className = 'star';
      s.style.top = Math.random() * 100 + '%';
      s.style.left = Math.random() * 100 + '%';
      s.style.animationDelay = (Math.random() * 3) + 's';
      s.style.opacity = (0.4 + Math.random() * 0.6).toString();
      wrap.appendChild(s);
    }
  }
  function spawnFireflies(n) {
    const wrap = document.querySelector('.fireflies');
    for (let i = 0; i < n; i++) {
      const f = document.createElement('div');
      f.className = 'firefly';
      f.style.top = (40 + Math.random() * 60) + '%';
      f.style.left = Math.random() * 100 + '%';
      f.style.animationDelay = (Math.random() * 6) + 's, ' + (Math.random() * 2) + 's';
      f.style.animationDuration = (10 + Math.random() * 10) + 's, ' + (1.6 + Math.random() * 2) + 's';
      wrap.appendChild(f);
    }
  }
  function spawnPetal() {
    const wrap = document.querySelector('.petals');
    const petal = document.createElement('span');
    petal.className = 'petal';
    const glyphs = ['❀', '✿', '❁', '✾', '✦'];
    petal.textContent = glyphs[Math.floor(Math.random() * glyphs.length)];
    petal.style.left = Math.random() * 100 + 'vw';
    petal.style.fontSize = (12 + Math.random() * 16) + 'px';
    const colors = ['#ffc8dd', '#cdb4db', '#bde0fe', '#caffbf', '#ffd6a5'];
    petal.style.color = colors[Math.floor(Math.random() * colors.length)];
    const dur = 10 + Math.random() * 10;
    petal.style.animationDuration = dur + 's';
    wrap.appendChild(petal);
    setTimeout(() => petal.remove(), dur * 1000);
  }

  spawnStars(60);
  spawnFireflies(14);
  setInterval(spawnPetal, 1200);

  // ---------- Initial render ----------
  render();
})();
