/*
 * Checker engine. No dependencies; runs in the browser and in Node.
 *
 *   const { check, segments, toMarkdown } = require('./checker.js');
 *   const result = check(text, { channel: 'short', confirmed: { funded: false } });
 *
 * See rules.js for the rule format and README.md for the options.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./rules.js'));
  else root.RTP_CHECKER = factory(root.RTP_RULES);
})(typeof self !== 'undefined' ? self : this, function (DATA) {
  'use strict';

  const SEVERITY_RANK = { note: 0, review: 1, block: 2 };
  const URL_RE = /https?:\/\/[^\s)>\]]+|www\.[^\s)>\]]+/gi;
  const PLACEHOLDER_RE = /\[[^\]]*(?:link|url|qr)[^\]]*\]/i;
  const CONTEXT = 25; // characters either side of a match tested against a rule's exceptions

  function globalCopy(re) {
    return new RegExp(re.source, re.flags.indexOf('g') === -1 ? re.flags + 'g' : re.flags);
  }

  function plainCopy(re) {
    return new RegExp(re.source, re.flags.replace('g', ''));
  }

  function escapeRegExp(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function hasUrl(text) {
    return new RegExp(URL_RE.source, 'i').test(text);
  }

  /** Every match of one rule's patterns, minus matches excused by an exception. */
  function matchesFor(text, patterns, exceptions) {
    const excusers = (exceptions || []).map(plainCopy);
    const found = [];
    patterns.forEach(function (pattern) {
      const re = globalCopy(pattern);
      let m;
      while ((m = re.exec(text)) !== null) {
        if (m[0].length === 0) { re.lastIndex++; continue; }
        const start = m.index;
        const end = start + m[0].length;
        const around = text.slice(Math.max(0, start - CONTEXT), Math.min(text.length, end + CONTEXT));
        if (excusers.some(function (ex) { return ex.test(around); })) continue;
        found.push({ start: start, end: end, match: m[0] });
      }
    });
    return found;
  }

  function resolveSeverity(rule, options, urlPresent) {
    const confirmed = options.confirmed || {};
    if (rule.unlessConfirmed && confirmed[rule.unlessConfirmed]) {
      return {
        severity: 'note',
        message:
          'You marked this status as verified for this course, so it is not flagged. ' +
          'Double-check it is true for this exact course and run. ' + rule.message
      };
    }
    if (rule.sourceLinkDowngrade && urlPresent) {
      return {
        severity: 'note',
        message: 'A link is present. Make sure it actually supports this claim. ' + rule.message
      };
    }
    if (rule.strictBlock && options.strict) return { severity: 'block', message: rule.message };
    return { severity: rule.severity, message: rule.message };
  }

  function completenessChecks(text, options, findings) {
    const channel = options.channel || 'short';
    const provider = options.provider || {};
    const items = [];
    const lower = text.toLowerCase();

    function add(id, label, status, message, ref) {
      items.push({ id: id, label: label, status: status, message: message, ref: ref });
    }

    if (channel === 'short' || channel === 'long') {
      const urls = text.match(new RegExp(URL_RE.source, 'gi')) || [];
      if (urls.length === 0 && !PLACEHOLDER_RE.test(text) && !/\bQR\b/i.test(text)) {
        add('link', 'Link or QR code to the course page', 'missing',
          'No link or QR code found. A working link to the MySkillsFuture course page can stand in for the fee, duration and reference details in space-limited formats.',
          'Appendix A, para 6');
      } else if (urls.length > 0 && !urls.some(function (u) { return /myskillsfuture/i.test(u); })) {
        add('link', 'Link or QR code to the course page', 'note',
          'The para 6 shortcut refers to the course page on MySkillsFuture. If you link to your own page instead, that page itself must carry every para 5 detail.',
          'Appendix A, paras 5 and 6');
      } else {
        add('link', 'Link or QR code to the course page', 'ok', 'A link, QR reference or placeholder was found. Check it works before publishing.', 'Appendix A, para 6');
      }
    }

    if (channel === 'long') {
      const name = (provider.name || '').trim();
      if (name) {
        add('registered-name', 'Official registered name',
          lower.indexOf(name.toLowerCase()) !== -1 ? 'ok' : 'missing',
          lower.indexOf(name.toLowerCase()) !== -1 ? 'Provider name found.' : 'The provider name you entered was not found in the text.',
          'Appendix A, para 5');
      } else {
        const looksLikeCompany = /\b(?:pte\.?\s*ltd|private\s+limited|llp|ltd\.?|limited)\b/i.test(text);
        add('registered-name', 'Official registered name', looksLikeCompany ? 'ok' : 'missing',
          looksLikeCompany ? 'A company-style name was found. Enter your registered name in settings to check it exactly.' :
            'No company-style registered name found. Enter your registered name in settings to check it exactly.',
          'Appendix A, para 5');
      }

      const uen = (provider.uen || '').trim();
      const uenPattern = /\b(?:\d{8}[A-Z]|\d{9}[A-Z]|[TSR]\d{2}[A-Z]{2}\d{4}[A-Z])\b/i;
      if (uen) {
        const ok = text.toUpperCase().indexOf(uen.toUpperCase()) !== -1;
        add('uen', 'UEN / ACRA registration number', ok ? 'ok' : 'missing',
          ok ? 'UEN found.' : 'The UEN you entered was not found in the text.', 'Appendix A, para 5');
      } else {
        const ok = uenPattern.test(text);
        add('uen', 'UEN / ACRA registration number', ok ? 'ok' : 'missing',
          ok ? 'Something that looks like a UEN was found.' : 'No UEN-style number found.', 'Appendix A, para 5');
      }

      const checks = [
        ['fees', 'Course fees', /\b(?:S?\$|SGD)\s?\d/i, 'No fee amount found. State fees before subsidies and SkillsFuture Credit, with a component breakdown, nett fee and subsidy period where applicable.'],
        ['duration', 'Course duration', /\b\d+(?:\.\d+)?\s*(?:hours?|hrs?|days?|weeks?|months?|sessions?)\b/i, 'No course duration found.'],
        ['mode', 'Mode of training', /\b(?:classroom|blended|e-?learning|online|in[\s-]person|face[\s-]to[\s-]face|synchronous|asynchronous|virtual)\b/i, 'No mode of training (classroom, blended, e-learning) found.'],
        ['course-ref', 'Course reference number', /\b(?:TGS|CRS)[-\s]?[A-Z0-9][A-Z0-9-]{5,}\b/i, 'No course reference number detected. Formats vary, so treat this check as a hint only.']
      ];
      checks.forEach(function (c) {
        const ok = c[2].test(text);
        add(c[0], c[1], ok ? 'ok' : 'missing', ok ? 'Found.' : c[3], 'Appendix A, para 5');
      });
    }

    if (channel === 'message') {
      const name = (provider.name || '').trim();
      if (name) {
        const ok = lower.indexOf(name.toLowerCase()) !== -1;
        add('identity', 'Provider identified upfront', ok ? 'ok' : 'missing',
          ok ? 'Provider name found. Make sure it comes at the start of the conversation.' : 'The provider name you entered was not found. Representatives should say who they are and which provider they represent before marketing.',
          'Code of Practice, para 3(b)');
      } else {
        add('identity', 'Provider identified upfront', 'note',
          'Representatives must say who they are and which provider they represent before marketing. Enter your provider name in settings to check for it.',
          'Code of Practice, para 3(b)');
      }
    }

    if (findings.some(function (f) { return f.ruleId === 'testimonial'; }) && !/\b(?:19|20)\d{2}\b/.test(text)) {
      add('testimonial-year', 'Year shown with the testimonial', 'missing',
        'A testimonial must show the year it was given (and the trainee\'s name and relationship to you). No year found.',
        'Appendix A, para 16');
    }

    (options.requiredText || []).forEach(function (phrase, i) {
      const p = String(phrase || '').trim();
      if (!p) return;
      const ok = lower.indexOf(p.toLowerCase()) !== -1;
      add('required-' + i, 'Your required text: "' + p + '"', ok ? 'ok' : 'missing',
        ok ? 'Found.' : 'Not found in the draft.', 'Your house rules');
    });

    return items;
  }

  /** Run every rule over the text. */
  function check(text, options) {
    options = options || {};
    text = String(text == null ? '' : text);
    const urlPresent = hasUrl(text);
    const findings = [];
    const seen = Object.create(null);

    DATA.rules.forEach(function (rule) {
      matchesFor(text, rule.patterns, rule.exceptions).forEach(function (m) {
        const key = rule.id + ':' + m.start + ':' + m.end;
        if (seen[key]) return;
        seen[key] = true;
        const resolved = resolveSeverity(rule, options, urlPresent);
        findings.push({
          ruleId: rule.id, title: rule.title, severity: resolved.severity, source: rule.source,
          ref: rule.ref, message: resolved.message, start: m.start, end: m.end, match: m.match
        });
      });
    });

    (options.customFlags || []).forEach(function (phrase, i) {
      const p = String(phrase || '').trim();
      if (!p) return;
      matchesFor(text, [new RegExp(escapeRegExp(p), 'gi')]).forEach(function (m) {
        findings.push({
          ruleId: 'custom', title: 'Your custom phrase', severity: 'review', source: 'practice',
          ref: 'Your house rules', message: 'Matches a phrase on your own watch-list.',
          start: m.start, end: m.end, match: m.match
        });
      });
    });

    findings.sort(function (a, b) { return a.start - b.start || b.end - a.end; });

    const completeness = completenessChecks(text, options, findings);
    const counts = { block: 0, review: 0, note: 0, missing: 0 };
    findings.forEach(function (f) { counts[f.severity]++; });
    completeness.forEach(function (c) { if (c.status === 'missing') counts.missing++; });

    const verdict = counts.block > 0 ? 'blocked' : (counts.review > 0 || counts.missing > 0 ? 'review' : 'no-flags');
    return { findings: findings, completeness: completeness, counts: counts, verdict: verdict };
  }

  /** Split the text into non-overlapping pieces, each carrying the strongest severity covering it. */
  function segments(text, findings) {
    const points = { 0: true };
    points[text.length] = true;
    findings.forEach(function (f) { points[f.start] = true; points[f.end] = true; });
    const cuts = Object.keys(points).map(Number).sort(function (a, b) { return a - b; });
    const out = [];
    for (let i = 0; i < cuts.length - 1; i++) {
      const a = cuts[i];
      const b = cuts[i + 1];
      if (a === b) continue;
      const covering = findings.filter(function (f) { return f.start <= a && f.end >= b; });
      let severity = null;
      const ruleIds = [];
      covering.forEach(function (f) {
        if (severity === null || SEVERITY_RANK[f.severity] > SEVERITY_RANK[severity]) severity = f.severity;
        if (ruleIds.indexOf(f.ruleId) === -1) ruleIds.push(f.ruleId);
      });
      out.push({ text: text.slice(a, b), start: a, end: b, severity: severity, ruleIds: ruleIds });
    }
    return out;
  }

  function cell(s) {
    return String(s).replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' ').trim();
  }

  /** A plain Markdown report suitable for pasting into a sign-off record. */
  function toMarkdown(text, result, options, manualState) {
    options = options || {};
    manualState = manualState || {};
    const when = options.date || new Date().toISOString().slice(0, 10);
    const verdictText = {
      blocked: 'Blocking issues found',
      review: 'Needs human review',
      'no-flags': 'No automated flags (this is not a compliance sign-off)'
    }[result.verdict];
    const lines = [];
    lines.push('# Marketing copy check');
    lines.push('');
    lines.push('- Date: ' + when);
    lines.push('- Channel: ' + (options.channel || 'short'));
    lines.push('- Result: **' + verdictText + '**');
    lines.push('- Counts: ' + result.counts.block + ' blocking, ' + result.counts.review + ' to review, ' +
      result.counts.note + ' notes, ' + result.counts.missing + ' missing details');
    lines.push('- Rules version ' + DATA.meta.version + ', based on: ' +
      DATA.meta.bases.map(function (b) { return b.name + ' (' + b.published + ')'; }).join('; '));
    const confirmed = options.confirmed || {};
    lines.push('- Statuses marked verified by the user: ' +
      (['funded', 'accredited', 'listed'].filter(function (k) { return confirmed[k]; }).join(', ') || 'none'));
    lines.push('');
    lines.push('## Findings');
    lines.push('');
    if (result.findings.length === 0) {
      lines.push('None.');
    } else {
      lines.push('| Level | Phrase | Issue | Reference |');
      lines.push('|---|---|---|---|');
      result.findings.forEach(function (f) {
        lines.push('| ' + f.severity + ' | ' + cell('"' + f.match + '"') + ' | ' + cell(f.title + ': ' + f.message) + ' | ' + cell(f.ref) + ' |');
      });
    }
    lines.push('');
    lines.push('## Detail checks');
    lines.push('');
    if (result.completeness.length === 0) {
      lines.push('None for this channel.');
    } else {
      result.completeness.forEach(function (c) {
        lines.push('- [' + (c.status === 'ok' ? 'x' : ' ') + '] ' + c.label + ': ' + c.message + ' (' + c.ref + ')');
      });
    }
    lines.push('');
    lines.push('## Manual checks');
    lines.push('');
    DATA.manualChecks.forEach(function (m) {
      lines.push('- [' + (manualState[m.id] ? 'x' : ' ') + '] ' + m.text + ' (' + m.ref + ')');
    });
    lines.push('');
    lines.push('---');
    lines.push(DATA.meta.disclaimer);
    return lines.join('\n');
  }

  return { check: check, segments: segments, toMarkdown: toMarkdown, rules: DATA };
});
