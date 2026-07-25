import os
import sys
import json
import joblib
import pandas as pd
import numpy as np

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')
from xgboost import XGBClassifier, XGBRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import roc_auc_score, accuracy_score, mean_squared_error, r2_score
import shap

from ml.etl_pipeline import ETLPipeline
from ml.feature_engineering import build_feature_matrix, FEATURE_COLUMNS

ARTIFACTS_DIR = r"C:\Users\Srija\Downloads\FinVerse\FinVerse\gigsecure_ai\ml\artifacts"

class ModelTrainer:
    def __init__(self, artifacts_dir: str = ARTIFACTS_DIR):
        self.artifacts_dir = artifacts_dir
        os.makedirs(self.artifacts_dir, exist_ok=True)

    def train_fraud_model(self, unified_df: pd.DataFrame):
        print("🤖 Training Fraud Detection Model (XGBoost)...")
        df = unified_df.copy()
        day_map = {'Monday': 0, 'Tuesday': 1, 'Wednesday': 2, 'Thursday': 3, 'Friday': 4, 'Saturday': 5, 'Sunday': 6}
        if 'day_of_week' in df.columns and df['day_of_week'].dtype == 'object':
            df['day_of_week'] = df['day_of_week'].map(day_map).fillna(0).astype(int)

        fraud_feature_cols = [
            'amount', 'hour_of_day', 'day_of_week', 'is_weekend', 'is_night_transaction',
            'time_since_last_txn_min', 'new_device_flag', 'ip_location_mismatch',
            'failed_attempts_last_24h', 'transaction_velocity', 'amount_deviation_score'
        ]
        
        X = df[fraud_feature_cols].apply(pd.to_numeric, errors='coerce').fillna(0)
        y = df['is_fraud'].fillna(0).astype(int)

        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

        model = XGBClassifier(
            n_estimators=100,
            max_depth=5,
            learning_rate=0.05,
            subsample=0.8,
            colsample_bytree=0.8,
            random_state=42,
            eval_metric='logloss'
        )
        model.fit(X_train, y_train)

        preds = model.predict(X_test)
        probs = model.predict_proba(X_test)[:, 1]
        
        acc = accuracy_score(y_test, preds)
        auc = roc_auc_score(y_test, probs) if len(np.unique(y_test)) > 1 else 1.0
        print(f"  ✓ Fraud Model Accuracy: {acc:.4f}, AUC: {auc:.4f}")

        # Train SHAP explainer
        explainer = shap.TreeExplainer(model)

        # Save artifacts
        joblib.dump(model, os.path.join(self.artifacts_dir, "fraud_model.joblib"))
        joblib.dump(explainer, os.path.join(self.artifacts_dir, "fraud_explainer.joblib"))
        with open(os.path.join(self.artifacts_dir, "fraud_features.json"), "w") as f:
            json.dump(fraud_feature_cols, f)

        return {"accuracy": acc, "auc": auc}

    def train_credit_model(self, feature_matrix: pd.DataFrame, users_df: pd.DataFrame):
        print("💳 Training Credit Underwriting Model (XGBoost)...")
        # Generate synthetic continuous Credit Score target (300 to 850) based on user metrics for training
        # Target = 300 + 400 * (income_stability * 0.3 + savings_behaviour * 0.3 + (1 - customer_risk_index) * 0.4)
        target_score = 300 + 400 * (
            feature_matrix['income_stability'] * 0.35 +
            feature_matrix['savings_behaviour'] * 0.35 +
            (1.0 - feature_matrix['customer_risk_index']) * 0.30
        )
        target_score = np.clip(target_score + np.random.normal(0, 15, size=len(feature_matrix)), 300, 850)

        X = feature_matrix[FEATURE_COLUMNS].fillna(0)
        y = target_score

        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

        model = XGBRegressor(
            n_estimators=100,
            max_depth=4,
            learning_rate=0.05,
            subsample=0.8,
            random_state=42
        )
        model.fit(X_train, y_train)

        preds = model.predict(X_test)
        rmse = float(np.sqrt(mean_squared_error(y_test, preds)))
        r2 = float(r2_score(y_test, preds))
        print(f"  ✓ Credit Model RMSE: {rmse:.2f}, R2 Score: {r2:.4f}")

        # Train SHAP explainer
        explainer = shap.TreeExplainer(model)

        # Save artifacts
        joblib.dump(model, os.path.join(self.artifacts_dir, "credit_model.joblib"))
        joblib.dump(explainer, os.path.join(self.artifacts_dir, "credit_explainer.joblib"))
        with open(os.path.join(self.artifacts_dir, "credit_features.json"), "w") as f:
            json.dump(FEATURE_COLUMNS, f)

        return {"rmse": rmse, "r2": r2}

    def run_training_pipeline(self):
        etl = ETLPipeline()
        unified_df = etl.run()
        
        feature_matrix = build_feature_matrix(unified_df, etl.users_df)
        print(f"✓ Feature Matrix Built for {len(feature_matrix)} users across {len(FEATURE_COLUMNS)} features.")

        fraud_metrics = self.train_fraud_model(unified_df)
        credit_metrics = self.train_credit_model(feature_matrix, etl.users_df)

        metrics = {
            "fraud": fraud_metrics,
            "credit": credit_metrics,
            "num_users": len(feature_matrix),
            "num_transactions": len(unified_df)
        }
        with open(os.path.join(self.artifacts_dir, "model_metrics.json"), "w") as f:
            json.dump(metrics, f, indent=2)

        print("🎉 Model Training Pipeline Completed Successfully!")
        return metrics

if __name__ == "__main__":
    trainer = ModelTrainer()
    trainer.run_training_pipeline()
