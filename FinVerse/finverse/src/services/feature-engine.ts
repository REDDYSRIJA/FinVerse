/**
 * Feature Engineering Service
 * Computes behavioral, temporal, velocity, and risk features from transaction history
 * to generate the exact feature vector required by XGBoost models.
 */

import { Injectable } from '@nitrostack/core';
import { ETLTransformerService, UnifiedTransaction } from './etl-transformer.js';

export interface FeatureVector {
  user_id: string;
  // Temporal features
  avg_daily_spending: number;
  avg_daily_income: number;
  weekly_spending: number;
  monthly_spending: number;
  income_stability: number; // coefficient of variation
  expense_stability: number;
  savings_behaviour: number; // income - expense ratio

  // Behavioral features
  merchant_diversity: number; // unique merchants
  transaction_frequency: number; // txns per day
  avg_balance: number;
  weekend_spending_ratio: number;
  night_time_transaction_ratio: number;
  high_value_transaction_count: number;
  failed_transaction_ratio: number;

  // Risk features
  merchant_risk_score: number;
  fraud_history: number; // % fraudulent txns
  customer_risk_index: number;

  // UPI features
  upi_usage_pattern: number; // % of total txns
  preferred_app_concentration: number;

  // Velocity features
  velocity_7d: number; // txns in last 7 days
  velocity_30d: number; // txns in last 30 days
  velocity_ratio: number; // 7d / 30d

  // Recency features
  days_since_last_transaction: number;
  days_since_account_creation: number;

  // Fraud signals
  new_device_flag_ratio: number;
  ip_location_mismatch_ratio: number;
  failed_attempts_ratio: number;
  transaction_velocity_score: number;
  amount_deviation_avg: number;

  // Account features
  kyc_verified: number; // binary
  linked_bank_count: number;
  account_age_days: number;
  user_loyalty_score: number;
  is_high_risk_user: number; // binary

  // Target (if available)
  is_fraud?: number;
}

@Injectable({ deps: [ETLTransformerService] })
export class FeatureEngineService {
  private featureVectors: Map<string, FeatureVector> = new Map();
  private userTransactions: Map<string, UnifiedTransaction[]> = new Map();

  constructor(private etlTransformer: ETLTransformerService) {}

  /**
   * Initialize: Group transactions by user and compute features
   */
  async initialize(): Promise<void> {
    const unifiedDataset = this.etlTransformer.getUnifiedDataset();

    // Group transactions by user
    for (const txn of unifiedDataset) {
      if (!this.userTransactions.has(txn.user_id)) {
        this.userTransactions.set(txn.user_id, []);
      }
      this.userTransactions.get(txn.user_id)!.push(txn);
    }

    // Compute features for each user
    for (const [userId, transactions] of this.userTransactions) {
      const features = this.computeFeatures(userId, transactions);
      this.featureVectors.set(userId, features);
    }
  }

  /**
   * Compute all features for a user
   */
  private computeFeatures(userId: string, transactions: UnifiedTransaction[]): FeatureVector {
    const now = new Date();

    // Separate income and expense transactions
    const incomeTransactions = transactions.filter((t) => t.receiver_type === 'User');
    const expenseTransactions = transactions.filter((t) => t.receiver_type === 'Merchant');
    const successfulTransactions = transactions.filter((t) => t.status === 'Success');
    const fraudTransactions = transactions.filter((t) => t.is_fraud === 1);

    // Temporal aggregations
    const dailySpending = this.computeDailyAverage(expenseTransactions, 'amount');
    const dailyIncome = this.computeDailyAverage(incomeTransactions, 'amount');
    const weeklySpending = this.computeWeeklyTotal(expenseTransactions);
    const monthlySpending = this.computeMonthlyTotal(expenseTransactions);

    // Stability metrics (coefficient of variation)
    const incomeStability = this.computeStability(incomeTransactions, 'amount');
    const expenseStability = this.computeStability(expenseTransactions, 'amount');
    const savingsBehaviour = dailyIncome > 0 ? (dailyIncome - dailySpending) / dailyIncome : 0;

    // Behavioral features
    const merchantDiversity = new Set(
      expenseTransactions.map((t) => t.receiver_id)
    ).size;
    const transactionFrequency = transactions.length / Math.max(this.getDaysSinceFirstTransaction(transactions), 1);
    const avgBalance = this.computeAverage(transactions, 'balance_after_transaction');
    const weekendSpendingRatio = this.computeWeekendRatio(expenseTransactions);
    const nightTimeRatio = this.computeNightTimeRatio(transactions);
    const highValueCount = transactions.filter((t) => t.amount > (t.user_avg_txn_value || 0) * 2).length;
    const failedRatio = transactions.filter((t) => t.status === 'Failed').length / Math.max(transactions.length, 1);

    // Risk features
    const merchantRiskScore = this.computeMerchantRiskScore(expenseTransactions);
    const fraudHistory = fraudTransactions.length / Math.max(transactions.length, 1);
    const customerRiskIndex = this.computeCustomerRiskIndex(transactions);

    // UPI features
    const upiUsagePattern = transactions.filter((t) => t.payment_app).length / Math.max(transactions.length, 1);
    const preferredApp = this.getMostFrequentValue(transactions, 'payment_app');
    const preferredAppConcentration =
      transactions.filter((t) => t.payment_app === preferredApp).length / Math.max(transactions.length, 1);

    // Velocity features
    const velocity7d = this.countTransactionsInDays(transactions, 7);
    const velocity30d = this.countTransactionsInDays(transactions, 30);
    const velocityRatio = velocity30d > 0 ? velocity7d / velocity30d : 0;

    // Recency features
    const lastTxn = transactions.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0];
    const daysSinceLastTxn = lastTxn ? Math.floor((now.getTime() - new Date(lastTxn.timestamp).getTime()) / (1000 * 60 * 60 * 24)) : 0;

