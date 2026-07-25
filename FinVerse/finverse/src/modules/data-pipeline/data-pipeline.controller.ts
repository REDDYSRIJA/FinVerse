/**
 * Data Pipeline Controller
 * Exposes tools for querying the unified dataset, feature vectors, and ML predictions.
 */

import { Injectable, ToolDecorator as Tool, ExecutionContext } from '@nitrostack/core';
import { z } from 'zod';
import { DataLoaderService } from '../../services/data-loader.js';
import { ETLTransformerService } from '../../services/etl-transformer.js';
import { FeatureEngineService } from '../../services/feature-engine.js';
import { MLModelsService } from '../../services/ml-models.js';
import { AccountAggregatorSimService } from '../../services/account-aggregator-sim.js';

@Injectable({
  deps: [
    DataLoaderService,
    ETLTransformerService,
    FeatureEngineService,
    MLModelsService,
    AccountAggregatorSimService,
  ],
})
export class DataPipelineController {
  constructor(
    private dataLoader: DataLoaderService,
    private etlTransformer: ETLTransformerService,
    private featureEngine: FeatureEngineService,
    private mlModels: MLModelsService,
    private accountAggregator: AccountAggregatorSimService
  ) {}

  @Tool({
    name: 'get_data_pipeline_summary',
    description: 'Get summary statistics of the data pipeline: datasets loaded, ETL metrics, model performance',
    inputSchema: z.object({}),
    examples: { request: {}, response: { status: 'Pipeline initialized' } }
  })
  async getDataPipelineSummary(ctx: ExecutionContext) {
    const etlSummary = this.etlTransformer.getSummary();
    const modelSummary = this.mlModels.getModelSummary();

    return {
      etl_summary: etlSummary,
      model_summary: modelSummary,
      status: 'Pipeline initialized and ready',
    };
  }

  @Tool({
    name: 'get_user_credit_score',
    description: 'Get credit score, loan eligibility, and risk assessment for a user',
    inputSchema: z.object({
      user_id: z.string().describe('The user ID to query'),
    }),
    examples: { request: { user_id: 'USR00042' }, response: { credit_score: 750 } }
  })
  async getUserCreditScore(input: { user_id: string }, ctx: ExecutionContext) {
    const prediction = this.mlModels.getCreditPrediction(input.user_id);

    if (!prediction) {
      return {
        error: `No credit prediction found for user ${input.user_id}`,
      };
    }

    return {
      user_id: prediction.user_id,
      credit_score: prediction.credit_score,
      eligible_loan_amount: prediction.eligible_loan_amount,
      interest_rate: prediction.interest_rate,
      risk_level: prediction.risk_level,
      repayment_recommendation: prediction.repayment_recommendation,
      model_confidence: prediction.model_confidence,
      top_contributing_features: prediction.top_contributing_features,
    };
  }

  @Tool({
    name: 'get_user_fraud_risk',
    description: 'Get fraud probability and risk assessment for a user',
    inputSchema: z.object({
      user_id: z.string().describe('The user ID to query'),
    }),
    examples: { request: { user_id: 'USR00042' }, response: { risk_category: 'Low Risk' } }
  })
  async getUserFraudRisk(input: { user_id: string }, ctx: ExecutionContext) {
    const prediction = this.mlModels.getFraudPrediction(input.user_id);

    if (!prediction) {
      return {
        error: `No fraud prediction found for user ${input.user_id}`,
      };
    }

    return {
      user_id: prediction.user_id,
      fraud_probability: prediction.fraud_probability,
      risk_category: prediction.risk_category,
      fraud_explanation: prediction.fraud_explanation,
      contributing_factors: prediction.contributing_factors,
    };
  }

  @Tool({
    name: 'initiate_consent_request',
    description: 'Initiate a consent request for a user to access their financial data',
    inputSchema: z.object({
      user_id: z.string().describe('The user ID requesting consent'),
    }),
    examples: { request: { user_id: 'USR00042' }, response: { consent_status: 'CONSENT_REQUESTED' } }
  })
  async initiateConsentRequest(input: { user_id: string }, ctx: ExecutionContext) {
    const consentReq = this.accountAggregator.initiateConsentRequest(input.user_id);

    return {
      user_id: consentReq.user_id,
      consent_status: consentReq.status,
      timestamp: consentReq.timestamp,
      message: 'Consent request initiated. User will receive OTP for verification.',
    };
  }

