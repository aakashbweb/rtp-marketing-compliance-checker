'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { check, segments, toMarkdown } = require('../docs/checker.js');
const DATA = require('../docs/rules.js');
const { build } = require('../scripts/rules-doc.js');

const ids = (r) => r.findings.map((f) => f.ruleId);
const find = (r, id) => r.findings.find((f) => f.ruleId === id);

test('empty and non-string input is safe', () => {
  assert.equal(check('').verdict, 'review'); // short channel with no link is flagged as missing detail
  assert.equal(check('').findings.length, 0);
  assert.doesNotThrow(() => check(null));
  assert.doesNotThrow(() => check(undefined, undefined));
});

test('a clean message-channel draft has no flags', () => {
  const r = check('Hello, this is Example Training Pte Ltd. Our course page lists the entry requirements.', {
    channel: 'message', provider: { name: 'Example Training Pte Ltd' }
  });
  assert.equal(r.verdict, 'no-flags');
});

test('blocking wording gives a blocked verdict', () => {
  const r = check('This course is free! https://www.myskillsfuture.gov.sg/x', { channel: 'short' });
  assert.equal(r.verdict, 'blocked');
  assert.equal(r.counts.block >= 1, true);
});

test('funded wording is review until the status is confirmed, then a note', () => {
  const text = 'A funded course. https://www.myskillsfuture.gov.sg/x';
  assert.equal(find(check(text), 'funded-claim').severity, 'review');
  const confirmed = check(text, { confirmed: { funded: true } });
  assert.equal(find(confirmed, 'funded-claim').severity, 'note');
  assert.match(find(confirmed, 'funded-claim').message, /verified/);
});

test('each confirmation only affects its own rule', () => {
  const text = 'An accredited, funded, SFC-eligible course.';
  const r = check(text, { confirmed: { accredited: true } });
  assert.equal(find(r, 'accredited-claim').severity, 'note');
  assert.equal(find(r, 'funded-claim').severity, 'review');
  assert.equal(find(r, 'sfc-eligible').severity, 'review');
});

test('strict mode promotes urgency wording to blocking', () => {
  const text = 'Limited seats left';
  assert.equal(find(check(text), 'urgency-pressure').severity, 'review');
  assert.equal(find(check(text, { strict: true }), 'urgency-pressure').severity, 'block');
});

test('a link downgrades unsourced statistics to a note', () => {
  assert.equal(find(check('Over 5,000 learners trained.'), 'claim-needs-source').severity, 'review');
  const withLink = check('Over 5,000 learners trained. Source: https://example.gov.sg/report');
  assert.equal(find(withLink, 'claim-needs-source').severity, 'note');
});

test('percentage discounts are not treated as statistics', () => {
  assert.ok(!ids(check('Get 20% off')).includes('claim-needs-source'));
});

test('negated guarantees are not flagged', () => {
  assert.ok(!ids(check('We cannot guarantee any result.')).includes('guarantee'));
  assert.ok(ids(check('We guarantee a pass.')).includes('guarantee'));
});

test('findings carry exact positions', () => {
  const text = 'Join today. Take it for FREE now.';
  const f = find(check(text), 'no-free');
  assert.equal(text.slice(f.start, f.end), 'FREE');
});

test('segments cover the whole text exactly once and keep the strongest severity', () => {
  const text = 'It is a fully funded course for you.';
  const r = check(text);
  const segs = segments(text, r.findings);
  assert.equal(segs.map((s) => s.text).join(''), text);
  const funded = segs.find((s) => s.text.includes('funded'));
  assert.equal(funded.severity, 'block'); // "fully funded" is block (no-free) and review (funded-claim)
  assert.ok(funded.ruleIds.includes('no-free') && funded.ruleIds.includes('funded-claim'));
  assert.equal(segs[0].severity, null);
});

test('segments of text with no findings is one plain piece', () => {
  const segs = segments('plain text', []);
  assert.equal(segs.length, 1);
  assert.equal(segs[0].severity, null);
});

test('short channel asks for a link, and notes a non-MySkillsFuture link', () => {
  const none = check('Learn first aid.', { channel: 'short' });
  assert.equal(none.completeness.find((c) => c.id === 'link').status, 'missing');
  const placeholder = check('Details: [Insert course page link]', { channel: 'short' });
  assert.equal(placeholder.completeness.find((c) => c.id === 'link').status, 'ok');
  const own = check('Details: https://example.sg/course', { channel: 'short' });
  assert.equal(own.completeness.find((c) => c.id === 'link').status, 'note');
  const msf = check('Details: https://www.myskillsfuture.gov.sg/course', { channel: 'short' });
  assert.equal(msf.completeness.find((c) => c.id === 'link').status, 'ok');
});

