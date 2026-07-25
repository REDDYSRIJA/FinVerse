'use client';
import React from 'react';
import SuccessionDashboardWidget from '../../succession-dashboard/index';

export default function Page() {
  return <SuccessionDashboardWidget data={{
    "Nominee": 'Priya Sharma (Spouse)',
    "Assets Found": 3,
    "Insurance": '₹5,00,000 (Term Life)',
    "Provident Fund": '₹1,20,000 (EPFO)',
    "Deposits": '₹45,000 (HDFC Savings)',
    "Claim Status": 'Ready for One-Click Claim'
  }} />;
}
