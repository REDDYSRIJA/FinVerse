import React from 'react';

export default function UnderwritingScoreWidget({ data }: { data: any }) {
  const velocity = data?.['Income Velocity'] ?? data?.velocity ?? 85;
  const stability = data?.['Income Stability'] ?? data?.stability ?? 0.92;
  const fuelRatio = data?.['Fuel Expense Ratio'] ?? data?.expenseRatio ?? 0.25;
  const trend = data?.['Cash Flow Trend'] ?? 'Positive (+18%)';
  const score = data?.['Repayment Capability Score'] ?? data?.score ?? 780;
  const recLoan = data?.['Recommended Loan'] ?? data?.limit ?? 50000;
  const risk = data?.['Risk Category'] ?? 'Low Risk';

  return (
    <div style={{
      fontFamily: 'Inter, system-ui, sans-serif',
      background: 'linear-gradient(135deg, #065f46 0%, #064e3b 100%)',
      color: '#ecfdf5',
      padding: '24px',
      borderRadius: '16px',
      boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.4)',
      border: '1px solid rgba(52, 211, 153, 0.2)',
      maxWidth: '600px',
      margin: '0 auto'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <span style={{ fontSize: '12px', fontWeight: 600, color: '#a7f3d0', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Module A • Adaptive AI Underwriting</span>
          <h2 style={{ fontSize: '22px', fontWeight: 700, margin: '4px 0 0 0', color: '#ffffff' }}>
            Underwriting & Credit Score
          </h2>
        </div>
        <span style={{ backgroundColor: 'rgba(255, 255, 255, 0.15)', color: '#ffffff', padding: '6px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: 700 }}>
          {risk}
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(0,0,0,0.2)', padding: '20px', borderRadius: '12px', marginBottom: '20px' }}>
        <div>
          <div style={{ fontSize: '13px', color: '#a7f3d0' }}>Repayment Capability Score</div>
          <div style={{ fontSize: '36px', fontWeight: 800, color: '#ffffff', marginTop: '2px' }}>{score} <span style={{ fontSize: '14px', fontWeight: 400, color: '#6ee7b7' }}>/ 900</span></div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '13px', color: '#a7f3d0' }}>Recommended Credit Limit</div>
          <div style={{ fontSize: '24px', fontWeight: 700, color: '#34d399', marginTop: '2px' }}>₹{recLoan.toLocaleString()}</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
        <div style={{ background: 'rgba(255,255,255,0.08)', padding: '12px 16px', borderRadius: '10px' }}>
          <div style={{ fontSize: '12px', color: '#a7f3d0' }}>Income Velocity</div>
          <div style={{ fontSize: '16px', fontWeight: 700, marginTop: '2px' }}>{velocity} index</div>
        </div>
        <div style={{ background: 'rgba(255,255,255,0.08)', padding: '12px 16px', borderRadius: '10px' }}>
          <div style={{ fontSize: '12px', color: '#a7f3d0' }}>Income Stability</div>
          <div style={{ fontSize: '16px', fontWeight: 700, marginTop: '2px' }}>{(stability * 100).toFixed(0)}% Stable</div>
        </div>
        <div style={{ background: 'rgba(255,255,255,0.08)', padding: '12px 16px', borderRadius: '10px' }}>
          <div style={{ fontSize: '12px', color: '#a7f3d0' }}>Fuel Expense Ratio</div>
          <div style={{ fontSize: '16px', fontWeight: 700, marginTop: '2px' }}>{(fuelRatio * 100).toFixed(0)}% of income</div>
        </div>
        <div style={{ background: 'rgba(255,255,255,0.08)', padding: '12px 16px', borderRadius: '10px' }}>
          <div style={{ fontSize: '12px', color: '#a7f3d0' }}>Cashflow Trend</div>
          <div style={{ fontSize: '16px', fontWeight: 700, marginTop: '2px' }}>{trend}</div>
        </div>
      </div>
    </div>
  );
}
