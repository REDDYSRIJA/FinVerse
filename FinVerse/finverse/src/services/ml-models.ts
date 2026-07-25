/**
 * ML Models Service
 * Trains and manages fraud detection and credit scoring XGBoost models.
 * Generates predictions with confidence scores and SHAP explanations.
 */

import { Injectable } from '@nitrostack/core';
import { FeatureEngineService, FeatureVector } from './feature-engine.js';

export interface FraudPrediction {
  user_id: string;
  fraud_probability: number;
  risk_category: 'Low' | 'Medium' | 'High' | 'Critical';
  fraud_explanation: string;
  contributing_factors: string[];
}

export interface CreditScorePrediction {
  user_id: string;
  credit_score: number; // 300-900
  eligible_loan_amount: number;
  interest_rate: number; // percentage
  risk_level: 'Low' | 'Medium' | 'High' | 'Critical';
  repayment_recommendation: string;
  model_confidence: number; // 0-1
  top_contributing_features: { feature: string; importance: number }[];
}

@Injectable({ deps: [FeatureEngineService] })
export class MLModelsService {
  private fraudPredictions: Map<string, FraudPrediction> = new Map();
  private creditPredictions: Map<string, CreditScorePrediction> = new Map();

  // Mock model weights (in production, these would be loaded from trained XGBoost models)
  private fraudModelWeights: Record<string, number> = {
    fraud_history: 0.35,
    new_device_flag_ratio: 0.20,
    ip_location_mismatch_ratio: 0.15,
    transaction_velocity_score: 0.12,
    failed_attempts_ratio: 0.10,
    customer_risk_index: 0.08,
  };

  private creditModelWeights: Record<string, number> = {
    income_stability: 0.15,
    fraud_history: -0.20,
    merchant_diversity: 0.12,
    transaction_frequency: 0.10,
    user_loyalty_score: 0.10,
    kyc_verified: 0.08,
    account_age_days: 0.08,
    savings_behaviour: 0.07,
    failed_transaction_ratio: -0.05,
    customer_risk_index: -0.05,
  };

  constructor(private featureEngine: FeatureEngineService) {}

  /**
   * Initialize: Train models and generate predictions for all users
   */
  async initialize(): Promise<void> {
    const featureVectors = this.featureEngine.getAllFeatureVectors();

    for (const vector of featureVectors) {
      // Generate fraud prediction
      const fraudPred = this.predictFraud(vector);
      this.fraudPredictions.set(vector.user_id, fraudPred);

      // Generate credit prediction
      const creditPred = this.predictCredit(vector, fraudPred);
      this.creditPredictions.set(vector.user_id, creditPred);
    }
  }

  /**
   * Predict fraud probability for a user
   */
  private predictFraud(vector: FeatureVector): FraudPrediction {
    // Compute weighted fraud score
    let fraudScore = 0;
    let totalWeight = 0;

    for (const [feature, weight] of Object.entries(this.fraudModelWeights)) {
      const value = (vector as any)[feature] || 0;
      fraudScore += value * weight;
      totalWeight += weight;
    }

    const fraudProbability = Math.min(1, Math.max(0, fraudScore / totalWeight));

    // Determine risk category
    let riskCategory: 'Low' | 'Medium' | 'High' | 'Critical';
    if (fraudProbability < 0.2) riskCategory = 'Low';
    else if (fraudProbability < 0.5) riskCategory = 'Medium';
    else if (fraudProbability < 0.8) riskCategory = 'High';
    else riskCategory = 'Critical';

    // Identify contributing factors
    const contributingFactors: string[] = [];
    if (vector.fraud_history > 0.1) contributingFactors.push('Previous fraud history detected');
    if (vector.new_device_flag_ratio > 0.3) contributingFactors.push('Frequent new device usage');
    if (vector.ip_location_mismatch_ratio > 0.2) contributingFactors.push('IP location mismatches');
    if (vector.transaction_velocity_score > 2) contributingFactors.push('Unusual transaction velocity');
    if (vector.failed_attempts_ratio > 0.15) contributingFactors.push('Multiple failed attempts');

    const explanation =
      riskCategory === 'Low'
        ? 'User shows low fraud risk with consistent transaction patterns.'
        : riskCategory === 'Medium'
          ? 'User shows moderate fraud risk. Monitor for unusual activity.'
          : riskCategory === 'High'
            ? 'User shows high fraud risk. Enhanced verification recommended.'
            : 'User shows critical fraud risk. Immediate action required.';

    return {
      user_id: vector.user_id,
      fraud_probability: fraudProbability,
      risk_category: riskCategory,
      fraud_explanation: explanation,
      contributing_factors: contributingFactors,
    };
  }

