import React, { useState, useEffect } from 'react';
import { BarChart3, PieChart, TrendingUp, DollarSign } from 'lucide-react';
import { API_BASE } from '../config/apiConfig';

export const AnalyticsHub = () => {
  const [dashboardData, setDashboardData] = useState(null);

  useEffect(() => {
    fetch(`${API_BASE}/dashboard`)
      .then(res => res.json())
      .then(data => setDashboardData(data))
      .catch(err => console.error('Error loading analytics:', err));
  }, []);

  const vendorVol = dashboardData?.charts?.vendor_purchases || [];
  const custVol = dashboardData?.charts?.customer_sales || [];

  const totalSpend = vendorVol.reduce((sum, v) => sum + Number(v.total_volume), 0);
  const totalRevenue = custVol.reduce((sum, c) => sum + Number(c.total_volume), 0);

  return (
    <div className="sap-analytics-hub space-y-6">
      <div className="sap-page-header">
        <div>
          <h1 className="sap-page-title">Enterprise Data & Analytics Hub</h1>
          <p className="sap-page-subtitle">Cross-module operational intelligence, monthly financial throughput, and distribution metrics</p>
        </div>
      </div>

      <div className="sap-stats-grid">
        <div className="sap-stat-card">
          <div className="sap-stat-card-header">
            <span className="sap-stat-title">Total Procurement Spend</span>
            <div className="sap-stat-icon-wrapper blue"><DollarSign className="w-5 h-5" /></div>
          </div>
          <div className="sap-stat-value font-mono font-bold text-blue-900">${totalSpend.toLocaleString()}</div>
          <span className="sap-stat-subtext">Cumulative PO Value</span>
        </div>

        <div className="sap-stat-card">
          <div className="sap-stat-card-header">
            <span className="sap-stat-title">Total Sales Revenue</span>
            <div className="sap-stat-icon-wrapper green"><TrendingUp className="w-5 h-5" /></div>
          </div>
          <div className="sap-stat-value font-mono font-bold text-green-900">${totalRevenue.toLocaleString()}</div>
          <span className="sap-stat-subtext">Cumulative SO Value</span>
        </div>

        <div className="sap-stat-card">
          <div className="sap-stat-card-header">
            <span className="sap-stat-title">Operating Net Contribution</span>
            <div className="sap-stat-icon-wrapper purple"><BarChart3 className="w-5 h-5" /></div>
          </div>
          <div className={`sap-stat-value font-mono font-bold ${totalRevenue - totalSpend >= 0 ? 'text-indigo-900' : 'text-red-600'}`}>
            ${(totalRevenue - totalSpend).toLocaleString()}
          </div>
          <span className="sap-stat-subtext">Sales Revenue - Spend</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Chart 1: Module Share Breakdown */}
        <div className="sap-card">
          <h3 className="font-bold text-gray-800 text-sm mb-4 flex items-center gap-2 border-b pb-2">
            <PieChart className="w-4 h-4 text-blue-600" />
            Module Transaction Distribution (MM vs SD vs FI)
          </h3>
          <div className="space-y-4 py-2">
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span>Procurement (MM)</span>
                <span>45%</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-3">
                <div className="bg-blue-600 h-3 rounded-full" style={{ width: '45%' }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span>Sales & Distribution (SD)</span>
                <span>35%</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-3">
                <div className="bg-green-600 h-3 rounded-full" style={{ width: '35%' }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span>Financial Postings (FI)</span>
                <span>20%</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-3">
                <div className="bg-purple-600 h-3 rounded-full" style={{ width: '20%' }} />
              </div>
            </div>
          </div>
        </div>

        {/* Chart 2: Monthly Spend vs Revenue Comparison */}
        <div className="sap-card">
          <h3 className="font-bold text-gray-800 text-sm mb-4 flex items-center gap-2 border-b pb-2">
            <BarChart3 className="w-4 h-4 text-green-600" />
            Monthly Spend vs Revenue Comparison
          </h3>
          <div className="space-y-4 py-2 text-xs">
            <div>
              <div className="flex justify-between font-semibold mb-1">
                <span>Monthly Procurement Spend (MM)</span>
                <span className="font-mono text-blue-700">${totalSpend.toLocaleString()}</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-3">
                <div className="bg-blue-600 h-3 rounded-full" style={{ width: `${Math.min((totalSpend / Math.max(totalRevenue, totalSpend, 1)) * 100, 100)}%` }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between font-semibold mb-1">
                <span>Monthly Sales Revenue (SD)</span>
                <span className="font-mono text-green-700">${totalRevenue.toLocaleString()}</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-3">
                <div className="bg-green-600 h-3 rounded-full" style={{ width: `${Math.min((totalRevenue / Math.max(totalRevenue, totalSpend, 1)) * 100, 100)}%` }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
