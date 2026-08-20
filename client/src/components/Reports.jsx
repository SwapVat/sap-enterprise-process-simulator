import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  TrendingUp, 
  FileText, 
  Download, 
  AlertCircle,
  FileSpreadsheet,
  Clock
} from 'lucide-react';
import { formatDocNumber, getDocPrefix } from '../utils/formatters';
import { exportToCSV } from '../utils/csvExport';
import { TableSearchFilter } from './TableSearchFilter';
import { API_BASE } from '../config/apiConfig';

export const Reports = () => {
  const [activeSubTab, setActiveSubTab] = useState('vendor-spend');

  const [vendorSpend, setVendorSpend] = useState([]);
  const [customerRevenue, setCustomerRevenue] = useState([]);
  const [openItems, setOpenItems] = useState([]);
  
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const loadReportData = async () => {
    setLoading(true);
    try {
      const [vRes, cRes, oRes] = await Promise.all([
        fetch(`${API_BASE}/reports/vendor-spend`),
        fetch(`${API_BASE}/reports/customer-revenue`),
        fetch(`${API_BASE}/reports/open-items`)
      ]);

      const vData = await vRes.json();
      const cData = await cRes.json();
      const oData = await oRes.json();

      setVendorSpend(Array.isArray(vData) ? vData : []);
      setCustomerRevenue(Array.isArray(cData) ? cData : []);
      setOpenItems(Array.isArray(oData) ? oData : []);
    } catch (err) {
      console.error('Failed to load report data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReportData();
  }, []);

  useEffect(() => {
    setSearchQuery('');
    setStatusFilter('ALL');
  }, [activeSubTab]);

  // CSV Exports
  const handleExportVendorSpendCSV = () => {
    const data = vendorSpend.map(v => ({
      'Vendor Name': v.vendor_name,
      'Number of POs': v.po_count,
      'Total Spend ($)': v.total_spend,
      'Last Transaction Date': v.last_transaction_date ? new Date(v.last_transaction_date).toLocaleDateString() : 'N/A'
    }));
    exportToCSV(data, 'Vendor_Spend_Report.csv');
  };

  const handleExportCustomerRevenueCSV = () => {
    const data = customerRevenue.map(c => ({
      'Customer Name': c.customer_name,
      'Number of Orders': c.order_count,
      'Total Revenue ($)': c.total_revenue,
      'Last Transaction Date': c.last_transaction_date ? new Date(c.last_transaction_date).toLocaleDateString() : 'N/A'
    }));
    exportToCSV(data, 'Customer_Revenue_Report.csv');
  };

  const handleExportOpenItemsCSV = () => {
    const data = openItems.map(o => ({
      'Document Number': formatDocNumber(o.prefix, o.raw_id),
      'Document Type': o.doc_type,
      'Party Name': o.party_name,
      'Amount ($)': o.amount,
      'Date Created': new Date(o.date_created).toLocaleDateString(),
      'Days Outstanding': o.days_outstanding,
      'Overdue Status': o.is_overdue ? 'OVERDUE (>30 days)' : 'Current'
    }));
    exportToCSV(data, 'Open_Items_Report.csv');
  };

  // Filtering
  const filterList = (list) => {
    const q = searchQuery.toLowerCase();
    return list.filter(item => {
      if (statusFilter !== 'ALL' && item.doc_type && item.doc_type !== statusFilter) {
        return false;
      }
      return Object.values(item).some(val => String(val ?? '').toLowerCase().includes(q));
    });
  };

  return (
    <div className="sap-reports">
      <div className="sap-page-header">
        <div>
          <h1 className="sap-page-title">Enterprise Analytics & Reports</h1>
          <p className="sap-page-subtitle">Cross-module reporting for Procurement spend, Sales revenue, and Accounts Payable/Receivable open items</p>
        </div>
      </div>

      <div className="sap-tabs-bar">
        <button className={`sap-tab-btn ${activeSubTab === 'vendor-spend' ? 'active' : ''}`} onClick={() => setActiveSubTab('vendor-spend')}>Vendor Spend Report</button>
        <button className={`sap-tab-btn ${activeSubTab === 'customer-revenue' ? 'active' : ''}`} onClick={() => setActiveSubTab('customer-revenue')}>Customer Revenue Report</button>
        <button className={`sap-tab-btn ${activeSubTab === 'open-items' ? 'active' : ''}`} onClick={() => setActiveSubTab('open-items')}>Open Items Report (AP/AR)</button>
      </div>

      {/* 1. VENDOR SPEND REPORT */}
      {activeSubTab === 'vendor-spend' && (
        <div>
          <TableSearchFilter 
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            placeholder="Search vendor spend..."
            extraFilters={
              <button className="sap-btn sap-btn-secondary text-xs" onClick={handleExportVendorSpendCSV}>
                <Download className="w-3.5 h-3.5 mr-1 inline" /> Export Vendor Spend CSV
              </button>
            }
          />

          <div className="sap-card p-0 overflow-hidden">
            <table className="sap-table">
              <thead>
                <tr>
                  <th>Vendor Name</th>
                  <th>Number of POs</th>
                  <th className="text-right">Total Purchase Spend ($)</th>
                  <th>Last Transaction Date</th>
                </tr>
              </thead>
              <tbody>
                {filterList(vendorSpend).map((v, idx) => (
                  <tr key={idx}>
                    <td className="font-semibold text-gray-800">{v.vendor_name}</td>
                    <td className="font-mono text-gray-600">{v.po_count} orders</td>
                    <td className="font-mono font-extrabold text-blue-900 text-right">
                      ${Number(v.total_spend).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="text-xs text-gray-500">
                      {v.last_transaction_date ? new Date(v.last_transaction_date).toLocaleDateString() : 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. CUSTOMER REVENUE REPORT */}
      {activeSubTab === 'customer-revenue' && (
        <div>
          <TableSearchFilter 
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            placeholder="Search customer revenue..."
            extraFilters={
              <button className="sap-btn sap-btn-secondary text-xs" onClick={handleExportCustomerRevenueCSV}>
                <Download className="w-3.5 h-3.5 mr-1 inline" /> Export Customer Revenue CSV
              </button>
            }
          />

          <div className="sap-card p-0 overflow-hidden">
            <table className="sap-table">
              <thead>
                <tr>
                  <th>Customer Name</th>
                  <th>Number of Sales Orders</th>
                  <th className="text-right">Total Billed Revenue ($)</th>
                  <th>Last Order Date</th>
                </tr>
              </thead>
              <tbody>
                {filterList(customerRevenue).map((c, idx) => (
                  <tr key={idx}>
                    <td className="font-semibold text-gray-800">{c.customer_name}</td>
                    <td className="font-mono text-gray-600">{c.order_count} orders</td>
                    <td className="font-mono font-extrabold text-green-900 text-right">
                      ${Number(c.total_revenue).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="text-xs text-gray-500">
                      {c.last_transaction_date ? new Date(c.last_transaction_date).toLocaleDateString() : 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. OPEN ITEMS REPORT */}
      {activeSubTab === 'open-items' && (
        <div>
          <TableSearchFilter 
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            placeholder="Search open items by document or party name..."
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            statusOptions={['Invoice', 'Billing']}
            extraFilters={
              <button className="sap-btn sap-btn-secondary text-xs" onClick={handleExportOpenItemsCSV}>
                <Download className="w-3.5 h-3.5 mr-1 inline" /> Export Open Items CSV
              </button>
            }
          />

          <div className="sap-card p-0 overflow-hidden">
            <table className="sap-table">
              <thead>
                <tr>
                  <th>Document Code</th>
                  <th>Type</th>
                  <th>Party (Vendor / Customer)</th>
                  <th>Open Amount ($)</th>
                  <th>Date Created</th>
                  <th>Days Outstanding</th>
                  <th className="text-right">Aging Status</th>
                </tr>
              </thead>
              <tbody>
                {filterList(openItems).length === 0 ? (
                  <tr><td colSpan="7" className="text-center py-6 text-gray-500">No open AP/AR items found.</td></tr>
                ) : (
                  filterList(openItems).map((o, idx) => (
                    <tr key={idx} className={o.is_overdue ? 'bg-red-50/60' : ''}>
                      <td className="font-mono text-xs font-semibold text-blue-700">
                        {formatDocNumber(o.prefix, o.raw_id)}
                      </td>
                      <td>
                        <span className={`sap-status-pill ${o.doc_type === 'Invoice' ? 'blue' : 'amber'}`}>
                          {o.doc_type}
                        </span>
                      </td>
                      <td className="font-medium text-gray-800">{o.party_name}</td>
                      <td className="font-mono font-bold text-gray-900">${Number(o.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                      <td className="text-xs text-gray-500">{new Date(o.date_created).toLocaleDateString()}</td>
                      <td className="font-mono font-semibold">{o.days_outstanding} days</td>
                      <td className="text-right">
                        {o.is_overdue ? (
                          <span className="sap-status-pill inactive bg-red-100 text-red-700 border border-red-200">
                            <Clock className="w-3 h-3 mr-1 inline" /> OVERDUE (&gt;30 Days)
                          </span>
                        ) : (
                          <span className="sap-status-pill active bg-green-100 text-green-700">Current</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
