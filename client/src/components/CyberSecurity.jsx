import React, { useState } from 'react';
import { 
  ShieldAlert, 
  ShieldCheck, 
  AlertTriangle, 
  Lock, 
  FileText,
  CheckCircle2
} from 'lucide-react';
import { TableSearchFilter } from './TableSearchFilter';

const sampleSecurityRisks = [
  { id: 1, name: 'SOD-ACCESS-01', title: 'Dual Role Conflict: PR Creator & PO Approver', category: 'Access Control', severity: 'High', status: 'Mitigated' },
  { id: 2, name: 'PRIV-DATA-02', title: 'Unencrypted Vendor Bank Details Transmission', category: 'Data Privacy', severity: 'High', status: 'Mitigated' },
  { id: 3, name: 'NET-SEC-03', title: 'Unauthenticated REST Endpoint Scanning', category: 'Network', severity: 'Medium', status: 'Open' },
  { id: 4, name: 'ACCESS-04', title: 'Overprivileged Financial Controller Admin Privileges', category: 'Access Control', severity: 'Medium', status: 'Open' },
  { id: 5, name: 'PRIV-DATA-05', title: 'Customer Credit Limit Exceeded Exposure', category: 'Data Privacy', severity: 'Low', status: 'Mitigated' },
  { id: 6, name: 'AUDIT-SEC-06', title: 'Stale User Session Tokens Active Beyond 24 Hours', category: 'Access Control', severity: 'Low', status: 'Open' }
];

export const CyberSecurity = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const filteredRisks = sampleSecurityRisks.filter(r => {
    if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        r.name.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.severity.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const highCount = sampleSecurityRisks.filter(r => r.severity === 'High').length;
  const medCount = sampleSecurityRisks.filter(r => r.severity === 'Medium').length;
  const lowCount = sampleSecurityRisks.filter(r => r.severity === 'Low').length;
  const mitigatedCount = sampleSecurityRisks.filter(r => r.status === 'Mitigated').length;

  return (
    <div className="sap-cyber-security space-y-6">
      <div className="sap-page-header">
        <div>
          <h1 className="sap-page-title">Cyber Security & Access Risk Governance</h1>
          <p className="sap-page-subtitle">Continuous threat monitoring, data privacy controls, and privilege audit</p>
        </div>
      </div>

      <div className="sap-stats-grid">
        <div className="sap-stat-card">
          <div className="sap-stat-card-header">
            <span className="sap-stat-title">Total Security Risks</span>
            <div className="sap-stat-icon-wrapper blue"><Lock className="w-5 h-5" /></div>
          </div>
          <div className="sap-stat-value">{sampleSecurityRisks.length}</div>
          <span className="sap-stat-subtext">Monitored Vectors</span>
        </div>

        <div className="sap-stat-card">
          <div className="sap-stat-card-header">
            <span className="sap-stat-title">High Severity</span>
            <div className="sap-stat-icon-wrapper purple"><AlertTriangle className="w-5 h-5" /></div>
          </div>
          <div className="sap-stat-value text-red-600 font-extrabold">{highCount}</div>
          <span className="sap-stat-subtext">Critical Threats</span>
        </div>

        <div className="sap-stat-card">
          <div className="sap-stat-card-header">
            <span className="sap-stat-title">Medium / Low Severity</span>
            <div className="sap-stat-icon-wrapper amber"><ShieldAlert className="w-5 h-5" /></div>
          </div>
          <div className="sap-stat-value">{medCount + lowCount}</div>
          <span className="sap-stat-subtext">Moderate Exposure</span>
        </div>

        <div className="sap-stat-card">
          <div className="sap-stat-card-header">
            <span className="sap-stat-title">Mitigated Controls</span>
            <div className="sap-stat-icon-wrapper green"><ShieldCheck className="w-5 h-5" /></div>
          </div>
          <div className="sap-stat-value text-green-600 font-bold">{mitigatedCount}</div>
          <span className="sap-stat-subtext">Resolved Risks</span>
        </div>
      </div>

      <div className="sap-card p-0 overflow-hidden">
        <TableSearchFilter 
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          placeholder="Search security risks by name, category, severity..."
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          statusOptions={['Open', 'Mitigated']}
        />

        <table className="sap-table">
          <thead>
            <tr>
              <th>Risk ID</th>
              <th>Threat / Risk Title</th>
              <th>Category</th>
              <th>Severity</th>
              <th className="text-right">Risk Status</th>
            </tr>
          </thead>
          <tbody>
            {filteredRisks.map((r) => (
              <tr key={r.id}>
                <td className="font-mono text-xs font-bold text-blue-700">{r.name}</td>
                <td className="font-medium text-gray-800">{r.title}</td>
                <td><span className="sap-tag">{r.category}</span></td>
                <td>
                  <span className={`sap-status-pill ${r.severity === 'High' ? 'inactive bg-red-100 text-red-700' : r.severity === 'Medium' ? 'amber' : 'upcoming'}`}>
                    {r.severity}
                  </span>
                </td>
                <td className="text-right">
                  <span className={`sap-status-pill ${r.status === 'Mitigated' ? 'active' : 'upcoming'}`}>
                    {r.status === 'Mitigated' && <CheckCircle2 className="w-3 h-3 mr-1 inline" />}
                    {r.status}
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
