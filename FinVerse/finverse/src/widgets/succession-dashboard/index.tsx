import React from 'react';

export default function SuccessionDashboardWidget({ data }: { data: any }) {
  const nominee = data?.["Nominee"] ?? data?.nominee ?? 'Priya Sharma (Spouse)';
  const assetsFound = data?.["Assets Found"] ?? data?.assetsFound ?? 3;
  const insurance = data?.["Insurance"] ?? data?.insurance ?? '₹5,00,000 (Term Life)';
  const pf = data?.["Provident Fund"] ?? data?.pf ?? '₹1,20,000 (EPFO)';
  const deposits = data?.["Deposits"] ?? data?.deposits ?? '₹45,00,0 (HDFC Savings)';
  const claimStatus = data?.["Claim Status"] ?? data?.claimStatus ?? 'Ready for One-Click Claim';

  return (
    <div style={{
      fontFamily: 'Inter, system-ui, sans-serif',
      background: 'linear-gradient(135deg, #4c1d95 0%, #5b21b6 100%)',
      color: '#f3e8ff',
      padding: '24px',
      borderRadius: '16px',
      boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.4)',
      border: '1px solid rgba(192, 132, 252, 0.2)',
      maxWidth: '600px',
      margin: '0 auto'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <span style={{ fontSize: '12px', fontWeight: 600, color: '#ddd6fe', textTransform: 'uppercase', letterSpacing: '0.05em' }}>AI Autonomous Succession Rails</span>
          <h2 style={{ fontSize: '22px', fontWeight: 700, margin: '4px 0 0 0', color: '#ffffff' }}>
            Asset & Succession Vault
          </h2>
        </div>
        <span style={{ backgroundColor: 'rgba(52, 211, 153, 0.15)', color: '#34d399', padding: '6px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: 700, border: '1px solid rgba(52, 211, 153, 0.3)' }}>
          {claimStatus}
        </span>
      </div>

      <div style={{ background: 'rgba(255,255,255,0.08)', padding: '16px', borderRadius: '12px', marginBottom: '16px' }}>
        <div style={{ fontSize: '12px', color: '#ddd6fe' }}>Registered Nominee</div>
        <div style={{ fontSize: '18px', fontWeight: 700, color: '#ffffff', marginTop: '2px' }}>{nominee}</div>
        <div style={{ fontSize: '12px', color: '#c084fc', marginTop: '4px' }}>Verified Nominee Identification & Consent Protocol</div>
      </div>

      <div style={{ background: 'rgba(0,0,0,0.25)', borderRadius: '12px', padding: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#f3e8ff', margin: 0 }}>Discovered Financial Assets</h3>
          <span style={{ fontSize: '12px', color: '#c084fc', fontWeight: 700 }}>{assetsFound} Portfolios Located</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 12px', background: 'rgba(255,255,255,0.04)', borderRadius: '8px' }}>
            <span style={{ fontSize: '13px', color: '#e9d5ff' }}>🛡️ Life Insurance Policies</span>
            <span style={{ fontSize: '13px', fontWeight: 700, color: '#ffffff' }}>{insurance}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 12px', background: 'rgba(255,255,255,0.04)', borderRadius: '8px' }}>
            <span style={{ fontSize: '13px', color: '#e9d5ff' }}>🏛️ Provident Fund (EPFO / PPF)</span>
            <span style={{ fontSize: '13px', fontWeight: 700, color: '#ffffff' }}>{pf}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 12px', background: 'rgba(255,255,255,0.04)', borderRadius: '8px' }}>
            <span style={{ fontSize: '13px', color: '#e9d5ff' }}>🏦 Bank Deposits & Mutual Funds</span>
            <span style={{ fontSize: '13px', fontWeight: 700, color: '#ffffff' }}>{deposits}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
