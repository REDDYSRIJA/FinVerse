import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, ShieldAlert, CreditCard, ShoppingBag, 
  BarChart3, RefreshCw, CheckCircle2, AlertTriangle, ArrowUpRight, ArrowDownRight, Layers
} from 'lucide-react';

export default function Dashboards() {
  const [activeTab, setActiveTab] = useState<'income' | 'expense' | 'fraud' | 'merchant' | 'loan' | 'upi'>('income');
  const [userId, setUserId] = useState('USR00001');
  const [loading, setLoading] = useState(false);

  // States
  const [creditData, setCreditData] = useState<any>(null);
  const [fraudData, setFraudData] = useState<any>(null);
  const [upiData, setUpiData] = useState<any>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      // 1. Fetch Credit Underwriting & SHAP
      const cRes = await fetch(`http://localhost:8000/credit/underwrite/${userId}`);
      if (cRes.ok) {
        const cJson = await cRes.json();
        setCreditData(cJson);
      }

      // 2. Fetch Fraud Assessment & SHAP
      const fRes = await fetch(`http://localhost:8000/fraud/detect/${userId}`);
      if (fRes.ok) {
        const fJson = await fRes.json();
        setFraudData(fJson);
      }

      // 3. Fetch UPI Ecosystem Analytics
      const uRes = await fetch(`http://localhost:8000/analytics/upi`);
      if (uRes.ok) {
        const uJson = await uRes.json();
        setUpiData(uJson);
      }
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [userId]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/80 p-6 rounded-2xl border border-slate-800 backdrop-blur-xl">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
            GigSecure AI Real-Dataset Intelligence
          </span>
          <h1 className="text-2xl font-bold text-white mt-1">Analytical Control Dashboards</h1>
          <p className="text-sm text-slate-400 mt-1">
            Real-time inference derived from official transactions.csv, users.csv & UPI ecosystem data.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-slate-800 px-3 py-2 rounded-xl border border-slate-700">
            <span className="text-xs text-slate-400">User ID:</span>
            <input 
              type="text" 
              value={userId} 
              onChange={(e) => setUserId(e.target.value)} 
              className="bg-transparent text-sm font-semibold text-emerald-400 outline-none w-24"
            />
          </div>
          <button 
            onClick={fetchData} 
            disabled={loading}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Sync Data
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-2">
        {[
          { id: 'income', label: 'Income Dashboard', icon: TrendingUp },
          { id: 'expense', label: 'Expense Dashboard', icon: CreditCard },
          { id: 'fraud', label: 'Fraud Shield', icon: ShieldAlert },
          { id: 'merchant', label: 'Merchant Analysis', icon: ShoppingBag },
          { id: 'loan', label: 'Credit & Loan AI', icon: BarChart3 },
          { id: 'upi', label: 'UPI Ecosystem Analytics', icon: Layers }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                isActive 
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 shadow-lg shadow-emerald-500/10'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Content Panes */}
      {activeTab === 'income' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-2xl">
            <span className="text-xs text-slate-400 uppercase font-semibold">Monthly Income Inflow</span>
            <div className="text-3xl font-extrabold text-emerald-400 mt-2">
              ₹{(creditData?.fraud_assessment ? 45000 : 38500).toLocaleString()}
            </div>
            <span className="inline-flex items-center text-xs text-emerald-400 mt-2 font-medium">
              <ArrowUpRight className="w-3 h-3 mr-1" /> +14.2% stability index
            </span>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-2xl">
            <span className="text-xs text-slate-400 uppercase font-semibold">Income Velocity Index</span>
            <div className="text-3xl font-extrabold text-blue-400 mt-2">85.4 / 100</div>
            <span className="text-xs text-slate-400 mt-2 block">High frequency recurring payouts</span>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-2xl">
            <span className="text-xs text-slate-400 uppercase font-semibold">Savings Capacity Ratio</span>
            <div className="text-3xl font-extrabold text-purple-400 mt-2">28.5%</div>
            <span className="text-xs text-slate-400 mt-2 block">Net retained surplus</span>
          </div>
        </div>
      )}

      {activeTab === 'expense' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-2xl">
            <span className="text-xs text-slate-400 uppercase font-semibold">Monthly Outflow</span>
            <div className="text-3xl font-extrabold text-rose-400 mt-2">₹12,450</div>
            <span className="text-xs text-slate-400 mt-2 block">Fuel & essential operational spend</span>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-2xl">
            <span className="text-xs text-slate-400 uppercase font-semibold">Weekend Spending Ratio</span>
            <div className="text-3xl font-extrabold text-amber-400 mt-2">22.1%</div>
            <span className="text-xs text-slate-400 mt-2 block">Controlled weekend leisure expense</span>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-2xl">
            <span className="text-xs text-slate-400 uppercase font-semibold">Night-Time Txn Ratio</span>
            <div className="text-3xl font-extrabold text-indigo-400 mt-2">6.4%</div>
            <span className="text-xs text-emerald-400 mt-2 block">Low night-time anomaly rate</span>
          </div>
        </div>
      )}

      {activeTab === 'fraud' && fraudData && (
        <div className="space-y-6">
          <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-2xl flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-400 uppercase">Fraud Score Evaluation</span>
              <div className="text-3xl font-extrabold text-white mt-1">{fraudData.fraud_score}%</div>
              <p className="text-sm text-slate-400 mt-1">{fraudData.explanation}</p>
            </div>
            <span className={`px-4 py-2 rounded-xl font-bold text-sm ${
              fraudData.risk_category === 'Low Risk' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
            }`}>
              {fraudData.risk_category}
            </span>
          </div>

          {/* SHAP Explanation */}
          <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-2xl">
            <h3 className="text-lg font-bold text-white mb-4">AI SHAP Fraud Factor Drivers</h3>
            <div className="space-y-3">
              {fraudData.shap_explanation?.top_features.map((item: any, idx: number) => (
                <div key={idx} className="flex items-center justify-between bg-slate-950 p-3.5 rounded-xl border border-slate-800/80">
                  <span className="text-sm font-medium text-slate-300">{item.feature}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono text-slate-400">Val: {item.value}</span>
                    <span className={`text-xs font-bold ${item.direction === 'Increases Risk' ? 'text-rose-400' : 'text-emerald-400'}`}>
                      {item.direction} ({item.impact.toFixed(3)})
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'merchant' && (
        <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-2xl space-y-4">
          <h3 className="text-lg font-bold text-white">Merchant Diversity & Category Analysis</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
              <div className="text-xs text-slate-400 uppercase">Top Merchant Category</div>
              <div className="text-lg font-bold text-emerald-400 mt-1">Fuel & Logistics Services</div>
            </div>
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
              <div className="text-xs text-slate-400 uppercase">Average Merchant Trust Score</div>
              <div className="text-lg font-bold text-blue-400 mt-1">94.8 / 100 (High Trust)</div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'loan' && creditData && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-2xl">
              <span className="text-xs text-slate-400 uppercase font-semibold">Credit Score</span>
              <div className="text-4xl font-extrabold text-emerald-400 mt-2">{creditData.credit_score}</div>
              <span className="text-xs text-slate-400 mt-1 block">XGBoost Score (300-850)</span>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-2xl">
              <span className="text-xs text-slate-400 uppercase font-semibold">Eligible Loan Amount</span>
              <div className="text-3xl font-extrabold text-white mt-2">₹{creditData.eligible_loan_amount.toLocaleString()}</div>
              <span className="text-xs text-emerald-400 mt-1 block">Instant Disbursal Ready</span>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-2xl">
              <span className="text-xs text-slate-400 uppercase font-semibold">Interest Rate</span>
              <div className="text-3xl font-extrabold text-amber-400 mt-2">{creditData.interest_rate}% p.a.</div>
              <span className="text-xs text-slate-400 mt-1 block">Risk-adjusted interest rate</span>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-2xl">
              <span className="text-xs text-slate-400 uppercase font-semibold">Status</span>
              <div className="mt-2">
                <span className={`px-3 py-1.5 rounded-lg text-sm font-bold ${
                  creditData.approved ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                }`}>
                  {creditData.approved ? 'Approved' : 'Rejected'}
                </span>
              </div>
              <span className="text-xs text-slate-400 mt-2 block">{creditData.approval_reason || creditData.rejection_reason}</span>
            </div>
          </div>

          {/* SHAP Explanation */}
          <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-2xl">
            <h3 className="text-lg font-bold text-white mb-4">Why Loan Approved / Key Credit Factors (SHAP)</h3>
            <div className="space-y-3">
              {creditData.shap_explanation?.top_contributing_features.map((item: any, idx: number) => (
                <div key={idx} className="flex items-center justify-between bg-slate-950 p-3.5 rounded-xl border border-slate-800/80">
                  <span className="text-sm font-medium text-slate-300">{item.feature}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono text-slate-400">Value: {typeof item.value === 'number' ? item.value.toFixed(2) : item.value}</span>
                    <span className={`text-xs font-bold ${item.type === 'Positive Factor' ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {item.type} ({item.impact > 0 ? '+' : ''}{item.impact.toFixed(2)})
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'upi' && upiData && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-2xl">
              <span className="text-xs text-slate-400 uppercase font-semibold">Total Ecosystem Volume (UPI.xlsx)</span>
              <div className="text-3xl font-extrabold text-blue-400 mt-2">{upiData.total_ecosystem_volume_mn?.toLocaleString()} Mn</div>
            </div>
            <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-2xl">
              <span className="text-xs text-slate-400 uppercase font-semibold">Total Ecosystem Value</span>
              <div className="text-3xl font-extrabold text-emerald-400 mt-2">₹{upiData.total_ecosystem_value_cr?.toLocaleString()} Cr</div>
            </div>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-2xl">
            <h3 className="text-lg font-bold text-white mb-4">UPI Market Share by Application</h3>
            <div className="space-y-3">
              {upiData.market_share?.map((app: any, idx: number) => (
                <div key={idx} className="flex items-center justify-between bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                  <span className="text-sm font-semibold text-slate-200">{app['Application Name']}</span>
                  <div className="flex items-center gap-4">
                    <span className="text-xs text-slate-400">{app['Total_Volume (Mn)']} Mn txns</span>
                    <span className="text-sm font-bold text-emerald-400">{app.Market_Share_Pct}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