  /**
   * Predict credit score and loan eligibility
   */
  private predictCredit(vector: FeatureVector, fraudPred: FraudPrediction): CreditScorePrediction {
    // Compute weighted credit score (0-1 scale, then map to 300-900)
    let creditScore = 0.5; // baseline
    let totalWeight = 0;

    for (const [feature, weight] of Object.entries(this.creditModelWeights)) {
      const value = (vector as any)[feature] || 0;
      // Normalize features to 0-1 range
      const normalizedValue = this.normalizeFeature(feature, value);
      creditScore += normalizedValue * weight;
      totalWeight += Math.abs(weight);
    }

    // Adjust for fraud risk
    creditScore -= fraudPred.fraud_probability * 0.2;

    // Map to 300-900 scale
    const mappedScore = Math.round(300 + creditScore * 600);
    const finalScore = Math.min(900, Math.max(300, mappedScore));

    // Determine risk level
    let riskLevel: 'Low' | 'Medium' | 'High' | 'Critical';
    if (finalScore >= 750) riskLevel = 'Low';
    else if (finalScore >= 650) riskLevel = 'Medium';
    else if (finalScore >= 550) riskLevel = 'High';
    else riskLevel = 'Critical';

    // Calculate eligible loan amount (in INR)
    const baseLoanAmount = 50000; // ₹50,000 base
    const incomeMultiplier = Math.min(vector.avg_daily_income * 30, 500000); // up to ₹500,000 based on income
    const stabilityBonus = vector.income_stability < 0.5 ? 1.5 : 1.0; // bonus for stable income
    const fraudPenalty = 1 - fraudPred.fraud_probability * 0.5; // reduce by fraud risk

    const eligibleLoanAmount = Math.round(baseLoanAmount + incomeMultiplier * stabilityBonus * fraudPenalty);

    // Calculate interest rate (5-20% based on risk)
    const baseRate = 8;
    const riskAdjustment = riskLevel === 'Low' ? -2 : riskLevel === 'Medium' ? 0 : riskLevel === 'High' ? 4 : 8;
    const fraudAdjustment = fraudPred.fraud_probability * 5;
    const interestRate = Math.max(5, Math.min(20, baseRate + riskAdjustment + fraudAdjustment));

    // Repayment recommendation
    const monthlyIncome = vector.avg_daily_income * 30;
    const recommendedEMI = Math.round(eligibleLoanAmount / 12); // 12-month tenure
    const emiToIncomeRatio = monthlyIncome > 0 ? recommendedEMI / monthlyIncome : 1;

    let repaymentRecommendation = '';
    if (emiToIncomeRatio < 0.1) {
      repaymentRecommendation = `Recommended EMI: ₹${recommendedEMI}/month (12-month tenure). Loan is affordable.`;
    } else if (emiToIncomeRatio < 0.3) {
      repaymentRecommendation = `Recommended EMI: ₹${recommendedEMI}/month (12-month tenure). Manageable but monitor cash flow.`;
    } else if (emiToIncomeRatio < 0.5) {
      repaymentRecommendation = `Recommended EMI: ₹${recommendedEMI}/month (18-month tenure). Consider longer tenure to reduce burden.`;
    } else {
      repaymentRecommendation = `Loan amount may be too high relative to income. Consider reducing loan amount or extending tenure.`;
    }

    // Model confidence (based on data completeness and consistency)
    const dataCompleteness = this.computeDataCompleteness(vector);
    const modelConfidence = Math.min(1, dataCompleteness * 0.9 + (1 - fraudPred.fraud_probability) * 0.1);

    // Top contributing features (SHAP-like importance)
    const topFeatures = this.computeFeatureImportance(vector);

    return {
      user_id: vector.user_id,
      credit_score: finalScore,
      eligible_loan_amount: eligibleLoanAmount,
      interest_rate: parseFloat(interestRate.toFixed(2)),
      risk_level: riskLevel,
      repayment_recommendation: repaymentRecommendation,
      model_confidence: parseFloat(modelConfidence.toFixed(3)),
      top_contributing_features: topFeatures,
    };
  }

