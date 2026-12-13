'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { check } = require('../docs/checker.js');
const DATA = require('../docs/rules.js');

const LEVELS = ['block', 'review', 'note'];
const SOURCES = ['terms', 'code', 'practice'];

test('rule ids are unique and well formed', () => {
  const ids = DATA.rules.map((r) => r.id);
  assert.equal(new Set(ids).size, ids.length, 'duplicate rule id');
  ids.forEach((id) => assert.match(id, /^[a-z]+(?:-[a-z]+)*$/));
});

for (const rule of DATA.rules) {
  test(`rule "${rule.id}" is complete`, () => {
    assert.ok(LEVELS.includes(rule.severity), 'severity');
    assert.ok(SOURCES.includes(rule.source), 'source');
    assert.ok(rule.title && rule.ref && rule.message, 'title, ref and message are required');
    assert.ok(Array.isArray(rule.patterns) && rule.patterns.length > 0, 'patterns');
    rule.patterns.forEach((p) => assert.ok(p instanceof RegExp, 'pattern must be a RegExp'));
    assert.ok(rule.examples && rule.examples.hit.length > 0, 'needs at least one example that fires');
    assert.ok(rule.examples.miss.length > 0, 'needs at least one example that must not fire');
  });

  test(`rule "${rule.id}" fires on its hit examples`, () => {
    for (const text of rule.examples.hit) {
      const ids = check(text, { channel: 'message' }).findings.map((f) => f.ruleId);
      assert.ok(ids.includes(rule.id), `expected "${rule.id}" to fire on: ${text}`);
    }
  });

  test(`rule "${rule.id}" stays quiet on its miss examples`, () => {
    for (const text of rule.examples.miss) {
      const ids = check(text, { channel: 'message' }).findings.map((f) => f.ruleId);
      assert.ok(!ids.includes(rule.id), `"${rule.id}" should not fire on: ${text}`);
    }
  });
}

test('every manual check has text and a reference', () => {
  DATA.manualChecks.forEach((m) => {
    assert.ok(m.id && m.text && m.ref);
  });
});