    // Fraud signals
    const newDeviceRatio = transactions.filter((t) => t.new_device_flag === 1).length / Math.max(transactions.length, 1);
    const ipMismatchRatio = transactions.filter((t) => t.ip_location_mismatch === 1).length / Math.max(transactions.length, 1);
    const failedAttemptsRatio = transactions.filter((t) => (t.failed_attempts_last_24h || 0) > 0).length / Math.max(transactions.length, 1);
    const velocityScore = this.computeAverage(transactions, 'transaction_velocity');
    const amountDeviationAvg = this.computeAverage(transactions, 'amount_deviation_score');

    // Account features
    const firstTxn = transactions[0];
    const kycVerified = firstTxn?.user_kyc_status === 'Verified' ? 1 : 0;
    const linkedBankCount = firstTxn?.user_linked_bank_count || 1;
    const accountAgeDays = firstTxn?.user_account_age_days || 0;
    const userLoyaltyScore = firstTxn?.user_loyalty_score || 0;
    const isHighRiskUser = firstTxn?.user_is_high_risk || 0;

    return {
      user_id: userId,
      avg_daily_spending: dailySpending,
      avg_daily_income: dailyIncome,
      weekly_spending: weeklySpending,
      monthly_spending: monthlySpending,
      income_stability: incomeStability,
      expense_stability: expenseStability,
      savings_behaviour: savingsBehaviour,
      merchant_diversity: merchantDiversity,
      transaction_frequency: transactionFrequency,
      avg_balance: avgBalance,
      weekend_spending_ratio: weekendSpendingRatio,
      night_time_transaction_ratio: nightTimeRatio,
      high_value_transaction_count: highValueCount,
      failed_transaction_ratio: failedRatio,
      merchant_risk_score: merchantRiskScore,
      fraud_history: fraudHistory,
      customer_risk_index: customerRiskIndex,
      upi_usage_pattern: upiUsagePattern,
      preferred_app_concentration: preferredAppConcentration,
      velocity_7d: velocity7d,
      velocity_30d: velocity30d,
      velocity_ratio: velocityRatio,
      days_since_last_transaction: daysSinceLastTxn,
      days_since_account_creation: accountAgeDays,
      new_device_flag_ratio: newDeviceRatio,
      ip_location_mismatch_ratio: ipMismatchRatio,
      failed_attempts_ratio: failedAttemptsRatio,
      transaction_velocity_score: velocityScore,
      amount_deviation_avg: amountDeviationAvg,
      kyc_verified: kycVerified,
      linked_bank_count: linkedBankCount,
      account_age_days: accountAgeDays,
      user_loyalty_score: userLoyaltyScore,
      is_high_risk_user: isHighRiskUser,
      is_fraud: fraudTransactions.length > 0 ? 1 : 0,
    };
  }

  /**
   * Compute daily average for a metric
   */
  private computeDailyAverage(transactions: UnifiedTransaction[], field: keyof UnifiedTransaction): number {
    if (transactions.length === 0) return 0;

    const daysSinceFirst = this.getDaysSinceFirstTransaction(transactions);
    const total = transactions.reduce((sum, t) => sum + (Number(t[field]) || 0), 0);

    return daysSinceFirst > 0 ? total / daysSinceFirst : total;
  }

  /**
   * Compute weekly total
   */
  private computeWeeklyTotal(transactions: UnifiedTransaction[]): number {
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    return transactions
      .filter((t) => new Date(t.timestamp) >= sevenDaysAgo)
      .reduce((sum, t) => sum + (t.amount || 0), 0);
  }

  /**
   * Compute monthly total
   */
  private computeMonthlyTotal(transactions: UnifiedTransaction[]): number {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    return transactions
      .filter((t) => new Date(t.timestamp) >= thirtyDaysAgo)
      .reduce((sum, t) => sum + (t.amount || 0), 0);
  }

  /**
   * Compute coefficient of variation (stability metric)
   */
  private computeStability(transactions: UnifiedTransaction[], field: keyof UnifiedTransaction): number {
    if (transactions.length < 2) return 0;

    const values = transactions.map((t) => Number(t[field]) || 0);
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
    const stdDev = Math.sqrt(variance);

    return mean > 0 ? stdDev / mean : 0;
  }

  /**
   * Compute average for a numeric field
   */
  private computeAverage(transactions: UnifiedTransaction[], field: keyof UnifiedTransaction): number {
    if (transactions.length === 0) return 0;

    const sum = transactions.reduce((acc, t) => acc + (Number(t[field]) || 0), 0);
    return sum / transactions.length;
  }

  /**
   * Compute weekend spending ratio
   */
  private computeWeekendRatio(transactions: UnifiedTransaction[]): number {
    if (transactions.length === 0) return 0;

    const weekendSpending = transactions
      .filter((t) => t.is_weekend === 1)
      .reduce((sum, t) => sum + (t.amount || 0), 0);

    const totalSpending = transactions.reduce((sum, t) => sum + (t.amount || 0), 0);

    return totalSpending > 0 ? weekendSpending / totalSpending : 0;
  }

  /**
   * Compute night-time transaction ratio
   */
  private computeNightTimeRatio(transactions: UnifiedTransaction[]): number {
    if (transactions.length === 0) return 0;

    const nightTransactions = transactions.filter((t) => t.is_night_transaction === 1).length;
    return nightTransactions / transactions.length;
  }

  /**
   * Compute merchant risk score
   */
  private computeMerchantRiskScore(transactions: UnifiedTransaction[]): number {
    if (transactions.length === 0) return 0;

    const riskScores = transactions
      .map((t) => {
        // Risk based on merchant rating (lower rating = higher risk)
        const ratingRisk = t.merchant_rating ? (5 - t.merchant_rating) / 5 : 0.5;
        // Risk based on unregistered merchant
        const registrationRisk = t.merchant_is_registered === 0 ? 0.5 : 0;
        return ratingRisk + registrationRisk;
      });

    return riskScores.reduce((a, b) => a + b, 0) / riskScores.length;
  }

  /**
   * Compute customer risk index
   */
  private computeCustomerRiskIndex(transactions: UnifiedTransaction[]): number {
    if (transactions.length === 0) return 0;

    const fraudRatio = transactions.filter((t) => t.is_fraud === 1).length / transactions.length;
    const newDeviceRatio = transactions.filter((t) => t.new_device_flag === 1).length / transactions.length;
    const ipMismatchRatio = transactions.filter((t) => t.ip_location_mismatch === 1).length / transactions.length;

    return (fraudRatio * 0.5 + newDeviceRatio * 0.25 + ipMismatchRatio * 0.25);
  }

  /**
   * Get most frequent value in a field
   */
  private getMostFrequentValue(transactions: UnifiedTransaction[], field: keyof UnifiedTransaction): string {
    const counts: Record<string, number> = {};

    for (const t of transactions) {
      const value = String(t[field] || 'Unknown');
      counts[value] = (counts[value] || 0) + 1;
    }

    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Unknown';
  }

  /**
   * Count transactions in last N days
   */
  private countTransactionsInDays(transactions: UnifiedTransaction[], days: number): number {
    const now = new Date();
    const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

    return transactions.filter((t) => new Date(t.timestamp) >= cutoff).length;
  }

  /**
   * Get days since first transaction
   */
  private getDaysSinceFirstTransaction(transactions: UnifiedTransaction[]): number {
    if (transactions.length === 0) return 0;

    const sorted = transactions.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    const firstDate = new Date(sorted[0].timestamp);
    const now = new Date();

    return Math.floor((now.getTime() - firstDate.getTime()) / (1000 * 60 * 60 * 24));
  }

  /**
   * Get feature vector for a user
   */
  getFeatureVector(userId: string): FeatureVector | undefined {
    return this.featureVectors.get(userId);
  }

  /**
   * Get all feature vectors
   */
  getAllFeatureVectors(): FeatureVector[] {
    return Array.from(this.featureVectors.values());
  }

  /**
   * Get feature vector as array (for ML model input)
   */
  getFeatureArray(userId: string): number[] | undefined {
    const vector = this.featureVectors.get(userId);
    if (!vector) return undefined;

    return [
      vector.avg_daily_spending,
      vector.avg_daily_income,
      vector.weekly_spending,
      vector.monthly_spending,
      vector.income_stability,
      vector.expense_stability,
      vector.savings_behaviour,
      vector.merchant_diversity,
      vector.transaction_frequency,
      vector.avg_balance,
      vector.weekend_spending_ratio,
      vector.night_time_transaction_ratio,
      vector.high_value_transaction_count,
      vector.failed_transaction_ratio,
      vector.merchant_risk_score,
      vector.fraud_history,
      vector.customer_risk_index,
      vector.upi_usage_pattern,
      vector.preferred_app_concentration,
      vector.velocity_7d,
      vector.velocity_30d,
      vector.velocity_ratio,
      vector.days_since_last_transaction,
      vector.days_since_account_creation,
      vector.new_device_flag_ratio,
      vector.ip_location_mismatch_ratio,
      vector.failed_attempts_ratio,
      vector.transaction_velocity_score,
      vector.amount_deviation_avg,
      vector.kyc_verified,
      vector.linked_bank_count,
      vector.account_age_days,
      vector.user_loyalty_score,
      vector.is_high_risk_user,
    ];
  }
}
