(() => {
  'use strict';

  const SECTIONS = window.ZADACHKINO_SECTIONS || [];
  const TASKS = window.ZADACHKINO_TASKS || [];
  const STORAGE_KEY = 'zadachkino-progress-v2';
  const sectionById = Object.fromEntries(SECTIONS.map((section) => [section.id, section]));
  const taskById = Object.fromEntries(TASKS.map((task) => [task.id, task]));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const els = {
    headerProgress: $('#headerProgress'),
    headerProgressLink: $('#headerProgressLink'),
    topicTabs: $('#topicTabs'),
    progressRing: $('#progressRing'),
    progressPercent: $('#progressPercent'),
    progressSolved: $('#progressSolved'),
    progressTotal: $('#progressTotal'),
    progressLeft: $('#progressLeft'),
    firstTry: $('#firstTry'),
    resetProgressBtn: $('#resetProgressBtn'),
    resetDialog: $('#resetDialog'),
    taskList: $('#taskList'),
    topicCount: $('#topicCount'),
    taskCard: $('#taskCard'),
    mobileTaskSelect: $('#mobileTaskSelect'),
    mobileCount: $('#mobileCount'),
    mobilePrev: $('#mobilePrev'),
    mobileNext: $('#mobileNext'),
    prevBtn: $('#prevBtn'),
    nextBtn: $('#nextBtn'),
    prevLabel: $('#prevLabel'),
    nextLabel: $('#nextLabel'),
    taskPosition: $('#taskPosition'),
    startBtn: $('#startBtn'),
    randomBtn: $('#randomBtn'),
    confettiLayer: $('#confettiLayer')
  };

  const state = {
    activeSection: 'all',
    currentId: null,
    progress: loadProgress(),
    drafts: {},
    choice: null,
    feedback: null,
    showSolution: false,
    showHint: false
  };

  /* ---------- Хранилище ---------- */

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};

      const clean = {};
      TASKS.forEach((task) => {
        const entry = parsed[String(task.id)];
        if (!entry || typeof entry !== 'object') return;
        const solved = entry.solved === true;
        const wrong = Number.isFinite(entry.wrong) ? Math.max(0, Math.floor(entry.wrong)) : 0;
        if (solved || wrong > 0) clean[task.id] = { solved, wrong };
      });
      return clean;
    } catch (error) {
      return {};
    }
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress));
    } catch (error) {
      /* Если браузер запретил хранилище, тренажёр продолжит работать без сохранения. */
    }
  }

  function getEntry(id) {
    return state.progress[id] || { solved: false, wrong: 0 };
  }

  function getSolvedCount(sectionId = null) {
    return TASKS.reduce((count, task) => {
      if (sectionId && task.section !== sectionId) return count;
      return count + (state.progress[task.id]?.solved ? 1 : 0);
    }, 0);
  }

  function getFilteredTasks() {
    return state.activeSection === 'all'
      ? TASKS
      : TASKS.filter((task) => task.section === state.activeSection);
  }

  function getCurrentTask() {
    return taskById[state.currentId] || null;
  }

  /* ---------- Утилиты ---------- */

  function escapeHtml(value) {
    return String(value)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function difficultyLabel(level) {
    if (level >= 3) return 'Сложная';
    if (level === 2) return 'Средняя';
    return 'Лёгкая';
  }

  function normalizeNumbers(raw) {
    const matches = String(raw).match(/-?\d+(?:[.,]\d+)?/g) || [];
    return matches
      .map((value) => Number(value.replace(',', '.')))
      .filter(Number.isFinite);
  }

  function setHash(id) {
    try {
      history.replaceState(null, '', `#task-${id}`);
    } catch (error) {
      /* ignore */
    }
  }

  function readHashId() {
    const match = window.location.hash.match(/^#task-(\d+)$/);
    if (!match) return null;
    const id = Number(match[1]);
    return taskById[id] ? id : null;
  }

  function scrollToElement(element, block = 'start') {
    if (!element) return;
    element.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block
    });
  }

  function scrollToTrainer() {
    const trainer = $('#tasks');
    if (trainer) scrollToElement(trainer, 'start');
  }

  function showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    document.body.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('is-visible'));
    window.setTimeout(() => {
      toast.classList.remove('is-visible');
      window.setTimeout(() => toast.remove(), 260);
    }, 2500);
  }

  function burstConfetti() {
    if (reduceMotion || !els.confettiLayer) return;
    const colors = ['#ef6a4c', '#ffc857', '#25a98d', '#5aa7f7', '#8b7cf6', '#dd6494'];
    for (let i = 0; i < 38; i += 1) {
      const piece = document.createElement('span');
      piece.className = 'confetti-piece';
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.background = colors[i % colors.length];
      piece.style.setProperty('--drift', `${(Math.random() - 0.5) * 240}px`);
      piece.style.setProperty('--spin', `${Math.random() * 900 - 450}deg`);
      piece.style.setProperty('--delay', `${Math.random() * 0.18}s`);
      piece.style.setProperty('--duration', `${1.15 + Math.random() * 0.75}s`);
      piece.style.width = `${6 + Math.random() * 7}px`;
      piece.style.height = `${10 + Math.random() * 9}px`;
      piece.style.borderRadius = Math.random() > 0.6 ? '50%' : '3px';
      els.confettiLayer.appendChild(piece);
      window.setTimeout(() => piece.remove(), 2400);
    }
  }

  /* ---------- Иллюстрации ---------- */

  function candlesSvg() {
    const colors = ['#ef6a4c', '#ffc857', '#25a98d', '#5aa7f7', '#8b7cf6', '#dd6494', '#ff964f'];
    const candles = colors.map((color, index) => {
      const height = 58 + ((index * 13) % 34);
      const x = 42 + index * 52;
      const y = 172 - height;
      return `
        <g>
          <rect x="${x}" y="${y}" width="21" height="${height}" rx="8" fill="${color}"/>
          <rect x="${x + 6}" y="${y + 8}" width="9" height="${height - 16}" rx="4" fill="#ffffff" opacity=".28"/>
          <line x1="${x + 10.5}" y1="${y}" x2="${x + 10.5}" y2="${y - 5}" stroke="#6f5846" stroke-width="2"/>
          <ellipse class="flame" cx="${x + 10.5}" cy="${y - 17}" rx="7" ry="13" fill="#ffb23f"/>
          <ellipse class="flame-core" cx="${x + 10.5}" cy="${y - 13}" rx="3.5" ry="7.5" fill="#fff2a8"/>
        </g>`;
    }).join('');

    return `
      <svg viewBox="0 0 420 205" role="img" aria-label="Семь горящих свечей">
        ${candles}
        <line x1="22" y1="176" x2="400" y2="176" stroke="#d9cbb8" stroke-width="4" stroke-linecap="round"/>
      </svg>`;
  }

  function chainSvg() {
    const links = Array.from({ length: 6 }, (_, index) => {
      const cx = 44 + index * 52;
      const cut = index === 1 || index === 2;
      return `
        <ellipse cx="${cx}" cy="101" rx="30" ry="18" fill="${cut ? '#fff0ea' : '#fff8ed'}" stroke="${cut ? '#d95338' : '#b27a43'}" stroke-width="9" stroke-dasharray="${cut ? '8 6' : '0'}"/>
        <ellipse cx="${cx}" cy="101" rx="30" ry="18" fill="none" stroke="#ffffff" stroke-width="2" opacity=".35"/>`;
    }).join('');

    return `
      <svg viewBox="0 0 380 175" role="img" aria-label="Цепочка из шести звеньев, два соседних звена распилены">
        ${links}
        <path d="M126 44 L126 62" stroke="#d95338" stroke-width="3" stroke-linecap="round" stroke-dasharray="4 4"/>
        <path d="M178 44 L178 62" stroke="#d95338" stroke-width="3" stroke-linecap="round" stroke-dasharray="4 4"/>
        <text x="152" y="34" text-anchor="middle" font-size="14" font-family="Nunito, sans-serif" font-weight="800" fill="#c84b31">распилены</text>
      </svg>`;
  }

  function buildingSvg() {
    const floors = [];
    for (let floor = 10; floor >= 1; floor -= 1) {
      const y = 34 + (10 - floor) * 28;
      floors.push(`
        <g>
          <rect x="222" y="${y}" width="126" height="27" fill="${floor % 2 === 0 ? '#fff5eb' : '#ffecde'}" stroke="#f1d9c9" stroke-width="1.5"/>
          <rect x="238" y="${y + 6}" width="22" height="14" rx="4" fill="#ffe29a" stroke="#e9bf61" stroke-width="1.5"/>
          <rect x="278" y="${y + 6}" width="22" height="14" rx="4" fill="#ffe29a" stroke="#e9bf61" stroke-width="1.5"/>
          <rect x="318" y="${y + 6}" width="15" height="14" rx="4" fill="#fff8e6" stroke="#e9bf61" stroke-width="1.5"/>
          <text x="204" y="${y + 19}" text-anchor="end" font-size="16" font-family="Nunito, sans-serif" font-weight="800" fill="#5b6280">${floor}</text>
        </g>`);
    }

    return `
      <svg viewBox="0 0 390 342" role="img" aria-label="Десятиэтажный дом с номерами этажей">
        <polygon points="216,31 285,4 354,31" fill="#ef6a4c"/>
        <rect x="222" y="30" width="126" height="283" fill="#fff9f3" stroke="#e8cdbd" stroke-width="2"/>
        ${floors.join('')}
        <rect x="270" y="274" width="30" height="39" rx="6" fill="#8f6f5d"/>
        <circle cx="294" cy="294" r="2.5" fill="#ffd36a"/>
        <line x1="200" y1="313" x2="370" y2="313" stroke="#d9cbb8" stroke-width="4" stroke-linecap="round"/>
      </svg>`;
  }

  function gridSvg() {
    return `
      <svg viewBox="0 0 300 230" role="img" aria-label="Квадрат, разделённый на четыре маленьких квадрата">
        <rect x="58" y="30" width="184" height="184" rx="14" fill="#eef7ff" stroke="#4e96e8" stroke-width="9"/>
        <line x1="150" y1="30" x2="150" y2="214" stroke="#4e96e8" stroke-width="7"/>
        <line x1="58" y1="122" x2="242" y2="122" stroke="#4e96e8" stroke-width="7"/>
        <circle cx="104" cy="76" r="5" fill="#ffc857"/>
        <circle cx="196" cy="76" r="5" fill="#ef6a4c"/>
        <circle cx="104" cy="168" r="5" fill="#25a98d"/>
        <circle cx="196" cy="168" r="5" fill="#8b7cf6"/>
      </svg>`;
  }

  function snailSvg() {
    return `
      <svg viewBox="0 0 430 270" role="img" aria-label="Путь улитки: 2 сантиметра на север, 3 на восток, 2 на юг и 3 на запад">
        <defs>
          <marker id="snail-arrow" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto">
            <path d="M1 1 L8 4.5 L1 8" fill="none" stroke="#2aa5c4" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
          </marker>
        </defs>

        <g transform="translate(355 53)" font-family="Nunito, sans-serif" font-weight="800" font-size="13" fill="#72809b" text-anchor="middle">
          <line x1="0" y1="-24" x2="0" y2="24" stroke="#d9e6ef" stroke-width="3"/>
          <line x1="-24" y1="0" x2="24" y2="0" stroke="#d9e6ef" stroke-width="3"/>
          <text x="0" y="-31">С</text>
          <text x="0" y="42">Ю</text>
          <text x="-35" y="4">З</text>
          <text x="35" y="4">В</text>
          <circle cx="0" cy="0" r="4" fill="#2aa5c4"/>
        </g>

        <line x1="128" y1="204" x2="128" y2="140" stroke="#2aa5c4" stroke-width="4" stroke-linecap="round" marker-end="url(#snail-arrow)"/>
        <line x1="128" y1="140" x2="222" y2="140" stroke="#2aa5c4" stroke-width="4" stroke-linecap="round" marker-end="url(#snail-arrow)"/>
        <line x1="222" y1="140" x2="222" y2="204" stroke="#2aa5c4" stroke-width="4" stroke-linecap="round" marker-end="url(#snail-arrow)"/>
        <line x1="222" y1="204" x2="128" y2="204" stroke="#2aa5c4" stroke-width="4" stroke-linecap="round" marker-end="url(#snail-arrow)"/>

        <text x="110" y="173" text-anchor="end" font-family="Nunito, sans-serif" font-size="13" font-weight="700" fill="#2f8ca3">2 см</text>
        <text x="175" y="130" text-anchor="middle" font-family="Nunito, sans-serif" font-size="13" font-weight="700" fill="#2f8ca3">3 см</text>
        <text x="242" y="176" font-family="Nunito, sans-serif" font-size="13" font-weight="700" fill="#2f8ca3">2 см</text>
        <text x="175" y="225" text-anchor="middle" font-family="Nunito, sans-serif" font-size="13" font-weight="700" fill="#2f8ca3">3 см</text>

        <circle cx="128" cy="204" r="9" fill="#ffc857" stroke="#ffffff" stroke-width="3"/>
        <text x="100" y="227" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="800" font-size="16" fill="#34405f">A</text>
        <text x="169" y="236" text-anchor="middle" font-size="29" aria-hidden="true">🐌</text>
      </svg>`;
  }

  function scaleOrangesSvg() {
    return `
      <svg viewBox="0 0 440 272" role="img" aria-label="На весах слева два апельсина, справа один апельсин и гиря 200 граммов">
        <line x1="70" y1="84" x2="370" y2="84" stroke="#6f5846" stroke-width="7" stroke-linecap="round"/>
        <circle cx="220" cy="84" r="9" fill="#ef6a4c"/>
        <polygon points="220,92 194,210 246,210" fill="#fff0ea" stroke="#ef6a4c" stroke-width="4" stroke-linejoin="round"/>
        <rect x="184" y="208" width="72" height="14" rx="7" fill="#6f5846"/>

        <line x1="100" y1="86" x2="60" y2="154" stroke="#b7a391" stroke-width="2.5"/>
        <line x1="140" y1="86" x2="180" y2="154" stroke="#b7a391" stroke-width="2.5"/>
        <rect x="50" y="154" width="140" height="12" rx="6" fill="#8d725d"/>
        <path d="M66 166 Q120 196 174 166" fill="none" stroke="#8d725d" stroke-width="7" stroke-linecap="round"/>

        <line x1="300" y1="86" x2="260" y2="154" stroke="#b7a391" stroke-width="2.5"/>
        <line x1="340" y1="86" x2="380" y2="154" stroke="#b7a391" stroke-width="2.5"/>
        <rect x="250" y="154" width="140" height="12" rx="6" fill="#8d725d"/>
        <path d="M266 166 Q320 196 374 166" fill="none" stroke="#8d725d" stroke-width="7" stroke-linecap="round"/>

        <g>
          <circle cx="94" cy="136" r="19" fill="#ff9f43"/>
          <circle cx="132" cy="136" r="19" fill="#ffae52"/>
          <path d="M94 119 q4 -12 15 -9" fill="none" stroke="#3b9a66" stroke-width="4" stroke-linecap="round"/>
          <path d="M132 119 q4 -12 15 -9" fill="none" stroke="#3b9a66" stroke-width="4" stroke-linecap="round"/>
        </g>

        <g>
          <circle cx="304" cy="136" r="19" fill="#ff9f43"/>
          <path d="M304 119 q4 -12 15 -9" fill="none" stroke="#3b9a66" stroke-width="4" stroke-linecap="round"/>
          <rect x="334" y="119" width="56" height="39" rx="8" fill="#6f7890"/>
          <rect x="341" y="113" width="42" height="10" rx="5" fill="#8b95ae"/>
          <text x="362" y="145" text-anchor="middle" font-family="Nunito, sans-serif" font-size="15" font-weight="800" fill="#ffffff">200 г</text>
        </g>
      </svg>`;
  }

  function alphabetHtml() {
    const letters = Array.from('АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ');
    return `
      <div class="alphabet-grid" role="table" aria-label="Русский алфавит с номерами букв">
        ${letters.map((letter, index) => `
          <span class="alphabet-cell" role="row">
            <span class="alphabet-letter" role="cell">${letter}</span>
            <span class="alphabet-number" role="cell">${index + 1}</span>
          </span>`).join('')}
      </div>`;
  }

  function mirror10Svg() {
    return `
      <svg viewBox="0 0 380 220" role="img" aria-label="Зеркало, в котором отражается надпись">
        <defs>
          <linearGradient id="mirror10-glass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#ffffff"/>
            <stop offset="1" stop-color="#eaf5ff"/>
          </linearGradient>
        </defs>
        <rect x="55" y="14" width="270" height="146" rx="73" fill="#dce9f5"/>
        <rect x="63" y="22" width="254" height="130" rx="65" fill="url(#mirror10-glass)" stroke="#9cbfdc" stroke-width="5"/>
        <path d="M92 42 Q150 26 208 42" fill="none" stroke="#ffffff" stroke-width="8" stroke-linecap="round" opacity=".9"/>
        <text x="190" y="100" text-anchor="middle" font-family="Nunito, sans-serif" font-size="42" font-weight="800" fill="#202a44" transform="translate(380 0) scale(-1 1)">Ю2Р4И</text>
        <line x1="154" y1="160" x2="154" y2="196" stroke="#9cbfdc" stroke-width="8" stroke-linecap="round"/>
        <line x1="226" y1="160" x2="226" y2="196" stroke="#9cbfdc" stroke-width="8" stroke-linecap="round"/>
        <line x1="138" y1="198" x2="242" y2="198" stroke="#9cbfdc" stroke-width="8" stroke-linecap="round"/>
      </svg>`;
  }

  function stairsSvg() {
    return `
      <svg viewBox="0 0 420 270" role="img" aria-label="Лестница из восьми ступенек">
        <path d="M30 232 H70 V208 H110 V184 H150 V160 H190 V136 H230 V112 H270 V88 H310 V64 H350 V40 H390 V232 Z" fill="#eaf4ff" stroke="#4e96e8" stroke-width="5" stroke-linejoin="round"/>
        <line x1="18" y1="236" x2="402" y2="236" stroke="#d5e4f3" stroke-width="4" stroke-linecap="round"/>
        <circle cx="378" cy="27" r="11" fill="#ffc857"/>
        <path d="M378 18 l3 7 8 1 -6 5 2 8 -7 -4 -7 4 2 -8 -6 -5 8 -1z" fill="#fffdf8" opacity=".9"/>
      </svg>`;
  }

  function mapSchoolSvg() {
    const x = [88, 208, 328];
    const y = [78, 178, 278];

    return `
      <svg viewBox="0 0 420 360" role="img" aria-label="План с маршрутами от школы к театру">
        <rect x="22" y="20" width="376" height="312" rx="32" fill="#eef8ff"/>
        <g fill="none" stroke="#5ca6e8" stroke-width="16" stroke-linecap="round" opacity=".92">
          <line x1="${x[0]}" y1="${y[2]}" x2="${x[2]}" y2="${y[2]}"/>
          <line x1="${x[0]}" y1="${y[1]}" x2="${x[2]}" y2="${y[1]}"/>
          <line x1="${x[0]}" y1="${y[0]}" x2="${x[1]}" y2="${y[0]}"/>
          <line x1="${x[0]}" y1="${y[0]}" x2="${x[0]}" y2="${y[2]}"/>
          <line x1="${x[1]}" y1="${y[0]}" x2="${x[1]}" y2="${y[2]}"/>
          <line x1="${x[2]}" y1="${y[0]}" x2="${x[2]}" y2="${y[2]}"/>
        </g>
        <g fill="#ffffff" stroke="#3f87ca" stroke-width="5">
          ${x.flatMap((cx) => y.map((cy) => `<circle cx="${cx}" cy="${cy}" r="9"/>`)).join('')}
        </g>
        <g font-family="Nunito, sans-serif" font-weight="900" text-anchor="middle">
          <circle cx="${x[0]}" cy="${y[2]}" r="22" fill="#ef6a4c"/>
          <text x="${x[0]}" y="${y[2] + 8}" font-size="24" fill="#ffffff">Ш</text>
          <text x="${x[0]}" y="${y[2] + 48}" font-size="15" fill="#53617d">Школа</text>
          <circle cx="${x[2]}" cy="${y[0]}" r="22" fill="#25a98d"/>
          <text x="${x[2]}" y="${y[0] + 8}" font-size="24" fill="#ffffff">Т</text>
          <text x="${x[2]}" y="${y[0] - 32}" font-size="15" fill="#53617d">Театр</text>
        </g>
      </svg>`;
  }

  function mapWinnieSvg() {
    const cell = 32;
    const x0 = 42;
    const y0 = 28;
    const cols = 11;
    const rows = 6;
    const bx = x0 + 4 * cell;
    const by = y0 + 2 * cell;

    const verticals = Array.from({ length: cols + 1 }, (_, index) => {
      const cx = x0 + index * cell;
      return `<line x1="${cx}" y1="${y0}" x2="${cx}" y2="${y0 + rows * cell}"/>`;
    }).join('');
    const horizontals = Array.from({ length: rows + 1 }, (_, index) => {
      const cy = y0 + index * cell;
      return `<line x1="${x0}" y1="${cy}" x2="${x0 + cols * cell}" y2="${cy}"/>`;
    }).join('');

    return `
      <svg viewBox="0 0 430 290" role="img" aria-label="Карта с домиками Винни-Пуха, Пятачка, Кенги, Тигры и Кролика">
        <rect x="26" y="14" width="378" height="232" rx="24" fill="#eef8ff"/>
        <g stroke="#cfe2f3" stroke-width="1.5" opacity=".95">${verticals}${horizontals}</g>
        <g fill="none" stroke="#2aa5c4" stroke-width="9" stroke-linecap="round">
          <line x1="${x0 + cell}" y1="${by}" x2="${x0 + 9 * cell}" y2="${by}"/>
          <line x1="${bx}" y1="${y0}" x2="${bx}" y2="${y0 + 3 * cell}"/>
        </g>
        <g font-family="Nunito, sans-serif" font-weight="800" text-anchor="middle">
          <circle cx="${bx}" cy="${by}" r="15" fill="#ef6a4c" stroke="#ffffff" stroke-width="3"/>
          <text x="${bx + 25}" y="${by - 10}" font-size="16" fill="#202a44">В</text>
          <circle cx="${bx}" cy="${y0}" r="13" fill="#8274e8" stroke="#ffffff" stroke-width="3"/>
          <text x="${bx + 25}" y="${y0 + 5}" font-size="16" fill="#202a44">К</text>
          <circle cx="${bx}" cy="${y0 + 3 * cell}" r="13" fill="#25a98d" stroke="#ffffff" stroke-width="3"/>
          <text x="${bx + 25}" y="${y0 + 3 * cell + 5}" font-size="16" fill="#202a44">П</text>
          <circle cx="${x0 + 9 * cell}" cy="${by}" r="13" fill="#e9a128" stroke="#ffffff" stroke-width="3"/>
          <text x="${x0 + 9 * cell + 25}" y="${by + 5}" font-size="16" fill="#202a44">Т</text>
          <circle cx="${x0 + cell}" cy="${by}" r="13" fill="#dd6494" stroke="#ffffff" stroke-width="3"/>
          <text x="${x0 + cell}" y="${by - 20}" font-size="16" fill="#202a44">Кр</text>
        </g>
      </svg>`;
  }

  const VISUALS = {
    candles: {
      caption: 'Семь свечей зажгли одновременно',
      html: candlesSvg()
    },
    chain: {
      caption: 'Цепочка из шести звеньев. Распилены два соседних звена — они показаны пунктиром',
      html: chainSvg()
    },
    building: {
      caption: 'Десятиэтажный дом',
      html: buildingSvg()
    },
    grid2x2: {
      caption: 'Квадрат 2 × 2 клетки',
      html: gridSvg()
    },
    snail: {
      caption: 'Путь улитки начинается в точке A',
      html: snailSvg()
    },
    'scale-oranges': {
      caption: 'Весы находятся в равновесии',
      html: scaleOrangesSvg()
    },
    alphabet: {
      caption: 'Номера букв русского алфавита',
      html: alphabetHtml()
    },
    mirror10: {
      caption: 'Надпись в зеркале',
      html: mirror10Svg()
    },
    stairs: {
      caption: 'Лестница',
      html: stairsSvg()
    },
    'map-school': {
      caption: 'План: школа и театр',
      html: mapSchoolSvg()
    },
    'map-winnie': {
      caption: 'Карта: одна клетка — 5 мм',
      html: mapWinnieSvg()
    }
  };

  function renderVisual(key) {
    if (!key || !VISUALS[key]) return '';
    return `
      <figure class="task-visual">
        ${VISUALS[key].html}
        <figcaption>${VISUALS[key].caption}</figcaption>
      </figure>`;
  }

  /* ---------- Отрисовка интерфейса ---------- */

  function renderTabs() {
    const entries = [
      { id: 'all', short: 'Все темы', icon: '✨', color: '#ef6a4c', tint: '#fff0ea' },
      ...SECTIONS
    ];

    els.topicTabs.innerHTML = entries.map((entry) => {
      const tasks = entry.id === 'all'
        ? TASKS
        : TASKS.filter((task) => task.section === entry.id);
      const solved = tasks.filter((task) => state.progress[task.id]?.solved).length;
      const active = state.activeSection === entry.id;
      return `
        <button
          type="button"
          class="topic-tab${active ? ' is-active' : ''}"
          data-section="${entry.id}"
          style="--topic-color:${entry.color};--topic-tint:${entry.tint}"
          aria-pressed="${active}"
          aria-label="${escapeHtml(entry.short)}: решено ${solved} из ${tasks.length}"
        >
          <span class="topic-tab-label">${escapeHtml(entry.short)}</span>
          <span class="topic-tab-count">${solved}/${tasks.length}</span>
        </button>`;
    }).join('');
  }

  function renderTaskList({ revealCurrent = false } = {}) {
    if (!els.taskList) return;
    const tasks = getFilteredTasks();
    const scrollTop = els.taskList.scrollTop;

    els.taskList.innerHTML = tasks.map((task) => {
      const section = sectionById[task.section];
      const entry = getEntry(task.id);
      const solved = entry.solved;
      const current = task.id === state.currentId;
      const sub = state.activeSection === 'all'
        ? `${section.icon} ${section.short}`
        : difficultyLabel(task.difficulty);

      return `
        <button
          type="button"
          class="task-item${current ? ' is-current' : ''}${solved ? ' is-solved' : ''}"
          data-task-id="${task.id}"
          aria-current="${current ? 'true' : 'false'}"
          aria-label="Задача ${task.id}: ${escapeHtml(task.title)}${solved ? ', решена' : ''}"
        >
          <span class="task-item-num" aria-hidden="true">${solved ? '✓' : String(task.id).padStart(2, '0')}</span>
          <span class="task-item-body">
            <span class="task-item-title">${escapeHtml(task.title)}</span>
            <span class="task-item-sub">${escapeHtml(sub)}</span>
          </span>
          <span class="task-item-arrow" aria-hidden="true">›</span>
        </button>`;
    }).join('');

    els.taskList.scrollTop = scrollTop;

    if (revealCurrent) {
      const currentButton = els.taskList.querySelector('.is-current');
      if (currentButton) {
        const listRect = els.taskList.getBoundingClientRect();
        const buttonRect = currentButton.getBoundingClientRect();
        if (buttonRect.top < listRect.top) {
          els.taskList.scrollTo({
            top: els.taskList.scrollTop - (listRect.top - buttonRect.top) - 8,
            behavior: reduceMotion ? 'auto' : 'smooth'
          });
        } else if (buttonRect.bottom > listRect.bottom) {
          els.taskList.scrollTo({
            top: els.taskList.scrollTop + (buttonRect.bottom - listRect.bottom) + 8,
            behavior: reduceMotion ? 'auto' : 'smooth'
          });
        }
      }
    }

    if (els.topicCount) {
      els.topicCount.textContent = String(tasks.length);
    }
  }

  function renderAnswerArea(task) {
    if (task.type === 'reveal') {
      return `
        <div class="answer-block reveal-block">
          <p class="answer-label">Задание с самопроверкой</p>
          <p class="selfcheck-note">Для этого задания нет автоматической проверки: выполни его в тетради, затем открой эталон и сравни.</p>
          <button type="button" class="btn btn-soft reveal-btn" id="revealBtn">
            ${state.showSolution ? 'Скрыть эталон' : 'Показать эталон'}
          </button>
        </div>`;
    }

    if (task.type === 'choice') {
      return `
        <div class="answer-block">
          <p class="answer-label">Выбери правильный ответ</p>
          <div class="choices" role="group" aria-label="Варианты ответа">
            ${task.options.map((option, index) => {
              const selected = state.choice === index;
              return `
                <button
                  type="button"
                  class="choice-option${selected ? ' is-selected' : ''}"
                  data-choice="${index}"
                  aria-pressed="${selected}"
                >
                  <span class="choice-letter" aria-hidden="true">${'АБВГД'[index] || index + 1}</span>
                  <span class="choice-text">${escapeHtml(option)}</span>
                  <span class="choice-check" aria-hidden="true">${selected ? '✓' : ''}</span>
                </button>`;
            }).join('')}
          </div>
        </div>`;
    }

    const value = state.drafts[task.id] ?? '';
    const answerHelp = Array.isArray(task.answers)
      ? 'Введи одно из подходящих чисел — единицы измерения можно не писать.'
      : 'Введи только число — единицы измерения можно не писать.';
    return `
      <div class="answer-block">
        <label class="answer-label" for="answerInput">Твой ответ</label>
        <div class="number-field">
          <input
            id="answerInput"
            name="answer"
            type="text"
            inputmode="numeric"
            autocomplete="off"
            maxlength="6"
            placeholder="Введи число"
            value="${escapeHtml(value)}"
            aria-describedby="answerHelp"
          >
          ${task.unit ? `<span class="answer-unit">${escapeHtml(task.unit)}</span>` : ''}
        </div>
        <p class="answer-help" id="answerHelp">${answerHelp}</p>
        <div class="keypad" aria-label="Цифровая клавиатура">
          ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => `
            <button type="button" class="keypad-btn" data-key="${digit}">${digit}</button>`).join('')}
          <button type="button" class="keypad-btn keypad-clear" data-key="clear" aria-label="Очистить">C</button>
          <button type="button" class="keypad-btn" data-key="0">0</button>
          <button type="button" class="keypad-btn" data-key="backspace" aria-label="Удалить последнюю цифру">⌫</button>
        </div>
      </div>`;
  }

  function renderFeedback() {
    if (!state.feedback) {
      return '<div class="feedback" id="feedback" role="status" aria-live="polite" tabindex="-1"></div>';
    }
    const { kind, message } = state.feedback;
    const icons = { correct: '✓', wrong: '!', info: 'i' };
    return `
      <div class="feedback is-${kind}" id="feedback" role="status" aria-live="polite" tabindex="-1">
        <span class="feedback-icon" aria-hidden="true">${icons[kind] || 'i'}</span>
        <span>${escapeHtml(message)}</span>
      </div>`;
  }

  function renderTask(options = {}) {
    const task = getCurrentTask();
    if (!task || !els.taskCard) return;

    const section = sectionById[task.section];
    const entry = getEntry(task.id);
    const solved = entry.solved;
    const isReveal = task.type === 'reveal';
    const canShowSolution = !isReveal && (solved || entry.wrong >= 2 || state.feedback?.kind === 'correct');
    const stars = '★'.repeat(task.difficulty) + '☆'.repeat(Math.max(0, 3 - task.difficulty));
    const statusClass = solved ? 'is-done' : '';
    const statusText = solved ? '✓ Решено' : 'Не решено';

    els.taskCard.style.setProperty('--topic-color', section.color);
    els.taskCard.style.setProperty('--topic-tint', section.tint);

    els.taskCard.innerHTML = `
      <div class="task-top">
        <div class="task-meta">
          <span class="task-number">Задача ${task.id}</span>
          <span class="task-topic">
            <span class="task-topic-dot" aria-hidden="true"></span>
            ${escapeHtml(section.short)}
          </span>
          <span class="task-stars" title="Сложность: ${difficultyLabel(task.difficulty)}" aria-label="Сложность: ${difficultyLabel(task.difficulty)}">${stars}</span>
          ${isReveal ? '<span class="task-mode">Самопроверка</span>' : ''}
        </div>
        <span class="task-status ${statusClass}">${statusText}</span>
      </div>

      <h3 class="task-title" id="taskTitle">${escapeHtml(task.title)}</h3>
      <p class="task-text">${escapeHtml(task.text)}</p>

      ${renderVisual(task.visual)}

      <form class="answer-form" id="answerForm" novalidate>
        ${renderAnswerArea(task)}
        ${renderFeedback()}

        ${state.showHint ? `
          <div class="hint-panel">
            <div class="panel-title"><span aria-hidden="true">💡</span> Подсказка</div>
            <p>${escapeHtml(task.hint)}</p>
          </div>` : ''}

        ${state.showSolution ? `
          <div class="solution-panel">
            <div class="panel-title"><span aria-hidden="true">${isReveal ? '📎' : '📖'}</span> ${isReveal ? 'Эталон' : 'Как решить'}</div>
            <p>${escapeHtml(task.solution)}</p>
          </div>` : ''}

        <div class="task-actions">
          ${isReveal ? `
            ${state.showSolution && !solved ? `
              <button class="btn btn-primary" id="markRevealBtn" type="button">
                У меня получилось
                <span aria-hidden="true">✓</span>
              </button>` : ''}
            <button class="btn btn-soft" id="hintBtn" type="button">
              <span aria-hidden="true">💡</span>
              ${state.showHint ? 'Скрыть подсказку' : 'Подсказка'}
            </button>` : `
            <button class="btn btn-primary check-btn" type="submit">
              Проверить ответ
              <span aria-hidden="true">✓</span>
            </button>
            <button class="btn btn-soft" id="hintBtn" type="button">
              <span aria-hidden="true">💡</span>
              ${state.showHint ? 'Скрыть подсказку' : 'Подсказка'}
            </button>
            ${canShowSolution ? `
              <button class="btn btn-ghost" id="solutionBtn" type="button">
                ${state.showSolution ? 'Скрыть решение' : 'Показать решение'}
              </button>` : ''}`}
        </div>
      </form>
    `;

    if (options.focusInput) focusAnswer();
    if (options.focusFeedback) {
      const feedback = $('#feedback', els.taskCard);
      if (feedback) feedback.focus({ preventScroll: true });
    }
    if (options.shake) {
      const answer = $('.answer-block', els.taskCard);
      if (answer) {
        answer.classList.add('shake');
        window.setTimeout(() => answer.classList.remove('shake'), 420);
      }
    }
    if (options.celebrate) {
      els.taskCard.classList.add('is-celebrating');
      window.setTimeout(() => els.taskCard.classList.remove('is-celebrating'), 700);
    }
  }

  function updateMobileSelect() {
    if (!els.mobileTaskSelect) return;
    const tasks = getFilteredTasks();
    els.mobileTaskSelect.innerHTML = tasks.map((task) => {
      const solved = state.progress[task.id]?.solved ? ' ✓' : '';
      return `<option value="${task.id}">№ ${task.id} · ${escapeHtml(task.title)}${solved}</option>`;
    }).join('');
    els.mobileTaskSelect.value = state.currentId ? String(state.currentId) : '';

    const index = tasks.findIndex((task) => task.id === state.currentId);
    if (els.mobileCount) {
      els.mobileCount.textContent = index >= 0 ? `${index + 1} / ${tasks.length}` : `0 / ${tasks.length}`;
    }
  }

  function renderStageNav() {
    const tasks = getFilteredTasks();
    const index = tasks.findIndex((task) => task.id === state.currentId);
    const prev = index > 0 ? tasks[index - 1] : null;
    const next = index >= 0 && index < tasks.length - 1 ? tasks[index + 1] : null;

    if (els.taskPosition) {
      els.taskPosition.textContent = index >= 0
        ? `Задача ${index + 1} из ${tasks.length}`
        : '';
    }
    if (els.prevBtn) els.prevBtn.disabled = !prev;
    if (els.nextBtn) els.nextBtn.disabled = !next;
    if (els.mobilePrev) els.mobilePrev.disabled = !prev;
    if (els.mobileNext) els.mobileNext.disabled = !next;
    if (els.prevLabel) els.prevLabel.textContent = prev ? `№ ${prev.id}` : '—';
    if (els.nextLabel) els.nextLabel.textContent = next ? `№ ${next.id}` : '—';
  }

  function updateProgressUI() {
    const solvedTotal = getSolvedCount();
    const total = TASKS.length;
    const percent = total ? Math.round((solvedTotal / total) * 100) : 0;
    const firstTry = TASKS.filter((task) => {
      const entry = state.progress[task.id];
      return entry?.solved && entry.wrong === 0;
    }).length;

    if (els.headerProgress) els.headerProgress.textContent = `${solvedTotal} / ${total}`;
    if (els.headerProgressLink) {
      els.headerProgressLink.setAttribute('aria-label', `Решено ${solvedTotal} из ${total} задач`);
    }
    if (els.progressSolved) els.progressSolved.textContent = String(solvedTotal);
    if (els.progressTotal) els.progressTotal.textContent = String(total);
    if (els.progressLeft) els.progressLeft.textContent = String(total - solvedTotal);
    if (els.firstTry) els.firstTry.textContent = String(firstTry);
    if (els.progressPercent) els.progressPercent.textContent = `${percent}%`;
    if (els.progressRing) {
      els.progressRing.style.setProperty('--p', percent);
      els.progressRing.setAttribute('aria-label', `Решено ${percent} процентов`);
    }
  }

  function refreshChrome({ revealCurrent = false } = {}) {
    renderTabs();
    renderTaskList({ revealCurrent });
    updateMobileSelect();
    renderStageNav();
    updateProgressUI();
  }

  /* ---------- Навигация и действия ---------- */

  function selectTask(id, options = {}) {
    const task = taskById[id];
    if (!task) return;

    const filtered = getFilteredTasks();
    if (!filtered.some((item) => item.id === id)) {
      state.activeSection = 'all';
    }

    state.currentId = id;
    state.choice = null;
    state.feedback = null;
    state.showSolution = false;

    const entry = getEntry(id);
    state.showHint = !entry.solved && entry.wrong >= 1;

    refreshChrome({ revealCurrent: options.reveal !== false });
    renderTask();
    if (options.updateHash !== false) setHash(id);
    if (options.scroll) scrollToTrainer();
  }

  function selectSection(sectionId) {
    if (sectionId !== 'all' && !sectionById[sectionId]) return;

    state.activeSection = sectionId;
    const tasks = getFilteredTasks();
    const currentIsVisible = tasks.some((task) => task.id === state.currentId);

    let target = currentIsVisible ? taskById[state.currentId] : null;
    if (!target) {
      target = tasks.find((task) => !state.progress[task.id]?.solved) || tasks[0];
    }
    if (!target) return;

    state.choice = null;
    state.feedback = null;
    state.showSolution = false;
    state.showHint = false;
    state.currentId = target.id;

    const entry = getEntry(target.id);
    state.showHint = !entry.solved && entry.wrong >= 1;

    refreshChrome({ revealCurrent: true });
    renderTask();
    setHash(target.id);

    if (window.innerWidth < 980) {
      window.setTimeout(() => scrollToElement($('#taskCard'), 'start'), 40);
    }
  }

  function moveTask(direction) {
    const tasks = getFilteredTasks();
    const index = tasks.findIndex((task) => task.id === state.currentId);
    if (index < 0) return;
    const target = tasks[index + direction];
    if (!target) return;
    selectTask(target.id, { reveal: true });
  }

  function startSolving() {
    let tasks = getFilteredTasks();
    let first = tasks.find((task) => !state.progress[task.id]?.solved);

    if (!first && state.activeSection !== 'all') {
      const others = TASKS.filter((task) => !state.progress[task.id]?.solved);
      if (others.length) {
        state.activeSection = 'all';
        refreshChrome();
        first = others[0];
        showToast('В этой теме всё решено — идём к другим задачам');
      }
    }

    if (!first) {
      first = tasks[0] || TASKS[0];
      showToast('Все задачи уже решены! Можно повторить любую из них.');
    }

    if (first) {
      selectTask(first.id, { reveal: true, scroll: true });
    }
  }

  function pickRandom() {
    const tasks = getFilteredTasks();
    if (!tasks.length) return;

    const unsolved = tasks.filter((task) => !state.progress[task.id]?.solved);
    let pool = unsolved.length ? unsolved : tasks;

    if (pool.length > 1) {
      pool = pool.filter((task) => task.id !== state.currentId);
    }
    const task = pool[Math.floor(Math.random() * pool.length)];
    selectTask(task.id, { reveal: true, scroll: true });
  }

  function resetAll() {
    state.progress = {};
    state.drafts = {};
    state.choice = null;
    state.feedback = null;
    state.showSolution = false;
    state.showHint = false;
    state.activeSection = 'all';
    state.currentId = TASKS[0]?.id ?? null;
    saveProgress();

    refreshChrome({ revealCurrent: true });
    if (state.currentId) {
      renderTask();
      setHash(state.currentId);
    }
    showToast('Прогресс сброшен. Можно начать заново!');
  }

  function focusAnswer() {
    const task = getCurrentTask();
    if (!task) return;

    if (task.type === 'reveal') {
      const revealButton = $('#revealBtn', els.taskCard);
      if (revealButton) revealButton.focus({ preventScroll: true });
      return;
    }

    if (task.type === 'number') {
      const input = $('#answerInput', els.taskCard);
      if (input) {
        input.focus({ preventScroll: true });
        const length = input.value.length;
        try {
          input.setSelectionRange(length, length);
        } catch (error) {
          /* ignore */
        }
      }
    } else {
      const selected = $('.choice-option.is-selected', els.taskCard) || $('.choice-option', els.taskCard);
      if (selected) selected.focus({ preventScroll: true });
    }
  }

  function chooseOption(index) {
    const task = getCurrentTask();
    if (!task || task.type !== 'choice') return;
    if (!Number.isInteger(index) || index < 0 || index >= task.options.length) return;

    state.choice = index;
    state.feedback = null;
    state.showSolution = false;
    renderTask({ focusInput: true });
  }

  function handleKeypad(key) {
    const task = getCurrentTask();
    if (!task || task.type !== 'number') return;

    const input = $('#answerInput', els.taskCard);
    if (!input) return;
    let value = input.value;

    if (key === 'clear') {
      value = '';
    } else if (key === 'backspace') {
      value = value.slice(0, -1);
    } else if (/^\d$/.test(key)) {
      if (value === '0') value = key;
      else value += key;
      if (value.length > 6) value = value.slice(0, 6);
    }

    input.value = value;
    state.drafts[task.id] = value;
    input.focus({ preventScroll: true });
  }

  function showInfo(message) {
    state.feedback = { kind: 'info', message };
    renderTask();
    focusAnswer();
  }

  function checkAnswer() {
    const task = getCurrentTask();
    if (!task || task.type === 'reveal') return;

    const entry = getEntry(task.id);
    const wasSolved = entry.solved;
    let correct = false;

    if (task.type === 'choice') {
      if (state.choice === null) {
        showInfo('Сначала выбери один из вариантов.');
        return;
      }
      correct = state.choice === task.correct;
    } else {
      const raw = (state.drafts[task.id] ?? '').trim();
      if (!raw) {
        showInfo('Сначала введи ответ.');
        return;
      }
      const numbers = normalizeNumbers(raw);
      if (!numbers.length) {
        showInfo('Похоже, это не число. Введи цифры.');
        return;
      }
      const accepted = Array.isArray(task.answers) ? task.answers : [task.answer];
      correct = numbers.every((number) => accepted.includes(number));
    }

    if (correct) {
      state.progress[task.id] = { solved: true, wrong: entry.wrong };
      saveProgress();

      state.feedback = {
        kind: 'correct',
        message: wasSolved
          ? 'Верно! Ты снова справился с этой задачей.'
          : 'Верно! Задача решена. Ты молодец!'
      };
      state.showSolution = true;
      state.showHint = false;

      if (!wasSolved) burstConfetti();
      refreshChrome();
      renderTask({ celebrate: true, focusFeedback: true });
      return;
    }

    if (!wasSolved) {
      const wrong = entry.wrong + 1;
      state.progress[task.id] = { solved: false, wrong };
      saveProgress();
      state.feedback = {
        kind: 'wrong',
        message: wrong >= 2
          ? 'Пока не верно. Можно посмотреть решение и разобраться.'
          : 'Пока не верно. Попробуй ещё раз!'
      };
      if (wrong === 1) state.showHint = true;
    } else {
      state.feedback = {
        kind: 'wrong',
        message: 'Пока не верно. Ты уже решил эту задачу раньше — попробуй ещё раз или посмотри решение.'
      };
      state.showHint = true;
    }

    state.showSolution = false;
    renderTask({ focusInput: true, shake: true });
  }

  function markRevealSolved() {
    const task = getCurrentTask();
    if (!task || task.type !== 'reveal') return;

    const entry = getEntry(task.id);
    state.progress[task.id] = { solved: true, wrong: entry.wrong };
    saveProgress();

    state.feedback = {
      kind: 'correct',
      message: entry.solved
        ? 'Верно! Ты снова отметил эту задачу как выполненную.'
        : 'Отлично! Задача отмечена как выполненная.'
    };
    state.showSolution = true;
    state.showHint = false;

    if (!entry.solved) burstConfetti();
    refreshChrome();
    renderTask({ celebrate: true, focusFeedback: true });
  }

  /* ---------- События ---------- */

  function bindEvents() {
    els.topicTabs.addEventListener('click', (event) => {
      const button = event.target.closest('[data-section]');
      if (button) selectSection(button.dataset.section);
    });

    els.taskList.addEventListener('click', (event) => {
      const button = event.target.closest('[data-task-id]');
      if (button) selectTask(Number(button.dataset.taskId), { reveal: false });
    });

    els.mobileTaskSelect.addEventListener('change', (event) => {
      selectTask(Number(event.target.value), { reveal: true });
    });

    els.mobilePrev.addEventListener('click', () => moveTask(-1));
    els.mobileNext.addEventListener('click', () => moveTask(1));
    els.prevBtn.addEventListener('click', () => moveTask(-1));
    els.nextBtn.addEventListener('click', () => moveTask(1));

    els.startBtn.addEventListener('click', startSolving);
    els.randomBtn.addEventListener('click', pickRandom);

    els.taskCard.addEventListener('submit', (event) => {
      if (event.target.id !== 'answerForm') return;
      event.preventDefault();
      checkAnswer();
    });

    els.taskCard.addEventListener('click', (event) => {
      const revealButton = event.target.closest('#revealBtn');
      if (revealButton) {
        const task = getCurrentTask();
        if (!task || task.type !== 'reveal') return;
        const entry = getEntry(task.id);
        state.showSolution = !state.showSolution;
        state.feedback = state.showSolution && !entry.solved
          ? { kind: 'info', message: 'Сравни свою работу с эталоном. Если всё получилось, нажми «У меня получилось».' }
          : null;
        renderTask({ focusInput: true });
        return;
      }

      if (event.target.closest('#markRevealBtn')) {
        markRevealSolved();
        return;
      }

      const choice = event.target.closest('[data-choice]');
      if (choice) {
        chooseOption(Number(choice.dataset.choice));
        return;
      }

      const key = event.target.closest('[data-key]');
      if (key) {
        handleKeypad(key.dataset.key);
        return;
      }

      if (event.target.closest('#hintBtn')) {
        state.showHint = !state.showHint;
        renderTask({ focusInput: true });
        return;
      }

      if (event.target.closest('#solutionBtn')) {
        state.showSolution = !state.showSolution;
        renderTask({ focusInput: true });
      }
    });

    els.taskCard.addEventListener('input', (event) => {
      if (event.target.id !== 'answerInput') return;
      const task = getCurrentTask();
      if (!task) return;
      state.drafts[task.id] = event.target.value;
    });

    if (els.resetProgressBtn) {
      els.resetProgressBtn.addEventListener('click', () => {
        if (Object.keys(state.progress).length === 0 && !Object.values(state.drafts).some(Boolean)) {
          showToast('Прогресс пока пустой — можно смело начинать!');
          return;
        }
        if (typeof els.resetDialog.showModal === 'function') {
          els.resetDialog.showModal();
        } else if (window.confirm('Сбросить весь прогресс?')) {
          resetAll();
        }
      });
    }

    els.resetDialog.addEventListener('close', () => {
      if (els.resetDialog.returnValue === 'reset') resetAll();
    });

    window.addEventListener('hashchange', () => {
      const id = readHashId();
      if (id && id !== state.currentId) selectTask(id, { reveal: true, updateHash: false });
    });
  }

  function init() {
    if (!TASKS.length) {
      els.taskCard.innerHTML = '<p class="task-loading">Не удалось загрузить задачи.</p>';
      return;
    }

    bindEvents();

    const hashId = readHashId();
    const firstUnsolved = TASKS.find((task) => !state.progress[task.id]?.solved);
    const initialId = hashId || firstUnsolved?.id || TASKS[0].id;

    updateProgressUI();
    renderTabs();
    selectTask(initialId, { reveal: true, updateHash: false });
  }

  init();
})();
