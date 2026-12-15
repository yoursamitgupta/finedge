# FinEdge

**Sub-20ms offline financial SMS parser, PII masker, and credit-card reward router.**

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](LICENSE)
[![Node.js >= 22](https://img.shields.io/badge/node-%3E%3D22.0.0-brightgreen.svg)](package.json)

## The Problem

Personal finance tools love asking you to ship raw banking SMS alerts—complete with account numbers, live balances, and UPI VPAs—straight to a cloud LLM just to figure out that "Swiggy" is dining and you should have swiped your Amex Gold.

Sending raw financial PII over the internet to parse a 120-character text message is an unnecessary security liability. **FinEdge** runs 100% locally with zero runtime dependencies: it redacts sensitive identifiers in under a millisecond, extracts multi-currency amounts, classifies spend intent, flags tax-deductible categories, and picks the highest-yielding card in your wallet.

## Measured Benchmark

Run `npm run benchmark` ([scripts/benchmark.ts](scripts/benchmark.ts)) locally to reproduce:

| Metric | Measured Result |
| :--- | :--- |
| Total Transactions Processed | `2,000` |
| End-to-End Latency (p50 / p95) | `< 0.01 ms` (`0.000 ms` at 3dp) |
| External Network Calls | `0` (100% offline) |
| Runtime Dependencies | `0` |

## 60-Second Quickstart

**Requirements:** Node.js `>= 22.0.0`.

### CLI

```bash
# Parse a raw banking SMS using the default card wallet
npx finedge "Debited Rs. 450.00 from A/C XX4321 at Swiggy via UPI user@okicici. Bal: Rs. 18,450.00"

# Specify your own comma-separated card IDs
npx finedge "Alert: Card ending XX9912 charged \$24.50 at Starbucks #1042. Bal: \$3,200.00" "card_chase_sapphire,card_amex_gold"
```

### Programmatic API

```ts
import { FinancialEdgeEngine } from 'finedge';

const engine = new FinancialEdgeEngine();

const entry = engine.processTransaction({
  rawText: 'Spent INR 3,200.00 at Indigo Airlines on Card ending 5541. Bal: INR 95,000.00',
  timestamp: Date.now(),
  userAvailableCardIds: ['card_chase_sapphire', 'card_amex_gold', 'card_hdfc_infinia'],
});

console.log(entry);
// {
//   merchantCanonical: 'Travel & Transit',
//   category: 'TRAVEL',
//   subCategory: 'Rideshare & Airfare',
//   amount: 3200,
//   currency: 'INR',
//   isTaxDeductible: true,
//   optimalCardId: 'card_hdfc_infinia',
//   expectedRewardYield: 0.05,
//   confidenceScore: 0.94,
//   sanitizedText: 'Spent INR 3,200.00 at Indigo Airlines on [REDACTED_FINANCIAL_IDENTIFIER]. [REDACTED_FINANCIAL_IDENTIFIER]',
//   latencyMs: 0.04
// }
```

Run tests and benchmarks from a local clone:

```bash
git clone https://github.com/yoursamitgupta/finedge.git
cd finedge
npm test
npm run benchmark
```

## How It Works

1. **Sub-1ms PII Masking (`stripPII`):** Redacts bank account numbers (`A/C ...`), masked card tails (`Card ending ...`), account balances (`Bal: ...`), and UPI VPAs (`*@okicici`, `*@okhdfcbank`, `*@oksbi`, `*@ybl`, `*@paytm`, `*@ibl`) with `[REDACTED_FINANCIAL_IDENTIFIER]` before any downstream logic runs.
2. **Deterministic Amount & Currency Extraction:** Parses amounts across `INR` (`Rs.` / `INR`), `USD` (`$` / `USD`), `GBP` (`£` / `GBP`), and `EUR` (`€` / `EUR`).
3. **Local Intent Classification:** Maps sanitized text to `DINING`, `TRAVEL`, `GROCERIES`, `UTILITIES`, `SUBSCRIPTION`, or `UNKNOWN`, and flags `isTaxDeductible` for `UTILITIES` and `TRAVEL`.
4. **Card-Reward Router:** Evaluates your available cards against built-in defaults (`card_chase_sapphire`, `card_amex_gold`, `card_hdfc_infinia`, `card_amazon_icici`) or a custom `CardRewardRule[]` passed to `new FinancialEdgeEngine(customRules)`.

## Documentation & Governance

- [Architecture](ARCHITECTURE.md) — system flow and deterministic failure modes
- [Security](SECURITY.md) — zero-egress privacy posture and disclosure policy
- [Contributing](CONTRIBUTING.md) — development and PR guidelines
- [Code of Conduct](CODE_OF_CONDUCT.md)
- [License](LICENSE) — Apache-2.0 (see also [NOTICE](NOTICE))
