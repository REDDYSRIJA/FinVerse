import os
import pandas as pd
from typing import Dict, Any

UPI_EXCEL_PATH = r"C:\Users\Srija\Downloads\FinVerse\FinVerse\datasets\UPI (1).xlsx"

class UPIAnalyticsEngine:
    def __init__(self, excel_path: str = UPI_EXCEL_PATH):
        self.excel_path = excel_path

    def load_data(self) -> pd.DataFrame:
        if not os.path.exists(self.excel_path):
            raise FileNotFoundError(f"UPI Excel file not found at {self.excel_path}")
        df = pd.read_excel(self.excel_path, sheet_name=0)
        df['Date'] = pd.to_datetime(df['Date'])
        return df

    def generate_ecosystem_analytics(self) -> Dict[str, Any]:
        df = self.load_data()

        # 1. Platform Comparison (Aggregated total volume & value per app)
        app_summary = df.groupby('Application Name').agg({
            'Total_Volume (Mn)': 'sum',
            'Total_Value (Cr)': 'sum'
        }).reset_index()

        # Sort by total volume top 10
        top_apps = app_summary.sort_values(by='Total_Volume (Mn)', ascending=False).head(10)
        
        # 2. Market Share Charts
        total_vol = top_apps['Total_Volume (Mn)'].sum()
        top_apps['Market_Share_Pct'] = (top_apps['Total_Volume (Mn)'] / total_vol * 100).round(2)

        # 3. Monthly UPI Growth & Volume Trends
        monthly_trends = df.groupby(df['Date'].dt.to_period('M')).agg({
            'Total_Volume (Mn)': 'sum',
            'Total_Value (Cr)': 'sum'
        }).reset_index()
        monthly_trends['Date'] = monthly_trends['Date'].astype(str)

        # Calculate month-over-month growth rate
        monthly_trends['Volume_Growth_Pct'] = monthly_trends['Total_Volume (Mn)'].pct_change() * 100
        monthly_trends['Volume_Growth_Pct'] = monthly_trends['Volume_Growth_Pct'].fillna(0.0).round(2)

        return {
            "monthly_trends": monthly_trends.to_dict(orient='records'),
            "market_share": top_apps[['Application Name', 'Total_Volume (Mn)', 'Total_Value (Cr)', 'Market_Share_Pct']].to_dict(orient='records'),
            "platform_comparison": app_summary.head(15).to_dict(orient='records'),
            "total_ecosystem_volume_mn": float(df['Total_Volume (Mn)'].sum()),
            "total_ecosystem_value_cr": float(df['Total_Value (Cr)'].sum())
        }

if __name__ == "__main__":
    engine = UPIAnalyticsEngine()
    analytics = engine.generate_ecosystem_analytics()
    print("✓ UPI Ecosystem Analytics generated successfully!")
    print(f"Total Volume: {analytics['total_ecosystem_volume_mn']} Mn transactions")
    print(f"Top 3 Market Shares: {analytics['market_share'][:3]}")
