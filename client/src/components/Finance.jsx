import React, { useState, useEffect } from 'react';
import { 
  Download, 
  Search, 
  CheckCircle2, 
  RefreshCw, 
  ArrowUpRight,
  HelpCircle,
  FileSpreadsheet
} from 'lucide-react';
import { formatDocNumber, getDocPrefix } from '../utils/formatters';
import { exportToCSV } from '../utils/csvExport';
import { TableSearchFilter } from './TableSearchFilter';
import { API_BASE } from '../config/apiConfig';

export const Finance = ({ setActiveTab }) => {
  const [activeSubTab, setActiveSubTab] = useState('gl');

  const [journalEntries, setJournalEntries] = useState([]);
  const [glModuleFilter, setGlModuleFilter] = useState('ALL');
  const [glSearchQuery, setGlSearchQuery] = useState('');

  const [trialBalanceData, setTrialBalanceData] = useState(null);
  const [tbSearchQuery, setTbSearchQuery] = useState('');

  const [accounts, setAccounts] = useState([]);
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [accountLedgerData, setAccountLedgerData] = useState(null);

  const [loading, setLoading] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const accRes = await fetch(`${API_BASE}/accounts`);
      const accList = await accRes.json();
      setAccounts(accList);
      if (accList.length > 0 && !selectedAccountId) {
        setSelectedAccountId(accList[0].id.toString());
      }

      const glRes = await fetch(`${API_BASE}/fi/journal-entries`);
      const glList = await glRes.json();
      setJournalEntries(Array.isArray(glList) ? glList : []);

      const tbRes = await fetch(`${API_BASE}/fi/trial-balance`);
      const tbData = await tbRes.json();
      setTrialBalanceData(tbData);
    } catch (err) {
      console.error('Error loading Finance data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!selectedAccountId) return;
    fetch(`${API_BASE}/fi/account-ledger/${selectedAccountId}`)
      .then(res => res.json())
      .then(data => setAccountLedgerData(data))
      .catch(err => console.error('Error loading account ledger:', err));
  }, [selectedAccountId, journalEntries]);

  // Filtered Journal Entries
  const filteredEntries = journalEntries.filter(entry => {
    if (glModuleFilter !== 'ALL' && entry.source_module !== glModuleFilter) return false;
    if (glSearchQuery) {
      const q = glSearchQuery.toLowerCase();
      const docCode = formatDocNumber(getDocPrefix(entry.source_doc_type), entry.source_doc_id);
      const jeCode = formatDocNumber('JE', entry.id);

      return (
        jeCode.toLowerCase().includes(q) ||
        docCode.toLowerCase().includes(q) ||
        entry.debit_account_name.toLowerCase().includes(q) ||
        entry.credit_account_name.toLowerCase().includes(q) ||
        entry.source_doc_type.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Filtered Trial Balance Accounts
  const filteredTbAccounts = (trialBalanceData?.accounts || []).filter(acc => {
    if (!tbSearchQuery) return true;
    const q = tbSearchQuery.toLowerCase();
    return (
      acc.account_name.toLowerCase().includes(q) ||
      String(acc.account_code).includes(q) ||
      acc.account_type.toLowerCase().includes(q)
    );
  });

  // CSV Exports
  const handleExportGLCSV = () => {
    const csvData = filteredEntries.map(je => ({
      'Entry Number': formatDocNumber('JE', je.id),
      'Posting Date': new Date(je.entry_date).toLocaleString(),
      'Debit Account Code': je.debit_account_code,
      'Debit Account Name': je.debit_account_name,
      'Credit Account Code': je.credit_account_code,
      'Credit Account Name': je.credit_account_name,
      'Amount ($)': je.amount,
      'Module': je.source_module,
      'Source Document': `${entrySourceCode(je.source_doc_type, je.source_doc_id)}`
    }));
    exportToCSV(csvData, 'General_Ledger_Report.csv');
  };

  const handleExportTBCSV = () => {
    if (!trialBalanceData) return;
    const csvData = filteredTbAccounts.map(acc => ({
      'Account Code': acc.account_code,
      'Account Name': acc.account_name,
      'Account Type': acc.account_type,
      'Total Debits ($)': acc.total_debit,
      'Total Credits ($)': acc.total_credit,
      'Net Balance ($)': acc.net_balance
    }));
    exportToCSV(csvData, 'Trial_Balance_Report.csv');
  };

  const entrySourceCode = (type, id) => {
    const prefix = getDocPrefix(type);
    return `${formatDocNumber(prefix, id)}`;
  };

  return (
    <div className="sap-finance">
      <div className="sap-page-header">
        <div>
          <h1 className="sap-page-title">Finance (FI) — General Ledger & Financial Reporting</h1>
          <p className="sap-page-subtitle">Real-time automated double-entry postings from MM & SD integration</p>
        </div>
        <button className="sap-btn sap-btn-secondary text-xs" onClick={loadData}>
          <RefreshCw className="w-3.5 h-3.5 mr-1 inline" /> Refresh Ledger
        </button>
      </div>

      <div className="sap-tabs-bar">
        <button className={`sap-tab-btn ${activeSubTab === 'gl' ? 'active' : ''}`} onClick={() => setActiveSubTab('gl')}>General Ledger ({journalEntries.length})</button>
        <button className={`sap-tab-btn ${activeSubTab === 'tb' ? 'active' : ''}`} onClick={() => setActiveSubTab('tb')}>Trial Balance Report</button>
        <button className={`sap-tab-btn ${activeSubTab === 'ledger' ? 'active' : ''}`} onClick={() => setActiveSubTab('ledger')}>Account Ledger View</button>
      </div>

      {/* 1. GENERAL LEDGER TAB */}
      {activeSubTab === 'gl' && (
        <div>
          <TableSearchFilter 
            searchQuery={glSearchQuery}
            setSearchQuery={setGlSearchQuery}
            placeholder="Search General Ledger entries..."
            statusFilter={glModuleFilter}
            setStatusFilter={setGlModuleFilter}
            statusOptions={['MM', 'SD']}
            extraFilters={
              <button className="sap-btn sap-btn-secondary text-xs" onClick={handleExportGLCSV}>
                <Download className="w-3.5 h-3.5 mr-1 inline" /> Export GL to CSV
              </button>
            }
          />

          <div className="sap-card p-0 overflow-hidden">
            <table className="sap-table">
              <thead>
                <tr>
                  <th>Entry Number</th>
                  <th>Posting Date</th>
                  <th>Debit Account</th>
                  <th>Credit Account</th>
                  <th>Amount</th>
                  <th>Module</th>
                  <th>Source Document</th>
                </tr>
              </thead>
              <tbody>
                {filteredEntries.map((je) => (
                  <tr key={je.id}>
                    <td className="font-mono text-xs font-semibold text-blue-700">{formatDocNumber('JE', je.id)}</td>
                    <td className="text-xs text-gray-600">{new Date(je.entry_date).toLocaleString()}</td>
                    <td className="font-medium text-blue-900">
                      <span className="font-mono text-xs text-gray-500 mr-1">({je.debit_account_code})</span>
                      {je.debit_account_name}
                    </td>
                    <td className="font-medium text-green-900">
                      <span className="font-mono text-xs text-gray-500 mr-1">({je.credit_account_code})</span>
                      {je.credit_account_name}
                    </td>
                    <td className="font-mono font-bold text-gray-900">${Number(je.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                    <td>
                      <span className={`sap-status-pill ${je.source_module === 'MM' ? 'blue' : 'active'}`}>
                        {je.source_module}
                      </span>
                    </td>
                    <td>
                      <span 
                        className="sap-tag cursor-pointer hover:bg-blue-100 transition-colors font-mono font-semibold"
                        onClick={() => setActiveTab(je.source_module === 'MM' ? 'procurement' : 'sales')}
                        title="Click to jump to originating module"
                      >
                        {entrySourceCode(je.source_doc_type, je.source_doc_id)} ({je.source_doc_type})
                        <ArrowUpRight className="w-3 h-3 ml-1 inline text-gray-500" />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. TRIAL BALANCE TAB */}
      {activeSubTab === 'tb' && (
        <div className="sap-card">
          <div className="flex justify-between items-center pb-4 mb-4 border-b">
            <div>
              <h3 className="font-bold text-gray-800 text-lg flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-blue-600" />
                Enterprise Trial Balance Summary
              </h3>
              <p className="text-xs text-gray-500">Real-time G/L Account Balance Verification</p>
            </div>
            <div className="flex items-center gap-3">
              <button className="sap-btn sap-btn-secondary text-xs" onClick={handleExportTBCSV}>
                <Download className="w-3.5 h-3.5 mr-1 inline" /> Export Trial Balance CSV
              </button>
              {trialBalanceData && trialBalanceData.is_balanced && (
                <div className="sap-badge-balanced bg-green-50 border border-green-200 text-green-800 px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                  Ledger Balanced (Total Debits = Total Credits)
                </div>
              )}
            </div>
          </div>

          <div className="mb-4">
            <input 
              type="text"
              placeholder="Search Trial Balance accounts..."
              className="sap-search-input w-64"
              value={tbSearchQuery}
              onChange={(e) => setTbSearchQuery(e.target.value)}
            />
          </div>

          {trialBalanceData ? (
            <div className="overflow-hidden border border-gray-200 rounded-lg">
              <table className="sap-table">
                <thead>
                  <tr className="bg-gray-50">
                    <th>Account Code</th>
                    <th>Account Name</th>
                    <th>Account Type</th>
                    <th className="text-right">Total Debits ($)</th>
                    <th className="text-right">Total Credits ($)</th>
                    <th className="text-right">Net Balance ($)</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTbAccounts.map((acc) => (
                    <tr key={acc.id}>
                      <td className="font-mono font-bold text-blue-700 text-xs">{acc.account_code}</td>
                      <td className="font-medium text-gray-800">{acc.account_name}</td>
                      <td>
                        <span className={`sap-type-pill ${acc.account_type.toLowerCase()}`}>
                          {acc.account_type}
                        </span>
                      </td>
                      <td className="font-mono text-right">${Number(acc.total_debit).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                      <td className="font-mono text-right">${Number(acc.total_credit).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                      <td className="font-mono text-right font-bold text-gray-900">${Number(acc.net_balance).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-gray-100 font-bold border-t-2 border-gray-300 text-gray-900">
                    <td colSpan="3" className="text-right uppercase tracking-wider text-xs">Total Enterprise Balance:</td>
                    <td className="font-mono text-right text-blue-900 font-extrabold text-sm">${Number(trialBalanceData.grand_total_debit).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                    <td className="font-mono text-right text-green-900 font-extrabold text-sm">${Number(trialBalanceData.grand_total_credit).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                    <td className="font-mono text-right text-indigo-900 font-extrabold text-sm">$0.00</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          ) : (<p className="text-sm text-gray-500">Loading Trial Balance Report...</p>)}
        </div>
      )}

      {/* 3. ACCOUNT LEDGER TAB */}
      {activeSubTab === 'ledger' && (
        <div className="sap-card">
          <div className="flex items-center gap-4 mb-6">
            <label className="sap-form-label mb-0">Select Chart of Account:</label>
            <select className="sap-select w-72" value={selectedAccountId} onChange={(e) => setSelectedAccountId(e.target.value)}>
              {accounts.map(acc => (
                <option key={acc.id} value={acc.id}>
                  {acc.account_code} — {acc.account_name} ({acc.account_type})
                </option>
              ))}
            </select>
          </div>

          {accountLedgerData && accountLedgerData.account ? (
            <div className="space-y-4">
              <div className="p-3 bg-blue-50 border border-blue-100 rounded-lg flex justify-between items-center text-xs">
                <div>
                  <span className="font-bold text-blue-900 text-sm mr-2">{accountLedgerData.account.account_name}</span>
                  <span className="sap-tag">Code: {accountLedgerData.account.account_code}</span>
                  <span className="sap-tag ml-1">Type: {accountLedgerData.account.account_type}</span>
                </div>
                <div className="text-right">
                  <span className="text-gray-500 mr-2">Current Account Balance:</span>
                  <span className="text-base font-bold font-mono text-gray-900">
                    ${Number(accountLedgerData.history[0]?.running_balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              <div className="overflow-hidden border border-gray-200 rounded-lg">
                <table className="sap-table">
                  <thead>
                    <tr>
                      <th>Entry Number</th>
                      <th>Date</th>
                      <th>Type</th>
                      <th>Debit ($)</th>
                      <th>Credit ($)</th>
                      <th>Running Balance ($)</th>
                      <th>Source Document</th>
                    </tr>
                  </thead>
                  <tbody>
                    {accountLedgerData.history.length === 0 ? (
                      <tr><td colSpan="7" className="text-center text-gray-500 py-8">No postings recorded for this account yet.</td></tr>
                    ) : (
                      accountLedgerData.history.map((h) => (
                        <tr key={h.id}>
                          <td className="font-mono text-xs text-gray-500">{formatDocNumber('JE', h.id)}</td>
                          <td className="text-xs text-gray-600">{new Date(h.entry_date).toLocaleDateString()}</td>
                          <td>
                            <span className={`sap-status-pill ${h.entry_type === 'DEBIT' ? 'blue' : 'active'}`}>
                              {h.entry_type}
                            </span>
                          </td>
                          <td className="font-mono">{h.debit > 0 ? `$${Number(h.debit).toFixed(2)}` : '—'}</td>
                          <td className="font-mono">{h.credit > 0 ? `$${Number(h.credit).toFixed(2)}` : '—'}</td>
                          <td className="font-mono font-bold text-gray-900">${Number(h.running_balance).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                          <td>
                            <span className="sap-tag font-mono">{entrySourceCode(h.source_doc_type, h.source_doc_id)}</span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (<p className="text-sm text-gray-500">Select an account to view ledger history.</p>)}
        </div>
      )}
    </div>
  );
};
