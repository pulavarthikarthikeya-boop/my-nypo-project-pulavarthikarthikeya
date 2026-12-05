/* TINKERS — state, presets, persistence, .ics and JSON backup. */
(function () {
  'use strict';

  var STORAGE_KEY = 'tinkers_state_v1';
  var DEFAULT_PRESET = 'cbse-12-science';
  var CATEGORIES = ['Practical', 'Pre-board', 'Admit Card', 'Result', 'Other'];
  var PRIORITIES = ['High', 'Medium', 'Normal'];
  var THEMES = ['tinkers-original', 'studio-mint', 'berry-pop', 'citrus-ink'];
  var CARD_STYLES = ['crisp', 'soft'];
  var PALETTE = ['#4563F7', '#FF824D', '#14B8A6', '#BCA8FF', '#EC4899', '#F59E0B', '#6366F1', '#10B981'];

  /* ---------- small helpers (self-contained; countdown.js loads later) ---------- */
  function pad2(n) { return String(n).padStart(2, '0'); }

  function escapeHtml(value) {
    return String(value === null || value === undefined ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function isValidDateStr(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    var p = s.split('-').map(Number);
    var d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    return d.getUTCFullYear() === p[0] && d.getUTCMonth() === p[1] - 1 && d.getUTCDate() === p[2];
  }

  function isValidTimeStr(s) { return typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s); }

  function localDate(dateStr, timeStr) {
    var p = dateStr.split('-').map(Number);
    var t = (isValidTimeStr(timeStr) ? timeStr : '09:00').split(':').map(Number);
    return new Date(p[0], p[1] - 1, p[2], t[0], t[1], 0, 0);
  }

  function todayStr(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function genId(prefix) {
    return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function cleanText(v, max) {
    return (typeof v === 'string' ? v : '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
  }

  function cleanId(id, prefix) {
    return (typeof id === 'string' && /^[\w-]{1,80}$/.test(id)) ? id : genId(prefix);
  }

  /* ---------- presets (compact definitions) ---------- */
  var PRIO = { H: 'High', M: 'Medium', N: 'Normal' };

  var ENGLISH_CORE = [
    ['Reading Comprehension & Unseen Passages', '2026-11-22', true, 'M'],
    ['Notice, Letter & Article Writing', '2026-12-01', false, 'M'],
    ['Flamingo Prose Revision', '2026-12-15', false, 'N'],
    ['Flamingo Poetry Revision', '2027-01-04', false, 'N'],
    ['Vistas Supplementary Reader', '2027-01-20', false, 'N']
  ];

  var PRESET_DEFS = [
    {
      id: 'cbse-12-science',
      name: 'CBSE Class 12 \u2014 Science (2027 Timetable Demo)',
      board: 'CBSE', className: 'Class 12',
      exams: [
        ['Physics', '2027-02-16', '10:30', 'Code 042 \u2022 Theory Paper (3 hrs)'],
        ['Physical Education', '2027-02-18', '10:30', 'Code 048 \u2022 Theory Paper (3 hrs)'],
        ['Chemistry', '2027-02-27', '10:30', 'Code 043 \u2022 Organic, Inorganic & Physical'],
        ['English Core', '2027-03-05', '10:30', 'Code 301 \u2022 Reading, Writing & Literature'],
        ['Mathematics', '2027-03-09', '10:30', 'Code 041 \u2022 Standard Theory (80 Marks)'],
        ['Computer Science', '2027-03-31', '10:30', 'Code 083 \u2022 Python, SQL & Networks']
      ],
      dates: [
        ['2026-12-07', '16:00', 'Other', 'Physics', 'Submit physics investigatory project draft'],
        ['2026-12-14', '09:00', 'Pre-board', 'Physics', 'Pre-Board 1: Physics'],
        ['2026-12-17', '09:00', 'Pre-board', 'Chemistry', 'Pre-Board 1: Chemistry'],
        ['2026-12-21', '09:00', 'Pre-board', 'Mathematics', 'Pre-Board 1: Mathematics'],
        ['2027-01-01', '09:00', 'Practical', 'Physics', 'Physics practical exam'],
        ['2027-01-09', '09:00', 'Practical', 'Chemistry', 'Chemistry practical exam'],
        ['2027-01-15', '09:00', 'Practical', 'Computer Science', 'Computer Science practical & viva'],
        ['2027-02-04', '11:00', 'Admit Card', '', 'Admit card release'],
        ['2027-05-14', '12:00', 'Result', '', 'Expected result day']
      ],
      topics: {
        'Physics': [
          ['Electric Charges, Fields & Potential', '2026-11-24', true, 'H'],
          ['Current Electricity', '2026-11-30', true, 'M'],
          ['Moving Charges & Magnetism', '2026-12-03', false, 'H'],
          ['Electromagnetic Induction & AC', '2026-12-05', false, 'H'],
          ['Ray & Wave Optics', '2026-12-19', false, 'M'],
          ['Dual Nature, Atoms & Semiconductors', '2027-01-06', false, 'N']
        ],
        'Physical Education': [
          ['Planning in Sports & Tournaments', '2026-11-27', true, 'N'],
          ['Yoga & Lifestyle', '2026-12-02', false, 'M'],
          ['Physical Fitness, Wellness & Test Batteries', '2026-12-12', false, 'M'],
          ['Biomechanics & Sports Psychology', '2026-12-28', false, 'N'],
          ['Training in Sports', '2027-01-10', false, 'N']
        ],
        'Chemistry': [
          ['Solutions', '2026-11-25', true, 'M'],
          ['Electrochemistry', '2026-12-02', false, 'H'],
          ['Chemical Kinetics', '2026-12-09', false, 'M'],
          ['d- and f-Block Elements', '2026-12-20', false, 'M'],
          ['Haloalkanes & Haloarenes', '2027-01-05', false, 'N'],
          ['Aldehydes, Ketones & Carboxylic Acids', '2027-01-18', false, 'H']
        ],
        'English Core': ENGLISH_CORE,
        'Mathematics': [
          ['Relations, Functions & Inverse Trig', '2026-11-20', true, 'M'],
          ['Matrices & Determinants', '2026-11-28', true, 'M'],
          ['Continuity & Differentiability', '2026-12-04', false, 'H'],
          ['Integrals & Applications', '2026-12-18', false, 'H'],
          ['Differential Equations & Vectors', '2027-01-08', false, 'M'],
          ['3D Geometry, LPP & Probability', '2027-01-24', false, 'M']
        ],
        'Computer Science': [
          ['Python Revision Tour & Functions', '2026-11-26', true, 'M'],
          ['File Handling', '2026-12-05', false, 'M'],
          ['Data Structures: Stack', '2026-12-22', false, 'N'],
          ['Computer Networks', '2027-01-12', false, 'N'],
          ['Database Management & SQL', '2027-01-28', false, 'H']
        ]
      }
    },
    {
      id: 'cbse-12-commerce',
      name: 'CBSE Class 12 \u2014 Commerce (2027 Timetable Demo)',
      board: 'CBSE', className: 'Class 12',
      exams: [
        ['Accountancy', '2027-02-23', '10:30', 'Code 055 \u2022 Partnership, Company & Analysis'],
        ['English Core', '2027-03-05', '10:30', 'Code 301 \u2022 Reading, Writing & Literature'],
        ['Applied Mathematics', '2027-03-09', '10:30', 'Code 241 \u2022 Theory Paper'],
        ['Economics', '2027-03-16', '10:30', 'Code 030 \u2022 Micro & Macro (80 Marks)'],
        ['Business Studies', '2027-04-01', '10:30', 'Code 054 \u2022 Theory Paper (80 Marks)']
      ],
      dates: [
        ['2026-12-08', '16:00', 'Other', 'Business Studies', 'Submit business studies project file'],
        ['2026-12-15', '09:00', 'Pre-board', 'Accountancy', 'Pre-Board 1: Accountancy'],
        ['2026-12-18', '09:00', 'Pre-board', 'Economics', 'Pre-Board 1: Economics'],
        ['2027-01-02', '09:00', 'Practical', 'Business Studies', 'Business studies project viva'],
        ['2027-01-10', '09:00', 'Practical', 'Economics', 'Economics project viva'],
        ['2027-01-16', '09:00', 'Practical', 'Applied Mathematics', 'Applied mathematics internal assessment'],
        ['2027-02-04', '11:00', 'Admit Card', '', 'Admit card release'],
        ['2027-05-14', '12:00', 'Result', '', 'Expected result day']
      ],
      topics: {
        'Accountancy': [
          ['Partnership Fundamentals', '2026-11-23', true, 'M'],
          ['Admission & Retirement of a Partner', '2026-12-02', false, 'H'],
          ['Dissolution of a Firm', '2026-12-10', false, 'M'],
          ['Share Capital', '2026-12-28', false, 'M'],
          ['Debentures', '2027-01-12', false, 'N'],
          ['Financial Statement Analysis & Cash Flow', '2027-01-25', false, 'H']
        ],
        'English Core': ENGLISH_CORE,
        'Applied Mathematics': [
          ['Numbers & Quantification', '2026-11-25', true, 'N'],
          ['Matrices & Determinants', '2026-12-04', false, 'H'],
          ['Calculus Applications', '2026-12-19', false, 'M'],
          ['Probability Distributions', '2027-01-08', false, 'M'],
          ['Inferential Statistics', '2027-01-20', false, 'N'],
          ['Index Numbers & Financial Maths', '2027-02-01', false, 'N']
        ],
        'Economics': [
          ['Microeconomics: Consumer Equilibrium', '2026-11-24', true, 'M'],
          ['Producer Behaviour & Supply', '2026-12-03', false, 'H'],
          ['Forms of Market', '2026-12-13', false, 'M'],
          ['National Income Accounting', '2026-12-27', false, 'M'],
          ['Money & Banking', '2027-01-14', false, 'N'],
          ['Government Budget & Balance of Payments', '2027-02-02', false, 'N']
        ],
        'Business Studies': [
          ['Nature & Significance of Management', '2026-11-21', true, 'M'],
          ['Principles of Management', '2026-11-29', true, 'M'],
          ['Planning & Organising', '2026-12-05', false, 'H'],
          ['Staffing, Directing & Controlling', '2026-12-21', false, 'M'],
          ['Financial Management & Markets', '2027-01-10', false, 'M'],
          ['Marketing & Consumer Protection', '2027-01-30', false, 'N']
        ]
      }
    },
    {
      id: 'cbse-10-standard',
      name: 'CBSE Class 10 \u2014 Standard (2027 Timetable Demo)',
      board: 'CBSE', className: 'Class 10',
      exams: [
        ['Mathematics Standard', '2027-02-17', '10:30', 'Code 041 \u2022 Standard Paper (80 Marks)'],
        ['Science', '2027-02-22', '10:30', 'Code 086 \u2022 Physics, Chemistry & Biology'],
        ['IT / Computer Applications', '2027-02-24', '10:30', 'Code 402 \u2022 Theory Paper'],
        ['English', '2027-02-26', '10:30', 'Code 184 \u2022 Language & Literature'],
        ['Hindi', '2027-03-03', '10:30', 'Code 002 \u2022 Kshitij & Kritika'],
        ['Social Science', '2027-03-08', '10:30', 'Code 087 \u2022 History, Geography, Civics & Economics']
      ],
      dates: [
        ['2026-12-06', '17:00', 'Other', 'Science', 'Submit science lab manual'],
        ['2026-12-14', '09:00', 'Pre-board', 'Mathematics Standard', 'Pre-Board 1: Mathematics'],
        ['2026-12-16', '09:00', 'Pre-board', 'Science', 'Pre-Board 1: Science'],
        ['2027-01-01', '09:00', 'Practical', 'Science', 'Science practical & viva'],
        ['2027-01-10', '09:00', 'Practical', 'IT / Computer Applications', 'IT practical assessment'],
        ['2027-01-14', '09:00', 'Practical', 'English', 'English speaking & listening assessment'],
        ['2027-02-03', '11:00', 'Admit Card', '', 'Admit card release'],
        ['2027-05-12', '12:00', 'Result', '', 'Expected result day']
      ],
      topics: {
        'Mathematics Standard': [
          ['Real Numbers & Polynomials', '2026-11-22', true, 'M'],
          ['Linear Equations in Two Variables', '2026-11-29', true, 'M'],
          ['Quadratic Equations & AP', '2026-12-03', false, 'H'],
          ['Triangles & Coordinate Geometry', '2026-12-17', false, 'M'],
          ['Trigonometry & Applications', '2027-01-08', false, 'H'],
          ['Circles, Areas & Statistics', '2027-01-28', false, 'N']
        ],
        'Science': [
          ['Chemical Reactions & Equations', '2026-11-23', true, 'M'],
          ['Acids, Bases & Salts', '2026-12-01', false, 'H'],
          ['Metals, Non-metals & Carbon Compounds', '2026-12-12', false, 'M'],
          ['Life Processes & Control', '2026-12-23', false, 'M'],
          ['Light: Reflection & Refraction', '2027-01-09', false, 'N'],
          ['Electricity & Magnetic Effects', '2027-01-26', false, 'H']
        ],
        'IT / Computer Applications': [
          ['Digital Documentation', '2026-11-28', true, 'N'],
          ['Electronic Spreadsheet', '2026-12-04', false, 'M'],
          ['Database Management', '2026-12-14', false, 'M'],
          ['Web Applications & Security', '2027-01-05', false, 'N'],
          ['Employability Skills', '2027-01-20', false, 'N']
        ],
        'English': [
          ['Reading Comprehension', '2026-11-21', true, 'M'],
          ['Writing: Letters & Analytical Paragraph', '2026-11-30', true, 'M'],
          ['First Flight Prose', '2026-12-14', false, 'N'],
          ['First Flight Poetry', '2027-01-04', false, 'N'],
          ['Footprints Without Feet', '2027-01-22', false, 'N']
        ],
        'Hindi': [
          ['Kshitij: Kavya Khand', '2026-11-27', true, 'M'],
          ['Kshitij: Gadya Khand', '2026-12-05', false, 'M'],
          ['Kritika', '2026-12-19', false, 'N'],
          ['Vyakaran', '2027-01-07', false, 'M'],
          ['Lekhan', '2027-01-27', false, 'N']
        ],
        'Social Science': [
          ['Nationalism in Europe', '2026-11-26', true, 'M'],
          ['Nationalism in India', '2026-12-04', false, 'H'],
          ['Resources & Development', '2026-12-15', false, 'N'],
          ['Power Sharing & Federalism', '2027-01-05', false, 'M'],
          ['Development & Sectors of the Economy', '2027-01-19', false, 'M'],
          ['Money, Credit & Consumer Rights', '2027-02-02', false, 'N']
        ]
      }
    }
  ];

  var PRESETS = PRESET_DEFS.map(function (d) { return { id: d.id, name: d.name }; });

  /* ---------- state creation ---------- */
  function defaultProfile() {
    return { name: 'Student', monogram: '', board: 'CBSE', className: 'Class 12', goal: '', dailyCap: 5 };
  }

  function defaultSettings() {
    return { theme: 'tinkers-original', cardStyle: 'crisp', closeExamGapDays: 2, reminders: false };
  }

  function createEmptyState(existing) {
    return {
      version: 1,
      isDemo: false,
      activePreset: null,
      profile: Object.assign(defaultProfile(), existing && existing.profile),
      settings: Object.assign(defaultSettings(), existing && existing.settings),
      exams: [], topics: [], dates: [], customSubjects: [], subjectColors: {},
      streak: { count: 0, lastCompletedDate: null }
    };
  }

  function createPresetState(presetId, existing) {
    var def = PRESET_DEFS.filter(function (d) { return d.id === presetId; })[0];
    var s = createEmptyState(existing);
    if (!def) return s;
    s.isDemo = true;
    s.activePreset = def.id;
    s.profile.board = def.board;
    s.profile.className = def.className;
    s.exams = def.exams.map(function (e) {
      return { id: genId('exam'), subject: e[0], date: e[1], time: e[2], board: def.board, className: def.className, notes: e[3] };
    });
    s.dates = def.dates.map(function (m) {
      return { id: genId('date'), date: m[0], time: m[1], category: m[2], subject: m[3], title: m[4] + ' (sample)', done: false };
    });
    Object.keys(def.topics).forEach(function (subject) {
      def.topics[subject].forEach(function (t) {
        s.topics.push({
          id: genId('topic'), subject: subject, title: t[0], targetDate: t[1],
          done: t[2], priority: PRIO[t[3]], completedDate: t[2] ? t[1] : null
        });
      });
    });
    return s;
  }

  function sanitizeState(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    var out = createEmptyState(null);
    out.isDemo = raw.isDemo === true;
    out.activePreset = PRESETS.some(function (p) { return p.id === raw.activePreset; }) ? raw.activePreset : null;

    var p = raw.profile && typeof raw.profile === 'object' ? raw.profile : {};
    var cap = Number(p.dailyCap);
    out.profile = {
      name: cleanText(p.name, 40) || 'Student',
      monogram: cleanText(p.monogram, 2),
      board: cleanText(p.board, 30) || 'CBSE',
      className: cleanText(p.className, 30) || 'Class 12',
      goal: cleanText(p.goal, 120),
      dailyCap: isFinite(cap) ? Math.min(8, Math.max(2, Math.round(cap))) : 5
    };

    var st = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
    var gap = Number(st.closeExamGapDays);
    out.settings = {
      theme: THEMES.indexOf(st.theme) !== -1 ? st.theme : 'tinkers-original',
      cardStyle: CARD_STYLES.indexOf(st.cardStyle) !== -1 ? st.cardStyle : 'crisp',
      closeExamGapDays: isFinite(gap) ? Math.min(4, Math.max(1, Math.round(gap))) : 2,
      reminders: st.reminders === true
    };

    (Array.isArray(raw.exams) ? raw.exams : []).forEach(function (e) {
      if (!e || typeof e !== 'object') return;
      var subject = cleanText(e.subject, 80);
      if (!subject || !isValidDateStr(e.date)) return;
      out.exams.push({
        id: cleanId(e.id, 'exam'),
        subject: subject,
        date: e.date,
        time: isValidTimeStr(e.time) ? e.time : '09:00',
        board: cleanText(e.board, 30) || out.profile.board,
        className: cleanText(e.className, 30) || out.profile.className,
        notes: cleanText(e.notes, 200)
      });
    });

    (Array.isArray(raw.topics) ? raw.topics : []).forEach(function (t) {
      if (!t || typeof t !== 'object') return;
      var subject = cleanText(t.subject, 80);
      var title = cleanText(t.title, 120);
      if (!subject || !title || !isValidDateStr(t.targetDate)) return;
      var done = t.done === true;
      out.topics.push({
        id: cleanId(t.id, 'topic'), subject: subject, title: title, targetDate: t.targetDate, done: done,
        priority: PRIORITIES.indexOf(t.priority) !== -1 ? t.priority : 'Normal',
        completedDate: done && isValidDateStr(t.completedDate) ? t.completedDate : null
      });
    });

    (Array.isArray(raw.dates) ? raw.dates : []).forEach(function (m) {
      if (!m || typeof m !== 'object') return;
      var title = cleanText(m.title, 120);
      if (!title || !isValidDateStr(m.date)) return;
      out.dates.push({
        id: cleanId(m.id, 'date'), title: title,
        category: CATEGORIES.indexOf(m.category) !== -1 ? m.category : 'Other',
        subject: cleanText(m.subject, 80), date: m.date,
        time: isValidTimeStr(m.time) ? m.time : '', done: m.done === true
      });
    });

    var seen = {};
    (Array.isArray(raw.customSubjects) ? raw.customSubjects : []).forEach(function (s) {
      var name = cleanText(s, 80);
      if (name && !seen[name.toLowerCase()]) { seen[name.toLowerCase()] = true; out.customSubjects.push(name); }
    });

    if (raw.subjectColors && typeof raw.subjectColors === 'object' && !Array.isArray(raw.subjectColors)) {
      Object.keys(raw.subjectColors).forEach(function (k) {
        if (PALETTE.indexOf(raw.subjectColors[k]) !== -1) out.subjectColors[cleanText(k, 80).toLowerCase()] = raw.subjectColors[k];
      });
    }

    var sk = raw.streak && typeof raw.streak === 'object' ? raw.streak : {};
    out.streak = {
      count: (typeof sk.count === 'number' && isFinite(sk.count) && sk.count >= 0) ? Math.floor(sk.count) : 0,
      lastCompletedDate: isValidDateStr(sk.lastCompletedDate) ? sk.lastCompletedDate : null
    };
    return out;
  }

  /* ---------- persistence ---------- */
  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (err) {
      console.warn('TINKERS: could not save state', err);
      return false;
    }
  }

  // Returns { state, recovered }
  function loadState() {
    var raw = null;
    try { raw = localStorage.getItem(STORAGE_KEY); } catch (err) { raw = null; }
    if (raw === null) {
      var seed = createPresetState(DEFAULT_PRESET, null);
      saveState(seed);
      return { state: seed, recovered: false };
    }
    try {
      var cleaned = sanitizeState(JSON.parse(raw));
      if (!cleaned) throw new Error('Invalid state shape');
      return { state: cleaned, recovered: false };
    } catch (err) {
      console.warn('TINKERS: saved data was unreadable; restoring demo data.', err);
      var fresh = createPresetState(DEFAULT_PRESET, null);
      saveState(fresh);
      return { state: fresh, recovered: true };
    }
  }

  /* ---------- .ics export ---------- */
  function icsLocal(d) {
    return d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + 'T' + pad2(d.getHours()) + pad2(d.getMinutes()) + pad2(d.getSeconds());
  }
  function icsUtc(d) {
    return d.getUTCFullYear() + pad2(d.getUTCMonth() + 1) + pad2(d.getUTCDate()) + 'T' + pad2(d.getUTCHours()) + pad2(d.getUTCMinutes()) + pad2(d.getUTCSeconds()) + 'Z';
  }
  function icsEscape(t) {
    return String(t || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  }
  function icsFold(line) {
    var enc = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
    if (!enc || enc.encode(line).length <= 75) return line;
    var out = [], cur = '', bytes = 0, limit = 75;
    Array.from(line).forEach(function (ch) {
      var b = enc.encode(ch).length;
      if (bytes + b > limit) { out.push(cur); cur = ch; bytes = b; limit = 74; }
      else { cur += ch; bytes += b; }
    });
    out.push(cur);
    return out.join('\r\n ');
  }

  function generateICS(state) {
    var stamp = icsUtc(new Date());
    var lines = [
      'BEGIN:VCALENDAR', 'VERSION:2.0',
      'PRODID:-//TINKERS//Board Examination Countdown//EN',
      'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:TINKERS Board Schedule'
    ];
    state.exams.slice().sort(function (a, b) { return localDate(a.date, a.time) - localDate(b.date, b.time); }).forEach(function (e) {
      var s = localDate(e.date, e.time);
      var en = new Date(s.getTime() + 3 * 3600000);
      lines.push('BEGIN:VEVENT', 'UID:' + e.id + '@tinkers.local', 'DTSTAMP:' + stamp,
        'DTSTART:' + icsLocal(s), 'DTEND:' + icsLocal(en),
        'SUMMARY:' + icsEscape(e.subject + ' \u2014 Board Exam'));
      if (e.notes) lines.push('DESCRIPTION:' + icsEscape(e.notes));
      lines.push('CATEGORIES:Exam', 'END:VEVENT');
    });
    state.dates.slice().sort(function (a, b) { return localDate(a.date, a.time) - localDate(b.date, b.time); }).forEach(function (m) {
      var s = localDate(m.date, m.time || '09:00');
      var en = new Date(s.getTime() + 3600000);
      lines.push('BEGIN:VEVENT', 'UID:' + m.id + '@tinkers.local', 'DTSTAMP:' + stamp,
        'DTSTART:' + icsLocal(s), 'DTEND:' + icsLocal(en),
        'SUMMARY:' + icsEscape('[' + m.category + '] ' + m.title));
      if (m.subject) lines.push('DESCRIPTION:' + icsEscape('Subject: ' + m.subject));
      lines.push('CATEGORIES:' + icsEscape(m.category), 'END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    return lines.map(icsFold).join('\r\n') + '\r\n';
  }

  function triggerDownload(text, mime, filename) {
    var blob = new Blob([text], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }

  function downloadICS(state) {
    triggerDownload(generateICS(state), 'text/calendar;charset=utf-8', 'tinkers-schedule.ics');
  }

  /* ---------- JSON backup ---------- */
  function exportBackupJSON(state) {
    triggerDownload(JSON.stringify(state, null, 2), 'application/json', 'tinkers-backup-' + todayStr() + '.json');
  }

  function parseBackupJSON(text) {
    try {
      var cleaned = sanitizeState(JSON.parse(text));
      if (!cleaned) return { ok: false, error: 'That file is not a valid TINKERS backup.' };
      return { ok: true, state: cleaned };
    } catch (err) {
      return { ok: false, error: 'That file could not be read as JSON.' };
    }
  }

  window.TinkersStorage = {
    STORAGE_KEY: STORAGE_KEY, DEFAULT_PRESET: DEFAULT_PRESET, PRESETS: PRESETS,
    CATEGORIES: CATEGORIES, PRIORITIES: PRIORITIES, THEMES: THEMES, PALETTE: PALETTE,
    escapeHtml: escapeHtml, genId: genId, cleanText: cleanText,
    loadState: loadState, saveState: saveState, sanitizeState: sanitizeState,
    createEmptyState: createEmptyState, createPresetState: createPresetState,
    generateICS: generateICS, downloadICS: downloadICS,
    exportBackupJSON: exportBackupJSON, parseBackupJSON: parseBackupJSON
  };
})();
