import React, { useState } from 'react';
import { Landmark, CreditCard, Building } from 'lucide-react';
import { TableSearchFilter } from './TableSearchFilter';

const sampleLoans = [
  { id: 'LN-2026-101', customer: 'Apex Retail Solutions', amount: 500000, rate: '6.5%', status: 'Active' },
  { id: 'LN-2026-102', customer: 'Omega Enterprises', amount: 1200000, rate: '5.8%', status: 'Active' },
  { id: 'LN-2026-103', customer: 'Vertex Logistics', amount: 250000, rate: '7.2%', status: 'Pending Approval' },
  { id: 'LN-2026-104', customer: 'Acme Metal Supplies', amount: 850000, rate: '6.0%', status: 'Active' }
];

const sampleDeposits = [
  { id: 'DEP-2026-501', customer: 'Apex Retail Solutions', balance: 145000, type: 'Corporate Savings' },
  { id: 'DEP-2026-502', customer: 'Omega Enterprises', balance: 480000, type: 'Fixed Deposit (12M)' },
  { id: 'DEP-2026-503', customer: 'Vertex Logistics', balance: 62000, type: 'Current Account' },
  { id: 'DEP-2026-504', customer: 'Acme Metal Supplies', balance: 310000, type: 'Fixed Deposit (24M)' }
];

export const Banking = () => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredLoans = sampleLoans.filter(l => 
    l.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
    l.customer.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredDeposits = sampleDeposits.filter(d => 
    d.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
    d.customer.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="sap-banking space-y-6">
      <div className="sap-page-header">
        <div>
          <h1 className="sap-page-title">Banking & Capital Markets</h1>
          <p className="sap-page-subtitle">Corporate loan portfolios, liquidity management, and deposit account tracking</p>
        </div>
      </div>

      <TableSearchFilter 
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        placeholder="Search loan or deposit accounts..."
      />

      {/* 1. Loan Accounts Table */}
      <div className="sap-card p-0 overflow-hidden">
        <div className="p-4 bg-gray-50 border-b flex justify-between items-center">
          <h3 className="font-bold text-gray-800 text-sm flex items-center gap-2">
            <Landmark className="w-4 h-4 text-blue-600" />
            Corporate Credit & Loan Accounts Portfolio
          </h3>
        </div>
        <table className="sap-table">
          <thead>
            <tr>
              <th>Loan Account ID</th>
              <th>Customer / Entity</th>
              <th>Loan Principal ($)</th>
              <th>Interest Rate</th>
              <th className="text-right">Status</th>
            </tr>
          </thead>
          <tbody>
            {filteredLoans.map(l => (
              <tr key={l.id}>
                <td className="font-mono text-xs font-bold text-blue-700">{l.id}</td>
                <td className="font-semibold text-gray-800">{l.customer}</td>
                <td className="font-mono font-bold text-gray-900">${l.amount.toLocaleString()}</td>
                <td className="font-mono text-gray-600">{l.rate}</td>
                <td className="text-right">
                  <span className={`sap-status-pill ${l.status === 'Active' ? 'active' : 'upcoming'}`}>
                    {l.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 2. Deposit Accounts Table */}
      <div className="sap-card p-0 overflow-hidden">
        <div className="p-4 bg-gray-50 border-b flex justify-between items-center">
          <h3 className="font-bold text-gray-800 text-sm flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-green-600" />
            Corporate Deposit & Liquidity Accounts
          </h3>
        </div>
        <table className="sap-table">
          <thead>
            <tr>
              <th>Deposit Account ID</th>
              <th>Customer / Entity</th>
              <th>Current Balance ($)</th>
              <th>Account Type</th>
            </tr>
          </thead>
          <tbody>
            {filteredDeposits.map(d => (
              <tr key={d.id}>
                <td className="font-mono text-xs font-bold text-indigo-700">{d.id}</td>
                <td className="font-semibold text-gray-800">{d.customer}</td>
                <td className="font-mono font-bold text-green-800">${d.balance.toLocaleString()}</td>
                <td><span className="sap-tag">{d.type}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
