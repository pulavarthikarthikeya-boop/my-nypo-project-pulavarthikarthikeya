/* TINKERS — rendering, modals, events, ticker. */
(function () {
  'use strict';

  var S = window.TinkersStorage;
  var C = window.TinkersCountdown;
  var P = window.TinkersPlanner;
  var esc = S.escapeHtml;

  var state = null;
  var ui = {
    view: 'overview', examSearch: '', examFilter: 'all', planSubject: null, dateFilter: 'All',
    alertsOpen: false, moreOpen: false, planInfoOpen: false, renderedDate: '', statusKey: ''
  };

  var VIEW_TITLES = {
    overview: 'Overview', exams: 'My Exams', plan: 'Study Plan', today: 'Today',
    dates: 'Important Dates', progress: 'Progress', settings: 'Settings & Profile'
  };
  var THEME_LABELS = {
    'tinkers-original': 'Tinkers Original', 'studio-mint': 'Studio Mint', 'berry-pop': 'Berry Pop', 'citrus-ink': 'Citrus Ink'
  };
  var THEME_SWATCHES = {
    'tinkers-original': ['#4563F7', '#FF824D', '#C7F36B'],
    'studio-mint': ['#0F8F7A', '#FF6B6B', '#C7F36B'],
    'berry-pop': ['#B5179E', '#FFB703', '#C7F36B'],
    'citrus-ink': ['#20212A', '#F5A300', '#C7F36B']
  };
  var CATEGORY_CLASS = {
    'Practical': 'mk-practical', 'Pre-board': 'mk-preboard', 'Admit Card': 'mk-admit', 'Result': 'mk-result', 'Other': 'mk-other'
  };

  function $(id) { return document.getElementById(id); }

  /* ============================== Icons ============================== */
  var ICONS = {
    overview: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
    exams: '<path d="M9 3.5h6v2.5H9z"/><path d="M7 5h-1a1 1 0 0 0-1 1v13.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-1"/><path d="M8.5 11h7M8.5 15h4.5"/>',
    plan: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><path d="M3.5 6.5l1.2 1.2 2-2.4M3.5 12l1.2 1.2 2-2.4M3.5 17.5l1.2 1.2 2-2.4"/>',
    today: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
    dates: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    progress: '<path d="M4 20V11M10 20V4M16 20v-6M2.5 20h19"/>',
    settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 21h4"/>',
    download: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    more: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    trash: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/>',
    flame: '<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 .3 1.5 1 2 2 2-.5-3 0-5 1-8z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12h.01"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    alert: '<path d="M12 4l9 16H3z"/><path d="M12 10v4.5M12 17.5v.01"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    spark: '<path d="M12 3l2.2 6.3L21 12l-6.8 2.7L12 21l-2.2-6.3L3 12l6.8-2.7z"/>',
    palette: '<circle cx="12" cy="12" r="9"/><circle cx="9" cy="10" r="1.2" fill="currentColor"/><circle cx="13" cy="8.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="11.5" r="1.2" fill="currentColor"/><path d="M14.5 16.5a2 2 0 0 1-2-2v-.5a1.5 1.5 0 0 1 1.5-1.5h2"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>'
  };

  function icon(name, cls) {
    return '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (ICONS[name] || '') + '</svg>';
  }

  function hydrateIcons() {
    document.querySelectorAll('[data-icon]').forEach(function (el) { el.innerHTML = icon(el.getAttribute('data-icon')); });
  }

  /* ============================== Small UI helpers ============================== */
  function pad2(n) { return C.pad2(n); }
  function today(now) { return C.getLocalDateString(now || new Date()); }

  function dot(color) { return '<i class="dot" style="background:' + esc(color) + '"></i>'; }
  function subjChip(name, color) { return '<span class="subj-chip">' + dot(color) + esc(name) + '</span>'; }

  function bar(pct, label) {
    return '<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '" aria-label="' + esc(label) + '"><span style="width:' + pct + '%"></span></div>';
  }

  function statusPill(status) {
    var cls = { 'Completed': 'st-completed', 'Overdue': 'st-overdue', 'Due Today': 'st-today', 'Upcoming': 'st-upcoming' }[status] || 'st-upcoming';
    return '<span class="pill-tag ' + cls + '">' + esc(status) + '</span>';
  }

  function prioTag(p) { return '<span class="prio prio-' + esc(String(p).toLowerCase()) + '">' + esc(p) + '</span>'; }

  function checkbox(id, checked, label, changeAction, extra) {
    return '<span class="cb"><input type="checkbox" id="' + esc(id) + '" data-change="' + changeAction + '" data-id="' + esc(extra) + '" data-fkey="' + esc(id) + '"' + (checked ? ' checked' : '') + ' aria-label="' + esc(label) + '"><span class="cb-box">' + icon('check') + '</span></span>';
  }

  function relBadge(dateStr, todayStr) {
    var r = C.relativeDays(dateStr, todayStr);
    return '<span class="rel rel-' + r.tone + '">' + esc(r.text) + '</span>';
  }

  function emptyState(title, text, buttonsHtml) {
    return '<div class="empty card"><div class="empty-art" aria-hidden="true">' + icon('spark') + '</div><h3>' + esc(title) + '</h3><p>' + esc(text) + '</p>' + (buttonsHtml ? '<div class="empty-actions">' + buttonsHtml + '</div>' : '') + '</div>';
  }

  function btn(label, action, opts) {
    opts = opts || {};
    var attrs = ' data-action="' + action + '"';
    if (opts.id) attrs += ' data-id="' + esc(opts.id) + '"';
    if (opts.subject !== undefined) attrs += ' data-subject="' + esc(opts.subject) + '"';
    if (opts.view) attrs += ' data-view="' + opts.view + '"';
    if (opts.aria) attrs += ' aria-label="' + esc(opts.aria) + '"';
    return '<button type="button" class="btn ' + (opts.cls || 'btn-ghost') + (opts.small ? ' btn-sm' : '') + '"' + attrs + '>' + (opts.icon ? icon(opts.icon) : '') + '<span>' + esc(label) + '</span></button>';
  }

  var PRESET_SHORT = {
    'cbse-12-science': 'CBSE 12 Science',
    'cbse-12-commerce': 'CBSE 12 Commerce',
    'cbse-10-standard': 'CBSE 10 Standard'
  };

  function demoNotice() {
    if (!state.isDemo) return '';
    var pills = S.PRESETS.map(function (p) {
      var active = state.activePreset === p.id;
      return '<button type="button" class="notice-pill' + (active ? ' is-active' : '') + '" data-action="load-preset" data-preset="' + esc(p.id) + '" aria-pressed="' + active + '">' + esc(PRESET_SHORT[p.id] || p.name) + '</button>';
    }).join('');
    return '<div class="notice"><div class="notice-body">' + icon('info') +
      '<p><strong>Editable Demo Template.</strong> Dates, milestones and chapters below are illustrative samples \u2014 customize freely or switch board presets:</p></div>' +
      '<div class="notice-controls" role="group" aria-label="Quick board preset switcher">' + pills +
      '<button type="button" class="notice-pill notice-pill-clear" data-action="clear-all">Start Fresh</button></div></div>';
  }

  function hasData() { return state.exams.length || state.topics.length || state.dates.length; }

  /* ============================== Toasts & modal ============================== */
  function showToast(message, type) {
    var region = $('toast-region');
    var el = document.createElement('div');
    el.className = 'toast toast-' + (type || 'info');
    el.textContent = message;
    region.appendChild(el);
    while (region.children.length > 4) region.removeChild(region.firstChild);
    setTimeout(function () {
      el.classList.add('toast-out');
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 260);
    }, 3200);
  }

  var modalReturnFocus = null;
  var modalSubmit = null;
  var modalConfirm = null;

  function openModal(title, html) {
    modalReturnFocus = document.activeElement;
    $('modal-title').textContent = title;
    $('modal-body').innerHTML = html;
    $('modal-backdrop').hidden = false;
    document.body.classList.add('modal-open');
    var first = $('modal-body').querySelector('input:not([type=hidden]), select, textarea') || $('modal-body').querySelector('button');
    if (first) first.focus();
  }

  function closeModal() {
    $('modal-backdrop').hidden = true;
    $('modal-body').innerHTML = '';
    document.body.classList.remove('modal-open');
    modalSubmit = null;
    modalConfirm = null;
    if (modalReturnFocus && document.contains(modalReturnFocus) && modalReturnFocus.focus) modalReturnFocus.focus();
    modalReturnFocus = null;
  }

  function field(id, label, inner, hint) {
    return '<div class="form-field"><label for="' + id + '">' + esc(label) + '</label>' + inner + (hint ? '<p class="hint">' + esc(hint) + '</p>' : '') + '</div>';
  }

  function openForm(title, fieldsHtml, submitLabel, handler) {
    modalSubmit = handler;
    openModal(title, '<form id="modal-form" novalidate>' + fieldsHtml + '<p id="form-error" class="form-error" role="alert"></p>' +
      '<div class="modal-actions"><button type="button" class="btn btn-ghost" data-modal-cancel>Cancel</button><button type="submit" class="btn btn-primary">' + esc(submitLabel) + '</button></div></form>');
  }

  function confirmDialog(title, message, label, handler) {
    modalConfirm = handler;
    openModal(title, '<p class="confirm-text">' + esc(message) + '</p><div class="modal-actions"><button type="button" class="btn btn-ghost" data-modal-cancel>Cancel</button><button type="button" class="btn btn-danger" data-modal-confirm>' + esc(label) + '</button></div>');
  }

  function subjectOptions(selected, allowNone) {
    var names = P.subjectNames(state);
    if (selected && names.map(P.key).indexOf(P.key(selected)) === -1) names.push(selected);
    var html = allowNone ? '<option value="">\u2014 None \u2014</option>' : '';
    names.forEach(function (n) {
      html += '<option value="' + esc(n) + '"' + (P.key(n) === P.key(selected) ? ' selected' : '') + '>' + esc(n) + '</option>';
    });
    return html;
  }

  function simpleOptions(list, selected) {
    return list.map(function (v) { return '<option value="' + esc(v) + '"' + (v === selected ? ' selected' : '') + '>' + esc(v) + '</option>'; }).join('');
  }

  /* ============================== Mutations ============================== */
  function commit(message, type) {
    P.ensureSubjectColors(state);
    S.saveState(state);
    render();
    if (message) showToast(message, type || 'success');
  }

  function findBy(list, id) { return list.filter(function (x) { return x.id === id; })[0] || null; }

  function toggleTopic(id, done) {
    var t = findBy(state.topics, id);
    if (!t) return;
    var was = t.done;
    t.done = !!done;
    t.completedDate = t.done ? today() : null;
    if (t.done && !was) P.recordStreakCompletion(state, new Date());
    commit(t.done ? 'Completed! Study plan recalculated.' : 'Moved back to pending. Study plan recalculated.', t.done ? 'success' : 'info');
  }

  function toggleDate(id, done) {
    var d = findBy(state.dates, id);
    if (!d) return;
    d.done = !!done;
    commit(d.done ? 'Marked as completed.' : 'Marked as not completed.');
  }

  /* ---------- exams ---------- */
  function openExamForm(id) {
    var exam = id ? findBy(state.exams, id) : null;
    var fields =
      field('f-subject', 'Subject', '<input id="f-subject" name="subject" type="text" maxlength="80" required value="' + esc(exam ? exam.subject : '') + '" placeholder="e.g. Physics">') +
      '<div class="form-row">' +
      field('f-date', 'Date', '<input id="f-date" name="date" type="date" required value="' + esc(exam ? exam.date : '') + '">') +
      field('f-time', 'Time', '<input id="f-time" name="time" type="time" required value="' + esc(exam ? exam.time : '10:30') + '">') +
      '</div><div class="form-row">' +
      field('f-board', 'Board', '<input id="f-board" name="board" type="text" maxlength="30" value="' + esc(exam ? (exam.board || state.profile.board) : state.profile.board) + '" placeholder="e.g. CBSE">') +
      field('f-class', 'Class', '<input id="f-class" name="className" type="text" maxlength="30" value="' + esc(exam ? (exam.className || state.profile.className) : state.profile.className) + '" placeholder="e.g. Class 12">') +
      '</div>' +
      field('f-notes', 'Notes (optional)', '<input id="f-notes" name="notes" type="text" maxlength="200" value="' + esc(exam ? exam.notes : '') + '" placeholder="Exam code, venue, etc.">', 'Exams in the past are shown as Completed.');
    openForm(exam ? 'Edit exam' : 'Add exam', fields, exam ? 'Save changes' : 'Add exam', function (f) {
      var subject = S.cleanText(f.subject.value, 80);
      var date = f.date.value;
      var time = f.time.value;
      var board = S.cleanText(f.board.value, 30) || state.profile.board;
      var className = S.cleanText(f.className.value, 30) || state.profile.className;
      var notes = S.cleanText(f.notes.value, 200);
      if (!subject) return 'Please enter a subject.';
      if (!C.isValidDateStr(date)) return 'Please pick a valid exam date.';
      if (!C.isValidTimeStr(time)) return 'Please pick a valid exam time.';
      var dup = state.exams.some(function (e) { return P.key(e.subject) === P.key(subject) && (!exam || e.id !== exam.id); });
      if (dup) return 'An exam for "' + subject + '" already exists. Edit it instead.';
      if (exam) {
        var old = exam.subject;
        exam.subject = subject; exam.date = date; exam.time = time; exam.board = board; exam.className = className; exam.notes = notes;
        if (old !== subject) renameSubject(old, subject);
      } else {
        state.exams.push({ id: S.genId('exam'), subject: subject, date: date, time: time, board: board, className: className, notes: notes });
      }
      commit(exam ? 'Exam updated.' : 'Exam added.');
      return null;
    });
  }

  function renameSubject(oldName, newName) {
    state.topics.forEach(function (t) { if (P.key(t.subject) === P.key(oldName)) t.subject = newName; });
    state.dates.forEach(function (d) { if (P.key(d.subject) === P.key(oldName)) d.subject = newName; });
    state.customSubjects = state.customSubjects.map(function (s) { return P.key(s) === P.key(oldName) ? newName : s; });
    var oldKey = P.key(oldName);
    var newKey = P.key(newName);
    if (state.subjectColors[oldKey] && oldKey !== newKey) {
      if (!state.subjectColors[newKey]) state.subjectColors[newKey] = state.subjectColors[oldKey];
      delete state.subjectColors[oldKey];
    }
    if (ui.planSubject && P.key(ui.planSubject) === oldKey) ui.planSubject = newName;
  }

  function deleteExam(id) {
    var exam = findBy(state.exams, id);
    if (!exam) return;
    confirmDialog('Delete exam', 'Delete the ' + exam.subject + ' exam? Its study topics stay in your Study Plan.', 'Delete exam', function () {
      state.exams = state.exams.filter(function (e) { return e.id !== id; });
      commit('Exam deleted.');
    });
  }

  /* ---------- topics ---------- */
  function openTopicForm(id, presetSubject) {
    var topic = id ? findBy(state.topics, id) : null;
    if (!P.subjectNames(state).length) { showToast('Add an exam or a custom subject first.', 'warning'); return; }
    var subj = topic ? topic.subject : (presetSubject || ui.planSubject || P.subjectNames(state)[0]);
    var fields =
      field('f-subject', 'Subject', '<select id="f-subject" name="subject">' + subjectOptions(subj, false) + '</select>') +
      field('f-title', 'Topic / chapter title', '<input id="f-title" name="title" type="text" maxlength="120" required value="' + esc(topic ? topic.title : '') + '" placeholder="e.g. Ray Optics">') +
      '<div class="form-row">' +
      field('f-target', 'Target date', '<input id="f-target" name="targetDate" type="date" required value="' + esc(topic ? topic.targetDate : '') + '">') +
      field('f-priority', 'Priority', '<select id="f-priority" name="priority">' + simpleOptions(S.PRIORITIES, topic ? topic.priority : 'Normal') + '</select>') +
      '</div>' +
      '<div class="form-check"><span class="cb"><input id="f-done" name="done" type="checkbox"' + (topic && topic.done ? ' checked' : '') + '><span class="cb-box">' + icon('check') + '</span></span><label for="f-done">Already completed</label></div>';
    openForm(topic ? 'Edit topic' : 'Add topic', fields, topic ? 'Save changes' : 'Add topic', function (f) {
      var title = S.cleanText(f.title.value, 120);
      var subject = S.cleanText(f.subject.value, 80);
      var target = f.targetDate.value;
      if (!title) return 'Please enter a topic title.';
      if (!subject) return 'Please choose a subject.';
      if (!C.isValidDateStr(target)) return 'Please pick a valid target date.';
      var done = f.done.checked;
      var priority = S.PRIORITIES.indexOf(f.priority.value) !== -1 ? f.priority.value : 'Normal';
      if (topic) {
        var was = topic.done;
        topic.subject = subject; topic.title = title; topic.targetDate = target; topic.priority = priority; topic.done = done;
        topic.completedDate = done ? (was && topic.completedDate ? topic.completedDate : today()) : null;
        if (done && !was) P.recordStreakCompletion(state, new Date());
      } else {
        state.topics.push({ id: S.genId('topic'), subject: subject, title: title, targetDate: target, done: done, priority: priority, completedDate: done ? today() : null });
        if (done) P.recordStreakCompletion(state, new Date());
      }
      ui.planSubject = subject;
      commit(topic ? 'Topic updated.' : 'Topic added.');
      return null;
    });
  }

  function openBulkForm(presetSubject) {
    if (!P.subjectNames(state).length) { showToast('Add an exam or a custom subject first.', 'warning'); return; }
    var subj = presetSubject || ui.planSubject || P.subjectNames(state)[0];
    var fields =
      field('f-subject', 'Subject', '<select id="f-subject" name="subject">' + subjectOptions(subj, false) + '</select>') +
      field('f-lines', 'Topics (one per line)', '<textarea id="f-lines" name="lines" rows="7" placeholder="Topic one&#10;Topic two&#10;Topic three"></textarea>', 'Target dates are spaced from today up to 5 days before the subject\u2019s exam.') +
      field('f-priority', 'Priority for all', '<select id="f-priority" name="priority">' + simpleOptions(S.PRIORITIES, 'Normal') + '</select>');
    openForm('Bulk add topics', fields, 'Add topics', function (f) {
      var subject = S.cleanText(f.subject.value, 80);
      var titles = f.lines.value.split(/\r?\n/).map(function (l) { return S.cleanText(l, 120); }).filter(Boolean);
      if (!subject) return 'Please choose a subject.';
      if (!titles.length) return 'Enter at least one topic title (one per line).';
      if (titles.length > 60) return 'Please add at most 60 topics at once.';
      var priority = S.PRIORITIES.indexOf(f.priority.value) !== -1 ? f.priority.value : 'Normal';
      var dates = P.computeBulkTopicDates(state, subject, titles.length, new Date());
      titles.forEach(function (t, i) {
        state.topics.push({ id: S.genId('topic'), subject: subject, title: t, targetDate: dates[i], done: false, priority: priority, completedDate: null });
      });
      ui.planSubject = subject;
      commit(titles.length + ' topic' + (titles.length === 1 ? '' : 's') + ' added.');
      return null;
    });
  }

  function deleteTopic(id) {
    var t = findBy(state.topics, id);
    if (!t) return;
    confirmDialog('Delete topic', 'Delete "' + t.title + '" from ' + t.subject + '?', 'Delete', function () {
      state.topics = state.topics.filter(function (x) { return x.id !== id; });
      commit('Topic deleted.');
    });
  }

  function openSubjectForm() {
    openForm('Add custom subject', field('f-name', 'Subject name', '<input id="f-name" name="name" type="text" maxlength="80" required placeholder="e.g. Sanskrit">'), 'Add subject', function (f) {
      var name = S.cleanText(f.name.value, 80);
      if (!name) return 'Please enter a subject name.';
      if (P.subjectNames(state).map(P.key).indexOf(P.key(name)) !== -1) return 'That subject already exists.';
      state.customSubjects.push(name);
      ui.planSubject = name;
      commit('Subject added.');
      return null;
    });
  }

  function removeSubject(name) {
    var count = state.topics.filter(function (t) { return P.key(t.subject) === P.key(name); }).length;
    confirmDialog('Remove subject', 'Remove ' + name + (count ? ' and its ' + count + ' topic' + (count === 1 ? '' : 's') : '') + '?', 'Remove subject', function () {
      state.topics = state.topics.filter(function (t) { return P.key(t.subject) !== P.key(name); });
      state.customSubjects = state.customSubjects.filter(function (s) { return P.key(s) !== P.key(name); });
      if (ui.planSubject && P.key(ui.planSubject) === P.key(name)) ui.planSubject = null;
      commit('Subject removed.');
    });
  }

  /* ---------- important dates ---------- */
  function openDateForm(id) {
    var d = id ? findBy(state.dates, id) : null;
    var fields =
      field('f-title', 'Title', '<input id="f-title" name="title" type="text" maxlength="120" required value="' + esc(d ? d.title : '') + '" placeholder="e.g. Physics practical exam">') +
      '<div class="form-row">' +
      field('f-category', 'Category', '<select id="f-category" name="category">' + simpleOptions(S.CATEGORIES, d ? d.category : 'Practical') + '</select>') +
      field('f-dsubject', 'Subject (optional)', '<select id="f-dsubject" name="subject">' + subjectOptions(d ? d.subject : '', true) + '</select>') +
      '</div><div class="form-row">' +
      field('f-date', 'Date', '<input id="f-date" name="date" type="date" required value="' + esc(d ? d.date : '') + '">') +
      field('f-time', 'Time (optional)', '<input id="f-time" name="time" type="time" value="' + esc(d ? d.time : '') + '">') +
      '</div><div class="form-check"><span class="cb"><input id="f-done" name="done" type="checkbox"' + (d && d.done ? ' checked' : '') + '><span class="cb-box">' + icon('check') + '</span></span><label for="f-done">Mark as completed</label></div>';
    openForm(d ? 'Edit important date' : 'Add important date', fields, d ? 'Save changes' : 'Add date', function (f) {
      var title = S.cleanText(f.title.value, 120);
      if (!title) return 'Please enter a title.';
      if (!C.isValidDateStr(f.date.value)) return 'Please pick a valid date.';
      if (f.time.value && !C.isValidTimeStr(f.time.value)) return 'Please enter a valid time or leave it empty.';
      var data = {
        title: title, category: S.CATEGORIES.indexOf(f.category.value) !== -1 ? f.category.value : 'Other',
        subject: S.cleanText(f.subject.value, 80), date: f.date.value, time: f.time.value || '', done: f.done.checked
      };
      if (d) Object.assign(d, data); else state.dates.push(Object.assign({ id: S.genId('date') }, data));
      commit(d ? 'Important date updated.' : 'Important date added.');
      return null;
    });
  }

  function deleteDate(id) {
    var d = findBy(state.dates, id);
    if (!d) return;
    confirmDialog('Delete important date', 'Delete "' + d.title + '"?', 'Delete', function () {
      state.dates = state.dates.filter(function (x) { return x.id !== id; });
      commit('Important date deleted.');
    });
  }

  /* ---------- presets / data controls ---------- */
  function loadPreset(presetId) {
    var preset = S.PRESETS.filter(function (p) { return p.id === presetId; })[0];
    if (!preset) { showToast('Unknown preset.', 'error'); return; }
    var apply = function () {
      state = S.createPresetState(presetId, state);
      ui.planSubject = null;
      commit('Loaded: ' + preset.name);
    };
    if (!state.isDemo && hasData()) confirmDialog('Load sample preset', 'Loading "' + preset.name + '" replaces your current exams, topics and dates. Your profile and settings are kept.', 'Load preset', apply);
    else apply();
  }

  function resetDemo() {
    confirmDialog('Reset demo data', 'Restore the sample preset and discard any changes to exams, topics and dates?', 'Reset demo data', function () {
      state = S.createPresetState(state.activePreset || S.DEFAULT_PRESET, state);
      ui.planSubject = null;
      commit('Demo data reset.');
    });
  }

  function clearAll() {
    confirmDialog('Clear all data (start fresh)', 'This permanently removes all exams, topics, important dates and your streak from this browser. Your profile and settings are kept.', 'Clear everything', function () {
      state = S.createEmptyState(state);
      ui.planSubject = null;
      commit('All data cleared. Starting fresh.');
    });
  }

  function exportICS() {
    if (!state.exams.length && !state.dates.length) { showToast('Nothing to export yet \u2014 add an exam or important date first.', 'warning'); return; }
    try { S.downloadICS(state); showToast('Calendar exported (tinkers-schedule.ics).', 'success'); }
    catch (err) { console.warn('TINKERS: ics export failed', err); showToast('Could not export the calendar file.', 'error'); }
  }

  function exportJSON() {
    try { S.exportBackupJSON(state); showToast('Backup downloaded.', 'success'); }
    catch (err) { console.warn('TINKERS: backup failed', err); showToast('Could not create the backup.', 'error'); }
  }

  function importJSON(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      var res = S.parseBackupJSON(String(reader.result || ''));
      if (!res.ok) { showToast(res.error, 'error'); return; }
      state = res.state;
      ui.planSubject = null;
      commit('Backup imported.');
    };
    reader.onerror = function () { showToast('Could not read that file.', 'error'); };
    reader.readAsText(file);
  }

  /* ---------- reminders ---------- */
  function notifStatusText() {
    if (typeof window.Notification === 'undefined') return 'Browser notifications are not supported here. In-app alerts still work.';
    if (Notification.permission === 'denied') return 'Notifications are blocked in your browser settings. In-app alerts still work.';
    if (state.settings.reminders && Notification.permission === 'granted') return 'Browser reminders are on.';
    return 'Browser reminders are off.';
  }

  function sendReminderNotification() {
    try {
      var items = P.computeReminders(state, new Date());
      if (!items.length || typeof window.Notification === 'undefined' || Notification.permission !== 'granted') return;
      new Notification('TINKERS reminders', {
        body: items.slice(0, 4).map(function (i) { return i.title + ' (' + i.when + ')'; }).join('\n')
      });
    } catch (err) { console.warn('TINKERS: notification failed', err); }
  }

  function previewAlert() {
    var now = new Date();
    var warnings = P.computeSmartWarnings(state, now).warnings;
    var reminders = P.computeReminders(state, now);
    if (warnings.length) {
      showToast('Alert preview: ' + warnings[0].text, 'warning');
    } else if (reminders.length) {
      showToast('Alert preview: ' + reminders[0].title + ' (' + reminders[0].when + ')', 'info');
    } else {
      showToast('Alert preview: You are all caught up — no urgent deadlines this week!', 'success');
    }
  }

  function copyStudyFlex() {
    var flex = P.computeStudyFlex(state, new Date());
    var text = flex.copyText;
    function fallbackCopy() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        showToast(ok ? 'Study Flex copied to clipboard!' : 'Study Flex ready: ' + flex.tier, ok ? 'success' : 'info');
      } catch (err) {
        showToast('Could not copy automatically. Tier: ' + flex.tier, 'warning');
      }
    }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(function () {
        showToast('Study Flex copied to clipboard!', 'success');
      }).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
  }

  function cycleTheme() {
    var idx = S.THEMES.indexOf(state.settings.theme);
    var next = S.THEMES[(idx + 1) % S.THEMES.length];
    state.settings.theme = next;
    commit('Theme: ' + THEME_LABELS[next]);
  }

  function toggleReminders() {
    if (state.settings.reminders) { state.settings.reminders = false; commit('Browser reminders turned off.', 'info'); return; }
    if (typeof window.Notification === 'undefined') { showToast('Browser notifications are not supported here.', 'warning'); render(); return; }
    if (Notification.permission === 'denied') { showToast('Notifications are blocked. Allow them in your browser settings.', 'warning'); render(); return; }
    var finish = function (perm) {
      if (perm === 'granted') { state.settings.reminders = true; commit('Browser reminders enabled.'); sendReminderNotification(); }
      else { showToast('Notification permission was not granted.', 'warning'); render(); }
    };
    try {
      if (Notification.permission === 'granted') { finish('granted'); return; }
      var res = Notification.requestPermission(finish);
      if (res && typeof res.then === 'function') res.then(finish).catch(function () { finish('denied'); });
    } catch (err) { showToast('Could not request notification permission.', 'warning'); }
  }

  /* ============================== Chrome ============================== */
  function initials(name) {
    var parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'S';
    return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
  }

  function renderChrome(now) {
    var root = document.documentElement;
    root.setAttribute('data-theme', state.settings.theme);
    root.setAttribute('data-card-style', state.settings.cardStyle);
    $('page-title').textContent = VIEW_TITLES[ui.view];
    $('page-date').textContent = C.formatHeaderDate(now);
    document.title = 'TINKERS \u2014 Board Examination Countdown';

    document.querySelectorAll('[data-view]').forEach(function (b) {
      if (b.getAttribute('data-view') === ui.view) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    var moreActive = ['dates', 'progress', 'settings'].indexOf(ui.view) !== -1;
    if (moreActive) $('mobile-more-btn').setAttribute('aria-current', 'page'); else $('mobile-more-btn').removeAttribute('aria-current');

    $('profile-monogram').textContent = state.profile.monogram || initials(state.profile.name);
    $('profile-name').textContent = state.profile.name;
    $('profile-meta').textContent = state.profile.className + ' \u2022 ' + state.profile.board;
    $('sidebar-demo-badge').hidden = !state.isDemo;
    $('mobile-demo-badge').hidden = !state.isDemo;

    var warnings = P.computeSmartWarnings(state, now).warnings;
    var reminders = P.computeReminders(state, now);
    var totalAlerts = warnings.length + reminders.length;
    var badge = $('alerts-badge');
    badge.hidden = totalAlerts === 0;
    badge.textContent = String(totalAlerts);
    $('alerts-btn').setAttribute('aria-label', totalAlerts ? 'Alerts, ' + totalAlerts + ' items' : 'Alerts, none');
    $('alerts-btn').setAttribute('aria-expanded', ui.alertsOpen ? 'true' : 'false');

    var drawer = $('warnings-drawer');
    drawer.hidden = !ui.alertsOpen;
    if (ui.alertsOpen) {
      var warnBlock = warnings.length
        ? '<div class="drawer-sec"><h3 class="drawer-sub">Active Warnings (' + warnings.length + ')</h3><ul class="warn-list">' + warnings.map(function (w) {
          return '<li class="warn-item warn-' + w.kind + '">' + icon('alert') + '<span>' + esc(w.text) + '</span><button type="button" class="btn btn-ghost btn-sm" data-action="jump" data-view="' + w.action.view + '" data-subject="' + esc(w.action.subject || '') + '">' + esc(w.action.label) + '</button></li>';
        }).join('') + '</ul></div>'
        : '';
      var remBlock = reminders.length
        ? '<div class="drawer-sec"><h3 class="drawer-sub">Due Within 7 Days (' + reminders.length + ')</h3><ul class="warn-list">' + reminders.slice(0, 8).map(function (r) {
          return '<li class="warn-item">' + icon('clock') + '<span><strong>' + esc(r.kind) + ':</strong> ' + esc(r.title) + ' <em class="muted">(' + esc(r.when) + ')</em></span>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-action="jump" data-view="' + esc(r.view) + '" data-subject="' + esc(r.subject || '') + '">Open</button></li>';
        }).join('') + '</ul></div>'
        : '';
      var emptyMsg = (!warnings.length && !reminders.length)
        ? '<p class="muted">All clear \u2014 no schedule warnings and nothing due in the next 7 days.</p>'
        : '';
      drawer.innerHTML = '<div class="drawer-head"><h2>Reminders &amp; Warnings</h2><button type="button" class="icon-btn" data-action="close-warnings" aria-label="Close reminders and warnings">' + icon('close') + '</button></div>' +
        warnBlock + remBlock + emptyMsg +
        '<div class="drawer-footer"><div class="drawer-actions">' +
        btn('Preview Alert', 'preview-alert', { small: true, icon: 'bell' }) +
        btn(state.settings.reminders ? 'Disable Browser Alerts' : 'Enable Browser Alerts', 'toggle-reminders', { cls: state.settings.reminders ? 'btn-ghost' : 'btn-primary', small: true }) +
        '</div><p class="drawer-status muted" role="status">' + esc(notifStatusText()) + '</p></div>';
    }
    $('mobile-more-sheet').hidden = !ui.moreOpen;
    $('mobile-more-btn').setAttribute('aria-expanded', ui.moreOpen ? 'true' : 'false');
  }

  /* ============================== Views ============================== */
  function heroHtml(now) {
    if (!state.exams.length) {
      return '<section class="hero hero-empty"><span class="chip chip-accent">NEXT EXAM</span><h2>No exams yet</h2><p>Add your first exam or load a board preset to start the countdown.</p><div class="empty-actions">' +
        btn('Add Exam', 'add-exam', { cls: 'btn-accent', icon: 'plus' }) + btn('Load CBSE 12 Science preset', 'load-default', { cls: 'btn-hero-ghost' }) + '</div></section>';
    }
    var exam = C.getNextHeroExam(state.exams, now);
    if (!exam) {
      return '<section class="hero hero-empty"><span class="chip chip-accent">ALL DONE</span><h2>All scheduled exams completed</h2><p>Every exam on your list is behind you. Add another exam to keep the countdown going.</p><div class="empty-actions">' +
        btn('Add Exam', 'add-exam', { cls: 'btn-accent', icon: 'plus' }) + btn('View all exams', 'nav', { cls: 'btn-hero-ghost', view: 'exams' }) + '</div></section>';
    }
    var info = C.classifyExam(exam, now);
    var meta = esc(C.formatDisplayDate(exam.date)) + ' \u2022 ' + esc(C.formatTime12h(exam.time));
    var counter;
    if (info.status === 'in-progress') {
      counter = '<div class="hero-live"><span class="live-dot" aria-hidden="true"></span><span class="hero-live-text">In progress</span></div>';
    } else {
      counter = '<div class="countdown" data-countdown="hero" role="timer" aria-label="Time remaining until ' + esc(exam.subject) + '">' +
        '<div class="cd-unit"><span class="cd-num" data-hero-days>' + info.days + '</span><span class="cd-label">Days</span></div>' +
        '<div class="cd-unit"><span class="cd-num" data-hero-hours>' + pad2(info.hours) + '</span><span class="cd-label">Hours</span></div>' +
        '<div class="cd-unit"><span class="cd-num" data-hero-mins>' + pad2(info.minutes) + '</span><span class="cd-label">Minutes</span></div>' +
        '<div class="cd-unit cd-sec-unit"><span class="cd-num" data-hero-secs>' + pad2(info.seconds) + '</span><span class="cd-label">Sec</span></div></div>';
    }
    return '<section class="hero" aria-label="Next exam countdown">' +
      '<div class="hero-chips"><span class="chip chip-accent">' + (info.status === 'in-progress' ? 'IN PROGRESS' : 'NEXT EXAM') + '</span>' +
      (info.status === 'upcoming' && info.isExamDay ? '<span class="chip chip-cream">Exam day \u2022 Starting soon</span>' : '') + '</div>' +
      '<h2 class="hero-subject">' + esc(exam.subject) + '</h2><p class="hero-meta">' + meta + '</p>' +
      (exam.notes ? '<p class="hero-notes">' + esc(exam.notes) + '</p>' : '') + counter +
      '<div class="hero-actions">' + btn('View all exams', 'nav', { cls: 'btn-hero', view: 'exams', icon: 'arrow' }) +
      '<a class="btn btn-hero-ghost" href="' + esc(C.buildGoogleCalendarUrl(exam)) + '" target="_blank" rel="noopener noreferrer">' + icon('external') + '<span>Google Calendar</span></a></div></section>';
  }

  function insightsHtml(now) {
    var res = P.computeSmartWarnings(state, now);
    var items = '';
    res.warnings.forEach(function (w) {
      items += '<li class="insight">' + icon('alert') + '<span>' + esc(w.text) + '</span><button type="button" class="btn btn-ink btn-sm" data-action="jump" data-view="' + w.action.view + '" data-subject="' + esc(w.action.subject || '') + '">' + esc(w.action.label) + '</button></li>';
    });
    if (res.highestBacklog) {
      var h = res.highestBacklog;
      items += '<li class="insight">' + icon('target') + '<span>Highest backlog: <strong>' + esc(h.subject) + '</strong> has ' + h.remaining + ' topic' + (h.remaining === 1 ? '' : 's') + ' left.</span><button type="button" class="btn btn-ink btn-sm" data-action="jump" data-view="plan" data-subject="' + esc(h.subject) + '">Open plan</button></li>';
    }
    var body;
    if (items) body = '<ul class="insight-list">' + items + '</ul>';
    else if (!state.exams.length && !state.topics.length) body = '<p>Add exams and study topics to unlock insights.</p>';
    else body = '<p>All clear \u2014 no close exam gaps and no overdue topics.</p>';
    return '<section class="insights"><h2>' + icon('spark') + ' Smart insights</h2>' + body + '</section>';
  }

  function kpiHtml(now) {
    var m = P.computeOverallMetrics(state, now);
    function k(label, value, sub, id) {
      return '<div class="kpi card"><span class="kpi-label">' + esc(label) + '</span><span class="kpi-value" id="' + id + '">' + esc(value) + '</span><span class="kpi-sub">' + esc(sub) + '</span></div>';
    }
    return '<section class="kpis" aria-label="Key numbers">' +
      k('Upcoming Exams', String(m.upcomingExams), m.completedExams + ' completed', 'kpi-exams') +
      k('Chapters Done', String(m.completedTopics), 'of ' + m.totalTopics + ' topics', 'kpi-done') +
      k('Chapters Left', String(m.remainingTopics), m.overdueTopics + ' overdue', 'kpi-left') +
      k('Overall Prep', m.overallPrepPct === null ? '\u2014' : m.overallPrepPct + '%', (m.overallPrepPct === null ? 'No chapters yet' : 'syllabus complete') + ' \u2022 ' + m.streak + '-day streak', 'kpi-prep') +
      '</section>';
  }

  function taskRow(item, idPrefix) {
    var t = item.topic;
    return '<li class="task" style="--stripe:' + esc(item.color) + '">' +
      checkbox(idPrefix + t.id, false, 'Mark ' + t.title + ' as done', 'toggle-topic', t.id) +
      '<div class="task-body"><div class="task-top">' + subjChip(item.subject, item.color) + statusPill(item.status) + prioTag(item.priority) + '</div>' +
      '<label class="task-title" for="' + esc(idPrefix + t.id) + '">' + esc(t.title) + '</label>' +
      '<span class="task-meta">Due ' + esc(C.formatDisplayDate(t.targetDate)) + '</span>' +
      '<span class="why"><strong>Why selected:</strong> ' + esc(item.why) + '</span></div></li>';
  }

  function focusHtml(now) {
    var plan = P.computeTodayPlan(state, now);
    var overall = P.computeOverallMetrics(state, now);
    var body;
    if (!state.topics.length) body = '<div class="mini-empty"><p>No topics yet. Add chapters to get a daily plan.</p>' + btn('Open Study Plan', 'nav', { view: 'plan', cls: 'btn-primary' }) + '</div>';
    else if (!plan.length) body = '<div class="mini-empty"><p><strong>You\u2019re all caught up!</strong> Every topic is done. Enjoy the breathing room.</p></div>';
    else body = '<ul class="task-list">' + plan.slice(0, 4).map(function (i) { return taskRow(i, 'ov-'); }).join('') + '</ul>';
    return '<section class="focus card"><div class="card-head"><div><h2>Today\u2019s focus</h2><p class="muted">A little progress goes a long way.</p></div>' +
      '<span class="count-chip">' + overall.remainingTopics + ' left</span></div>' + body +
      '<div class="card-foot">' + btn('Open Today View', 'nav', { view: 'today', cls: 'btn-primary', icon: 'arrow' }) + '</div></section>';
  }

  function upcomingPreviewHtml(now) {
    var list = C.sortedExams(state.exams).filter(function (e) { return C.classifyExam(e, now).status !== 'passed'; }).slice(0, 4);
    var body = list.length ? '<ul class="mini-list">' + list.map(function (e) {
      var info = C.classifyExam(e, now);
      return '<li>' + dot(P.getSubjectColor(state, e.subject)) + '<div class="mini-main"><span class="mini-title">' + esc(e.subject) + '</span><span class="mini-sub">' + esc(C.formatShortDate(e.date)) + ' \u2022 ' + esc(C.formatTime12h(e.time)) + '</span></div>' + countdownBadge(e, info) + '</li>';
    }).join('') + '</ul>' : '<p class="muted">No upcoming exams.</p>';
    return '<section class="card side-card"><div class="card-head"><h2>Upcoming exams</h2>' + btn('All exams', 'nav', { view: 'exams', small: true }) + '</div>' + body + '</section>';
  }

  function datesPreviewHtml(now) {
    var t = today(now);
    var list = state.dates.filter(function (d) { return !d.done && d.date >= t; })
      .sort(function (a, b) { return C.parseLocalDateTime(a.date, a.time || '09:00') - C.parseLocalDateTime(b.date, b.time || '09:00'); }).slice(0, 5);
    var body = list.length ? '<ol class="vtimeline">' + list.map(function (d) {
      return '<li><span class="marker ' + CATEGORY_CLASS[d.category] + '" aria-hidden="true"></span><div class="mini-main"><span class="mini-title">' + esc(d.title) + '</span><span class="mini-sub">' + esc(d.category) + ' \u2022 ' + esc(C.formatShortDate(d.date)) + '</span></div>' + relBadge(d.date, t) + '</li>';
    }).join('') + '</ol>' : '<p class="muted">No upcoming important dates.</p>';
    return '<section class="card side-card"><div class="card-head"><h2>Important dates</h2>' + btn('All dates', 'nav', { view: 'dates', small: true }) + '</div>' + body + '</section>';
  }

  function subjectCardsHtml(now) {
    var names = P.subjectNames(state);
    if (!names.length) return '<section class="subjects">' + emptyState('No subjects yet', 'Add an exam or load a preset to see per-subject progress.', btn('Add Exam', 'add-exam', { cls: 'btn-primary', icon: 'plus' })) + '</section>';
    return '<section class="subjects"><h2 class="section-title">Subject progress</h2><div class="subject-grid">' + names.map(function (n) {
      var m = P.computeSubjectMetrics(state, n, now);
      return '<button type="button" class="card subj-card" style="--stripe:' + esc(m.color) + '" data-action="open-subject" data-subject="' + esc(n) + '">' +
        '<span class="subj-name">' + esc(n) + '</span>' +
        (m.hasTopics ? '<span class="subj-pct">' + m.progressPct + '%</span><span class="subj-sub">' + m.completed + ' / ' + m.total + ' done' + (m.nextTarget ? ' \u2022 next ' + esc(C.formatShortDate(m.nextTarget)) : '') + '</span>' + bar(m.progressPct, n + ' progress')
          : '<span class="subj-pct subj-none">No chapters yet</span><span class="subj-sub">Add topics to track progress</span>') + '</button>';
    }).join('') + '</div></section>';
  }

  function viewOverview(now) {
    var streak = P.getDisplayStreak(state, now);
    return '<div class="ov-grid">' +
      '<section class="greet"><h2>Hey, ' + esc(state.profile.name) + '!</h2><p>Let\u2019s make today count.</p><p class="greet-date">' + esc(C.formatHeaderDate(now)) + '</p>' +
      '<span class="streak-pill" id="streak-pill">' + icon('flame') + '<span>' + streak + '-day study streak</span></span></section>' +
      (state.isDemo ? '<div class="ov-notice">' + demoNotice() + '</div>' : '') +
      '<div class="ov-hero">' + heroHtml(now) + '</div><div class="ov-insights">' + insightsHtml(now) + '</div>' +
      '<div class="ov-kpis">' + kpiHtml(now) + '</div><div class="ov-focus">' + focusHtml(now) + '</div>' +
      '<div class="ov-side">' + upcomingPreviewHtml(now) + datesPreviewHtml(now) + '</div>' +
      '<div class="ov-subjects">' + subjectCardsHtml(now) + '</div></div>';
  }

  /* ---------- exams ---------- */
  function countdownBadge(exam, info) {
    if (info.status === 'upcoming') {
      return '<span class="count-badge" data-exam-countdown="' + esc(exam.id) + '"><span data-cd-main>' + esc(C.formatDHM(info)) + '</span> <span class="cd-sec" data-cd-sec>' + pad2(info.seconds) + 's</span></span>';
    }
    if (info.status === 'in-progress') return '<span class="count-badge badge-live">In progress</span>';
    return '<span class="count-badge badge-done">Completed</span>';
  }

  function examListHtml(now) {
    var hero = C.getNextHeroExam(state.exams, now);
    var q = ui.examSearch.trim().toLowerCase();
    var list = C.sortedExams(state.exams).filter(function (e) {
      var s = C.classifyExam(e, now).status;
      if (ui.examFilter === 'upcoming' && s === 'passed') return false;
      if (ui.examFilter === 'completed' && s !== 'passed') return false;
      return !q || (e.subject + ' ' + e.notes).toLowerCase().indexOf(q) !== -1;
    });
    if (!state.exams.length) return emptyState('No exams yet', 'Add an exam or load a board preset to get started.', btn('Add Exam', 'add-exam', { cls: 'btn-primary', icon: 'plus' }) + btn('Load CBSE 12 Science preset', 'load-default'));
    if (!list.length) return emptyState('No exams match', 'Try a different search or filter.', '');
    return '<div class="exam-grid">' + list.map(function (e) {
      var info = C.classifyExam(e, now);
      var color = P.getSubjectColor(state, e.subject);
      var isNext = hero && hero.id === e.id;
      return '<article class="card exam-card' + (isNext ? ' is-next' : '') + (info.status === 'passed' ? ' is-past' : '') + '" style="--stripe:' + esc(color) + '">' +
        '<div class="exam-head">' + subjChip(e.subject, color) + (isNext ? '<span class="chip chip-accent">NEXT EXAM</span>' : '') + countdownBadge(e, info) + '</div>' +
        '<h3>' + esc(e.subject) + '</h3><p class="exam-when">' + esc(C.formatDisplayDate(e.date)) + ' \u2022 ' + esc(C.formatTime12h(e.time)) + '</p>' +
        ((e.board || e.className) ? '<p class="exam-board">' + esc([e.board, e.className].filter(Boolean).join(' \u2022 ')) + '</p>' : '') +
        (e.notes ? '<p class="exam-notes">' + esc(e.notes) + '</p>' : '') +
        '<div class="card-actions"><a class="btn btn-ghost btn-sm" href="' + esc(C.buildGoogleCalendarUrl(e)) + '" target="_blank" rel="noopener noreferrer">' + icon('external') + '<span>Google Calendar</span></a>' +
        btn('Study plan', 'open-subject', { subject: e.subject, small: true }) +
        btn('Edit', 'edit-exam', { id: e.id, small: true, icon: 'edit', aria: 'Edit ' + e.subject + ' exam' }) +
        btn('Delete', 'delete-exam', { id: e.id, small: true, icon: 'trash', cls: 'btn-danger-ghost', aria: 'Delete ' + e.subject + ' exam' }) + '</div></article>';
    }).join('') + '</div>';
  }

  function presetSelectHtml(id, selected) {
    return '<select id="' + id + '" aria-label="Board preset">' + S.PRESETS.map(function (p) {
      return '<option value="' + esc(p.id) + '"' + (p.id === selected ? ' selected' : '') + '>' + esc(p.name) + '</option>';
    }).join('') + '</select>';
  }

  function viewExams(now) {
    var filters = [['all', 'All'], ['upcoming', 'Upcoming'], ['completed', 'Completed']];
    return demoNotice() +
      '<div class="toolbar card"><div class="preset-row"><label for="preset-select" class="toolbar-label">Board preset</label>' + presetSelectHtml('preset-select', state.activePreset || S.DEFAULT_PRESET) +
      btn('Load preset', 'load-preset-select', { cls: 'btn-primary' }) + '</div>' +
      '<div class="search-row"><label class="search" for="exam-search">' + icon('search') + '<span class="visually-hidden">Search exams</span>' +
      '<input id="exam-search" type="search" data-role="exam-search" placeholder="Search exams" value="' + esc(ui.examSearch) + '" autocomplete="off"></label>' +
      '<div class="pill-row" role="group" aria-label="Filter exams">' + filters.map(function (f) {
        return '<button type="button" class="pill' + (ui.examFilter === f[0] ? ' is-active' : '') + '" data-action="filter-exams" data-filter="' + f[0] + '" aria-pressed="' + (ui.examFilter === f[0]) + '">' + f[1] + '</button>';
      }).join('') + '</div></div></div><div id="exam-list">' + examListHtml(now) + '</div>';
  }

  /* ---------- study plan ---------- */
  function viewPlan(now) {
    var names = P.subjectNames(state);
    var head = '<div class="view-head"><div><h2>Study Plan</h2><p class="muted">Pick a subject and tick topics off as you go.</p></div>' + btn('Custom subject', 'add-subject', { icon: 'plus' }) + '</div>';
    if (!names.length) return head + emptyState('No subjects yet', 'Add an exam or a custom subject to start planning.', btn('Add Exam', 'add-exam', { cls: 'btn-primary', icon: 'plus' }) + btn('Add custom subject', 'add-subject'));
    if (!ui.planSubject || names.map(P.key).indexOf(P.key(ui.planSubject)) === -1) ui.planSubject = names[0];
    var subject = names.filter(function (n) { return P.key(n) === P.key(ui.planSubject); })[0];
    var m = P.computeSubjectMetrics(state, subject, now);
    var t = today(now);
    var pills = '<div class="pill-row subject-pills" role="group" aria-label="Choose subject">' + names.map(function (n) {
      var active = P.key(n) === P.key(subject);
      return '<button type="button" class="pill' + (active ? ' is-active' : '') + '" data-action="select-subject" data-subject="' + esc(n) + '" aria-pressed="' + active + '">' + dot(P.getSubjectColor(state, n)) + esc(n) + '</button>';
    }).join('') + '</div>';
    var examLine = m.exam
      ? (m.examInfo.status === 'upcoming' ? 'Exam in ' + countdownBadge(m.exam, m.examInfo) + ' \u2022 ' + esc(C.formatDisplayDate(m.exam.date))
        : m.examInfo.status === 'in-progress' ? 'Exam in progress' : 'Exam completed')
      : 'No exam linked to this subject';
    var summary = '<section class="card plan-summary" style="--stripe:' + esc(m.color) + '"><div class="plan-top"><div><h3>' + dot(m.color) + esc(subject) + '</h3><p class="muted">' + examLine + '</p></div>' +
      '<div class="plan-stats"><span class="stat"><strong>' + m.completed + ' / ' + m.total + '</strong> topics done</span><span class="stat ' + (m.overdue ? 'stat-warn' : '') + '"><strong>' + m.overdue + '</strong> overdue</span></div></div>' +
      (m.hasTopics ? '<div class="plan-bar"><span class="plan-pct">' + m.progressPct + '%</span>' + bar(m.progressPct, subject + ' progress') + '</div>' : '<p class="muted">No chapters yet \u2014 add your first topic.</p>') +
      '<div class="card-actions">' + btn('Add Topic', 'add-topic', { subject: subject, cls: 'btn-primary', icon: 'plus' }) + btn('Bulk Add Topics', 'bulk-topics', { subject: subject }) +
      (!m.exam ? btn('Remove subject', 'remove-subject', { subject: subject, cls: 'btn-danger-ghost', icon: 'trash' }) : '') + '</div></section>';
    var rows = m.topics.slice().sort(function (a, b) {
      var rankA = a.done ? 2 : (a.targetDate < t ? 0 : 1);
      var rankB = b.done ? 2 : (b.targetDate < t ? 0 : 1);
      if (rankA !== rankB) return rankA - rankB;
      return a.targetDate < b.targetDate ? -1 : a.targetDate > b.targetDate ? 1 : a.title.localeCompare(b.title);
    }).map(function (tp) {
      var st = P.getTopicStatus(tp, t);
      return '<li class="topic-row' + (tp.done ? ' is-done' : '') + '">' + checkbox('tp-' + tp.id, tp.done, 'Mark ' + tp.title + ' as done', 'toggle-topic', tp.id) +
        '<div class="topic-main"><span class="topic-title">' + esc(tp.title) + '</span><span class="topic-date">Target ' + esc(C.formatDisplayDate(tp.targetDate)) + '</span></div>' +
        '<div class="topic-side">' + statusPill(st) + prioTag(tp.priority) +
        btn('Edit', 'edit-topic', { id: tp.id, small: true, icon: 'edit', aria: 'Edit topic ' + tp.title }) +
        btn('Delete', 'delete-topic', { id: tp.id, small: true, icon: 'trash', cls: 'btn-danger-ghost', aria: 'Delete topic ' + tp.title }) + '</div></li>';
    }).join('');
    return head + pills + summary + (rows ? '<ul class="topic-list card">' + rows + '</ul>' : '');
  }

  /* ---------- today ---------- */
  function viewToday(now) {
    var plan = P.computeTodayPlan(state, now);
    var cap = P.clampCap(state.profile.dailyCap);
    var doneToday = P.countCompletedToday(state, now);
    var pct = Math.min(100, Math.round(doneToday / cap * 100));
    var info = state.profile.dailyCap ? '' : '';
    var popover = ui.planInfoOpen ? '<div class="popover" id="plan-info" role="region" aria-label="How this plan works"><p><strong>How this plan works.</strong> Every pending topic gets a score from simple rules \u2014 no guesswork:</p><ul>' +
      '<li>Overdue: +100, plus 1 per day late (up to 30). Due today: +60. Upcoming: up to +5 the sooner it is due.</li>' +
      '<li>Priority: High +6, Medium +3, Normal +1.</li>' +
      '<li>Pace: topics left \u00F7 days to that subject\u2019s exam \u00D7 10. Exam proximity: +6 within 7 days, +3 within 14.</li></ul>' +
      '<p>Topics are then picked round-robin across subjects (at most 2 from one subject at a time) up to your daily focus limit of <strong>' + cap + '</strong>.</p></div>' : '';
    var list;
    if (!state.topics.length) list = emptyState('No topics yet', 'Add chapters in your Study Plan and today\u2019s queue will appear here.', btn('Open Study Plan', 'nav', { view: 'plan', cls: 'btn-primary' }));
    else if (!plan.length) list = emptyState('Everything is done!', 'You cleared every topic on your list. Great work \u2014 rest up or add more topics.', btn('Open Study Plan', 'nav', { view: 'plan', cls: 'btn-primary' }));
    else list = '<ul class="task-list">' + plan.map(function (i) { return taskRow(i, 'td-'); }).join('') + '</ul>';
    var todayStr = today(now);
    var completedToday = state.topics.filter(function (tp) { return tp.done && tp.completedDate === todayStr; });
    var doneSection = completedToday.length
      ? '<section class="card completed-today" aria-label="Completed today"><div class="card-head"><h3>Completed today (' + completedToday.length + ')</h3><span class="pill-tag st-completed">Crushed</span></div>' +
        '<ul class="done-list">' + completedToday.map(function (tp) {
          var color = P.getSubjectColor(state, tp.subject);
          return '<li class="done-row"><div class="done-main">' + subjChip(tp.subject, color) + '<span class="done-title">' + esc(tp.title) + '</span></div>' +
            btn('Undo', 'undo-topic', { id: tp.id, small: true, icon: 'undo', aria: 'Undo completing ' + tp.title }) + '</li>';
        }).join('') + '</ul></section>'
      : '';
    return '<div class="today-head card"><div class="today-top"><div><h2>' + esc(C.formatHeaderDate(now)) + '</h2><p class="muted">Recommended for today \u2022 daily focus limit ' + cap + '</p></div>' +
      '<button type="button" class="btn btn-ghost" data-action="toggle-plan-info" aria-expanded="' + ui.planInfoOpen + '"' + (ui.planInfoOpen ? ' aria-controls="plan-info"' : '') + '>' + icon('info') + '<span>How this plan works</span></button></div>' +
      '<div class="daily-progress"><div class="dp-top"><span>Daily progress</span><strong id="daily-count">' + doneToday + ' / ' + cap + ' done</strong></div>' + bar(pct, 'Daily progress') + '</div>' + popover + info + '</div>' + list + doneSection;
  }

  /* ---------- dates ---------- */
  function viewDates(now) {
    var t = today(now);
    var filters = ['All'].concat(S.CATEGORIES);
    var pills = '<div class="pill-row" role="group" aria-label="Filter by category">' + filters.map(function (c) {
      return '<button type="button" class="pill' + (ui.dateFilter === c ? ' is-active' : '') + '" data-action="filter-dates" data-cat="' + esc(c) + '" aria-pressed="' + (ui.dateFilter === c) + '">' + esc(c) + '</button>';
    }).join('') + '</div>';
    var head = '<div class="view-head"><div><h2>Important Dates</h2><p class="muted">Practicals, pre-boards, admit cards, results and more.</p></div>' + btn('Add date', 'add-date', { cls: 'btn-primary', icon: 'plus' }) + '</div>';
    var list = state.dates.filter(function (d) { return ui.dateFilter === 'All' || d.category === ui.dateFilter; })
      .sort(function (a, b) { return C.parseLocalDateTime(a.date, a.time || '09:00') - C.parseLocalDateTime(b.date, b.time || '09:00'); });
    var body;
    if (!state.dates.length) body = emptyState('No important dates yet', 'Add practicals, pre-boards, admit card release or result day.', btn('Add date', 'add-date', { cls: 'btn-primary', icon: 'plus' }));
    else if (!list.length) body = emptyState('Nothing in this category', 'Try another filter or add a date.', '');
    else body = '<ol class="timeline">' + list.map(function (d) {
      return '<li class="tl-item' + (d.done ? ' is-done' : '') + '"><span class="marker ' + CATEGORY_CLASS[d.category] + '" aria-hidden="true"></span><div class="card tl-card">' +
        '<div class="tl-top"><span class="cat-chip">' + esc(d.category) + '</span>' + relBadge(d.date, t) + (d.done ? '<span class="pill-tag st-completed">Completed</span>' : '') + '</div>' +
        '<h3>' + esc(d.title) + '</h3><p class="muted">' + esc(C.formatDisplayDate(d.date)) + (d.time ? ' \u2022 ' + esc(C.formatTime12h(d.time)) : '') + (d.subject ? ' \u2022 ' + esc(d.subject) : '') + '</p>' +
        '<div class="card-actions"><span class="inline-check">' + checkbox('dt-' + d.id, d.done, 'Mark ' + d.title + ' completed', 'toggle-date', d.id) + '<label for="dt-' + esc(d.id) + '">Mark completed</label></span>' +
        btn('Edit', 'edit-date', { id: d.id, small: true, icon: 'edit', aria: 'Edit ' + d.title }) +
        btn('Delete', 'delete-date', { id: d.id, small: true, icon: 'trash', cls: 'btn-danger-ghost', aria: 'Delete ' + d.title }) + '</div></div></li>';
    }).join('') + '</ol>';
    return head + pills + body;
  }

  /* ---------- progress ---------- */
  function viewProgress(now) {
    var o = P.computeOverallMetrics(state, now);
    var pct = o.overallPrepPct;
    var R = 52;
    var circ = 2 * Math.PI * R;
    var offset = pct === null ? circ : circ * (1 - pct / 100);
    var ring = '<svg class="ring" viewBox="0 0 120 120" role="img" aria-label="' + (pct === null ? 'No chapters yet' : 'Overall completion ' + pct + ' percent') + '">' +
      '<circle class="ring-track" cx="60" cy="60" r="' + R + '"></circle>' +
      '<circle class="ring-fill" cx="60" cy="60" r="' + R + '" stroke-dasharray="' + circ.toFixed(2) + '" stroke-dashoffset="' + offset.toFixed(2) + '" transform="rotate(-90 60 60)"></circle>' +
      '<text x="60" y="62" text-anchor="middle" class="ring-text">' + (pct === null ? '\u2014' : pct + '%') + '</text>' +
      '<text x="60" y="80" text-anchor="middle" class="ring-sub">' + (pct === null ? 'No chapters yet' : 'complete') + '</text></svg>';
    function met(label, value, id) { return '<div class="metric card"><span class="kpi-label">' + label + '</span><span class="kpi-value" id="' + id + '">' + value + '</span></div>'; }
    var names = P.subjectNames(state);
    var rows = names.length ? names.map(function (n) {
      var m = P.computeSubjectMetrics(state, n, now);
      return '<li class="cmp-row" style="--stripe:' + esc(m.color) + '"><div class="cmp-top"><span class="cmp-name">' + dot(m.color) + esc(n) + '</span>' +
        (m.hasTopics ? '<span class="cmp-vals"><strong>' + m.progressPct + '%</strong> done \u2022 readiness <strong>' + m.readinessPct + '%</strong></span>' : '<span class="cmp-vals">No chapters yet</span>') + '</div>' +
        (m.hasTopics ? '<div class="cmp-bars"><span class="cmp-label">Completion</span>' + bar(m.progressPct, n + ' completion') + '<span class="cmp-label">Readiness</span>' + bar(m.readinessPct, n + ' readiness') + '</div>' : '') + '</li>';
    }).join('') : '';
    var flex = P.computeStudyFlex(state, now);
    var flexCard =
      '<section class="card flex-card" aria-label="TINKERS Study Flex">' +
      '<div class="flex-head"><div><span class="chip chip-accent">TINKERS STUDY FLEX</span><h2 class="flex-tier" id="flex-tier">' + esc(flex.tier) + '</h2>' +
      '<p class="flex-sub">' + esc(state.profile.name) + ' \u2022 ' + esc(state.profile.className) + ' ' + esc(state.profile.board) + '</p></div>' +
      btn('Copy Study Flex', 'copy-flex', { cls: 'btn-ink', icon: 'copy' }) + '</div>' +
      '<div class="flex-stats">' +
      '<div class="flex-stat"><span class="flex-num">' + (flex.score === null ? '\u2014' : flex.score + '%') + '</span><span class="flex-lbl">Readiness</span></div>' +
      '<div class="flex-stat"><span class="flex-num">' + flex.completed + '/' + flex.total + '</span><span class="flex-lbl">Chapters Crushed</span></div>' +
      '<div class="flex-stat"><span class="flex-num">' + flex.streak + (flex.streak === 1 ? ' day' : ' days') + '</span><span class="flex-lbl">Active Streak</span></div>' +
      '</div></section>';
    return '<div class="progress-grid"><section class="card ring-card"><h2>Overall completion</h2>' + ring + '</section>' +
      '<section class="metrics">' + met('Completed', String(o.completedTopics), 'pm-done') + met('Remaining', String(o.remainingTopics), 'pm-left') + met('Overdue', String(o.overdueTopics), 'pm-overdue') + met('Study Streak', o.streak + (o.streak === 1 ? ' day' : ' days'), 'pm-streak') + '</section>' +
      flexCard +
      '<section class="card compare-card"><h2>Subject comparison</h2>' + (rows ? '<ul class="cmp-list">' + rows + '</ul>' : '<p class="muted">Add subjects and topics to compare them.</p>') +
      '<p class="note">' + icon('info') + '<span><strong>Preparation readiness</strong> = 65% completion ratio + 35% on-schedule ratio. It tracks how well you are keeping to your own schedule \u2014 not how well you know the material.</span></p></section></div>';
  }

  /* ---------- settings ---------- */
  function viewSettings() {
    var p = state.profile;
    var s = state.settings;
    var themes = S.THEMES.map(function (t) {
      return '<label class="choice' + (s.theme === t ? ' is-selected' : '') + '" for="theme-' + t + '"><input type="radio" id="theme-' + t + '" name="theme" value="' + t + '" data-change="set-theme" data-fkey="theme-' + t + '"' + (s.theme === t ? ' checked' : '') + '>' +
        '<span class="swatches" aria-hidden="true">' + THEME_SWATCHES[t].map(function (c) { return '<i style="background:' + c + '"></i>'; }).join('') + '</span><span>' + esc(THEME_LABELS[t]) + '</span></label>';
    }).join('');
    var styles = [['crisp', 'Editorial Crisp'], ['soft', 'Soft Elevated']].map(function (c) {
      return '<label class="choice' + (s.cardStyle === c[0] ? ' is-selected' : '') + '" for="cs-' + c[0] + '"><input type="radio" id="cs-' + c[0] + '" name="cardStyle" value="' + c[0] + '" data-change="set-card-style" data-fkey="cs-' + c[0] + '"' + (s.cardStyle === c[0] ? ' checked' : '') + '><span>' + c[1] + '</span></label>';
    }).join('');
    return '<div class="settings-grid">' +
      '<section class="card"><h2>Student profile</h2><form id="profile-form" data-form="profile" novalidate>' +
      '<div class="form-row">' + field('p-name', 'Name', '<input id="p-name" name="name" type="text" maxlength="40" value="' + esc(p.name) + '">') +
      field('p-mono', 'Monogram (1\u20132 letters)', '<input id="p-mono" name="monogram" type="text" maxlength="2" value="' + esc(p.monogram) + '" placeholder="Auto">') + '</div>' +
      '<div class="form-row">' + field('p-board', 'Board', '<input id="p-board" name="board" type="text" maxlength="30" value="' + esc(p.board) + '">') +
      field('p-class', 'Class', '<input id="p-class" name="className" type="text" maxlength="30" value="' + esc(p.className) + '">') + '</div>' +
      field('p-goal', 'Target goal', '<input id="p-goal" name="goal" type="text" maxlength="120" value="' + esc(p.goal) + '" placeholder="e.g. 90%+ in boards">') +
      field('p-cap', 'Daily focus limit (2\u20138 topics)', '<input id="p-cap" name="dailyCap" type="number" min="2" max="8" step="1" value="' + p.dailyCap + '">') +
      '<p id="profile-error" class="form-error" role="alert"></p><button type="submit" class="btn btn-primary">Save profile</button></form></section>' +
      '<section class="card"><h2>Appearance</h2><fieldset class="choices"><legend>Theme</legend>' + themes + '</fieldset><fieldset class="choices"><legend>Card style</legend>' + styles + '</fieldset>' +
      field('set-gap', 'Close-exam warning threshold', '<select id="set-gap" data-change="set-gap">' + [1, 2, 3, 4].map(function (n) { return '<option value="' + n + '"' + (s.closeExamGapDays === n ? ' selected' : '') + '>' + n + (n === 1 ? ' day' : ' days') + '</option>'; }).join('') + '</select>', 'Warn when two upcoming exams are this many days apart or fewer.') + '</section>' +
      '<section class="card"><h2>Reminders</h2><p class="muted">Get a browser notification summary when topics or dates are due.</p><p id="notif-status" class="muted" role="status">' + esc(notifStatusText()) + '</p>' +
      btn(s.reminders ? 'Turn off browser reminders' : 'Enable browser reminders', 'toggle-reminders', { cls: s.reminders ? 'btn-ghost' : 'btn-primary', icon: 'bell' }) + '</section>' +
      '<section class="card"><h2>Export &amp; backup</h2><div class="stack">' + btn('Export .ics calendar', 'export-ics', { icon: 'download' }) + btn('Export JSON backup', 'export-json', { icon: 'download' }) +
      '<label class="btn btn-ghost" for="import-file">' + icon('plus') + '<span>Import JSON backup</span></label><input type="file" id="import-file" class="visually-hidden" accept=".json,application/json" data-change="import-json"></div></section>' +
      '<section class="card"><h2>Data controls</h2><div class="stack"><div class="preset-row"><label for="settings-preset" class="toolbar-label">Sample preset</label>' + presetSelectHtml('settings-preset', state.activePreset || S.DEFAULT_PRESET) + '</div>' +
      btn('Load sample preset', 'load-settings-preset', { cls: 'btn-primary' }) + btn('Reset demo data', 'reset-demo') + btn('Clear all data (start fresh)', 'clear-all', { cls: 'btn-danger-ghost', icon: 'trash' }) + '</div></section></div>';
  }

  /* ============================== Render ============================== */
  function statusKey(now) {
    return state.exams.map(function (e) { return e.id + ':' + C.classifyExam(e, now).status; }).join('|');
  }

  function render() {
    var now = new Date();
    var active = document.activeElement;
    var fkey = active && active.getAttribute ? active.getAttribute('data-fkey') : null;
    ui.renderedDate = today(now);
    renderChrome(now);
    var html;
    switch (ui.view) {
      case 'exams': html = viewExams(now); break;
      case 'plan': html = viewPlan(now); break;
      case 'today': html = viewToday(now); break;
      case 'dates': html = viewDates(now); break;
      case 'progress': html = viewProgress(now); break;
      case 'settings': html = viewSettings(); break;
      default: html = viewOverview(now);
    }
    $('app-view').innerHTML = html;
    ui.statusKey = statusKey(now);
    if (fkey && $('modal-backdrop').hidden) {
      var again = document.querySelector('[data-fkey="' + fkey.replace(/"/g, '\\"') + '"]');
      if (again) again.focus();
    }
  }

  function setView(view) {
    if (!VIEW_TITLES[view]) return;
    ui.view = view;
    ui.alertsOpen = false;
    ui.moreOpen = false;
    render();
    window.scrollTo(0, 0);
  }

  /* ============================== Ticker ============================== */
  function setText(el, text) { if (el && el.textContent !== text) el.textContent = text; }

  function tick() {
    var now = new Date();
    var modalOpen = !$('modal-backdrop').hidden;
    if (!modalOpen && (today(now) !== ui.renderedDate || statusKey(now) !== ui.statusKey)) { render(); return; }
    var hero = C.getNextHeroExam(state.exams, now);
    if (hero) {
      var info = C.classifyExam(hero, now);
      if (info.status === 'upcoming') {
        setText(document.querySelector('[data-hero-days]'), String(info.days));
        setText(document.querySelector('[data-hero-hours]'), pad2(info.hours));
        setText(document.querySelector('[data-hero-mins]'), pad2(info.minutes));
        setText(document.querySelector('[data-hero-secs]'), pad2(info.seconds));
      }
    }
    document.querySelectorAll('[data-exam-countdown]').forEach(function (el) {
      var e = findBy(state.exams, el.getAttribute('data-exam-countdown'));
      if (!e) return;
      var i = C.classifyExam(e, now);
      if (i.status !== 'upcoming') return;
      setText(el.querySelector('[data-cd-main]'), C.formatDHM(i));
      setText(el.querySelector('[data-cd-sec]'), pad2(i.seconds) + 's');
    });
  }

  /* ============================== Events ============================== */
  function handleAction(el) {
    var action = el.getAttribute('data-action');
    var id = el.getAttribute('data-id');
    var subject = el.getAttribute('data-subject');
    switch (action) {
      case 'nav': setView(el.getAttribute('data-view')); break;
      case 'jump':
        if (subject) ui.planSubject = subject;
        setView(el.getAttribute('data-view'));
        break;
      case 'open-subject': ui.planSubject = subject; setView('plan'); break;
      case 'select-subject': ui.planSubject = subject; render(); break;
      case 'add-exam': ui.moreOpen = false; openExamForm(null); break;
      case 'edit-exam': openExamForm(id); break;
      case 'delete-exam': deleteExam(id); break;
      case 'add-topic': openTopicForm(null, subject); break;
      case 'edit-topic': openTopicForm(id); break;
      case 'delete-topic': deleteTopic(id); break;
      case 'bulk-topics': openBulkForm(subject); break;
      case 'add-subject': openSubjectForm(); break;
      case 'remove-subject': removeSubject(subject); break;
      case 'add-date': openDateForm(null); break;
      case 'edit-date': openDateForm(id); break;
      case 'delete-date': deleteDate(id); break;
      case 'filter-dates': ui.dateFilter = el.getAttribute('data-cat'); render(); break;
      case 'filter-exams': ui.examFilter = el.getAttribute('data-filter'); render(); break;
      case 'toggle-plan-info': ui.planInfoOpen = !ui.planInfoOpen; render(); break;
      case 'close-warnings': ui.alertsOpen = false; render(); $('alerts-btn').focus(); break;
      case 'load-default': loadPreset(S.DEFAULT_PRESET); break;
      case 'load-preset': loadPreset(el.getAttribute('data-preset')); break;
      case 'load-preset-select': loadPreset($('preset-select').value); break;
      case 'load-settings-preset': loadPreset($('settings-preset').value); break;
      case 'reset-demo': resetDemo(); break;
      case 'clear-all': clearAll(); break;
      case 'export-ics': ui.moreOpen = false; render(); exportICS(); break;
      case 'export-json': exportJSON(); break;
      case 'toggle-reminders': toggleReminders(); break;
      case 'preview-alert': previewAlert(); break;
      case 'copy-flex': copyStudyFlex(); break;
      case 'undo-topic': toggleTopic(id, false); break;
      case 'cycle-theme': ui.moreOpen = false; cycleTheme(); break;
      default: break;
    }
  }

  function bindEvents() {
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (t.closest('[data-modal-cancel]') || t.closest('#modal-close-btn')) { closeModal(); return; }
      if (t.id === 'modal-backdrop') { closeModal(); return; }
      var confirmBtn = t.closest('[data-modal-confirm]');
      if (confirmBtn) { var h = modalConfirm; closeModal(); if (h) h(); return; }

      if (t.closest('#alerts-btn')) { ui.alertsOpen = !ui.alertsOpen; ui.moreOpen = false; render(); return; }
      if (t.closest('#mobile-more-btn')) { ui.moreOpen = !ui.moreOpen; ui.alertsOpen = false; render(); return; }
      if (t.closest('#export-ics-btn')) { exportICS(); return; }
      if (t.closest('#add-exam-btn')) { openExamForm(null); return; }

      var actionEl = t.closest('[data-action]');
      var viewEl = t.closest('[data-view]:not([data-action])');
      if (actionEl) { handleAction(actionEl); return; }
      if (viewEl) { setView(viewEl.getAttribute('data-view')); return; }

      var closed = false;
      if (ui.alertsOpen && !t.closest('#warnings-drawer')) { ui.alertsOpen = false; closed = true; }
      if (ui.moreOpen && !t.closest('#mobile-more-sheet')) { ui.moreOpen = false; closed = true; }
      if (closed) render();
    });

    document.addEventListener('change', function (e) {
      var el = e.target;
      var kind = el && el.getAttribute ? el.getAttribute('data-change') : null;
      if (!kind) return;
      switch (kind) {
        case 'toggle-topic': toggleTopic(el.getAttribute('data-id'), el.checked); break;
        case 'toggle-date': toggleDate(el.getAttribute('data-id'), el.checked); break;
        case 'set-theme': state.settings.theme = el.value; commit('Theme: ' + THEME_LABELS[el.value]); break;
        case 'set-card-style': state.settings.cardStyle = el.value === 'soft' ? 'soft' : 'crisp'; commit('Card style updated.'); break;
        case 'set-gap': state.settings.closeExamGapDays = Math.min(4, Math.max(1, Number(el.value) || 2)); commit('Warning threshold: ' + state.settings.closeExamGapDays + ' day(s).'); break;
        case 'import-json': importJSON(el.files && el.files[0]); el.value = ''; break;
        default: break;
      }
    });

    document.addEventListener('input', function (e) {
      var el = e.target;
      if (el && el.getAttribute && el.getAttribute('data-role') === 'exam-search') {
        ui.examSearch = el.value;
        $('exam-list').innerHTML = examListHtml(new Date());
      }
    });

    document.addEventListener('submit', function (e) {
      var form = e.target;
      if (form.id === 'modal-form') {
        e.preventDefault();
        if (!modalSubmit) return;
        var err = modalSubmit(form);
        if (err) { var box = $('form-error'); if (box) box.textContent = err; }
        else closeModal();
        return;
      }
      if (form.id === 'profile-form') {
        e.preventDefault();
        var f = form.elements;
        var cap = Number(f.dailyCap.value);
        var errBox = $('profile-error');
        if (!isFinite(cap) || cap < 2 || cap > 8 || Math.round(cap) !== cap) { errBox.textContent = 'Daily focus limit must be a whole number from 2 to 8.'; return; }
        state.profile = {
          name: S.cleanText(f.name.value, 40) || 'Student',
          monogram: S.cleanText(f.monogram.value, 2).toUpperCase(),
          board: S.cleanText(f.board.value, 30) || 'CBSE',
          className: S.cleanText(f.className.value, 30) || 'Class 12',
          goal: S.cleanText(f.goal.value, 120),
          dailyCap: cap
        };
        commit('Profile saved.');
      }
    });

    document.addEventListener('keydown', function (e) {
      if (!$('modal-backdrop').hidden) {
        if (e.key === 'Escape') { e.preventDefault(); closeModal(); return; }
        if (e.key === 'Tab') {
          var f = Array.prototype.slice.call($('modal-dialog').querySelectorAll('button, input, select, textarea, a[href]')).filter(function (n) { return !n.disabled && n.offsetParent !== null; });
          if (!f.length) return;
          if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
          else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
        }
        return;
      }
      if (e.key === 'Escape' && (ui.alertsOpen || ui.moreOpen)) { ui.alertsOpen = false; ui.moreOpen = false; render(); }
    });
  }

  /* ============================== Init ============================== */
  function init() {
    var loaded = S.loadState();
    state = loaded.state;
    P.ensureSubjectColors(state);
    S.saveState(state);
    hydrateIcons();
    bindEvents();
    render();
    if (loaded.recovered) showToast('Saved data was unreadable and has been reset to the demo preset.', 'warning');
    C.startTicker(tick);
    try {
      if (state.settings.reminders && typeof window.Notification !== 'undefined' && Notification.permission === 'granted' && !sessionStorage.getItem('tinkers_notified')) {
        sessionStorage.setItem('tinkers_notified', '1');
        sendReminderNotification();
      }
    } catch (err) { /* ignore */ }
  }

  window.TinkersApp = Object.freeze({
    getState: function () { return JSON.parse(JSON.stringify(state)); },
    generateICS: function () { return S.generateICS(state); },
    computeTodayPlan: function () { return P.computeTodayPlan(state, new Date()); },
    computeSmartWarnings: function () { return P.computeSmartWarnings(state, new Date()); },
    computeReminders: function () { return P.computeReminders(state, new Date()); },
    computeStudyFlex: function () { return P.computeStudyFlex(state, new Date()); },
    classifyExam: C.classifyExam
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
