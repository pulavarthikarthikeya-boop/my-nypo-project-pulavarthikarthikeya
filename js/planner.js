/* TINKERS — progress, readiness, warnings, Today planner, streak. */
(function () {
  'use strict';

  var C = window.TinkersCountdown;
  var S = window.TinkersStorage;
  var PRIORITY_WEIGHT = { High: 6, Medium: 3, Normal: 1 };

  function key(name) { return String(name || '').trim().toLowerCase(); }

  /* ---------- subjects ---------- */
  function subjectNames(state) {
    var seen = {};
    var list = [];
    function add(name) {
      var k = key(name);
      if (k && !seen[k]) { seen[k] = true; list.push(name); }
    }
    C.sortedExams(state.exams).forEach(function (e) { add(e.subject); });
    state.topics.forEach(function (t) { add(t.subject); });
    state.customSubjects.forEach(add);
    return list;
  }

  function ensureSubjectColors(state) {
    var used = {};
    Object.keys(state.subjectColors).forEach(function (k) { used[state.subjectColors[k]] = (used[state.subjectColors[k]] || 0) + 1; });
    subjectNames(state).forEach(function (name) {
      var k = key(name);
      if (state.subjectColors[k]) return;
      var best = S.PALETTE[0];
      var bestCount = Infinity;
      S.PALETTE.forEach(function (c) {
        var n = used[c] || 0;
        if (n < bestCount) { best = c; bestCount = n; }
      });
      state.subjectColors[k] = best;
      used[best] = (used[best] || 0) + 1;
    });
  }

  function getSubjectColor(state, name) {
    return state.subjectColors[key(name)] || S.PALETTE[0];
  }

  function getExamForSubject(state, subject) {
    return state.exams.filter(function (e) { return key(e.subject) === key(subject); })[0] || null;
  }

  function getTopicStatus(topic, todayStr) {
    if (topic.done) return 'Completed';
    if (topic.targetDate < todayStr) return 'Overdue';
    if (topic.targetDate === todayStr) return 'Due Today';
    return 'Upcoming';
  }

  /* ---------- metrics ---------- */
  function computeSubjectMetrics(state, subject, now) {
    now = now || new Date();
    var todayStr = C.getLocalDateString(now);
    var topics = state.topics.filter(function (t) { return key(t.subject) === key(subject); });
    var total = topics.length;
    var pending = topics.filter(function (t) { return !t.done; });
    var completed = total - pending.length;
    var overdue = pending.filter(function (t) { return t.targetDate < todayStr; }).length;
    var dueToday = pending.filter(function (t) { return t.targetDate === todayStr; }).length;
    var exam = getExamForSubject(state, subject);
    var info = exam ? C.classifyExam(exam, now) : null;
    var m = {
      subject: subject, color: getSubjectColor(state, subject),
      exam: exam, examInfo: info, topics: topics, pending: pending,
      total: total, completed: completed, remaining: pending.length, overdue: overdue, dueToday: dueToday,
      hasTopics: total > 0, progressPct: null, readinessPct: null, onScheduleRatio: null,
      daysLeft: null, dailyPace: 0,
      nextTarget: pending.map(function (t) { return t.targetDate; }).sort()[0] || null
    };
    if (total > 0) {
      m.progressPct = Math.round((completed / total) * 100);
      var onSchedule = topics.filter(function (t) { return t.done || t.targetDate >= todayStr; }).length;
      m.onScheduleRatio = onSchedule / total;
      m.readinessPct = Math.round(((completed / total) * 0.65 + m.onScheduleRatio * 0.35) * 100);
    }
    if (info && info.status === 'upcoming') {
      m.daysLeft = Math.max(1, Math.ceil((info.start - now) / C.DAY_MS));
      m.dailyPace = m.remaining / m.daysLeft;
    }
    return m;
  }

  function computeOverallMetrics(state, now) {
    now = now || new Date();
    var total = state.topics.length;
    var done = state.topics.filter(function (t) { return t.done; }).length;
    var todayStr = C.getLocalDateString(now);
    var overdue = state.topics.filter(function (t) { return !t.done && t.targetDate < todayStr; }).length;
    var upcoming = 0;
    var completedExams = 0;
    state.exams.forEach(function (e) {
      var s = C.classifyExam(e, now).status;
      if (s === 'upcoming') upcoming += 1;
      else if (s === 'passed') completedExams += 1;
    });
    var subjects = subjectNames(state).map(function (s) { return computeSubjectMetrics(state, s, now); }).filter(function (m) { return m.hasTopics; });
    return {
      upcomingExams: upcoming, completedExams: completedExams,
      totalTopics: total, completedTopics: done, remainingTopics: total - done, overdueTopics: overdue,
      overallPrepPct: total ? Math.round(done / total * 100) : null,
      overallReadinessPct: subjects.length ? Math.round(subjects.reduce(function (a, m) { return a + m.readinessPct; }, 0) / subjects.length) : null,
      streak: getDisplayStreak(state, now)
    };
  }

  /* ---------- Today planner ---------- */
  function clampCap(n) {
    n = Math.round(Number(n));
    return isFinite(n) ? Math.min(8, Math.max(2, n)) : 5;
  }

  function computeTodayPlan(state, now) {
    now = now || new Date();
    var todayStr = C.getLocalDateString(now);
    var cap = clampCap(state.profile.dailyCap);
    var bySubject = {};
    var order = [];

    state.topics.forEach(function (t) {
      if (t.done) return;
      var k = key(t.subject);
      if (!bySubject[k]) {
        bySubject[k] = { subject: t.subject, metrics: computeSubjectMetrics(state, t.subject, now), items: [] };
        order.push(k);
      }
      var m = bySubject[k].metrics;
      var diff = C.diffCalendarDays(t.targetDate, todayStr);
      var score = 0;
      var why = [];
      if (diff < 0) { score += 100 + Math.min(-diff, 30); why.push('Overdue by ' + (-diff) + (-diff === 1 ? ' day' : ' days')); }
      else if (diff === 0) { score += 60; why.push('Due today'); }
      else { score += Math.max(0, 14 - diff) / 14 * 5; why.push('Target ' + C.formatShortDate(t.targetDate)); }
      score += PRIORITY_WEIGHT[t.priority] || 1;
      if (t.priority === 'High') why.push('High priority');
      if (m.daysLeft !== null) {
        score += m.dailyPace * 10;
        if (m.daysLeft <= 7) score += 6; else if (m.daysLeft <= 14) score += 3;
        why.push(m.daysLeft + 'd to ' + m.subject + ' \u2022 ' + (m.dailyPace >= 0.1 ? m.dailyPace.toFixed(1) : m.dailyPace.toFixed(2)) + ' topics/day needed');
      }
      bySubject[k].items.push({
        topic: t, subject: t.subject, color: m.color, score: score, status: getTopicStatus(t, todayStr),
        priority: t.priority, daysLeft: m.daysLeft, why: why.join(' \u2022 ')
      });
    });

    order.forEach(function (k) {
      bySubject[k].items.sort(function (a, b) {
        return b.score - a.score || (a.topic.targetDate < b.topic.targetDate ? -1 : a.topic.targetDate > b.topic.targetDate ? 1 : 0) || a.topic.title.localeCompare(b.topic.title);
      });
    });
    order.sort(function (a, b) {
      return bySubject[b].items[0].score - bySubject[a].items[0].score || bySubject[a].subject.localeCompare(bySubject[b].subject);
    });

    // Round-robin: up to 2 per subject, then rotate to the next subject.
    var picked = [];
    var progressed = true;
    while (picked.length < cap && progressed) {
      progressed = false;
      for (var i = 0; i < order.length && picked.length < cap; i++) {
        var q = bySubject[order[i]].items;
        for (var n = 0; n < 2 && q.length && picked.length < cap; n++) {
          picked.push(q.shift());
          progressed = true;
        }
      }
    }
    return picked;
  }

  function countCompletedToday(state, now) {
    var todayStr = C.getLocalDateString(now || new Date());
    return state.topics.filter(function (t) { return t.done && t.completedDate === todayStr; }).length;
  }

  /* ---------- warnings ---------- */
  function computeSmartWarnings(state, now) {
    now = now || new Date();
    var warnings = [];
    var threshold = Math.min(4, Math.max(1, Number(state.settings.closeExamGapDays) || 2));
    var upcoming = C.sortedExams(state.exams).filter(function (e) { return C.classifyExam(e, now).status === 'upcoming'; });
    for (var i = 1; i < upcoming.length; i++) {
      var gap = C.diffCalendarDays(upcoming[i].date, upcoming[i - 1].date);
      if (gap <= threshold) {
        warnings.push({
          id: 'gap-' + upcoming[i - 1].id + '-' + upcoming[i].id, kind: 'gap',
          text: upcoming[i - 1].subject + ' (' + C.formatShortDate(upcoming[i - 1].date) + ') \u2192 ' + upcoming[i].subject + ' (' + C.formatShortDate(upcoming[i].date) + '): ' +
            (gap === 0 ? 'same day' : 'only ' + gap + (gap === 1 ? ' day' : ' days') + ' apart'),
          action: { view: 'exams', label: 'View exams' }
        });
      }
    }
    var highest = null;
    subjectNames(state).forEach(function (s) {
      var m = computeSubjectMetrics(state, s, now);
      if (m.overdue > 0) {
        warnings.push({
          id: 'overdue-' + key(s), kind: 'overdue',
          text: s + ': ' + m.overdue + ' overdue topic' + (m.overdue === 1 ? '' : 's'),
          action: { view: 'plan', subject: s, label: 'Open plan' }
        });
      }
      if (m.remaining > 0 && (!highest || m.remaining > highest.remaining)) highest = m;
    });
    return { warnings: warnings, highestBacklog: highest };
  }

  /* ---------- reminders (due within 7 days) ---------- */
  function computeReminders(state, now) {
    now = now || new Date();
    var todayStr = C.getLocalDateString(now);
    var items = [];
    function whenLabel(diff) {
      if (diff === 0) return 'Today';
      if (diff === 1) return 'Tomorrow';
      return 'In ' + diff + ' days';
    }
    C.sortedExams(state.exams).forEach(function (e) {
      var info = C.classifyExam(e, now);
      if (info.status === 'upcoming') {
        var diff = C.diffCalendarDays(e.date, todayStr);
        if (diff >= 0 && diff <= 7) {
          items.push({
            id: 'rem-exam-' + e.id, kind: 'Exam', title: e.subject + ' exam',
            when: diff === 0 ? 'Today \u2022 ' + C.formatTime12h(e.time) : whenLabel(diff) + ' (' + C.formatShortDate(e.date) + ')',
            date: e.date, view: 'exams', subject: ''
          });
        }
      }
    });
    state.dates.forEach(function (d) {
      if (d.done) return;
      var diff = C.diffCalendarDays(d.date, todayStr);
      if (diff >= 0 && diff <= 7) {
        items.push({
          id: 'rem-date-' + d.id, kind: d.category, title: d.title,
          when: whenLabel(diff) + (d.time ? ' \u2022 ' + C.formatTime12h(d.time) : ''),
          date: d.date, view: 'dates', subject: ''
        });
      }
    });
    state.topics.forEach(function (t) {
      if (t.done) return;
      var diff = C.diffCalendarDays(t.targetDate, todayStr);
      if (diff >= 0 && diff <= 7) {
        items.push({
          id: 'rem-topic-' + t.id, kind: 'Topic', title: t.subject + ': ' + t.title,
          when: diff === 0 ? 'Due today' : diff === 1 ? 'Due tomorrow' : 'Due in ' + diff + ' days',
          date: t.targetDate, view: 'plan', subject: t.subject
        });
      }
    });
    return items.sort(function (a, b) {
      return a.date < b.date ? -1 : a.date > b.date ? 1 : a.title.localeCompare(b.title);
    });
  }

  /* ---------- Study Flex Card ---------- */
  function computeStudyFlex(state, now) {
    now = now || new Date();
    var o = computeOverallMetrics(state, now);
    var score = o.overallReadinessPct !== null ? o.overallReadinessPct : 0;
    var tier;
    if (score >= 90) tier = 'Board Ready';
    else if (score >= 75) tier = 'Cooking';
    else if (score >= 50) tier = 'Locked In';
    else if (score >= 25) tier = 'Warming Up';
    else tier = 'Needs Focus';

    var next = C.getNextHeroExam(state.exams, now);
    var nextLabel = next ? (next.subject + ' (' + C.formatShortDate(next.date) + ')') : 'None scheduled';
    var copyText = 'TINKERS Study Flex \u2014 ' + state.profile.name + ' (' + state.profile.className + ' ' + state.profile.board + ') | ' +
      'Tier: ' + tier + (o.overallReadinessPct !== null ? ' (' + score + '% readiness)' : ' (0 topics yet)') + ' | ' +
      o.completedTopics + '/' + o.totalTopics + ' chapters crushed | ' +
      o.streak + '-day streak | Next exam: ' + nextLabel + ' | Make every study day count.';

    return {
      tier: tier,
      score: o.overallReadinessPct,
      prepPct: o.overallPrepPct,
      completed: o.completedTopics,
      total: o.totalTopics,
      streak: o.streak,
      nextExamLabel: nextLabel,
      copyText: copyText
    };
  }

  /* ---------- bulk topic dates ---------- */
  function computeBulkTopicDates(state, subject, count, now) {
    now = now || new Date();
    var todayStr = C.getLocalDateString(now);
    var exam = getExamForSubject(state, subject);
    var end = exam ? C.addDaysToDateStr(exam.date, -5) : C.addDaysToDateStr(todayStr, 21);
    if (end < todayStr) end = todayStr;
    var span = C.diffCalendarDays(end, todayStr);
    var dates = [];
    for (var i = 1; i <= count; i++) dates.push(C.addDaysToDateStr(todayStr, Math.floor(span * i / count)));
    return dates;
  }

  /* ---------- streak ---------- */
  function getDisplayStreak(state, now) {
    var today = C.getLocalDateString(now || new Date());
    var last = state.streak.lastCompletedDate;
    return (last === today || last === C.addDaysToDateStr(today, -1)) ? state.streak.count : 0;
  }

  function recordStreakCompletion(state, now) {
    var today = C.getLocalDateString(now || new Date());
    var s = state.streak;
    if (s.lastCompletedDate === today) return;
    s.count = s.lastCompletedDate === C.addDaysToDateStr(today, -1) ? s.count + 1 : 1;
    s.lastCompletedDate = today;
  }

  window.TinkersPlanner = {
    key: key, subjectNames: subjectNames, ensureSubjectColors: ensureSubjectColors, getSubjectColor: getSubjectColor,
    getExamForSubject: getExamForSubject, getTopicStatus: getTopicStatus,
    computeSubjectMetrics: computeSubjectMetrics, computeOverallMetrics: computeOverallMetrics,
    computeTodayPlan: computeTodayPlan, countCompletedToday: countCompletedToday,
    computeSmartWarnings: computeSmartWarnings, computeReminders: computeReminders, computeStudyFlex: computeStudyFlex,
    computeBulkTopicDates: computeBulkTopicDates, getDisplayStreak: getDisplayStreak,
    recordStreakCompletion: recordStreakCompletion, clampCap: clampCap
  };
})();
