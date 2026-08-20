import React, { useState } from 'react';
import { UserCheck, Settings, RefreshCw } from 'lucide-react';

const sampleUsers = [
  { id: 1, name: 'Aditi Sharma', role: 'Procurement Specialist' },
  { id: 2, name: 'Rohan Mehta', role: 'Sales & Distribution Lead' },
  { id: 3, name: 'Priya Nair', role: 'Financial Controller' }
];

export const Navbar = ({ currentUser, setCurrentUser, onResetDemo }) => {
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetting, setResetting] = useState(false);

  const handleConfirmReset = async () => {
    setResetting(true);
    try {
      await onResetDemo();
      setShowResetModal(false);
    } catch (err) {
      alert('Failed to reset demo data: ' + err.message);
    } finally {
      setResetting(false);
    }
  };

  return (
    <header className="sap-navbar">
      <div className="sap-brand">
        <div className="sap-logo-badge">
          SAP
        </div>
        <div>
          <h1 className="sap-app-title">Enterprise Process Simulator</h1>
          <p className="sap-app-subtitle">Integrated MM • SD • FI • GRC Engine</p>
        </div>
      </div>

      <div className="sap-header-right">
        {/* Current User Persona Switcher */}
        <div className="sap-user-section">
          <UserCheck className="w-4 h-4 text-blue-400 mr-2" />
          <span className="sap-user-label">Current User:</span>
          <select 
            className="sap-user-select"
            value={currentUser.id}
            onChange={(e) => {
              const selected = sampleUsers.find(u => u.id === Number(e.target.value));
              if (selected) setCurrentUser(selected);
            }}
          >
            {sampleUsers.map(user => (
              <option key={user.id} value={user.id}>
                {user.name} ({user.role})
              </option>
            ))}
          </select>
        </div>

        {/* Demo Data Reset Button */}
        <button 
          className="sap-icon-btn-header"
          onClick={() => setShowResetModal(true)}
          title="Reset Demo Data"
        >
          <Settings className="w-5 h-5 text-slate-300 hover:text-white" />
        </button>
      </div>

      {/* Confirmation Modal for Reset */}
      {showResetModal && (
        <div className="sap-modal-overlay text-gray-900">
          <div className="sap-modal max-w-md">
            <div className="sap-modal-header">
              <h3 className="font-bold text-gray-800 text-base flex items-center gap-2">
                <RefreshCw className="w-5 h-5 text-blue-600" />
                Reset Demo Data Confirmation
              </h3>
            </div>
            <div className="sap-modal-body space-y-2 text-xs text-gray-600">
              <p className="font-semibold text-gray-800">Are you sure you want to reset all data?</p>
              <p>• All transactional records (PRs, POs, GRs, Invoices, SOs, Deliveries, Billings, Journal Entries) will be cleared.</p>
              <p>• Document number counters will reset to series 001.</p>
              <p>• Clean Master Data and 2 pre-packaged completed demo transactions will be re-seeded.</p>
            </div>
            <div className="sap-modal-footer">
              <button 
                className="sap-btn sap-btn-secondary" 
                onClick={() => setShowResetModal(false)}
                disabled={resetting}
              >
                Cancel
              </button>
              <button 
                className="sap-btn sap-btn-primary bg-red-600 hover:bg-red-700" 
                onClick={handleConfirmReset}
                disabled={resetting}
              >
                {resetting ? 'Resetting...' : 'Yes, Reset Demo Data'}
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export const Sidebar = ({ activeTab, setActiveTab }) => {
  const sections = [
    {
      title: 'OVERVIEW',
      items: [
        { id: 'dashboard', label: 'Executive Dashboard' },
        { id: 'reports', label: 'Reports' },
        { id: 'analytics', label: 'Data & Analytics Hub' }
      ]
    },
    {
      title: 'CORE OPERATIONS',
      items: [
        { id: 'master-data', label: 'Master Data' },
        { id: 'procurement', label: 'Procurement (MM)' },
        { id: 'sales', label: 'Sales (SD)' },
        { id: 'finance', label: 'Finance (FI)' }
      ]
    },
    {
      title: 'GOVERNANCE & RISK',
      items: [
        { id: 'compliance', label: 'Compliance (GRC)' },
        { id: 'cyber-security', label: 'Cyber Security & Risk' },
        { id: 'audit-log', label: 'Tech Risk / Audit Log' }
      ]
    },
    {
      title: 'INDUSTRY MODULES',
      items: [
        { id: 'banking', label: 'Banking & Capital Markets' },
        { id: 'insurance', label: 'Insurance Transformation' }
      ]
    },
    {
      title: 'ADMIN',
      items: [
        { id: 'user-mgmt', label: 'User Management' },
        { id: 'settings', label: 'System Settings' },
        { id: 'help-docs', label: 'Help & Documentation' }
      ]
    }
  ];

  return (
    <aside className="sap-sidebar">
      <div>
        {sections.map((sec, idx) => (
          <div key={idx} className="sap-sidebar-section">
            <div className="sap-sidebar-header">
              {sec.title}
            </div>
            <nav className="sap-sidebar-nav">
              {sec.items.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`sap-nav-item ${activeTab === item.id ? 'selected' : ''}`}
                >
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>
          </div>
        ))}
      </div>
    </aside>
  );
};
