import React from 'react';

export default function RepaymentDashboardWidget({ data }: { data: any }) {
  const todaysPayment = data?.["Today's Payment"] ?? data?.todayPayment ?? 250;
  const remainingBalance = data?.["Remaining Balance"] ?? data?.balance ?? 8750;
  const isPaused = data?.["Paused?"] ?? (data?.paused ? 'Yes' : 'No');
  const reason = data?.["Reason"] ?? data?.reason ?? 'N/A';
  const nextDebit = data?.["Next Debit"] ?? '2026-07-27';
  const cashflowStatus = data?.["Cashflow Status"] ?? 'Healthy';

  return (
    <div style={{
      fontFamily: 'Inter, system-ui, sans-serif',
      background: 'linear-gradient(135deg, #1e1b4b 0%, #311b92 100%)',
      color: '#e0e7ff',
      padding: '24px',
      borderRadius: '16px',
      boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.4)',
      border: '1px solid rgba(129, 140, 248, 0.2)',
      maxWidth: '600px',
      margin: '0 auto'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <span style={{ fontSize: '12px', fontWeight: 600, color: '#a5b4fc', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Module C • Smart Micro-Repayments</span>
          <h2 style={{ fontSize: '22px', fontWeight: 700, margin: '4px 0 0 0', color: '#ffffff' }}>
            Repayment Schedule
          </h2>
        </div>
        <span style={{
          backgroundColor: isPaused === 'Yes' ? 'rgba(251, 191, 36, 0.15)' : 'rgba(52, 211, 153, 0.15)',
          color: isPaused === 'Yes' ? '#fbbf24' : '#34d399',
          padding: '6px 12px',
          borderRadius: '20px',
          fontSize: '12px',
          fontWeight: 700,
          border: `1px solid ${isPaused === 'Yes' ? 'rgba(251, 191, 36, 0.3)' : 'rgba(52, 211, 153, 0.3)'}`
        }}>
          {isPaused === 'Yes' ? 'Paused (Smart Delay)' : 'Active (UPI Autopay)'}
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px', marginBottom: '20px' }}>
        <div style={{ background: 'rgba(255,255,255,0.06)', padding: '18px', borderRadius: '12px' }}>
          <div style={{ fontSize: '12px', color: '#c7d2fe' }}>Today's Deductible</div>
          <div style={{ fontSize: '28px', fontWeight: 800, color: '#ffffff', marginTop: '4px' }}>₹{todaysPayment.toLocaleString()}</div>
        </div>
        <div style={{ background: 'rgba(255,255,255,0.06)', padding: '18px', borderRadius: '12px' }}>
          <div style={{ fontSize: '12px', color: '#c7d2fe' }}>Remaining Balance</div>
          <div style={{ fontSize: '28px', fontWeight: 800, color: '#a5b4fc', marginTop: '4px' }}>₹{remainingBalance.toLocaleString()}</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', background: 'rgba(0,0,0,0.2)', padding: '14px', borderRadius: '10px' }}>
        <div>
          <div style={{ fontSize: '11px', color: '#94a3b8' }}>Next Debit Date</div>
          <div style={{ fontSize: '13px', fontWeight: 600, color: '#f8fafc', marginTop: '2px' }}>{nextDebit}</div>
        </div>
        <div>
          <div style={{ fontSize: '11px', color: '#94a3b8' }}>Cashflow Status</div>
          <div style={{ fontSize: '13px', fontWeight: 600, color: '#34d399', marginTop: '2px' }}>{cashflowStatus}</div>
        </div>
        <div>
          <div style={{ fontSize: '11px', color: '#94a3b8' }}>Pause Reason</div>
          <div style={{ fontSize: '13px', fontWeight: 600, color: '#f1f5f9', marginTop: '2px' }}>{reason}</div>
        </div>
      </div>
    </div>
  );
}
