#!/usr/bin/env node
/*
 * Builds RULES.md from docs/rules.js so the documentation can never drift from the rules.
 *   node scripts/rules-doc.js          print to stdout
 *   node scripts/rules-doc.js --write  overwrite RULES.md
 */
'use strict';
const fs = require('fs');
const path = require('path');
const DATA = require('../docs/rules.js');

const SOURCE_LABEL = {
  terms: 'Terms (binding)',
  code: 'Code of Practice',
  practice: 'Tool heuristic'
};

function cell(s) {
  return String(s).replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' ').trim();
}

function build(data) {
  const out = [];
  out.push('# Rules reference');
  out.push('');
  out.push('> This file is generated from `docs/rules.js` by `npm run docs`. Do not edit it by hand.');
  out.push('');
  out.push(data.meta.disclaimer);
  out.push('');
  out.push('Rules version **' + data.meta.version + '**, based on:');
  out.push('');
  data.meta.bases.forEach(function (b) { out.push('- ' + b.name + ', published ' + b.published); });
  out.push('');
  out.push('The text of each rule is a paraphrase written for this project. Read the originals on the [Training Partners Gateway](' + data.meta.verifyAt + ').');
  out.push('');
  out.push('## What the levels mean');
  out.push('');
  out.push('| Level | Meaning |');
  out.push('|---|---|');
  out.push('| block | Wording that breaches a stated prohibition. Fix it. |');
  out.push('| review | Risky or conditional wording. A person decides. |');
  out.push('| note | Informational, or a review item the user confirmed. |');
  out.push('');
  out.push('| Source | Meaning |');
  out.push('|---|---|');
  out.push('| Terms (binding) | Comes from the SWDA Terms for Training Providers, including Appendix A. |');
  out.push('| Code of Practice | Comes from SWDA\'s stated expectations in the Marketing Code of Practice. |');
  out.push('| Tool heuristic | This project\'s conservative judgement, not an express SWDA rule. |');
  out.push('');

  ['block', 'review', 'note'].forEach(function (level) {
    const group = data.rules.filter(function (r) { return r.severity === level; });
    if (group.length === 0) return;
    out.push('## ' + level.charAt(0).toUpperCase() + level.slice(1) + ' rules (' + group.length + ')');
    out.push('');
    out.push('| Rule | What it catches | Source | Reference | Example phrases |');
    out.push('|---|---|---|---|---|');
    group.forEach(function (r) {
      const extras = [];
      if (r.unlessConfirmed) extras.push('Downgraded to a note when the "' + r.unlessConfirmed + '" status is ticked as verified.');
      if (r.strictBlock) extras.push('Becomes blocking in strict mode.');
      if (r.sourceLinkDowngrade) extras.push('Downgraded to a note when the text contains a link.');
      const what = '**' + r.title + '.** ' + r.message + (extras.length ? ' ' + extras.join(' ') : '');
      const examples = r.examples.hit.slice(0, 3).map(function (e) { return '`' + e.replace(/`/g, '') + '`'; }).join('<br>');
      out.push('| `' + r.id + '` | ' + cell(what) + ' | ' + SOURCE_LABEL[r.source] + ' | ' + cell(r.ref) + ' | ' + cell(examples) + ' |');
    });
    out.push('');
  });

  out.push('## Checks the tool cannot do');
  out.push('');
  out.push('These appear as a tick-list in the app and in the copied report.');
  out.push('');
  data.manualChecks.forEach(function (m) { out.push('- ' + m.text + ' *(' + m.ref + ')*'); });
  out.push('');
  return out.join('\n');
}

module.exports = { build: build };

if (require.main === module) {
  const text = build(DATA);
  if (process.argv.indexOf('--write') !== -1) {
    fs.writeFileSync(path.join(__dirname, '..', 'RULES.md'), text);
    console.log('RULES.md written');
  } else {
    process.stdout.write(text);
  }
}
