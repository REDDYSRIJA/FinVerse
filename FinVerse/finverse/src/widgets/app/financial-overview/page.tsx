'use client';
import React from 'react';
import FinancialOverviewWidget from '../../financial-overview/index';

export default function Page() {
  return <FinancialOverviewWidget data={{ inflow: 45000, outflow: 12000, net: 33000 }} />;
}
