import React, { useState, useEffect } from 'react';
import { Navbar, Sidebar } from './components/Navigation';
import { Dashboard } from './components/Dashboard';
import { MasterData } from './components/MasterData';
import { Procurement } from './components/Procurement';
import { Sales } from './components/Sales';
import { Finance } from './components/Finance';
import { Compliance } from './components/Compliance';
import { Reports } from './components/Reports';
import { CyberSecurity } from './components/CyberSecurity';
import { AnalyticsHub } from './components/AnalyticsHub';
import { Banking } from './components/Banking';
import { Insurance } from './components/Insurance';
import { AuditLog } from './components/AuditLog';
import { UserManagement } from './components/UserManagement';
import { SystemSettings } from './components/SystemSettings';
import { HelpDocs } from './components/HelpDocs';
import { API_BASE } from './config/apiConfig';
import './App.css';

function App() {
  const [currentUser, setCurrentUser] = useState({
    id: 1,
    name: 'Aditi Sharma',
    role: 'Procurement Specialist'
  });
  const [activeTab, setActiveTab] = useState('dashboard');
  const [stats, setStats] = useState({
    totalVendors: 0,
    totalCustomers: 0,
    totalMaterials: 0,
    activeAccounts: 0
  });
  const [statsLoading, setStatsLoading] = useState(false);

  const fetchStats = async () => {
    setStatsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/stats`);
      const data = await res.json();
      setStats(data);
    } catch (err) {
      console.error('Failed to fetch dashboard stats:', err);
    } finally {
      setStatsLoading(false);
    }
  };

  const handleResetDemoData = async () => {
    const res = await fetch(`${API_BASE}/demo/reset`, { method: 'POST' });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Failed to reset demo data');
    alert('Demo data successfully reset! Clean master records and sample transactions re-seeded.');
    fetchStats();
    const current = activeTab;
    setActiveTab('dashboard');
    setTimeout(() => setActiveTab(current), 50);
  };

  useEffect(() => {
    fetchStats();
  }, []);

  return (
    <div className="sap-layout font-sans">
      <Navbar 
        currentUser={currentUser} 
        setCurrentUser={setCurrentUser} 
        onResetDemo={handleResetDemoData}
      />
      <div className="sap-body">
        <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
        <main className="sap-main-content">
          {activeTab === 'dashboard' && (
            <Dashboard stats={stats} loading={statsLoading} setActiveTab={setActiveTab} />
          )}

          {activeTab === 'master-data' && (
            <MasterData refreshStats={fetchStats} />
          )}

          {activeTab === 'procurement' && (
            <Procurement currentUser={currentUser} />
          )}

          {activeTab === 'sales' && (
            <Sales currentUser={currentUser} />
          )}

          {activeTab === 'finance' && (
            <Finance setActiveTab={setActiveTab} />
          )}

          {activeTab === 'compliance' && (
            <Compliance />
          )}

          {activeTab === 'reports' && (
            <Reports />
          )}

          {activeTab === 'cyber-security' && (
            <CyberSecurity />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsHub />
          )}

          {activeTab === 'banking' && (
            <Banking />
          )}

          {activeTab === 'insurance' && (
            <Insurance />
          )}

          {activeTab === 'audit-log' && (
            <AuditLog />
          )}

          {activeTab === 'user-mgmt' && (
            <UserManagement />
          )}

          {activeTab === 'settings' && (
            <SystemSettings />
          )}

          {activeTab === 'help-docs' && (
            <HelpDocs />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
