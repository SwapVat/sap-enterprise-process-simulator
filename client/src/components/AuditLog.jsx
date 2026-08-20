import React, { useState, useEffect } from 'react';
import { History, Filter, Search } from 'lucide-react';
import { formatDocNumber, getDocPrefix } from '../utils/formatters';
import { TableSearchFilter } from './TableSearchFilter';
import { API_BASE } from '../config/apiConfig';

export const AuditLog = () => {
  const [activities, setActivities] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [moduleFilter, setModuleFilter] = useState('ALL');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetch(`${API_BASE}/dashboard`)
      .then(res => res.json())
      .then(data => {
        setActivities(data.recent_activity || []);
      })
      .catch(err => console.error('Failed to load audit log:', err))
      .finally(() => setLoading(false));
  }, []);

  const filteredLogs = activities.filter(act => {
    if (moduleFilter !== 'ALL' && act.module !== moduleFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const code = formatDocNumber(act.prefix, act.raw_id);
      return (
        code.toLowerCase().includes(q) ||
        act.action.toLowerCase().includes(q) ||
        act.module.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="sap-audit-log space-y-6">
      <div className="sap-page-header">
        <div>
          <h1 className="sap-page-title">Technology Risk & System Audit Log</h1>
          <p className="sap-page-subtitle">Chronological immutable audit trail of enterprise transactions and user actions</p>
        </div>
      </div>

      <TableSearchFilter 
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        placeholder="Search audit log actions, doc refs..."
        statusFilter={moduleFilter}
        setStatusFilter={setModuleFilter}
        statusOptions={['MM', 'SD']}
      />

      <div className="sap-card p-0 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading audit trail...</div>
        ) : (
          <table className="sap-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Module</th>
                <th>Action Taken</th>
                <th>Document Ref</th>
                <th>System User</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.map((log, idx) => (
                <tr key={idx}>
                  <td className="text-xs font-mono text-gray-500">{new Date(log.date).toLocaleString()}</td>
                  <td>
                    <span className={`sap-status-pill ${log.module === 'MM' ? 'blue' : 'active'}`}>
                      {log.module}
                    </span>
                  </td>
                  <td className="font-semibold text-gray-800">{log.action}</td>
                  <td className="font-mono text-xs font-bold text-blue-700">
                    {formatDocNumber(log.prefix, log.raw_id)}
                  </td>
                  <td className="text-gray-600 font-medium">Aditi Sharma (System User)</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
