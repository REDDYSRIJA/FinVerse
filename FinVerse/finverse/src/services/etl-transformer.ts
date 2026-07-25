/**
 * ETL Transformer Service
 * Handles data cleaning, normalization, and creation of unified analytical dataset
 * through optimized joins across all datasets.
 */

import { Injectable } from '@nitrostack/core';
import { DataLoaderService, LoadedDataset } from './data-loader.js';
import { RelationshipInferenceService, RelationshipEdge } from './relationship-inference.js';

export interface UnifiedTransaction {
  // Transaction core
  transaction_id: string;
  user_id: string;
  receiver_id: string;
  receiver_type: string;
  amount: number;
  timestamp: string;
  date: string;
  hour_of_day: number;
  day_of_week: string;
  is_weekend: number;
  is_night_transaction: number;
  transaction_type: string;
  payment_app: string;
  device_type: string;
  status: string;

  // User snapshot
  user_age_group?: string;
  user_city?: string;
  user_city_tier?: string;
  user_kyc_status?: string;
  user_account_age_days?: number;
  user_linked_bank_count?: number;
  user_avg_monthly_transactions?: number;
  user_avg_transaction_value?: number;
  user_preferred_app?: string;
  user_preferred_device?: string;
  user_loyalty_score?: number;
  user_is_high_risk?: number;

  // Merchant info (if receiver is merchant)
  merchant_name?: string;
  merchant_category?: string;
  merchant_size?: string;
  merchant_city?: string;
  merchant_city_tier?: string;
  merchant_avg_daily_transactions?: number;
  merchant_is_registered?: number;
  merchant_rating?: number;

  // Fraud label (if available)
  is_fraud?: number;
  new_device_flag?: number;
  ip_location_mismatch?: number;
  failed_attempts_last_24h?: number;
  transaction_velocity?: number;
  amount_deviation_score?: number;

  // Derived fields
  time_since_last_txn_min?: number;
  user_avg_txn_value?: number;
  user_avg_monthly_txn?: number;
  user_city_tier_snapshot?: string;
  user_kyc_status_snapshot?: string;
  user_loyalty_score_snapshot?: number;
  recurring_payment_flag?: number;
  balance_after_transaction?: number;
  transaction_frequency_score?: number;
}

@Injectable({ deps: [DataLoaderService, RelationshipInferenceService] })
export class ETLTransformerService {
  private unifiedDataset: UnifiedTransaction[] = [];
  private duplicateCount = 0;
  private missingValueLog: Map<string, number> = new Map();

  constructor(
    private dataLoader: DataLoaderService,
    private relationshipInference: RelationshipInferenceService
  ) {}

  /**
   * Initialize: Execute full ETL pipeline
   */
  async initialize(): Promise<void> {
    // Step 1: Load and validate all datasets
    await this.dataLoader.initialize();

    // Step 2: Infer relationships
    await this.relationshipInference.initialize();

    // Step 3: Execute joins
    await this.executeJoins();

    // Step 4: Normalize categorical fields
    this.normalizeCategoricalFields();

    // Step 5: Handle missing values
    this.handleMissingValues();

    // Step 6: Remove duplicates
    this.removeDuplicates();
  }

