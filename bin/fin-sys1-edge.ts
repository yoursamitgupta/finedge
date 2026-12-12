#!/usr/bin/env node
import { FinancialEdgeEngine } from '../src/index.ts';

const args = process.argv.slice(2);
const rawText = args[0];

if (!rawText) {
  console.log(`fin-sys1-edge — Sub-20ms Offline Financial SMS & Card-Reward Router

Usage:
  fin-sys1-edge "<raw SMS or receipt text>" [card1,card2,...]
`);
  process.exit(0);
}

const cards = args[1]
  ? args[1].split(',').map((s) => s.trim())
  : ['card_chase_sapphire', 'card_amex_gold', 'card_hdfc_infinia'];

const engine = new FinancialEdgeEngine();
const result = engine.processTransaction({
  rawText,
  timestamp: Date.now(),
  userAvailableCardIds: cards,
});

console.log(JSON.stringify(result, null, 2));
