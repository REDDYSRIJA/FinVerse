'use client';
import React from 'react';
import FraudDashboardWidget from '../../fraud-dashboard/index';

export default function Page() {
  return <FraudDashboardWidget data={{
    'Transaction Hash': 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    'Duplicate Financing': 'None Detected',
    'GST Verification': 'Passed (Valid GSTIN)',
    'Logistics Match': 'Matched (E-waybill & Delivery Validated)',
    'Invoice Authenticity': '100% Authentic',
    'Fraud Risk Score': 12
  }} />;
}
