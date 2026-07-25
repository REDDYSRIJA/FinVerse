import os
import json
import joblib
import pandas as pd
import numpy as np
import shap
from typing import Dict, Any, List, Tuple

from ml.feature_engineering import engineer_user_features, FEATURE_COLUMNS
from backend.services.account_aggregator_service import AccountAggregatorService

ARTIFACTS_DIR = r"C:\Users\Srija\Downloads\FinVerse\FinVerse\gigsecure_ai\ml\artifacts"

class AIEngineService:
    def __init__(self, artifacts_dir: str = ARTIFACTS_DIR):
        self.artifacts_dir = artifacts_dir
        self.aa_service = AccountAggregatorService()
        
        # Load trained models & explainers
        self.fraud_model = joblib.load(os.path.join(self.artifacts_dir, "fraud_model.joblib"))
        self.fraud_explainer = joblib.load(os.path.join(self.artifacts_dir, "fraud_explainer.joblib"))
        with open(os.path.join(self.artifacts_dir, "fraud_features.json")) as f:
            self.fraud_features = json.load(f)

        self.credit_model = joblib.load(os.path.join(self.artifacts_dir, "credit_model.joblib"))
        self.credit_explainer = joblib.load(os.path.join(self.artifacts_dir, "credit_explainer.joblib"))
        with open(os.path.join(self.artifacts_dir, "credit_features.json")) as f:
            self.credit_features = json.load(f)

    def evaluate_fraud(self, user_id: str, transaction_data: Dict[str, Any] = None) -> Dict[str, Any]:
        """
        Evaluates fraud risk using Account Aggregator dataset records & XGBoost model + SHAP.
        """
        records = self.aa_service.fetch_user_financial_records(user_id)
        user_info = records["user_profile"]

        if transaction_data:
            tx_input = pd.DataFrame([transaction_data])
        elif records["transactions"]:
            tx_input = pd.DataFrame([records["transactions"][0]])
        else:
            tx_input = pd.DataFrame([{
                'amount': 1500.0, 'hour_of_day': 14, 'day_of_week': 1, 'is_weekend': 0,
                'is_night_transaction': 0, 'time_since_last_txn_min': 120,
                'new_device_flag': 0, 'ip_location_mismatch': 0,
                'failed_attempts_last_24h': 0, 'transaction_velocity': 1, 'amount_deviation_score': 0.5
            }])

        # Ensure all columns exist
        for col in self.fraud_features:
            if col not in tx_input.columns:
                tx_input[col] = 0

        X = tx_input[self.fraud_features].apply(pd.to_numeric, errors='coerce').fillna(0)

        # Predict probability
        prob = float(self.fraud_model.predict_proba(X)[0, 1])
        fraud_score = round(prob * 100, 1)

        # Category
        if fraud_score < 25:
            risk_category = "Low Risk"
        elif fraud_score < 60:
            risk_category = "Medium Risk"
        else:
            risk_category = "High Risk"

        # SHAP calculation
        shap_values = self.fraud_explainer.shap_values(X)[0]
        feature_importance = []
        for feat, val, shap_val in zip(self.fraud_features, X.iloc[0].values, shap_values):
            feature_importance.append({
                "feature": feat.replace('_', ' ').title(),
                "value": float(val),
                "impact": float(shap_val),
                "direction": "Increases Risk" if shap_val > 0 else "Decreases Risk"
            })

        feature_importance = sorted(feature_importance, key=lambda x: abs(x["impact"]), reverse=True)

        explanation = f"Fraud probability is {fraud_score}% ({risk_category}). "
        if feature_importance:
            top_f = feature_importance[0]
            explanation += f"Primary driver: {top_f['feature']} ({top_f['direction']})."

        return {
            "fraud_probability": prob,
            "fraud_score": fraud_score,
            "risk_category": risk_category,
            "explanation": explanation,
            "shap_explanation": {
                "top_features": feature_importance[:5],
                "all_features": feature_importance
            }
        }

    def evaluate_credit(self, user_id: str) -> Dict[str, Any]:
        """
        Runs XGBoost credit underwriting on user financial history retrieved via Account Aggregator.
        Generates Credit Score, Eligible Loan Amount, Interest Rate, SHAP explanations, Approval/Rejection Rationale.
        """
        records = self.aa_service.fetch_user_financial_records(user_id)
        user_info = records["user_profile"]
        tx_df = pd.DataFrame(records["transactions"])

        user_feats = engineer_user_features(user_id, tx_df, pd.Series(user_info))
        X = pd.DataFrame([user_feats])[self.credit_features].fillna(0)

        # Predict Score
        raw_score = float(self.credit_model.predict(X)[0])
        credit_score = int(np.clip(raw_score, 300, 850))

        # Evaluate Fraud score to integrate into approval pipeline
        fraud_res = self.evaluate_fraud(user_id)
        fraud_score = fraud_res["fraud_score"]

        # Risk level & Eligibility calculation
        if credit_score >= 750 and fraud_score < 40:
            risk_level = "Low Risk"
            approved = True
            eligible_loan = round(records["cashflow"]["inflow"] * 1.5 + 25000, -2)
            interest_rate = 11.5
            repayment_recommendation = "Daily micro-deduction of ₹250 via UPI Autopay"
            approval_reason = f"High credit score ({credit_score}) & healthy cashflow velocity."
            rejection_reason = "N/A"
        elif credit_score >= 620 and fraud_score < 60:
            risk_level = "Moderate Risk"
            approved = True
            eligible_loan = round(records["cashflow"]["inflow"] * 0.8 + 10000, -2)
            interest_rate = 14.5
            repayment_recommendation = "Daily micro-deduction of ₹150 with low income auto-pause"
            approval_reason = f"Satisfactory score ({credit_score}) with moderate cashflow."
            rejection_reason = "N/A"
        else:
            risk_level = "High Risk"
            approved = False
            eligible_loan = 0.0
            interest_rate = 18.0
            repayment_recommendation = "Reapply after 30 days of consistent account activity"
            approval_reason = "N/A"
            rejection_reason = f"Low credit score ({credit_score}) or high fraud risk score ({fraud_score}%)."

        # SHAP calculation for Credit Model
        shap_values = self.credit_explainer.shap_values(X)[0]
        top_factors = []
        for feat, val, shap_val in zip(self.credit_features, X.iloc[0].values, shap_values):
            top_factors.append({
                "feature": feat.replace('_', ' ').title(),
                "value": float(val),
                "impact": float(shap_val),
                "type": "Positive Factor" if shap_val > 0 else "Risk Factor"
            })

        top_factors = sorted(top_factors, key=lambda x: abs(x["impact"]), reverse=True)

        return {
            "user_id": user_id,
            "credit_score": credit_score,
            "risk_level": risk_level,
            "approved": approved,
            "eligible_loan_amount": float(eligible_loan),
            "interest_rate": float(interest_rate),
            "model_confidence": 0.94,
            "repayment_recommendation": repayment_recommendation,
            "approval_reason": approval_reason,
            "rejection_reason": rejection_reason,
            "fraud_assessment": fraud_res,
            "shap_explanation": {
                "top_contributing_features": top_factors[:6],
                "all_features": top_factors
            }
        }
