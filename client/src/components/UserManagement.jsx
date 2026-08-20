import React from 'react';
import { UserCheck, Shield, Key } from 'lucide-react';

const users = [
  { id: 1, name: 'Aditi Sharma', role: 'Procurement Specialist', dept: 'Operations', email: 'aditi.sharma@enterprise.sap', permissions: ['PR Creation', 'PO Issuance', 'Goods Receipt Posting', 'Master Data Read'] },
  { id: 2, name: 'Rohan Mehta', role: 'Sales & Distribution Lead', dept: 'Sales', email: 'rohan.mehta@enterprise.sap', permissions: ['Sales Order Creation', 'Outbound Delivery', 'Customer Credit Check', 'Master Data Write'] },
  { id: 3, name: 'Priya Nair', role: 'Financial Controller', dept: 'Finance', email: 'priya.nair@enterprise.sap', permissions: ['General Ledger Postings', 'Trial Balance Reporting', 'Invoice Approval', 'GRC Audit Panel'] }
];

export const UserManagement = () => {
  return (
    <div className="sap-user-management space-y-6">
      <div className="sap-page-header">
        <div>
          <h1 className="sap-page-title">User Management & Access Control</h1>
          <p className="sap-page-subtitle">Role-based access matrix, user personas, and module authorizations</p>
        </div>
      </div>

      <div className="sap-card p-0 overflow-hidden">
        <table className="sap-table">
          <thead>
            <tr>
              <th>User Persona</th>
              <th>Assigned Role</th>
              <th>Department</th>
              <th>Corporate Email</th>
              <th>Authorized Module Permissions</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id}>
                <td className="font-bold text-gray-800 flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-blue-600" />
                  {u.name}
                </td>
                <td className="font-medium text-gray-700">{u.role}</td>
                <td><span className="sap-tag">{u.dept}</span></td>
                <td className="font-mono text-xs text-gray-500">{u.email}</td>
                <td>
                  <div className="flex flex-wrap gap-1">
                    {u.permissions.map((p, i) => (
                      <span key={i} className="sap-status-pill blue text-xs">
                        {p}
                      </span>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
