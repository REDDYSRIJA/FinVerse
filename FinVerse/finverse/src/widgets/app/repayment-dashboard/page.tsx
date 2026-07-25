'use client';
import React from 'react';
import RepaymentDashboardWidget from '../../repayment-dashboard/index';

export default function Page() {
  return <RepaymentDashboardWidget data={{
    "Today's Payment": 250,
    "Remaining Balance": 8750,
    "Paused?": 'No',
    "Reason": 'N/A',
    "Next Debit": '2026-07-27',
    "Cashflow Status": 'Healthy'
  }} />;
}
