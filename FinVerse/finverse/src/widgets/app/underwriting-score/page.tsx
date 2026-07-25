'use client';
import React from 'react';
import UnderwritingScoreWidget from '../../underwriting-score/index';

export default function Page() {
  return <UnderwritingScoreWidget data={{
    'Income Velocity': 85,
    'Income Stability': 0.92,
    'Fuel Expense Ratio': 0.25,
    'Cash Flow Trend': 'Positive (+18%)',
    'Repayment Capability Score': 780,
    'Recommended Loan': 50000,
    'Risk Category': 'Low Risk'
  }} />;
}
