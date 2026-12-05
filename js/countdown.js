/* TINKERS — local-time date utilities, exam classification, ticker. */
(function () {
  'use strict';

  var DAY_MS = 86400000;
  var EXAM_DURATION_MS = 3 * 3600000;
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  function pad2(n) { return String(n).padStart(2, '0'); }

  function getLocalDateString(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function isValidDateStr(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    var p = s.split('-').map(Number);
    var d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    return d.getUTCFullYear() === p[0] && d.getUTCMonth() === p[1] - 1 && d.getUTCDate() === p[2];
  }

  function isValidTimeStr(s) { return typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s); }

  function dateToUTC(s) {
    var p = s.split('-').map(Number);
    return Date.UTC(p[0], p[1] - 1, p[2]);
  }

  // Never uses new Date('YYYY-MM-DD') (which parses as UTC).
  function parseLocalDateTime(dateStr, timeStr) {
    var p = dateStr.split('-').map(Number);
    var t = (isValidTimeStr(timeStr) ? timeStr : '09:00').split(':').map(Number);
    return new Date(p[0], p[1] - 1, p[2], t[0], t[1], 0, 0);
  }

  function diffCalendarDays(targetStr, fromStr) {
    return Math.round((dateToUTC(targetStr) - dateToUTC(fromStr)) / DAY_MS);
  }

  function addDaysToDateStr(s, n) {
    var d = new Date(dateToUTC(s) + n * DAY_MS);
    return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
  }

  function formatShortDate(s) {
    if (!isValidDateStr(s)) return '';
    var p = s.split('-').map(Number);
    return p[2] + ' ' + MONTHS[p[1] - 1];
  }

  function formatDisplayDate(s) {
    if (!isValidDateStr(s)) return '';
    var p = s.split('-').map(Number);
    return WEEKDAYS[new Date(dateToUTC(s)).getUTCDay()] + ', ' + p[2] + ' ' + MONTHS[p[1] - 1] + ' ' + p[0];
  }

  function formatHeaderDate(d) {
    d = d || new Date();
    return WEEKDAYS_LONG[d.getDay()] + ', ' + d.getDate() + ' ' + MONTHS_LONG[d.getMonth()] + ' ' + d.getFullYear();
  }

  function formatTime12h(t) {
    if (!isValidTimeStr(t)) return '';
    var h = Number(t.slice(0, 2));
    return (h % 12 === 0 ? 12 : h % 12) + ':' + t.slice(3, 5) + ' ' + (h >= 12 ? 'PM' : 'AM');
  }

  function relativeDays(dateStr, todayStr) {
    var diff = diffCalendarDays(dateStr, todayStr);
    if (diff < 0) return { text: 'Passed', tone: 'muted', diff: diff };
    if (diff === 0) return { text: 'Today', tone: 'accent', diff: diff };
    return { text: 'In ' + diff + (diff === 1 ? ' day' : ' days'), tone: diff <= 3 ? 'accent' : 'primary', diff: diff };
  }

  // status: 'upcoming' | 'in-progress' | 'passed'. Countdown fields are never negative or NaN.
  function classifyExam(exam, now) {
    now = now || new Date();
    var start = parseLocalDateTime(exam.date, exam.time);
    var startMs = start.getTime();
    var nowMs = now.getTime();
    var zero = { days: 0, hours: 0, minutes: 0, seconds: 0, totalMs: 0, isExamDay: false, start: start };
    if (!isFinite(startMs)) return Object.assign({ status: 'passed' }, zero);
    if (nowMs >= startMs + EXAM_DURATION_MS) return Object.assign({ status: 'passed' }, zero);
    if (nowMs >= startMs) return Object.assign({ status: 'in-progress', isExamDay: true }, zero, { isExamDay: true });
    var total = Math.floor((startMs - nowMs) / 1000);
    return {
      status: 'upcoming',
      days: Math.floor(total / 86400),
      hours: Math.floor((total % 86400) / 3600),
      minutes: Math.floor((total % 3600) / 60),
      seconds: total % 60,
      totalMs: startMs - nowMs,
      isExamDay: getLocalDateString(start) === getLocalDateString(now),
      start: start
    };
  }

  function sortedExams(exams) {
    return exams.slice().sort(function (a, b) {
      return parseLocalDateTime(a.date, a.time) - parseLocalDateTime(b.date, b.time);
    });
  }

  function getNextHeroExam(exams, now) {
    now = now || new Date();
    var sorted = sortedExams(exams);
    var live = sorted.filter(function (e) { return classifyExam(e, now).status === 'in-progress'; })[0];
    if (live) return live;
    return sorted.filter(function (e) { return classifyExam(e, now).status === 'upcoming'; })[0] || null;
  }

  function formatDHM(info) { return info.days + 'd ' + info.hours + 'h ' + info.minutes + 'm'; }

  function buildGoogleCalendarUrl(exam) {
    function fmt(d) {
      return d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + 'T' + pad2(d.getHours()) + pad2(d.getMinutes()) + pad2(d.getSeconds());
    }
    var s = parseLocalDateTime(exam.date, exam.time);
    var e = new Date(s.getTime() + EXAM_DURATION_MS);
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE' +
      '&text=' + encodeURIComponent(exam.subject + ' \u2014 Board Exam') +
      '&dates=' + fmt(s) + '/' + fmt(e) +
      '&details=' + encodeURIComponent(exam.notes || 'Board examination (added from TINKERS)');
  }

  // One guarded interval: starting always clears any previous one.
  var tickerId = null;
  function startTicker(fn) {
    stopTicker();
    tickerId = setInterval(fn, 1000);
  }
  function stopTicker() {
    if (tickerId !== null) { clearInterval(tickerId); tickerId = null; }
  }

  window.TinkersCountdown = {
    DAY_MS: DAY_MS, pad2: pad2,
    getLocalDateString: getLocalDateString, isValidDateStr: isValidDateStr, isValidTimeStr: isValidTimeStr,
    parseLocalDateTime: parseLocalDateTime, diffCalendarDays: diffCalendarDays, addDaysToDateStr: addDaysToDateStr,
    formatShortDate: formatShortDate, formatDisplayDate: formatDisplayDate, formatHeaderDate: formatHeaderDate,
    formatTime12h: formatTime12h, relativeDays: relativeDays, classifyExam: classifyExam,
    sortedExams: sortedExams, getNextHeroExam: getNextHeroExam, formatDHM: formatDHM,
    buildGoogleCalendarUrl: buildGoogleCalendarUrl, startTicker: startTicker, stopTicker: stopTicker
  };
})();
