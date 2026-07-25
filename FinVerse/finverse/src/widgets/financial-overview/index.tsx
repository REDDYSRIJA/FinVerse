import React from 'react';

export default function FinancialOverviewWidget({ data }: { data: any }) {
  const inflow = data?.inflow ?? data?.totalInflow ?? 45000;
  const outflow = data?.outflow ?? data?.totalOutflow ?? 12000;
  const net = data?.net ?? (inflow - outflow);
  const accounts = data?.accounts || [
    { bank: 'HDFC Bank', accNo: '•••• 4821', type: 'Savings', balance: 34500 },
    { bank: 'ICICI Bank', accNo: '•••• 8912', type: 'Current', balance: 10500 }
  ];

  return (
    <div style={{
      fontFamily: 'Inter, system-ui, sans-serif',
      background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)',
      color: '#f8fafc',
      padding: '24px',
      borderRadius: '16px',
      boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.4)',
      border: '1px solid rgba(255, 255, 255, 0.1)',
      maxWidth: '600px',
      margin: '0 auto'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <span style={{ fontSize: '12px', fontWeight: 600, color: '#818cf8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>FinVerse AA Rails</span>
          <h2 style={{ fontSize: '22px', fontWeight: 700, margin: '4px 0 0 0', background: 'linear-gradient(to right, #ffffff, #c7d2fe)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Financial Overview
          </h2>
        </div>
        <span style={{ backgroundColor: 'rgba(52, 211, 153, 0.15)', color: '#34d399', padding: '6px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: 600, border: '1px solid rgba(52, 211, 153, 0.3)' }}>
          ● Live Sync
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '24px' }}>
        <div style={{ background: 'rgba(255, 255, 255, 0.05)', padding: '16px', borderRadius: '12px', backdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.05)' }}>
          <div style={{ fontSize: '12px', color: '#94a3b8' }}>Monthly Inflow</div>
          <div style={{ fontSize: '20px', fontWeight: 700, color: '#34d399', marginTop: '4px' }}>₹{inflow.toLocaleString()}</div>
        </div>
        <div style={{ background: 'rgba(255, 255, 255, 0.05)', padding: '16px', borderRadius: '12px', backdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.05)' }}>
          <div style={{ fontSize: '12px', color: '#94a3b8' }}>Monthly Outflow</div>
          <div style={{ fontSize: '20px', fontWeight: 700, color: '#f87171', marginTop: '4px' }}>₹{outflow.toLocaleString()}</div>
        </div>
        <div style={{ background: 'rgba(129, 140, 248, 0.15)', padding: '16px', borderRadius: '12px', backdropFilter: 'blur(8px)', border: '1px solid rgba(129, 140, 248, 0.3)' }}>
          <div style={{ fontSize: '12px', color: '#c7d2fe' }}>Net Cashflow</div>
          <div style={{ fontSize: '20px', fontWeight: 700, color: '#a5b4fc', marginTop: '4px' }}>₹{net.toLocaleString()}</div>
        </div>
      </div>

      <div style={{ background: 'rgba(15, 23, 42, 0.6)', borderRadius: '12px', padding: '16px', border: '1px solid rgba(255,255,255,0.05)' }}>
        <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#cbd5e1', marginBottom: '12px' }}>Connected Accounts (Sahamati AA)</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {accounts.map((acc: any, i: number) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: 'rgba(255,255,255,0.03)', borderRadius: '8px' }}>
              <div>
                <div style={{ fontSize: '14px', fontWeight: 600, color: '#f1f5f9' }}>{acc.bank}</div>
                <div style={{ fontSize: '12px', color: '#64748b' }}>{acc.accNo} • {acc.type}</div>
              </div>
              <div style={{ fontSize: '14px', fontWeight: 700, color: '#38bdf8' }}>₹{acc.balance.toLocaleString()}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
