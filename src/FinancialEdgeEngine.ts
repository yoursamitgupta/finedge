import type {
  CardRewardRule,
  FinancialLedgerEntry,
  TransactionCategory,
  TransactionParsingInput,
} from './fin_types.ts';

const DEFAULT_CARD_RULES: CardRewardRule[] = [
  {
    cardId: 'card_chase_sapphire',
    rewardsByCategory: { DINING: 0.03, TRAVEL: 0.03 },
    defaultYield: 0.01,
  },
  {
    cardId: 'card_amex_gold',
    rewardsByCategory: { DINING: 0.04, GROCERIES: 0.04, TRAVEL: 0.03 },
    defaultYield: 0.01,
  },
  {
    cardId: 'card_hdfc_infinia',
    rewardsByCategory: { DINING: 0.033, TRAVEL: 0.05, GROCERIES: 0.033 },
    defaultYield: 0.033,
  },
  {
    cardId: 'card_amazon_icici',
    rewardsByCategory: { SUBSCRIPTION: 0.02, UTILITIES: 0.02 },
    defaultYield: 0.01,
  },
];

interface IntentRule {
  keywords: string[];
  merchant: string;
  category: TransactionCategory;
  subCategory: string;
  confidence: number;
}

const INTENT_RULES: IntentRule[] = [
  {
    keywords: ['starbucks', 'swiggy', 'zomato', 'uber eats', 'chipotle', 'cafe'],
    merchant: 'Dining / Food Delivery',
    category: 'DINING',
    subCategory: 'Restaurants',
    confidence: 0.98,
  },
  {
    keywords: ['uber', 'ola', 'lyft', 'flight', 'delta', 'indigo', 'airlines', 'marriott'],
    merchant: 'Travel & Transit',
    category: 'TRAVEL',
    subCategory: 'Rideshare & Airfare',
    confidence: 0.94,
  },
  {
    keywords: ['whole foods', 'zepto', 'blinkit', 'walmart', 'bigbasket', 'trader joe'],
    merchant: 'Grocery Store',
    category: 'GROCERIES',
    subCategory: 'Supermarket',
    confidence: 0.96,
  },
  {
    keywords: ['bescom', 'electric', 'water bill', 'airtel', 'jio', 'verizon', 'comcast'],
    merchant: 'Utility Provider',
    category: 'UTILITIES',
    subCategory: 'Telecom & Power',
    confidence: 0.95,
  },
  {
    keywords: ['netflix', 'spotify', 'github', 'aws', 'openai', 'icloud'],
    merchant: 'Digital Subscription',
    category: 'SUBSCRIPTION',
    subCategory: 'SaaS & Media',
    confidence: 0.97,
  },
];

/**
 * Sub-20ms Offline Financial SMS, Receipt & Card-Reward Router.
 * Strips PII locally via sub-millisecond regex masking, classifies transaction intent,
 * and computes optimal card reward routing without any cloud network calls.
 */
export class FinancialEdgeEngine {
  private readonly piiPatterns: ReadonlyArray<RegExp> = [
    /A\/C\s*[\*X\d]+(\d{4})/gi,
    /Card\s*ending\s*(?:in\s*)?[\*X\d]+(\d{4})/gi,
    /Bal(?:ance)?:\s*(?:Rs\.?|INR|\$|USD|£|GBP|€|EUR)\s*[\d,]+\.?\d*/gi,
    /[a-zA-Z0-9._-]+@(?:okicici|okhdfcbank|oksbi|ybl|paytm|ibl)\b/gi,
  ];

  private readonly cardRules: Map<string, CardRewardRule>;

  public constructor(customRules: CardRewardRule[] = DEFAULT_CARD_RULES) {
    this.cardRules = new Map(customRules.map((r) => [r.cardId, r]));
  }

  public processTransaction(input: TransactionParsingInput): FinancialLedgerEntry {
    const startTime = performance.now();

    // Step 1: Sub-1ms PII Sanitization
    const sanitizedText = this.stripPII(input.rawText);

    // Step 2: Deterministic Amount & Currency Extraction
    const { amount, currency } = this.extractAmountAndCurrency(sanitizedText);

    // Step 3: Fast Local Sequence Intent Classification
    const categoryResult = this.classifyIntentLocal(sanitizedText);

    // Step 4: Card Reward Optimization Logic
    const rewardOptimization = this.calculateOptimalCard(
      categoryResult.category,
      input.userAvailableCardIds,
    );

    const latencyMs = parseFloat((performance.now() - startTime).toFixed(2));

    return {
      merchantCanonical: categoryResult.merchant,
      category: categoryResult.category,
      subCategory: categoryResult.subCategory,
      amount,
      currency,
      isTaxDeductible: categoryResult.category === 'UTILITIES' || categoryResult.category === 'TRAVEL',
      optimalCardId: rewardOptimization.bestCardId,
      expectedRewardYield: rewardOptimization.yield,
      confidenceScore: categoryResult.confidence,
      sanitizedText,
      latencyMs,
    };
  }

  public stripPII(text: string): string {
    let clean = text;
    for (const pattern of this.piiPatterns) {
      clean = clean.replace(pattern, '[REDACTED_FINANCIAL_IDENTIFIER]');
    }
    return clean;
  }

  private extractAmountAndCurrency(text: string): { amount: number; currency: string } {
    const amountMatch = text.match(/(?:Rs\.?|INR|\$|USD|£|GBP|€|EUR)\s*([\d,]+\.?\d*)/i);
    const amount = amountMatch ? parseFloat(amountMatch[1].replace(/,/g, '')) : 0.0;

    let currency = 'INR';
    if (/(\$|USD)/i.test(text)) currency = 'USD';
    else if (/(£|GBP)/i.test(text)) currency = 'GBP';
    else if (/(€|EUR)/i.test(text)) currency = 'EUR';

    return { amount: Number.isFinite(amount) ? amount : 0.0, currency };
  }

  private classifyIntentLocal(sanitizedText: string): {
    merchant: string;
    category: TransactionCategory;
    subCategory: string;
    confidence: number;
  } {
    const textLower = sanitizedText.toLowerCase();
    for (const rule of INTENT_RULES) {
      if (rule.keywords.some((kw) => textLower.includes(kw))) {
        return {
          merchant: rule.merchant,
          category: rule.category,
          subCategory: rule.subCategory,
          confidence: rule.confidence,
        };
      }
    }
    return {
      merchant: 'Generic Merchant',
      category: 'UNKNOWN',
      subCategory: 'General',
      confidence: 0.6,
    };
  }

  private calculateOptimalCard(
    category: TransactionCategory,
    availableCards: string[],
  ): { bestCardId: string; yield: number } {
    if (availableCards.length === 0) {
      return { bestCardId: 'card_default_cashback', yield: 0.01 };
    }

    let bestCardId = availableCards[0];
    let bestYield = 0.01;

    for (const cardId of availableCards) {
      const rule = this.cardRules.get(cardId);
      const cardYield = rule ? (rule.rewardsByCategory[category] ?? rule.defaultYield) : 0.01;
      if (cardYield > bestYield) {
        bestYield = cardYield;
        bestCardId = cardId;
      }
    }

    return { bestCardId, yield: bestYield };
  }
}
