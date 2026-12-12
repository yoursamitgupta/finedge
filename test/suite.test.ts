import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { FinancialEdgeEngine } from '../src/index.ts';

describe('fin-sys1-edge', () => {
  const engine = new FinancialEdgeEngine();

  it('redacts PII from Indian UPI SMS and classifies DINING under 20ms', () => {
    const res = engine.processTransaction({
      rawText: 'Debited Rs. 640.50 from A/C XX9876 at Swiggy via amit@okicici. Bal: Rs. 42,100.25',
      timestamp: 1700000000000,
      userAvailableCardIds: ['card_chase_sapphire', 'card_amex_gold'],
    });

    assert.equal(res.category, 'DINING');
    assert.equal(res.currency, 'INR');
    assert.equal(res.amount, 640.5);
    assert.equal(res.optimalCardId, 'card_amex_gold');
    assert.equal(res.expectedRewardYield, 0.04);
    assert.ok(!res.sanitizedText.includes('9876'));
    assert.ok(!res.sanitizedText.includes('42,100.25'));
    assert.ok(!res.sanitizedText.includes('amit@okicici'));
    assert.ok(res.latencyMs < 20);
  });

  it('parses USD travel transaction and marks tax deductible', () => {
    const res = engine.processTransaction({
      rawText: 'Card ending XX4411 charged $320.00 at Delta Airlines. Bal: $4,100.00',
      timestamp: 1700000000000,
      userAvailableCardIds: ['card_chase_sapphire', 'card_hdfc_infinia'],
    });

    assert.equal(res.category, 'TRAVEL');
    assert.equal(res.currency, 'USD');
    assert.equal(res.amount, 320);
    assert.equal(res.isTaxDeductible, true);
    assert.equal(res.optimalCardId, 'card_hdfc_infinia');
    assert.equal(res.expectedRewardYield, 0.05);
  });

  it('falls back safely on unknown merchants', () => {
    const res = engine.processTransaction({
      rawText: 'Paid $12.00 at Corner Bookshop',
      timestamp: 1700000000000,
      userAvailableCardIds: [],
    });

    assert.equal(res.category, 'UNKNOWN');
    assert.equal(res.optimalCardId, 'card_default_cashback');
  });
});
