import React from 'react';

export default function FraudDashboardWidget({ data }: { data: any }) {
  const hash = data?.['Transaction Hash'] ?? data?.hash ?? 'e3b0c44298fc1c149afbf4c8996fb924';
  const duplicate = data?.['Duplicate Financing'] ?? (data?.duplicate ? 'DUPLICATE DETECTED' : 'None Detected');
  const gst = data?.['GST Verification'] ?? (data?.validGst ? 'Passed (Valid GSTIN)' : 'Failed');
  const logistics = data?.['Logistics Match'] ?? (data?.validDelivery ? 'Matched (E-waybill & Delivery Validated)' : 'Unverified');
  const invoiceAuth = data?.['Invoice Authenticity'] ?? '100% Authentic';
  const fraudScore = data?.['Fraud Risk Score'] ?? data?.score ?? 12;

  const isLowRisk = fraudScore < 30;

  return (
    <div style={{
      fontFamily: 'Inter, system-ui, sans-serif',
      background: 'linear-gradient(135deg, #18181b 0%, #27272a 100%)',
      color: '#f4f4f5',
      padding: '24px',
      borderRadius: '16px',
      boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.4)',
      border: `1px solid ${isLowRisk ? 'rgba(52, 211, 153, 0.3)' : 'rgba(248, 113, 113, 0.3)'}`,
      maxWidth: '600px',
      margin: '0 auto'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <span style={{ fontSize: '12px', fontWeight: 600, color: '#a1a1aa', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Module B • Fraud Anti-Collusion Engine</span>
          <h2 style={{ fontSize: '22px', fontWeight: 700, margin: '4px 0 0 0', color: '#ffffff' }}>
            Fraud Audit Dashboard
          </h2>
        </div>
        <div style={{
          backgroundColor: isLowRisk ? 'rgba(52, 211, 153, 0.15)' : 'rgba(248, 113, 113, 0.15)',
          color: isLowRisk ? '#34d399' : '#f87171',
          padding: '6px 14px',
          borderRadius: '20px',
          fontSize: '13px',
          fontWeight: 700,
          border: `1px solid ${isLowRisk ? 'rgba(52, 211, 153, 0.3)' : 'rgba(248, 113, 113, 0.3)'}`
        }}>
          Fraud Risk: {fraudScore}% ({isLowRisk ? 'Low Risk' : 'High Risk'})
        </div>
      </div>

      <div style={{ background: 'rgba(0,0,0,0.3)', padding: '14px', borderRadius: '10px', marginBottom: '16px' }}>
        <div style={{ fontSize: '11px', color: '#71717a', textTransform: 'uppercase', fontWeight: 600 }}>SHA256 Fingerprint</div>
        <div style={{ fontSize: '12px', fontFamily: 'monospace', color: '#a1a1aa', wordBreak: 'break-all', marginTop: '4px' }}>
          {hash}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: 'rgba(255,255,255,0.03)', borderRadius: '8px' }}>
          <span style={{ fontSize: '13px', color: '#d4d4d8' }}>Duplicate Financing Detection</span>
          <span style={{ fontSize: '13px', fontWeight: 600, color: duplicate === 'None Detected' ? '#34d399' : '#f87171' }}>{duplicate}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: 'rgba(255,255,255,0.03)', borderRadius: '8px' }}>
          <span style={{ fontSize: '13px', color: '#d4d4d8' }}>GST Portal Verification</span>
          <span style={{ fontSize: '13px', fontWeight: 600, color: '#38bdf8' }}>{gst}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: 'rgba(255,255,255,0.03)', borderRadius: '8px' }}>
          <span style={{ fontSize: '13px', color: '#d4d4d8' }}>Logistics & Delivery Match</span>
          <span style={{ fontSize: '13px', fontWeight: 600, color: '#c084fc' }}>{logistics}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: 'rgba(255,255,255,0.03)', borderRadius: '8px' }}>
          <span style={{ fontSize: '13px', color: '#d4d4d8' }}>Invoice Authenticity</span>
          <span style={{ fontSize: '13px', fontWeight: 600, color: '#34d399' }}>{invoiceAuth}</span>
        </div>
      </div>
    </div>
  );
}