  @Tool({
    name: 'verify_otp_and_grant_consent',
    description: 'Verify OTP and grant consent for data access',
    inputSchema: z.object({
      user_id: z.string().describe('The user ID'),
      otp: z.string().describe('The 6-digit OTP sent to user'),
    }),
    examples: { request: { user_id: 'USR00042', otp: '123456' }, response: { success: true } }
  })
  async verifyOTPAndGrantConsent(input: { user_id: string; otp: string }, ctx: ExecutionContext) {
    const verified = this.accountAggregator.verifyOTP(input.user_id, input.otp);

    if (!verified) {
      return {
        success: false,
        message: 'OTP verification failed. Please try again.',
      };
    }

    const artefact = this.accountAggregator.generateConsentArtefact(input.user_id);

    if (!artefact) {
      return {
        success: false,
        message: 'Failed to generate consent artefact.',
      };
    }

    return {
      success: true,
      consent_id: artefact.consent_id,
      granted_at: artefact.granted_at,
      expires_at: artefact.expires_at,
      permissions: artefact.permissions,
      message: 'Consent granted successfully. You can now access your financial data.',
    };
  }

  @Tool({
    name: 'get_account_aggregator_data',
    description: 'Retrieve user financial records, feature vector, and AI predictions (requires active consent)',
    inputSchema: z.object({
      user_id: z.string().describe('The user ID'),
    }),
    examples: { request: { user_id: 'USR00042' }, response: { user_id: 'USR00042' } }
  })
  async getAccountAggregatorData(input: { user_id: string }, ctx: ExecutionContext) {
    const data = this.accountAggregator.getAccountData(input.user_id);

    if (!data) {
      return {
        error: `No active consent found for user ${input.user_id}. Please initiate consent request first.`,
      };
    }

    return {
      user_id: data.user_id,
      consent_artefact: {
        consent_id: data.consent_artefact.consent_id,
        status: data.consent_artefact.status,
        granted_at: data.consent_artefact.granted_at,
        expires_at: data.consent_artefact.expires_at,
      },
      transaction_count: data.transaction_history.length,
      feature_vector: {
        avg_daily_spending: data.feature_vector.avg_daily_spending,
        avg_daily_income: data.feature_vector.avg_daily_income,
        merchant_diversity: data.feature_vector.merchant_diversity,
        transaction_frequency: data.feature_vector.transaction_frequency,
        fraud_history: data.feature_vector.fraud_history,
        customer_risk_index: data.feature_vector.customer_risk_index,
      },
      fraud_prediction: {
        fraud_probability: data.fraud_prediction.fraud_probability,
        risk_category: data.fraud_prediction.risk_category,
        fraud_explanation: data.fraud_prediction.fraud_explanation,
      },
      credit_prediction: {
        credit_score: data.credit_prediction.credit_score,
        eligible_loan_amount: data.credit_prediction.eligible_loan_amount,
        interest_rate: data.credit_prediction.interest_rate,
        risk_level: data.credit_prediction.risk_level,
      },
    };
  }

  @Tool({
    name: 'get_user_feature_vector',
    description: 'Get the computed feature vector for a user',
    inputSchema: z.object({
      user_id: z.string().describe('The user ID'),
    }),
    examples: { request: { user_id: 'USR00042' }, response: { user_id: 'USR00042' } }
  })
  async getUserFeatureVector(input: { user_id: string }, ctx: ExecutionContext) {
    const vector = this.featureEngine.getFeatureVector(input.user_id);

    if (!vector) {
      return {
        error: `No feature vector found for user ${input.user_id}`,
      };
    }

    return {
      user_id: vector.user_id,
      temporal_features: {
        avg_daily_spending: vector.avg_daily_spending,
        avg_daily_income: vector.avg_daily_income,
        weekly_spending: vector.weekly_spending,
        monthly_spending: vector.monthly_spending,
        income_stability: vector.income_stability,
        expense_stability: vector.expense_stability,
        savings_behaviour: vector.savings_behaviour,
      },
      behavioral_features: {
        merchant_diversity: vector.merchant_diversity,
        transaction_frequency: vector.transaction_frequency,
        avg_balance: vector.avg_balance,
        weekend_spending_ratio: vector.weekend_spending_ratio,
        night_time_transaction_ratio: vector.night_time_transaction_ratio,
      },
      risk_features: {
        merchant_risk_score: vector.merchant_risk_score,
        fraud_history: vector.fraud_history,
        customer_risk_index: vector.customer_risk_index,
      },
      velocity_features: {
        velocity_7d: vector.velocity_7d,
        velocity_30d: vector.velocity_30d,
        velocity_ratio: vector.velocity_ratio,
      },
    };
  }
}
