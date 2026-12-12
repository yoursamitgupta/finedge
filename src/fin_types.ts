export type TransactionCategory =
  | 'DINING'
  | 'TRAVEL'
  | 'GROCERIES'
  | 'UTILITIES'
  | 'SUBSCRIPTION'
  | 'UNKNOWN';

export interface TransactionParsingInput {
  rawText: string;
  timestamp: number;
  userAvailableCardIds: string[];
}

export interface FinancialLedgerEntry {
  merchantCanonical: string;
  category: TransactionCategory;
  subCategory: string;
  amount: number;
  currency: string;
  isTaxDeductible: boolean;
  optimalCardId: string;
  /** Estimated reward yield ratio (e.g. 0.04 = 4%). */
  expectedRewardYield: number;
  confidenceScore: number;
  sanitizedText: string;
  latencyMs: number;
}

export interface CardRewardRule {
  cardId: string;
  rewardsByCategory: Partial<Record<TransactionCategory, number>>;
  defaultYield: number;
}
