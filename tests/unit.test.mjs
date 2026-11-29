// Fast checks with no browser: node --test tests/unit.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkName, isRude } from '../src/lib/clean.js';
import { computeTotals } from '../src/components/billdost/engine.js';

test('real names pass the filter', () => {
  for (const n of ['Kshitij', 'Claude', 'Nazir', 'Fukuda', 'Hancock', 'Bob', 'Tika Ram', 'Priya', "D'Souza"]) assert.equal(checkName(n).ok, true, n);
});
test('rude names are caught, leetspeak too', () => {
  for (const n of ['fuck', 'f.u.c.k', 'BSDK', 'Bhenchod', 'chutiya']) assert.equal(isRude(n), true, n);
  assert.equal(checkName('Ch00tiya').ok, false);
});
test('links and digits are refused', () => {
  assert.equal(checkName('www.spam.com').ok, false);
  assert.equal(checkName('Agent 47').ok, false);
});
test('GST splits to the paisa, odd paisa to CGST, round-off to the rupee', () => {
  const t = computeTotals({ items: [{ name: 'Plywood', quantity: 2, unit_price: 2450, tax_rate: 18 }, { name: 'Hinge', quantity: 3, unit_price: 340, tax_rate: 18 }, { name: 'Screws', quantity: 1, unit_price: 120.33, tax_rate: 18 }] });
  assert.equal(t.taxable_amt, 6040.33);
  assert.equal(t.cgst_amt, 543.63);
  assert.equal(t.sgst_amt, 543.63);
  assert.equal(t.round_off_amt, 0.41);
  assert.equal(t.total, 7128);
});
