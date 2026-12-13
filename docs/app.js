(function () {
  'use strict';

  var CHECKER = window.RTP_CHECKER;
  var DATA = window.RTP_RULES;
  var SETTINGS_KEY = 'rtp-checker.settings.v1';

  var EXAMPLE =
    'Limited seats! Get your FREE SkillsFuture-approved WSQ security course at Example Training Pte Ltd.\n' +
    'Guaranteed job placement, a 100% pass rate and a $50 voucher when you refer a friend.\n' +
    'Use up your SkillsFuture Credit before it expires. No exam, anyone can join.\n' +
    'Enrol now: [Insert course page link]';

  var LEVEL_LABEL = { block: 'Blocking', review: 'Review', note: 'Note' };
  var SOURCE_LABEL = { terms: 'SWDA Terms', code: 'Code of Practice', practice: 'Tool heuristic' };
  var STATUS_LABEL = { ok: 'Found', missing: 'Missing', note: 'Note' };
  var RANK = { block: 2, review: 1, note: 0 };

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function lines(value) {
    return String(value || '').split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
  }

  var store = {
    read: function () { try { return JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {}; } catch (e) { return {}; } },
    write: function (obj) { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(obj)); } catch (e) { /* storage may be unavailable */ } }
  };

  function selectedChannel() {
    var checked = document.querySelector('input[name="channel"]:checked');
    return checked ? checked.value : 'short';
  }

  function readOptions() {
    return {
      channel: selectedChannel(),
      strict: $('strict').checked,
      confirmed: { funded: $('c-funded').checked, accredited: $('c-accredited').checked, listed: $('c-listed').checked },
      provider: { name: $('s-name').value, uen: $('s-uen').value },
      customFlags: lines($('s-custom').value),
      requiredText: lines($('s-required').value)
    };
  }

  function manualState() {
    var state = {};
    DATA.manualChecks.forEach(function (m) { state[m.id] = $('m-' + m.id).checked; });
    return state;
  }

  function saveSettings() {
    store.write({
      channel: selectedChannel(), strict: $('strict').checked,
      name: $('s-name').value, uen: $('s-uen').value,
      custom: $('s-custom').value, required: $('s-required').value
    });
  }

  function loadSettings() {
    var s = store.read();
    if (s.channel) {
      var radio = document.querySelector('input[name="channel"][value="' + s.channel + '"]');
      if (radio) radio.checked = true;
    }
    $('strict').checked = !!s.strict;
    $('s-name').value = s.name || '';
    $('s-uen').value = s.uen || '';
    $('s-custom').value = s.custom || '';
    $('s-required').value = s.required || '';
    if (s.name || s.uen || s.custom || s.required) $('settings').open = true;
  }

  var VERDICT = {
    idle: { icon: '?', title: 'Waiting for copy', sub: 'Paste your draft to see what gets flagged.' },
    blocked: { icon: '✕', title: 'Blocking issues found', sub: 'Fix the wording marked as blocking before this goes anywhere.' },
    review: { icon: '!', title: 'Needs human review', sub: 'Nothing here is clearly prohibited, but some wording or details need a person to decide.' },
    'no-flags': { icon: '✓', title: 'No automated flags', sub: 'That is not a compliance sign-off. Finish the checks only a person can do, below.' }
  };

  function setVerdict(kind) {
    var box = $('verdict');
    box.className = 'verdict ' + kind;
    $('v-icon').textContent = VERDICT[kind].icon;
    $('v-title').textContent = VERDICT[kind].title;
    $('v-sub').textContent = VERDICT[kind].sub;
  }

  function renderMarked(text, result) {
    var box = $('marked');
    box.textContent = '';
    if (!text.trim()) { box.appendChild(el('span', 'empty', 'Your copy appears here with flagged phrases marked.')); return; }
    CHECKER.segments(text, result.findings).forEach(function (seg) {
      if (!seg.severity) { box.appendChild(document.createTextNode(seg.text)); return; }
      var mark = el('mark', 'sev-' + seg.severity, seg.text);
      var titles = seg.ruleIds.map(function (id) {
        var f = result.findings.filter(function (x) { return x.ruleId === id; })[0];
        return f ? f.title : id;
      });
      mark.title = LEVEL_LABEL[seg.severity] + ': ' + titles.join('; ');
      box.appendChild(mark);
    });
  }

  function renderFindings(text, result) {
    var list = $('findings');
    list.textContent = '';
    if (!text.trim()) { list.appendChild(el('li', 'empty', 'Nothing to check yet.')); return; }
    if (result.findings.length === 0) { list.appendChild(el('li', 'empty', 'No flagged wording found. That does not prove the copy is compliant.')); return; }

    var groups = [];
    var byRule = {};
    result.findings.forEach(function (f) {
      var key = f.ruleId + '|' + f.severity;
      if (!byRule[key]) { byRule[key] = { first: f, phrases: [], counts: {} }; groups.push(byRule[key]); }
      var g = byRule[key];
      var phrase = f.match.toLowerCase();
      if (!g.counts[phrase]) { g.counts[phrase] = 0; g.phrases.push(f.match); }
      g.counts[phrase]++;
    });
    groups.sort(function (a, b) { return RANK[b.first.severity] - RANK[a.first.severity] || a.first.start - b.first.start; });

    groups.forEach(function (g) {
      var f = g.first;
      var li = el('li', 'finding sev-' + f.severity);
      var head = el('div', 'row');
      head.appendChild(el('span', 'badge', LEVEL_LABEL[f.severity]));
      head.appendChild(el('span', 'f-title', f.title));
      li.appendChild(head);
      var phrases = el('div', 'phrases');
      g.phrases.forEach(function (p) {
        var n = g.counts[p.toLowerCase()];
        phrases.appendChild(el('span', 'phrase', '“' + p + '”' + (n > 1 ? ' ×' + n : '')));
      });
      li.appendChild(phrases);
      li.appendChild(el('p', 'f-msg', f.message));
      var ref = el('p', 'f-ref');
      ref.appendChild(el('span', 'src', SOURCE_LABEL[f.source] || f.source));
      ref.appendChild(document.createTextNode(f.ref));
      li.appendChild(ref);
      list.appendChild(li);
    });
  }

  function renderChecks(text, result) {
    var list = $('checks');
    list.textContent = '';
    if (!text.trim()) { list.appendChild(el('li', 'empty', 'Nothing to check yet.')); return; }
    if (result.completeness.length === 0) { list.appendChild(el('li', 'empty', 'No detail checks for this format.')); return; }
    result.completeness.forEach(function (c) {
      var li = el('li', 'check');
      li.appendChild(el('span', 'st ' + c.status, STATUS_LABEL[c.status]));
      var body = el('div');
      body.appendChild(el('div', null, c.label));
      body.appendChild(el('div', 'hint', c.message));
      body.appendChild(el('div', 'c-ref', c.ref));
      li.appendChild(body);
      list.appendChild(li);
    });
  }

  function renderManual() {
    var list = $('manual');
    DATA.manualChecks.forEach(function (m) {
      var li = el('li');
      var label = el('label', 'opt');
      var box = document.createElement('input');
      box.type = 'checkbox';
      box.id = 'm-' + m.id;
      box.addEventListener('change', updateManualCount);
      var span = el('span');
      span.appendChild(document.createTextNode(m.text));
      span.appendChild(el('span', 'ref', m.ref));
      label.appendChild(box);
      label.appendChild(span);
      li.appendChild(label);
      list.appendChild(li);
    });
    updateManualCount();
  }

  function updateManualCount() {
    var done = DATA.manualChecks.filter(function (m) { return $('m-' + m.id).checked; }).length;
    $('manual-count').textContent = done + ' of ' + DATA.manualChecks.length + ' ticked';
  }

  var latest = { text: '', result: null, options: null };

  function render() {
    var text = $('draft').value;
    var options = readOptions();
    var result = CHECKER.check(text, options);
    latest = { text: text, result: result, options: options };

    var idle = !text.trim();
    setVerdict(idle ? 'idle' : result.verdict);
    $('n-block').textContent = idle ? 0 : result.counts.block;
    $('n-review').textContent = idle ? 0 : result.counts.review;
    $('n-note').textContent = idle ? 0 : result.counts.note;
    $('n-missing').textContent = idle ? 0 : result.counts.missing;
    $('copy').disabled = idle;

    renderMarked(text, result);
    renderFindings(text, result);
    renderChecks(text, result);
  }

  function copyReport() {
    if (!latest.result) return;
    var md = CHECKER.toMarkdown(latest.text, latest.result, latest.options, manualState());
    var status = $('copy-status');
    var fallback = $('fallback');

    function showFallback() {
      $('fallback-text').value = md;
      fallback.className = 'show';
      status.textContent = 'Copying was blocked here. Select the text below and copy it.';
      $('fallback-text').focus();
      $('fallback-text').select();
    }

    fallback.className = '';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(md).then(function () {
        status.textContent = 'Report copied.';
      }, showFallback);
    } else {
      showFallback();
    }
  }

  function init() {
    $('disclaimer').textContent = DATA.meta.disclaimer;
    $('basis').textContent = 'Rules version ' + DATA.meta.version + '. Based on: ' +
      DATA.meta.bases.map(function (b) { return b.name + ' (' + b.published + ')'; }).join('; ') + '.';

    loadSettings();
    renderManual();
    $('draft').value = EXAMPLE;

    var timer;
    function soon() { clearTimeout(timer); timer = setTimeout(render, 120); }
    $('draft').addEventListener('input', soon);
    ['c-funded', 'c-accredited', 'c-listed', 'strict'].forEach(function (id) {
      $(id).addEventListener('change', function () { saveSettings(); render(); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('input[name="channel"]'), function (r) {
      r.addEventListener('change', function () { saveSettings(); render(); });
    });
    ['s-name', 's-uen', 's-custom', 's-required'].forEach(function (id) {
      $(id).addEventListener('input', function () { saveSettings(); soon(); });
    });
    $('example').addEventListener('click', function () { $('draft').value = EXAMPLE; $('draft-hint').textContent = 'The text above is a fictional example. Replace it with your own.'; render(); });
    $('clear').addEventListener('click', function () { $('draft').value = ''; $('draft-hint').textContent = 'Nothing is stored. Your copy stays on this page only.'; render(); $('draft').focus(); });
    $('copy').addEventListener('click', copyReport);

    render();
  }

  init();
})();
