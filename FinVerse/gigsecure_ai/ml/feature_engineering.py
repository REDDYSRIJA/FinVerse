import pandas as pd
import numpy as np
from typing import Dict, Any, List

FEATURE_COLUMNS = [
    'avg_daily_spending',
    'avg_daily_income',
    'weekly_spending',
    'monthly_spending',
    'income_stability',
    'expense_stability',
    'savings_behaviour',
    'merchant_diversity',
    'transaction_frequency',
    'avg_balance_estimate',
    'weekend_spending_ratio',
    'night_transaction_ratio',
    'high_value_txn_count',
    'failed_txn_ratio',
    'merchant_risk_score',
    'fraud_history_count',
    'customer_risk_index',
    'upi_usage_pattern_score',
    'transaction_velocity_max',
    'recency_days',
    'behavioural_score'
]

def engineer_user_features(user_id: str, user_tx_df: pd.DataFrame, user_info: pd.Series = None, merchants_df: pd.DataFrame = None) -> Dict[str, Any]:

    if user_tx_df.empty:
        return {col: 0.0 for col in FEATURE_COLUMNS}

    user_tx_df = user_tx_df.copy()
    user_tx_df['timestamp'] = pd.to_datetime(user_tx_df['timestamp'])
    
    # 1. Inflows vs Outflows
    # If transaction_type is 'credit' or receiver_type is 'user', treat as income, else expense
    is_credit = (user_tx_df['transaction_type'] == 'credit') | (user_tx_df['receiver_type'] == 'user')
    debits = user_tx_df[~is_credit]
    credits = user_tx_df[is_credit]

    # Time period in days
    min_date = user_tx_df['timestamp'].min()
    max_date = user_tx_df['timestamp'].max()
    days_span = max((max_date - min_date).days, 1)

    # Spending & Income
    total_spending = debits['amount'].sum()
    total_income = credits['amount'].sum() if not credits.empty else debits['amount'].sum() * 1.3 # estimate if debits only
    
    avg_daily_spending = total_spending / days_span
    avg_daily_income = total_income / days_span
    weekly_spending = avg_daily_spending * 7
    monthly_spending = avg_daily_spending * 30

    # Stability (coefficient of variation inverse)
    daily_debits = debits.groupby(debits['timestamp'].dt.date)['amount'].sum()
    daily_credits = credits.groupby(credits['timestamp'].dt.date)['amount'].sum() if not credits.empty else pd.Series([avg_daily_income])

    expense_stability = 1.0 / (1.0 + daily_debits.std() / (daily_debits.mean() + 1e-5)) if len(daily_debits) > 1 else 0.8
    income_stability = 1.0 / (1.0 + daily_credits.std() / (daily_credits.mean() + 1e-5)) if len(daily_credits) > 1 else 0.85

    # Savings behavior ratio (income - spending) / income
    savings_behaviour = float(np.clip((total_income - total_spending) / (total_income + 1e-5), 0.0, 1.0))

    # Merchant diversity
    merchant_diversity = len(user_tx_df['receiver_id'].unique())

    # Transaction frequency
    transaction_frequency = len(user_tx_df) / float(days_span)

    # Average Balance
    if 'balance_after_transaction' in user_tx_df.columns and user_tx_df['balance_after_transaction'].notnull().any():
        avg_balance_estimate = float(user_tx_df['balance_after_transaction'].mean())
    else:
        avg_balance_estimate = total_income * 0.25

    # Weekend & Night ratios
    weekend_count = user_tx_df['is_weekend'].sum() if 'is_weekend' in user_tx_df.columns else 0
    weekend_spending_ratio = weekend_count / float(len(user_tx_df))

    night_count = user_tx_df['is_night_transaction'].sum() if 'is_night_transaction' in user_tx_df.columns else 0
    night_transaction_ratio = night_count / float(len(user_tx_df))

    # High value transaction count (> 2000 INR)
    high_value_txn_count = len(user_tx_df[user_tx_df['amount'] > 2000])

    # Failed transaction ratio
    failed_count = len(user_tx_df[user_tx_df['status'].str.upper().isin(['FAILED', 'DECLINED', 'REJECTED'])]) if 'status' in user_tx_df.columns else 0
    failed_txn_ratio = failed_count / float(len(user_tx_df))

    # Merchant risk score
    merchant_risk_score = 0.15

    # Fraud history
    fraud_history_count = int(user_tx_df['is_fraud'].sum()) if 'is_fraud' in user_tx_df.columns else 0

    # Customer Risk Index
    is_high_risk = user_info.get('is_high_risk_user', 0) if user_info is not None else 0
    customer_risk_index = float(0.7 if is_high_risk == 1 else (0.3 if fraud_history_count > 0 else 0.1))

    # UPI Usage Pattern & Velocity
    upi_usage_pattern_score = float(user_info.get('user_loyalty_score', 0.85)) if user_info is not None else 0.85
    transaction_velocity_max = float(user_tx_df['transaction_velocity'].max()) if 'transaction_velocity' in user_tx_df.columns else 1.0

    # Recency
    ref_date = pd.Timestamp.now()
    recency_days = float((ref_date - max_date).days) if not pd.isnull(max_date) else 0.0

    # Behavioural score
    behavioural_score = float(np.clip(income_stability * 0.4 + (1 - failed_txn_ratio) * 0.4 + savings_behaviour * 0.2, 0.0, 1.0))

    return {
        'avg_daily_spending': float(avg_daily_spending),
        'avg_daily_income': float(avg_daily_income),
        'weekly_spending': float(weekly_spending),
        'monthly_spending': float(monthly_spending),
        'income_stability': float(income_stability),
        'expense_stability': float(expense_stability),
        'savings_behaviour': float(savings_behaviour),
        'merchant_diversity': float(merchant_diversity),
        'transaction_frequency': float(transaction_frequency),
        'avg_balance_estimate': float(avg_balance_estimate),
        'weekend_spending_ratio': float(weekend_spending_ratio),
        'night_transaction_ratio': float(night_transaction_ratio),
        'high_value_txn_count': float(high_value_txn_count),
        'failed_txn_ratio': float(failed_txn_ratio),
        'merchant_risk_score': float(merchant_risk_score),
        'fraud_history_count': float(fraud_history_count),
        'customer_risk_index': float(customer_risk_index),
        'upi_usage_pattern_score': float(upi_usage_pattern_score),
        'transaction_velocity_max': float(transaction_velocity_max),
        'recency_days': float(recency_days),
        'behavioural_score': float(behavioural_score)
    }

def build_feature_matrix(unified_df: pd.DataFrame, users_df: pd.DataFrame) -> pd.DataFrame:
    records = []
    for user_id, u_tx in unified_df.groupby('user_id'):
        user_info = users_df[users_df['user_id'] == user_id].iloc[0] if not users_df[users_df['user_id'] == user_id].empty else None
        feats = engineer_user_features(user_id, u_tx, user_info)
        feats['user_id'] = user_id
        records.append(feats)

    return pd.DataFrame(records)