test('long channel checks the para 5 details', () => {
  const bare = check('A course for you. https://example.sg', { channel: 'long' });
  ['registered-name', 'uen', 'fees', 'duration', 'mode', 'course-ref'].forEach((id) => {
    assert.equal(bare.completeness.find((c) => c.id === id).status, 'missing', id);
  });
  const full = check(
    'Example Training Pte Ltd (UEN 201912345A). Course ref TGS-2024001234. 16 hours, classroom. Fee S$300 before subsidies. https://www.myskillsfuture.gov.sg/x',
    { channel: 'long', provider: { name: 'Example Training Pte Ltd', uen: '201912345A' } }
  );
  full.completeness.forEach((c) => assert.equal(c.status, 'ok', c.id));
});

test('UEN formats are recognised without settings', () => {
  ['53012345A', '201912345A', 'T08LL0001A'].forEach((uen) => {
    const r = check('UEN ' + uen, { channel: 'long' });
    assert.equal(r.completeness.find((c) => c.id === 'uen').status, 'ok', uen);
  });
});

test('message channel checks the provider is identified', () => {
  const missing = check('Hi, want to sign up?', { channel: 'message', provider: { name: 'Example Training' } });
  assert.equal(missing.completeness.find((c) => c.id === 'identity').status, 'missing');
  const unset = check('Hi', { channel: 'message' });
  assert.equal(unset.completeness.find((c) => c.id === 'identity').status, 'note');
});

test('a testimonial without a year is reported', () => {
  const r = check('"I learned how to handle difficult visitors with confidence." - A. Tan', { channel: 'message' });
  assert.ok(r.completeness.some((c) => c.id === 'testimonial-year'));
  const dated = check('"I learned how to handle difficult visitors with confidence." - A. Tan, graduate, 2026', { channel: 'message' });
  assert.ok(!dated.completeness.some((c) => c.id === 'testimonial-year'));
});

test('custom flags and required text work and are case-insensitive', () => {
  const r = check('Our Special Phrase appears here.', {
    channel: 'message', customFlags: ['special phrase', ''], requiredText: ['#SG', '']
  });
  assert.ok(ids(r).includes('custom'));
  const req = r.completeness.filter((c) => c.id.startsWith('required-'));
  assert.equal(req.length, 1);
  assert.equal(req[0].status, 'missing');
});

test('custom flag text is treated literally, not as a regular expression', () => {
  const r = check('Price is (c++) today. Cost c.', { channel: 'message', customFlags: ['(c++)'] });
  assert.equal(r.findings.filter((f) => f.ruleId === 'custom').length, 1);
  assert.doesNotThrow(() => check('x', { customFlags: ['[', '*', '\\'] }));
});

test('markdown report contains the essentials and escapes table pipes', () => {
  const text = 'Free | for all. Register now';
  const r = check(text, { channel: 'message' });
  const md = toMarkdown(text, r, { channel: 'message', date: '2026-08-04', confirmed: { funded: true } }, { logos: true });
  assert.match(md, /# Marketing copy check/);
  assert.match(md, /Date: 2026-08-04/);
  assert.match(md, /Blocking issues found/);
  assert.match(md, /Statuses marked verified by the user: funded/);
  assert.match(md, /- \[x\] No SWDA logo/);
  assert.match(md, /- \[ \] Course title/);
  assert.match(md, /not affiliated/);
});

test('a no-flag result is never described as compliant', () => {
  const text = 'Hello from Example Training.';
  const r = check(text, { channel: 'message', provider: { name: 'Example Training' } });
  const md = toMarkdown(text, r, { channel: 'message', provider: { name: 'Example Training' } });
  assert.match(md, /not a compliance sign-off/);
});

test('large input is processed quickly (no catastrophic backtracking)', () => {
  const chunk = 'Learn about patrol duties, access control and incident reporting. ';
  const big = chunk.repeat(3000); // ~200k characters
  const start = Date.now();
  check(big, { channel: 'long' });
  assert.ok(Date.now() - start < 3000, 'took too long');
});

test('pathological input does not hang', () => {
  const nasty = 'SingPass ' + 'x'.repeat(50000) + ' limited ' + 'free '.repeat(5000);
  const start = Date.now();
  check(nasty, { channel: 'short' });
  assert.ok(Date.now() - start < 3000, 'took too long');
});

test('RULES.md is up to date with docs/rules.js', () => {
  const onDisk = fs.readFileSync(path.join(__dirname, '..', 'RULES.md'), 'utf8');
  assert.equal(onDisk, build(DATA), 'run `npm run docs` and commit RULES.md');
});