  /**
   * Execute multi-table joins: transactions -> users -> merchants -> fraud_labels
   */
  private async executeJoins(): Promise<void> {
    const transactionsDataset = this.dataLoader.getDataset('transactions.csv');
    const usersDataset = this.dataLoader.getDataset('users.csv');
    const merchantsDataset = this.dataLoader.getDataset('merchants.csv');
    const fraudLabelsDataset = this.dataLoader.getDataset('fraud_labels-selected-columns.csv');

    if (!transactionsDataset) {
      throw new Error('transactions.csv not found');
    }

    // Left join: transactions -> users
    for (const txn of transactionsDataset.data) {
      const userId = txn.user_id;
      const userRecord = usersDataset?.index?.get(String(userId));

      // Left join: transactions -> merchants (if receiver_type is Merchant)
      let merchantRecord: Record<string, any> | undefined;
      if (txn.receiver_type === 'Merchant') {
        merchantRecord = merchantsDataset?.index?.get(String(txn.receiver_id));
      }

      // Inner join: fraud_labels (only if exists)
      let fraudRecord: Record<string, any> | undefined;
      if (fraudLabelsDataset) {
        fraudRecord = fraudLabelsDataset.index?.get(String(txn.transaction_id));
      }

      // Build unified record
      const unified: UnifiedTransaction = {
        transaction_id: txn.transaction_id,
        user_id: txn.user_id,
        receiver_id: txn.receiver_id,
        receiver_type: txn.receiver_type,
        amount: this.parseNumber(txn.amount) ?? 0,
        timestamp: txn.timestamp,
        date: txn.date,
        hour_of_day: this.parseNumber(txn.hour_of_day) ?? 0,
        day_of_week: txn.day_of_week,
        is_weekend: this.parseNumber(txn.is_weekend) ?? 0,
        is_night_transaction: this.parseNumber(txn.is_night_transaction) ?? 0,
        transaction_type: txn.transaction_type,
        payment_app: txn.payment_app,
        device_type: txn.device_type,
        status: txn.status,

        // User fields
        user_age_group: userRecord?.age_group,
        user_city: userRecord?.city,
        user_city_tier: userRecord?.city_tier,
        user_kyc_status: userRecord?.kyc_status,
        user_account_age_days: this.parseNumber(userRecord?.account_age_days),
        user_linked_bank_count: this.parseNumber(userRecord?.linked_bank_count),
        user_avg_monthly_transactions: this.parseNumber(userRecord?.avg_monthly_transactions),
        user_avg_transaction_value: this.parseNumber(userRecord?.avg_transaction_value),
        user_preferred_app: userRecord?.preferred_app,
        user_preferred_device: userRecord?.preferred_device,
        user_loyalty_score: this.parseNumber(userRecord?.user_loyalty_score),
        user_is_high_risk: this.parseNumber(userRecord?.is_high_risk_user),

        // Merchant fields
        merchant_name: merchantRecord?.merchant_name,
        merchant_category: merchantRecord?.merchant_category,
        merchant_size: merchantRecord?.merchant_size,
        merchant_city: merchantRecord?.city,
        merchant_city_tier: merchantRecord?.city_tier,
        merchant_avg_daily_transactions: this.parseNumber(merchantRecord?.avg_daily_transactions),
        merchant_is_registered: this.parseNumber(merchantRecord?.is_registered),
        merchant_rating: this.parseNumber(merchantRecord?.rating),

        // Fraud fields
        is_fraud: this.parseNumber(fraudRecord?.is_fraud ?? txn.is_fraud),
        new_device_flag: this.parseNumber(fraudRecord?.new_device_flag ?? txn.new_device_flag),
        ip_location_mismatch: this.parseNumber(fraudRecord?.ip_location_mismatch ?? txn.ip_location_mismatch),
        failed_attempts_last_24h: this.parseNumber(fraudRecord?.failed_attempts_last_24h ?? txn.failed_attempts_last_24h),
        transaction_velocity: this.parseNumber(fraudRecord?.transaction_velocity ?? txn.transaction_velocity),
        amount_deviation_score: this.parseNumber(fraudRecord?.amount_deviation_score ?? txn.amount_deviation_score),

        // Derived fields from transactions
        time_since_last_txn_min: this.parseNumber(txn.time_since_last_txn_min),
        user_avg_txn_value: this.parseNumber(txn.user_avg_txn_value),
        user_avg_monthly_txn: this.parseNumber(txn.user_avg_monthly_txn),
        user_city_tier_snapshot: txn.user_city_tier,
        user_kyc_status_snapshot: txn.user_kyc_status,
        user_loyalty_score_snapshot: this.parseNumber(txn.user_loyalty_score),
        recurring_payment_flag: this.parseNumber(txn.recurring_payment_flag),
        balance_after_transaction: this.parseNumber(txn.balance_after_transaction),
        transaction_frequency_score: this.parseNumber(txn.transaction_frequency_score),
      };

      this.unifiedDataset.push(unified);
    }
  }

