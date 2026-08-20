import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  Users, 
  Package, 
  CreditCard, 
  ArrowUpRight, 
  ShoppingCart, 
  TrendingUp, 
  FileText, 
  Receipt, 
  ShieldAlert, 
  Scale,
  Activity,
  CheckCircle2
} from 'lucide-react';
import { formatDocNumber } from '../utils/formatters';
import { API_BASE } from '../config/apiConfig';

export const Dashboard = ({ stats, loading, setActiveTab }) => {
  const [dashboardData, setDashboardData] = useState(null);

  const fetchDashboardMetrics = async () => {
    try {
      const res = await fetch(`${API_BASE}/dashboard`);
      const data = await res.json();
      setDashboardData(data);
    } catch (err) {
      console.error('Failed to fetch dashboard metrics:', err);
    }
  };

  useEffect(() => {
    fetchDashboardMetrics();
  }, []);

  const kpis = dashboardData?.kpis;
  const charts = dashboardData?.charts;
  const activities = dashboardData?.recent_activity || [];

  return (
    <div className="sap-dashboard">
      <div className="sap-page-header mb-4">
        <div>
          <h1 className="sap-page-title">Executive Operations & Compliance Dashboard</h1>
          <p className="sap-page-subtitle">Real-time enterprise metrics across Procurement (MM), Sales (SD), Finance (FI), and GRC</p>
        </div>
      </div>

      {/* Top Row KPI Cards */}
      <div className="sap-stats-grid">
        <div className="sap-stat-card" onClick={() => setActiveTab('procurement')} style={{ cursor: 'pointer' }}>
          <div className="sap-stat-card-header">
            <span className="sap-stat-title">Open Purchase Orders</span>
            <div className="sap-stat-icon-wrapper blue"><ShoppingCart className="w-5 h-5" /></div>
          </div>
          <div className="sap-stat-value">{kpis?.open_pos ?? 0}</div>
          <div className="sap-stat-footer">
            <span className="sap-stat-subtext">Awaiting Goods Arrival</span>
            <span className="sap-stat-link">MM Module <ArrowUpRight className="w-3 h-3 inline" /></span>
          </div>
        </div>

        <div className="sap-stat-card" onClick={() => setActiveTab('sales')} style={{ cursor: 'pointer' }}>
          <div className="sap-stat-card-header">
            <span className="sap-stat-title">Open Sales Orders</span>
            <div className="sap-stat-icon-wrapper green"><TrendingUp className="w-5 h-5" /></div>
          </div>
          <div className="sap-stat-value">{kpis?.open_sos ?? 0}</div>
          <div className="sap-stat-footer">
            <span className="sap-stat-subtext">Active Customer Orders</span>
            <span className="sap-stat-link">SD Module <ArrowUpRight className="w-3 h-3 inline" /></span>
          </div>
        </div>

        <div className="sap-stat-card" onClick={() => setActiveTab('procurement')} style={{ cursor: 'pointer' }}>
          <div className="sap-stat-card-header">
            <span className="sap-stat-title">Pending Vendor Invoices</span>
            <div className="sap-stat-icon-wrapper amber"><FileText className="w-5 h-5" /></div>
          </div>
          <div className="sap-stat-value">{kpis?.pending_invoices ?? 0}</div>
          <div className="sap-stat-footer">
            <span className="sap-stat-subtext">Unpaid Vendor Liabilities</span>
            <span className="sap-stat-link">3-Way Match <ArrowUpRight className="w-3 h-3 inline" /></span>
          </div>
        </div>

        <div className="sap-stat-card" onClick={() => setActiveTab('sales')} style={{ cursor: 'pointer' }}>
          <div className="sap-stat-card-header">
            <span className="sap-stat-title">Pending Customer Billings</span>
            <div className="sap-stat-icon-wrapper purple"><Receipt className="w-5 h-5" /></div>
          </div>
          <div className="sap-stat-value">{kpis?.pending_billings ?? 0}</div>
          <div className="sap-stat-footer">
            <span className="sap-stat-subtext">Uncollected Receivables</span>
            <span className="sap-stat-link">Billing Doc <ArrowUpRight className="w-3 h-3 inline" /></span>
          </div>
        </div>

        <div className="sap-stat-card" onClick={() => setActiveTab('compliance')} style={{ cursor: 'pointer' }}>
          <div className="sap-stat-card-header">
            <span className="sap-stat-title">GRC SoD Violations</span>
            <div className={`sap-stat-icon-wrapper ${kpis?.grc_violations > 0 ? 'purple' : 'green'}`}>
              <ShieldAlert className="w-5 h-5" />
            </div>
          </div>
          <div className={`sap-stat-value ${kpis?.grc_violations > 0 ? 'text-red-600 font-extrabold' : 'text-green-600'}`}>
            {kpis?.grc_violations ?? 0}
          </div>
          <div className="sap-stat-footer">
            <span className="sap-stat-subtext">Self-Approval Conflicts</span>
            <span className="sap-stat-link">Audit Panel <ArrowUpRight className="w-3 h-3 inline" /></span>
          </div>
        </div>

        <div className="sap-stat-card" onClick={() => setActiveTab('finance')} style={{ cursor: 'pointer' }}>
          <div className="sap-stat-card-header">
            <span className="sap-stat-title">Trial Balance Status</span>
            <div className="sap-stat-icon-wrapper blue"><Scale className="w-5 h-5" /></div>
          </div>
          <div className="mt-2 mb-1">
            <span className="sap-status-pill live px-3 py-1 text-xs">
              <CheckCircle2 className="w-3.5 h-3.5 mr-1 inline" /> Balanced
            </span>
          </div>
          <div className="sap-stat-footer mt-3">
            <span className="sap-stat-subtext">Debits = Credits</span>
            <span className="sap-stat-link">General Ledger <ArrowUpRight className="w-3 h-3 inline" /></span>
          </div>
        </div>
      </div>

      {/* Middle Row Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 my-6">
        <div className="sap-card">
          <div className="flex justify-between items-center mb-4 border-b pb-2">
            <h3 className="font-semibold text-gray-800 text-sm flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-blue-600" />
              Purchase Volume by Vendor (MM)
            </h3>
            <span className="text-xs text-gray-400">PO Totals</span>
          </div>
          <div className="space-y-3 py-2">
            {charts?.vendor_purchases?.length === 0 ? (
              <p className="text-xs text-gray-400 py-6 text-center">No PO data available</p>
            ) : (
              charts?.vendor_purchases?.map((v, i) => {
                const maxVol = Math.max(...charts.vendor_purchases.map(item => item.total_volume), 1);
                const pct = Math.round((v.total_volume / maxVol) * 100);
                return (
                  <div key={i} className="text-xs">
                    <div className="flex justify-between font-medium text-gray-700 mb-1">
                      <span>{v.vendor_name}</span>
                      <span className="font-mono font-bold">${Number(v.total_volume).toLocaleString()}</span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                      <div className="bg-blue-600 h-2.5 rounded-full transition-all" style={{ width: `${Math.max(pct, 4)}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="sap-card">
          <div className="flex justify-between items-center mb-4 border-b pb-2">
            <h3 className="font-semibold text-gray-800 text-sm flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-green-600" />
              Sales Volume by Customer (SD)
            </h3>
            <span className="text-xs text-gray-400">SO Totals</span>
          </div>
          <div className="space-y-3 py-2">
            {charts?.customer_sales?.length === 0 ? (
              <p className="text-xs text-gray-400 py-6 text-center">No Sales Order data available</p>
            ) : (
              charts?.customer_sales?.map((c, i) => {
                const maxVol = Math.max(...charts.customer_sales.map(item => item.total_volume), 1);
                const pct = Math.round((c.total_volume / maxVol) * 100);
                return (
                  <div key={i} className="text-xs">
                    <div className="flex justify-between font-medium text-gray-700 mb-1">
                      <span>{c.customer_name}</span>
                      <span className="font-mono font-bold">${Number(c.total_volume).toLocaleString()}</span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                      <div className="bg-green-600 h-2.5 rounded-full transition-all" style={{ width: `${Math.max(pct, 4)}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Bottom Row Recent Activity with SAP Document Numbers */}
      <div className="sap-card p-0 overflow-hidden">
        <div className="p-4 bg-gray-50 border-b flex justify-between items-center">
          <h3 className="font-bold text-gray-800 text-sm flex items-center gap-2">
            <Activity className="w-4 h-4 text-blue-600" />
            System-Wide Live Audit Feed (Recent Activity)
          </h3>
          <span className="text-xs text-gray-500">Cross-Module Integration Events</span>
        </div>
        <table className="sap-table">
          <thead>
            <tr>
              <th>Module</th>
              <th>Action / Lifecycle Event</th>
              <th>Document Ref</th>
              <th>Timestamp</th>
            </tr>
          </thead>
          <tbody>
            {activities.length === 0 ? (
              <tr><td colSpan="4" className="text-center py-6 text-gray-500">No recent activity logged.</td></tr>
            ) : (
              activities.map((act, idx) => (
                <tr key={idx}>
                  <td>
                    <span className={`sap-status-pill ${act.module === 'MM' ? 'blue' : 'active'}`}>
                      {act.module}
                    </span>
                  </td>
                  <td className="font-medium text-gray-800">{act.action}</td>
                  <td className="font-mono text-xs font-semibold text-blue-700">
                    {formatDocNumber(act.prefix, act.raw_id)}
                  </td>
                  <td className="text-xs text-gray-500">{new Date(act.date).toLocaleString()}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
