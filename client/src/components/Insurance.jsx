import React, { useState } from 'react';
import { ShieldCheck, FileCheck, AlertCircle } from 'lucide-react';
import { TableSearchFilter } from './TableSearchFilter';

const samplePolicies = [
  { id: 'POL-2026-801', holder: 'Apex Retail Solutions', type: 'General Liability', premium: 12500, status: 'Active' },
  { id: 'POL-2026-802', holder: 'Omega Enterprises', type: 'Property & Asset', premium: 28000, status: 'Active' },
  { id: 'POL-2026-803', holder: 'Vertex Logistics', type: 'Fleet & Transit', premium: 18500, status: 'Lapsed' },
  { id: 'POL-2026-804', holder: 'Acme Metal Supplies', type: 'Workmen Compensation', premium: 9500, status: 'Active' }
];

const sampleClaims = [
  { id: 'CLM-2026-901', policyId: 'POL-2026-802', amount: 45000, status: 'Approved' },
  { id: 'CLM-2026-902', policyId: 'POL-2026-803', amount: 12000, status: 'Rejected' },
  { id: 'CLM-2026-903', policyId: 'POL-2026-801', amount: 8500, status: 'Filed' }
];

export const Insurance = () => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredPolicies = samplePolicies.filter(p => 
    p.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.holder.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredClaims = sampleClaims.filter(c => 
    c.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.policyId.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="sap-insurance space-y-6">
      <div className="sap-page-header">
        <div>
          <h1 className="sap-page-title">Insurance Transformation</h1>
          <p className="sap-page-subtitle">Commercial policy administration, underwriting risk exposure, and claims processing</p>
        </div>
      </div>

      <TableSearchFilter 
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        placeholder="Search policies or claims..."
      />

      {/* 1. Policies Table */}
      <div className="sap-card p-0 overflow-hidden">
        <div className="p-4 bg-gray-50 border-b flex justify-between items-center">
          <h3 className="font-bold text-gray-800 text-sm flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-blue-600" />
            Active Commercial Insurance Policies
          </h3>
        </div>
        <table className="sap-table">
          <thead>
            <tr>
              <th>Policy ID</th>
              <th>Policyholder</th>
              <th>Insurance Category</th>
              <th>Annual Premium ($)</th>
              <th className="text-right">Policy Status</th>
            </tr>
          </thead>
          <tbody>
            {filteredPolicies.map(p => (
              <tr key={p.id}>
                <td className="font-mono text-xs font-bold text-blue-700">{p.id}</td>
                <td className="font-semibold text-gray-800">{p.holder}</td>
                <td><span className="sap-tag">{p.type}</span></td>
                <td className="font-mono font-bold">${p.premium.toLocaleString()}</td>
                <td className="text-right">
                  <span className={`sap-status-pill ${p.status === 'Active' ? 'active' : 'inactive'}`}>
                    {p.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 2. Claims Table */}
      <div className="sap-card p-0 overflow-hidden">
        <div className="p-4 bg-gray-50 border-b flex justify-between items-center">
          <h3 className="font-bold text-gray-800 text-sm flex items-center gap-2">
            <FileCheck className="w-4 h-4 text-purple-600" />
            Insurance Claims Management
          </h3>
        </div>
        <table className="sap-table">
          <thead>
            <tr>
              <th>Claim ID</th>
              <th>Linked Policy ID</th>
              <th>Claim Amount ($)</th>
              <th className="text-right">Claim Status</th>
            </tr>
          </thead>
          <tbody>
            {filteredClaims.map(c => (
              <tr key={c.id}>
                <td className="font-mono text-xs font-bold text-purple-700">{c.id}</td>
                <td className="font-mono text-xs text-gray-500">{c.policyId}</td>
                <td className="font-mono font-bold text-gray-900">${c.amount.toLocaleString()}</td>
                <td className="text-right">
                  <span className={`sap-status-pill ${c.status === 'Approved' ? 'active' : c.status === 'Rejected' ? 'inactive' : 'amber'}`}>
                    {c.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