  /**
   * Normalize categorical fields to standard values
   */
  private normalizeCategoricalFields(): void {
    const categoryMappings: Record<string, Record<string, string>> = {
      receiver_type: { User: 'User', Merchant: 'Merchant' },
      transaction_type: {
        'P2P': 'P2P',
        'P2M': 'P2M',
        'Bill Payment': 'Bill Payment',
        'Recharge': 'Recharge',
        'EMI': 'EMI',
        'Subscription': 'Subscription',
      },
      payment_app: {
        'GPay': 'GPay',
        'PhonePe': 'PhonePe',
        'Paytm': 'Paytm',
        'BHIM': 'BHIM',
        'Amazon Pay': 'Amazon Pay',
        'WhatsApp Pay': 'WhatsApp Pay',
      },
      device_type: { 'Android': 'Android', 'iOS': 'iOS', 'Web': 'Web' },
      status: { 'Success': 'Success', 'Failed': 'Failed', 'Pending': 'Pending' },
      merchant_category: {
        'Grocery': 'Grocery',
        'Food & Dining': 'Food & Dining',
        'Travel': 'Travel',
        'Shopping': 'Shopping',
      },
      merchant_size: { 'Small': 'Small', 'Medium': 'Medium', 'Enterprise': 'Enterprise' },
    };

    for (const record of this.unifiedDataset) {
      // Normalize receiver_type
      if (record.receiver_type && categoryMappings.receiver_type[record.receiver_type]) {
        record.receiver_type = categoryMappings.receiver_type[record.receiver_type];
      }

      // Normalize transaction_type
      if (record.transaction_type && categoryMappings.transaction_type[record.transaction_type]) {
        record.transaction_type = categoryMappings.transaction_type[record.transaction_type];
      }

      // Normalize payment_app
      if (record.payment_app && categoryMappings.payment_app[record.payment_app]) {
        record.payment_app = categoryMappings.payment_app[record.payment_app];
      }

      // Normalize device_type
      if (record.device_type && categoryMappings.device_type[record.device_type]) {
        record.device_type = categoryMappings.device_type[record.device_type];
      }

      // Normalize status
      if (record.status && categoryMappings.status[record.status]) {
        record.status = categoryMappings.status[record.status];
      }

      // Normalize merchant_category
      if (record.merchant_category && categoryMappings.merchant_category[record.merchant_category]) {
        record.merchant_category = categoryMappings.merchant_category[record.merchant_category];
      }

      // Normalize merchant_size
      if (record.merchant_size && categoryMappings.merchant_size[record.merchant_size]) {
        record.merchant_size = categoryMappings.merchant_size[record.merchant_size];
      }
    }
  }

  /**
   * Handle missing values: log and apply imputation strategy
   */
  private handleMissingValues(): void {
    for (const record of this.unifiedDataset) {
      // Log missing values
      for (const [key, value] of Object.entries(record)) {
        if (value === null || value === undefined || value === '') {
          const count = this.missingValueLog.get(key) || 0;
          this.missingValueLog.set(key, count + 1);

          // Apply imputation strategy
          if (typeof value === 'number' || key.includes('count') || key.includes('score') || key.includes('days')) {
            (record as any)[key] = 0; // Default numeric to 0
          } else if (typeof value === 'string' || key.includes('type') || key.includes('category')) {
            (record as any)[key] = 'Unknown'; // Default string to 'Unknown'
          }
        }
      }
    }
  }

  /**
   * Remove exact duplicates based on transaction_id
   */
  private removeDuplicates(): void {
    const seen = new Set<string>();
    const deduplicated: UnifiedTransaction[] = [];

    for (const record of this.unifiedDataset) {
      if (!seen.has(record.transaction_id)) {
        deduplicated.push(record);
        seen.add(record.transaction_id);
      } else {
        this.duplicateCount++;
      }
    }

    this.unifiedDataset = deduplicated;
  }

  /**
   * Get the unified analytical dataset
   */
  getUnifiedDataset(): UnifiedTransaction[] {
    return this.unifiedDataset;
  }

  /**
   * Get ETL summary statistics
   */
  getSummary(): {
    totalRecords: number;
    duplicatesRemoved: number;
    missingValueSummary: { field: string; count: number; percent: number }[];
  } {
    const totalRecords = this.unifiedDataset.length + this.duplicateCount;
    const missingValueSummary = Array.from(this.missingValueLog.entries())
      .map(([field, count]) => ({
        field,
        count,
        percent: (count / totalRecords) * 100,
      }))
      .sort((a, b) => b.count - a.count);

    return {
      totalRecords,
      duplicatesRemoved: this.duplicateCount,
      missingValueSummary,
    };
  }

  /**
   * Helper: Parse number safely
   */
  private parseNumber(value: any): number | undefined {
    if (value === null || value === undefined || value === '') return undefined;
    const num = Number(value);
    return isNaN(num) ? undefined : num;
  }
}
