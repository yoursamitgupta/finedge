import { FinancialEdgeEngine } from '../src/index.ts';

const SAMPLES = [
  'Debited Rs. 450.00 from A/C XX4321 at Swiggy via UPI user@okicici. Bal: Rs. 18,450.00',
  'Alert: Card ending XX9912 charged $24.50 at Starbucks #1042. Avl Bal: $3,200.00',
  'Spent INR 3,200.00 at Indigo Airlines on Card ending 5541. Bal: INR 95,000.00',
  'Payment of $15.99 to Netflix.com processed on Card ending XX1100',
];

const engine = new FinancialEdgeEngine();
const latencies: number[] = [];
const iterations = 500;

for (let i = 0; i < iterations; i++) {
  for (const rawText of SAMPLES) {
    const res = engine.processTransaction({
      rawText,
      timestamp: Date.now(),
      userAvailableCardIds: ['card_chase_sapphire', 'card_amex_gold', 'card_hdfc_infinia'],
    });
    latencies.push(res.latencyMs);
  }
}

latencies.sort((a, b) => a - b);
console.log('=== fin-sys1-edge Benchmark ===');
console.log(`Total Transactions : ${latencies.length}`);
console.log(`p50 Latency        : ${latencies[Math.floor(latencies.length * 0.5)].toFixed(3)} ms`);
console.log(`p95 Latency        : ${latencies[Math.floor(latencies.length * 0.95)].toFixed(3)} ms`);
