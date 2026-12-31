import assert from 'node:assert/strict';
import test from 'node:test';
import { verifyQuotes } from '../server/validators/evidenceValidator.js';

const history = ['Build a café site.', 'Let guests book by phone.', 'No payment gateway.'];
const analysis = {
  confirmed: [{ id: 'C1', evidence: 'book by phone' }],
  unclear: [],
  exclusions: [{ id: 'E1', evidence: 'No payment gateway.' }],
  expectationGaps: [],
  contradictions: [],
};

test('quotes from the original and later replies are valid', () => {
  verifyQuotes(history, {
    ...analysis,
    confirmed: [...analysis.confirmed, { id: 'C2', evidence: 'a café site' }],
  });
});

test('a single quote cannot join separate messages', () => {
  for (const joiner of ['', ' ', '\n']) {
    assert.throws(() => verifyQuotes(history, {
      ...analysis, confirmed: [{ id: 'C1', evidence: 'site.' + joiner + 'Let' }],
    }), /Unverified evidence/);
  }
});

test('a reply cannot supply evidence before it is submitted', () => {
  assert.throws(() => verifyQuotes(history[0], analysis), /Unverified evidence for C1/);
});
