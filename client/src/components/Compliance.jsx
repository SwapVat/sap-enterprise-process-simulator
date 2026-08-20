import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, 
  ShieldCheck, 
  CheckCircle2, 
  AlertTriangle, 
  FileText, 
  RefreshCw,
  UserX
} from 'lucide-react';
import { formatDocNumber } from '../utils/formatters';
import { TableSearchFilter } from './TableSearchFilter';
import { API_BASE } from '../config/apiConfig';

export const Compliance = () => {
  const [grcData, setGrcData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const fetchGrcAudit = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/grc/audit`);
      const data = await res.json();
      setGrcData(data);
    } catch (err) {
      console.error('Failed to fetch GRC audit data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGrcAudit();
  }, []);

  const filteredViolations = (grcData?.violations || []).filter(v => {
    if (statusFilter !== 'ALL' && v.doc_type !== statusFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const code = formatDocNumber(v.doc_type === 'Purchase Order' ? 'PO' : 'SO', v.doc_id);
      return (
        code.toLowerCase().includes(q) ||
        v.user_involved.toLowerCase().includes(q) ||
        v.doc_type.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="sap-compliance">
      <div className="sap-page-header">
        <div>
          <h1 className="sap-page-title">Compliance & Internal Controls (GRC)</h1>
          <p className="sap-page-subtitle">Governance, Risk, and Compliance — Segregation of Duties (SoD) audit dashboard</p>
        </div>
        <button className="sap-btn sap-btn-secondary text-xs" onClick={fetchGrcAudit}>
          <RefreshCw className="w-3.5 h-3.5 mr-1 inline" /> Re-run Compliance Audit
        </button>
      </div>

      {loading || !grcData ? (
        <div className="p-8 text-center text-gray-500">Scanning enterprise transactions for SoD risk...</div>
      ) : (
        <div className="space-y-6">
          <div className="sap-stats-grid">
            <div className="sap-stat-card">
              <div className="sap-stat-card-header">
                <span className="sap-stat-title">POs Checked</span>
                <div className="sap-stat-icon-wrapper blue"><FileText className="w-5 h-5" /></div>
              </div>
              <div className="sap-stat-value">{grcData.summary.total_pos_checked}</div>
              <span className="sap-stat-subtext">Purchase Orders Monitored</span>
            </div>

            <div className="sap-stat-card">
              <div className="sap-stat-card-header">
                <span className="sap-stat-title">SOs Checked</span>
                <div className="sap-stat-icon-wrapper green"><FileText className="w-5 h-5" /></div>
              </div>
              <div className="sap-stat-value">{grcData.summary.total_sos_checked}</div>
              <span className="sap-stat-subtext">Sales Orders Monitored</span>
            </div>

            <div className="sap-stat-card">
              <div className="sap-stat-card-header">
                <span className="sap-stat-title">SoD Violations Found</span>
                <div className={`sap-stat-icon-wrapper ${grcData.summary.violations_count > 0 ? 'purple' : 'green'}`}>
                  <UserX className="w-5 h-5" />
                </div>
              </div>
              <div className={`sap-stat-value ${grcData.summary.violations_count > 0 ? 'text-red-600' : 'text-green-600'}`}>
                {grcData.summary.violations_count}
              </div>
              <span className="sap-stat-subtext">Self-Approval Conflicts</span>
            </div>

            <div className="sap-stat-card">
              <div className="sap-stat-card-header">
                <span className="sap-stat-title">Compliance Rate</span>
                <div className="sap-stat-icon-wrapper amber"><ShieldCheck className="w-5 h-5" /></div>
              </div>
              <div className="sap-stat-value">{grcData.summary.compliance_rate}%</div>
              <span className="sap-stat-subtext">Clean Transactions</span>
            </div>
          </div>

          <div className="sap-card p-0 overflow-hidden">
            <div className="p-4 bg-gray-50 border-b flex justify-between items-center">
              <div>
                <h3 className="font-bold text-gray-800 text-base flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-red-600" />
                  Segregation of Duties (SoD) Violation Audit Trail
                </h3>
                <p className="text-xs text-gray-500">Flags transactions where creator matches approver</p>
              </div>
              <span className="sap-status-pill inactive text-xs">
                {grcData.summary.violations_count} Violations Detected
              </span>
            </div>

            <TableSearchFilter 
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              placeholder="Search GRC violations by document or user..."
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              statusOptions={['Purchase Order', 'Sales Order']}
            />

            {filteredViolations.length === 0 ? (
              <div className="p-8 text-center text-green-700 bg-green-50/50 flex flex-col items-center">
                <CheckCircle2 className="w-10 h-10 text-green-600 mb-2" />
                <p className="font-semibold text-base">No SoD Violations Found Matching Filters</p>
              </div>
            ) : (
              <table className="sap-table">
                <thead>
                  <tr>
                    <th>Document Type</th>
                    <th>Document Code</th>
                    <th>User Involved</th>
                    <th>Order Amount</th>
                    <th>Transaction Date</th>
                    <th className="text-right">Risk Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredViolations.map((v, idx) => (
                    <tr key={idx}>
                      <td className="font-medium text-gray-800">{v.doc_type}</td>
                      <td className="font-mono text-xs font-semibold text-blue-700">
                        {formatDocNumber(v.doc_type === 'Purchase Order' ? 'PO' : 'SO', v.doc_id)}
                      </td>
                      <td className="font-semibold text-gray-900">{v.user_involved}</td>
                      <td className="font-mono font-bold">${Number(v.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                      <td className="text-xs text-gray-500">{new Date(v.date).toLocaleString()}</td>
                      <td className="text-right">
                        <span className="sap-status-pill inactive bg-red-100 text-red-700 border border-red-200">
                          <AlertTriangle className="w-3 h-3 mr-1 inline" /> SoD Violation (Self-Approved)
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
