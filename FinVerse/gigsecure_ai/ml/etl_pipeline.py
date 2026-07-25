import os
import sys
import pandas as pd
import numpy as np
import sqlite3
import json

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')

DATASETS_DIR = r"C:\Users\Srija\Downloads\FinVerse\FinVerse\datasets"
DB_PATH = r"C:\Users\Srija\Downloads\FinVerse\FinVerse\gigsecure_ai\gigsecure.db"

class ETLPipeline:
    def __init__(self, datasets_dir: str = DATASETS_DIR, db_path: str = DB_PATH):
        self.datasets_dir = datasets_dir
        self.db_path = db_path
        self.users_df = None
        self.merchants_df = None
        self.transactions_df = None
        self.fraud_df = None
        self.data_dict_df = None

    def load_raw_data(self):
        print("[ETL] Loading raw CSV datasets...")
        self.users_df = pd.read_csv(os.path.join(self.datasets_dir, "users.csv"))
        self.merchants_df = pd.read_csv(os.path.join(self.datasets_dir, "merchants.csv"))
        self.transactions_df = pd.read_csv(os.path.join(self.datasets_dir, "transactions.csv"))
        self.fraud_df = pd.read_csv(os.path.join(self.datasets_dir, "fraud_labels-selected-columns.csv"))
        self.data_dict_df = pd.read_csv(os.path.join(self.datasets_dir, "data_dictionary.csv"))
        print(f"✓ Raw Users: {len(self.users_df)} rows")
        print(f"✓ Raw Merchants: {len(self.merchants_df)} rows")
        print(f"✓ Raw Transactions: {len(self.transactions_df)} rows")
        print(f"✓ Raw Fraud Labels: {len(self.fraud_df)} rows")

    def clean_and_validate(self):
        print("🧼 Cleaning & validating data...")
        # 1. Handle missing values
        self.users_df['kyc_status'] = self.users_df['kyc_status'].fillna('Not Verified')
        self.users_df['linked_bank_count'] = self.users_df['linked_bank_count'].fillna(1).astype(int)
        
        self.merchants_df['merchant_category'] = self.merchants_df['merchant_category'].fillna('Other')
        self.merchants_df['rating'] = self.merchants_df['rating'].fillna(4.0)

        self.transactions_df['status'] = self.transactions_df['status'].fillna('SUCCESS')
        self.transactions_df['payment_app'] = self.transactions_df['payment_app'].fillna('GPay')
        self.transactions_df['timestamp'] = pd.to_datetime(self.transactions_df['timestamp'])

        # 2. Deduplicate
        self.users_df = self.users_df.drop_duplicates(subset=['user_id'])
        self.merchants_df = self.merchants_df.drop_duplicates(subset=['merchant_id'])
        self.transactions_df = self.transactions_df.drop_duplicates(subset=['transaction_id'])

        # 3. Categorical normalization
        self.users_df['city'] = self.users_df['city'].str.strip()
        self.merchants_df['merchant_category'] = self.merchants_df['merchant_category'].str.strip()
        print("✓ Data cleaned & validated successfully.")

    def create_unified_analytical_dataset(self) -> pd.DataFrame:
        print("🔗 Building unified relational dataset...")
        # Join Transactions -> Users
        tx_user = pd.merge(
            self.transactions_df,
            self.users_df[['user_id', 'age_group', 'city', 'kyc_status', 'account_age_days', 'linked_bank_count', 'is_high_risk_user']],
            on='user_id',
            how='left',
            suffixes=('', '_user')
        )

        # Join -> Merchants (on receiver_id = merchant_id)
        tx_user_merch = pd.merge(
            tx_user,
            self.merchants_df[['merchant_id', 'merchant_name', 'merchant_category', 'merchant_size', 'rating']],
            left_on='receiver_id',
            right_on='merchant_id',
            how='left'
        )

        # Join -> Fraud Labels (on transaction_id)
        unified_df = pd.merge(
            tx_user_merch,
            self.fraud_df[['transaction_id', 'is_fraud', 'new_device_flag', 'ip_location_mismatch', 'failed_attempts_last_24h', 'transaction_velocity']],
            on='transaction_id',
            how='left',
            suffixes=('', '_fraud_label')
        )

        print(f"✓ Unified analytical dataset created: {len(unified_df)} rows, {len(unified_df.columns)} columns")
        return unified_df

    def ingest_to_sqlite(self, unified_df: pd.DataFrame):
        print(f"💾 Ingesting data into SQLite database at {self.db_path}...")
        os.makedirs(os.path.dirname(self.db_path), exist_ok=True)
        conn = sqlite3.connect(self.db_path)
        
        self.users_df.to_sql('users', conn, if_exists='replace', index=False)
        self.merchants_df.to_sql('merchants', conn, if_exists='replace', index=False)
        
        # Convert timestamp to string for sqlite compatibility
        tx_to_save = self.transactions_df.copy()
        tx_to_save['timestamp'] = tx_to_save['timestamp'].astype(str)
        tx_to_save.to_sql('transactions', conn, if_exists='replace', index=False)
        
        self.fraud_df.to_sql('fraud_labels', conn, if_exists='replace', index=False)
        
        unified_to_save = unified_df.copy()
        unified_to_save['timestamp'] = unified_to_save['timestamp'].astype(str)
        unified_to_save.to_sql('unified_analytical', conn, if_exists='replace', index=False)

        conn.close()
        print("✓ SQLite database populated cleanly.")

    def run(self):
        self.load_raw_data()
        self.clean_and_validate()
        unified_df = self.create_unified_analytical_dataset()
        self.ingest_to_sqlite(unified_df)
        return unified_df

if __name__ == "__main__":
    pipeline = ETLPipeline()
    pipeline.run()
