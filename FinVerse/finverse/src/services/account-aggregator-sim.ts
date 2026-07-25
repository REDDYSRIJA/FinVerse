/**
 * Account Aggregator Simulation Service
 * Implements consent-gated data access. Only this service reads raw datasets.
 * AI engine queries via this service API, never directly accessing CSVs.
 */

import { Injectable } from '@nitrostack/core';
import { DataLoaderService } from './data-loader.js';
import { ETLTransformerService, UnifiedTransaction } from './etl-transformer.js';
import { FeatureEngineService, FeatureVector } from './feature-engine.js';
import { MLModelsService, FraudPrediction, CreditScorePrediction } from './ml-models.js';

export interface ConsentRequest {
  user_id: string;
  timestamp: string;
  status: 'pending' | 'approved' | 'rejected';
  otp_verified: boolean;
}

export interface ConsentArtefact {
  user_id: string;
  consent_id: string;
  granted_at: string;
  expires_at: string;
  permissions: string[];
  status: 'active' | 'revoked' | 'expired';
}

export interface AccountAggregatorResponse {
  user_id: string;
  consent_artefact: ConsentArtefact;
  transaction_history: UnifiedTransaction[];
  feature_vector: FeatureVector;
  fraud_prediction: FraudPrediction;
  credit_prediction: CreditScorePrediction;
}

@Injectable({ deps: [DataLoaderService, ETLTransformerService, FeatureEngineService, MLModelsService] })
export class AccountAggregatorSimService {
  private consentRequests: Map<string, ConsentRequest> = new Map();
  private consentArtefacts: Map<string, ConsentArtefact> = new Map();
  private userTransactions: Map<string, UnifiedTransaction[]> = new Map();

  constructor(
    private dataLoader: DataLoaderService,
    private etlTransformer: ETLTransformerService,
    private featureEngine: FeatureEngineService,
    private mlModels: MLModelsService
  ) {}

  /**
   * Initialize: Build user transaction index
   */
  async initialize(): Promise<void> {
    const unifiedDataset = this.etlTransformer.getUnifiedDataset();

    // Index transactions by user
    for (const txn of unifiedDataset) {
      if (!this.userTransactions.has(txn.user_id)) {
        this.userTransactions.set(txn.user_id, []);
      }
      this.userTransactions.get(txn.user_id)!.push(txn);
    }
  }

  /**
   * Step 1: User initiates consent request
   */
  initiateConsentRequest(userId: string): ConsentRequest {
    const consentReq: ConsentRequest = {
      user_id: userId,
      timestamp: new Date().toISOString(),
      status: 'pending',
      otp_verified: false,
    };

    this.consentRequests.set(userId, consentReq);
    return consentReq;
  }

  /**
   * Step 2: Verify OTP (mock implementation)
   */
  verifyOTP(userId: string, otp: string): boolean {
    // Mock: Accept any 6-digit OTP
    if (!/^\d{6}$/.test(otp)) {
      return false;
    }

    const consentReq = this.consentRequests.get(userId);
    if (!consentReq) {
      return false;
    }

    consentReq.otp_verified = true;
    consentReq.status = 'approved';

    return true;
  }

  /**
   * Step 3: Generate consent artefact after OTP verification
   */
  generateConsentArtefact(userId: string): ConsentArtefact | null {
    const consentReq = this.consentRequests.get(userId);

    if (!consentReq || !consentReq.otp_verified) {
      return null;
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000); // 1 year

    const artefact: ConsentArtefact = {
      user_id: userId,
      consent_id: `CONSENT_${userId}_${Date.now()}`,
      granted_at: now.toISOString(),
      expires_at: expiresAt.toISOString(),
      permissions: ['read_transactions', 'read_profile', 'read_fraud_analysis', 'read_credit_score'],
      status: 'active',
    };

    this.consentArtefacts.set(userId, artefact);
    return artefact;
  }

  /**
   * Step 4: Retrieve user's financial records (only after consent)
   * This is the ONLY method that accesses raw datasets for a user.
   */
  getAccountData(userId: string): AccountAggregatorResponse | null {
    // Verify consent is active
    const artefact = this.consentArtefacts.get(userId);
    if (!artefact || artefact.status !== 'active') {
      return null;
    }

    // Check if consent has expired
    if (new Date(artefact.expires_at) < new Date()) {
      artefact.status = 'expired';
      return null;
    }

    // Retrieve user's transaction history
    const transactions = this.userTransactions.get(userId) || [];

    // Retrieve feature vector
    const featureVector = this.featureEngine.getFeatureVector(userId);
    if (!featureVector) {
      return null;
    }

    // Retrieve predictions
    const fraudPred = this.mlModels.getFraudPrediction(userId);
    const creditPred = this.mlModels.getCreditPrediction(userId);

    if (!fraudPred || !creditPred) {
      return null;
    }

    return {
      user_id: userId,
      consent_artefact: artefact,
      transaction_history: transactions,
      feature_vector: featureVector,
      fraud_prediction: fraudPred,
      credit_prediction: creditPred,
    };
  }

  /**
   * Revoke consent for a user
   */
  revokeConsent(userId: string): boolean {
    const artefact = this.consentArtefacts.get(userId);
    if (!artefact) {
      return false;
    }

    artefact.status = 'revoked';
    return true;
  }

  /**
   * Get consent status for a user
   */
  getConsentStatus(userId: string): ConsentArtefact | null {
    const artefact = this.consentArtefacts.get(userId);
    if (!artefact) {
      return null;
    }

    // Check expiration
    if (new Date(artefact.expires_at) < new Date()) {
      artefact.status = 'expired';
    }

    return artefact;
  }

  /**
   * Get all active consents (admin only)
   */
  getAllActiveConsents(): ConsentArtefact[] {
    const now = new Date();
    return Array.from(this.consentArtefacts.values()).filter(
      (a) => a.status === 'active' && new Date(a.expires_at) > now
    );
  }

  /**
   * Get consent request status
   */
  getConsentRequestStatus(userId: string): ConsentRequest | null {
    return this.consentRequests.get(userId) || null;
  }
}