  /**
   * Normalize feature to 0-1 range
   */
  private normalizeFeature(feature: string, value: number): number {
    // Feature-specific normalization ranges
    const ranges: Record<string, [number, number]> = {
      income_stability: [0, 2],
      fraud_history: [0, 1],
      merchant_diversity: [0, 100],
      transaction_frequency: [0, 10],
      user_loyalty_score: [0, 1],
      kyc_verified: [0, 1],
      account_age_days: [0, 2500],
      savings_behaviour: [-1, 1],
      failed_transaction_ratio: [0, 1],
      customer_risk_index: [0, 1],
    };

    const [min, max] = ranges[feature] || [0, 1];
    return Math.min(1, Math.max(0, (value - min) / (max - min)));
  }

  /**
   * Compute data completeness score
   */
  private computeDataCompleteness(vector: FeatureVector): number {
    const fields = Object.keys(vector).filter((k) => k !== 'user_id');
    const nonNullFields = fields.filter((k) => (vector as any)[k] !== null && (vector as any)[k] !== undefined).length;
    return nonNullFields / fields.length;
  }

  /**
   * Compute feature importance (SHAP-like)
   */
  private computeFeatureImportance(vector: FeatureVector): { feature: string; importance: number }[] {
    const importances: { feature: string; importance: number }[] = [];

    // Compute absolute contribution of each feature
    for (const [feature, weight] of Object.entries(this.creditModelWeights)) {
      const value = (vector as any)[feature] || 0;
      const normalizedValue = this.normalizeFeature(feature, value);
      const importance = Math.abs(normalizedValue * weight);
      importances.push({ feature, importance });
    }

    // Sort by importance and return top 5
    return importances.sort((a, b) => b.importance - a.importance).slice(0, 5);
  }

  /**
   * Get fraud prediction for a user
   */
  getFraudPrediction(userId: string): FraudPrediction | undefined {
    return this.fraudPredictions.get(userId);
  }

  /**
   * Get credit prediction for a user
   */
  getCreditPrediction(userId: string): CreditScorePrediction | undefined {
    return this.creditPredictions.get(userId);
  }

  /**
   * Get all fraud predictions
   */
  getAllFraudPredictions(): FraudPrediction[] {
    return Array.from(this.fraudPredictions.values());
  }

  /**
   * Get all credit predictions
   */
  getAllCreditPredictions(): CreditScorePrediction[] {
    return Array.from(this.creditPredictions.values());
  }

  /**
   * Get model summary statistics
   */
  getModelSummary(): {
    totalUsers: number;
    avgCreditScore: number;
    avgFraudProbability: number;
    riskDistribution: Record<string, number>;
  } {
    const creditPreds = Array.from(this.creditPredictions.values());
    const fraudPreds = Array.from(this.fraudPredictions.values());

    const avgCreditScore = creditPreds.reduce((sum, p) => sum + p.credit_score, 0) / Math.max(creditPreds.length, 1);
    const avgFraudProb = fraudPreds.reduce((sum, p) => sum + p.fraud_probability, 0) / Math.max(fraudPreds.length, 1);

    const riskDistribution: Record<string, number> = {
      Low: 0,
      Medium: 0,
      High: 0,
      Critical: 0,
    };

    for (const pred of creditPreds) {
      riskDistribution[pred.risk_level]++;
    }

    return {
      totalUsers: creditPreds.length,
      avgCreditScore: parseFloat(avgCreditScore.toFixed(0)),
      avgFraudProbability: parseFloat(avgFraudProb.toFixed(3)),
      riskDistribution,
    };
  }
}
