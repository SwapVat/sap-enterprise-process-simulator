import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  ShoppingCart, 
  PackageCheck, 
  FileText, 
  CreditCard, 
  AlertTriangle,
  Download,
  Search,
  X,
  MessageSquare,
  PieChart
} from 'lucide-react';
import { formatDocNumber } from '../utils/formatters';
import { exportToCSV } from '../utils/csvExport';
import { TableSearchFilter } from './TableSearchFilter';
import { API_BASE } from '../config/apiConfig';
const sampleUsers = ['Aditi Sharma', 'Rohan Mehta', 'Priya Nair'];
const departments = ['IT', 'Operations', 'Finance', 'HR'];

export const Procurement = ({ currentUser }) => {
  const [activeSubTab, setActiveSubTab] = useState('pr');
  
  const [prs, setPrs] = useState([]);
  const [pos, setPos] = useState([]);
  const [grs, setGrs] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [budgets, setBudgets] = useState([]);
  
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [modalType, setModalType] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  
  const [formData, setFormData] = useState({});
  const [formError, setFormError] = useState('');
  const [budgetWarning, setBudgetWarning] = useState('');
  const [overrideChecked, setOverrideChecked] = useState(false);

  const [flowPrId, setFlowPrId] = useState('');
  const [flowData, setFlowData] = useState(null);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [prRes, poRes, grRes, invRes, matRes, venRes, budRes] = await Promise.all([
        fetch(`${API_BASE}/pr`),
        fetch(`${API_BASE}/po`),
        fetch(`${API_BASE}/gr`),
        fetch(`${API_BASE}/invoices`),
        fetch(`${API_BASE}/materials`),
        fetch(`${API_BASE}/vendors`),
        fetch(`${API_BASE}/budgets`)
      ]);

      const prData = await prRes.json();
      const poData = await poRes.json();
      const grData = await grRes.json();
      const invData = await invRes.json();
      const matData = await matRes.json();
      const venData = await venRes.json();
      const budData = await budRes.json();

      setPrs(Array.isArray(prData) ? prData : []);
      setPos(Array.isArray(poData) ? poData : []);
      setGrs(Array.isArray(grData) ? grData : []);
      setInvoices(Array.isArray(invData) ? invData : []);
      setMaterials(Array.isArray(matData) ? matData : []);
      setVendors(Array.isArray(venData) ? venData : []);
      setBudgets(Array.isArray(budData) ? budData : []);

      if (prData.length > 0 && !flowPrId) {
        setFlowPrId(prData[0].id.toString());
      }
    } catch (err) {
      console.error('Error fetching procurement data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  useEffect(() => {
    setSearchQuery('');
    setStatusFilter('ALL');
  }, [activeSubTab]);

  useEffect(() => {
    if (!flowPrId) return;
    fetch(`${API_BASE}/procurement/flow/${flowPrId}`)
      .then(res => res.json())
      .then(data => setFlowData(data))
      .catch(err => console.error('Error fetching flow:', err));
  }, [flowPrId, prs, pos, grs, invoices]);

  // Soft Budget Overage Calculation Helper
  const checkBudgetOverage = (dept, estAmount) => {
    const b = budgets.find(item => item.department === dept);
    if (!b) return null;
    if (estAmount > b.remaining_budget) {
      return `Warning: This PR value ($${Number(estAmount).toLocaleString()}) exceeds ${dept}'s remaining budget of $${Number(b.remaining_budget).toLocaleString()}`;
    }
    return null;
  };

  const handlePRFormChange = (newFormData) => {
    setFormData(newFormData);
    const selectedMat = materials.find(m => m.id === Number(newFormData.material_id));
    const estVal = selectedMat ? Number(selectedMat.unit_price) * Number(newFormData.quantity || 0) : 0;
    const warning = checkBudgetOverage(newFormData.department, estVal);
    setBudgetWarning(warning || '');
  };

  const handlePRStatusUpdate = async (prId, status, approver) => {
    if (!formData.approval_comment || !formData.approval_comment.trim()) {
      setFormError('An approval or rejection comment is required.');
      return;
    }

    if (status === 'Approved' && budgetWarning && !overrideChecked) {
      setFormError('Budget Warning: You must check "Approve despite exceeding budget" before approving this PR.');
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/pr/${prId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          status, 
          approved_by: approver,
          approval_comment: formData.approval_comment.trim() 
        })
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Failed to update PR status');
      setModalType(null);
      loadAllData();
    } catch (err) {
      setFormError(err.message);
    }
  };

  const openCreatePRModal = () => {
    setFormError('');
    setBudgetWarning('');
    setOverrideChecked(false);
    const initialData = {
      material_id: materials[0]?.id || '',
      quantity: 10,
      requested_by: currentUser.name,
      department: 'Operations'
    };
    setFormData(initialData);
    const estVal = (materials[0]?.unit_price || 0) * 10;
    const warning = checkBudgetOverage('Operations', estVal);
    setBudgetWarning(warning || '');
    setModalType('create-pr');
  };

  const handleCreatePR = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      const res = await fetch(`${API_BASE}/pr`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Failed to create PR');
      setModalType(null);
      loadAllData();
    } catch (err) {
      setFormError(err.message);
    }
  };

  const openCreatePOModal = (pr) => {
    setFormError('');
    const mat = materials.find(m => m.id === pr.material_id);
    const unitPrice = mat ? mat.unit_price : 0;

    setSelectedItem(pr);
    setFormData({
      pr_id: pr.id,
      vendor_id: vendors[0]?.id || '',
      material_id: pr.material_id,
      quantity: pr.quantity,
      unit_price: unitPrice,
      created_by: currentUser.name,
      approval_comment: 'Approved - Issued within budget'
    });
    setModalType('create-po');
  };

  const handleCreatePO = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      const res = await fetch(`${API_BASE}/po`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Failed to create Purchase Order');
      setModalType(null);
      loadAllData();
    } catch (err) {
      setFormError(err.message);
    }
  };

  const openCreateGRModal = (po) => {
    setFormError('');
    setSelectedItem(po);
    setFormData({
      po_id: po.id,
      quantity_received: po.quantity,
      received_by: currentUser.name
    });
    setModalType('create-gr');
  };

  const handleCreateGR = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      const res = await fetch(`${API_BASE}/gr`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Failed to post Goods Receipt');
      setModalType(null);
      loadAllData();
    } catch (err) {
      setFormError(err.message);
    }
  };

  const openCreateInvoiceModal = (po) => {
    setFormError('');
    setSelectedItem(po);
    setFormData({
      po_id: po.id,
      invoice_amount: po.total_amount
    });
    setModalType('create-invoice');
  };

  const handleCreateInvoice = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      const res = await fetch(`${API_BASE}/invoices`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Invoice Posting Failed');
      setModalType(null);
      loadAllData();
    } catch (err) {
      setFormError(err.message);
    }
  };

  const handlePayInvoice = async (invId) => {
    try {
      const res = await fetch(`${API_BASE}/invoices/${invId}/pay`, { method: 'PUT' });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Payment failed');
      loadAllData();
    } catch (err) {
      alert(err.message);
    }
  };

  const filterList = (list) => {
    const q = searchQuery.toLowerCase();
    return list.filter(item => {
      if (statusFilter !== 'ALL' && item.status && item.status !== statusFilter) {
        return false;
      }
      return Object.values(item).some(val => String(val ?? '').toLowerCase().includes(q));
    });
  };

  const handleExportPOCSV = () => {
    const filteredPOs = filterList(pos).map(p => ({
      'PO Number': formatDocNumber('PO', p.id),
      'Linked PR Number': formatDocNumber('PR', p.pr_id),
      'Vendor': p.vendor_name,
      'Material': p.material_name,
      'Quantity': p.quantity,
      'Unit Price ($)': p.unit_price,
      'Total Amount ($)': p.total_amount,
      'Status': p.status,
      'Created By': p.created_by,
      'Approved By': p.approved_by,
      'Approval Comment': p.approval_comment || ''
    }));
    exportToCSV(filteredPOs, 'Purchase_Orders_Report.csv');
  };

  const getUtilColorClass = (pct) => {
    if (pct < 70) return 'bg-green-600';
    if (pct <= 90) return 'bg-amber-500';
    return 'bg-red-600';
  };

  return (
    <div className="sap-procurement">
      <div className="sap-page-header">
        <div>
          <h1 className="sap-page-title">Procurement (MM) — Procure to Pay (P2P)</h1>
          <p className="sap-page-subtitle">Standard SAP Materials Management workflow, Department Budget Control & 3-Way Match</p>
        </div>
        {activeSubTab === 'pr' && (
          <button className="sap-btn sap-btn-primary" onClick={openCreatePRModal}>
            <Plus className="w-4 h-4 mr-1.5 inline" /> Create Purchase Requisition (PR)
          </button>
        )}
      </div>

      <div className="sap-tabs-bar">
        <button className={`sap-tab-btn ${activeSubTab === 'pr' ? 'active' : ''}`} onClick={() => setActiveSubTab('pr')}>Purchase Requisitions ({prs.length})</button>
        <button className={`sap-tab-btn ${activeSubTab === 'po' ? 'active' : ''}`} onClick={() => setActiveSubTab('po')}>Purchase Orders ({pos.length})</button>
        <button className={`sap-tab-btn ${activeSubTab === 'gr' ? 'active' : ''}`} onClick={() => setActiveSubTab('gr')}>Goods Receipts ({grs.length})</button>
        <button className={`sap-tab-btn ${activeSubTab === 'invoices' ? 'active' : ''}`} onClick={() => setActiveSubTab('invoices')}>Invoices ({invoices.length})</button>
        <button className={`sap-tab-btn ${activeSubTab === 'budget-view' ? 'active' : ''}`} onClick={() => setActiveSubTab('budget-view')}>Budget Utilization</button>
        <button className={`sap-tab-btn ${activeSubTab === 'flow' ? 'active' : ''}`} onClick={() => setActiveSubTab('flow')}>Process Flow View</button>
      </div>

      {activeSubTab !== 'flow' && activeSubTab !== 'budget-view' && (
        <TableSearchFilter 
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          placeholder={`Search ${activeSubTab.toUpperCase()} records...`}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          statusOptions={
            activeSubTab === 'pr' ? ['Draft', 'Approved', 'Rejected'] :
            activeSubTab === 'po' ? ['Open', 'Goods Received', 'Invoiced', 'Closed'] :
            activeSubTab === 'invoices' ? ['Pending', 'Paid'] : []
          }
          extraFilters={
            activeSubTab === 'po' && (
              <button className="sap-btn sap-btn-secondary text-xs" onClick={handleExportPOCSV}>
                <Download className="w-3.5 h-3.5 mr-1 inline" /> Export to CSV
              </button>
            )
          }
        />
      )}

      {/* BUDGET UTILIZATION SUB-TAB */}
      {activeSubTab === 'budget-view' && (
        <div className="sap-card space-y-4">
          <div className="flex justify-between items-center pb-2 border-b">
            <div>
              <h3 className="font-bold text-gray-800 text-sm flex items-center gap-2">
                <PieChart className="w-4 h-4 text-blue-600" />
                Department Annual Budget Utilization (FY 2026)
              </h3>
              <p className="text-xs text-gray-500">Real-time soft budget control tracking based on approved PR values</p>
            </div>
          </div>

          <div className="overflow-hidden border border-gray-200 rounded-lg">
            <table className="sap-table">
              <thead>
                <tr>
                  <th>Department</th>
                  <th>Annual Budget ($)</th>
                  <th>Amount Used (Approved PRs)</th>
                  <th>Remaining Budget ($)</th>
                  <th>Utilization %</th>
                  <th>Budget Health</th>
                </tr>
              </thead>
              <tbody>
                {budgets.map((b) => (
                  <tr key={b.id}>
                    <td className="font-bold text-gray-800">{b.department}</td>
                    <td className="font-mono">${Number(b.annual_budget).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                    <td className="font-mono text-blue-700">${Number(b.used_amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                    <td className={`font-mono font-bold ${b.remaining_budget < 0 ? 'text-red-600' : 'text-green-700'}`}>
                      ${Number(b.remaining_budget).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="font-mono font-semibold">{b.utilization_pct}%</td>
                    <td className="w-48">
                      <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
                        <div 
                          className={`h-2.5 rounded-full transition-all ${getUtilColorClass(b.utilization_pct)}`} 
                          style={{ width: `${Math.min(b.utilization_pct, 100)}%` }} 
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-3 bg-blue-50 border border-blue-100 rounded-lg text-xs text-blue-900 space-y-1">
            <p className="font-semibold">Why Soft Budget Control Matters in SAP MM:</p>
            <p>Budget control prevents departments from overspending before finance notices. Unlike credit checks, budget overages emit soft warnings requiring explicit approver sign-off, allowing legitimate operational exceptions while maintaining audit trails.</p>
          </div>
        </div>
      )}

      {/* 1. PR TAB */}
      {activeSubTab === 'pr' && (
        <div className="sap-card p-0 overflow-hidden">
          <table className="sap-table">
            <thead>
              <tr>
                <th>PR Number</th>
                <th>Material</th>
                <th>Quantity</th>
                <th>Requested By</th>
                <th>Department</th>
                <th>Status</th>
                <th>Approved By & Comment</th>
                <th className="text-right">Workflow Action</th>
              </tr>
            </thead>
            <tbody>
              {filterList(prs).map((pr) => (
                <tr key={pr.id}>
                  <td className="font-mono text-xs font-semibold text-blue-700">{formatDocNumber('PR', pr.id)}</td>
                  <td className="font-medium text-gray-800">{pr.material_name}</td>
                  <td className="font-mono">{pr.quantity} {pr.unit_of_measure}</td>
                  <td className="text-gray-600">{pr.requested_by}</td>
                  <td><span className="sap-tag">{pr.department}</span></td>
                  <td>
                    <span className={`sap-status-pill ${pr.status === 'Approved' ? 'active' : pr.status === 'Rejected' ? 'inactive' : 'upcoming'}`}>
                      {pr.status}
                    </span>
                  </td>
                  <td className="text-xs text-gray-500">
                    {pr.approved_by ? (
                      <div>
                        <span className="font-semibold text-gray-700">{pr.approved_by}</span>
                        {pr.approval_comment && <p className="text-gray-500 italic mt-0.5">"{pr.approval_comment}"</p>}
                      </div>
                    ) : ('—')}
                  </td>
                  <td className="text-right">
                    {pr.status === 'Draft' && (
                      <button 
                        className="sap-btn sap-btn-primary text-xs py-1 px-2"
                        onClick={() => {
                          setSelectedItem(pr);
                          setFormError('');
                          setOverrideChecked(false);
                          const mat = materials.find(m => m.id === pr.material_id);
                          const estVal = mat ? Number(mat.unit_price) * Number(pr.quantity) : 0;
                          const warning = checkBudgetOverage(pr.department, estVal);
                          setBudgetWarning(warning || '');
                          setFormData({ 
                            approver: sampleUsers.find(u => u !== pr.requested_by) || 'Rohan Mehta',
                            approval_comment: 'Approved - Necessary inventory restock'
                          });
                          setModalType('approve-pr');
                        }}
                      >
                        Review & Approve
                      </button>
                    )}
                    {pr.status === 'Approved' && (
                      <button 
                        className="sap-btn sap-btn-secondary text-xs py-1 px-2.5 border-blue-200 text-blue-700 hover:bg-blue-50"
                        onClick={() => openCreatePOModal(pr)}
                      >
                        <ShoppingCart className="w-3.5 h-3.5 mr-1 inline" /> Create PO
                      </button>
                    )}
                    {pr.status === 'Rejected' && <span className="text-xs text-red-500 font-medium">PR Rejected</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 2. PO TAB */}
      {activeSubTab === 'po' && (
        <div className="sap-card p-0 overflow-hidden">
          <table className="sap-table">
            <thead>
              <tr>
                <th>PO Number</th>
                <th>Linked PR</th>
                <th>Vendor</th>
                <th>Material</th>
                <th>Quantity</th>
                <th>Total Amount</th>
                <th>Status</th>
                <th>Approver Comment</th>
                <th className="text-right">Next Action</th>
              </tr>
            </thead>
            <tbody>
              {filterList(pos).map((po) => (
                <tr key={po.id}>
                  <td className="font-mono text-xs font-semibold text-blue-700">{formatDocNumber('PO', po.id)}</td>
                  <td className="font-mono text-xs text-gray-500">{formatDocNumber('PR', po.pr_id)}</td>
                  <td className="font-medium text-gray-800">{po.vendor_name}</td>
                  <td>{po.material_name}</td>
                  <td className="font-mono">{po.quantity} {po.unit_of_measure}</td>
                  <td className="font-mono font-bold text-gray-900">${Number(po.total_amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                  <td>
                    <span className={`sap-status-pill ${po.status === 'Closed' ? 'active' : po.status === 'Invoiced' ? 'amber' : po.status === 'Goods Received' ? 'blue' : 'upcoming'}`}>
                      {po.status}
                    </span>
                  </td>
                  <td className="text-xs text-gray-500 italic">{po.approval_comment || '—'}</td>
                  <td className="text-right">
                    {po.status === 'Open' && (
                      <button className="sap-btn sap-btn-secondary text-xs py-1 px-2 border-indigo-200 text-indigo-700 hover:bg-indigo-50" onClick={() => openCreateGRModal(po)}>
                        <PackageCheck className="w-3.5 h-3.5 mr-1 inline" /> Post GR
                      </button>
                    )}
                    {po.status === 'Goods Received' && (
                      <button className="sap-btn sap-btn-secondary text-xs py-1 px-2 border-amber-200 text-amber-800 hover:bg-amber-50" onClick={() => openCreateInvoiceModal(po)}>
                        <FileText className="w-3.5 h-3.5 mr-1 inline" /> Post Invoice
                      </button>
                    )}
                    {po.status === 'Invoiced' && <span className="sap-table-status-label text-amber-700 font-semibold">Pending Payment</span>}
                    {po.status === 'Closed' && <span className="sap-table-status-label text-green-700 font-semibold">PO Completed</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 3. GR TAB */}
      {activeSubTab === 'gr' && (
        <div className="sap-card p-0 overflow-hidden">
          <table className="sap-table">
            <thead>
              <tr>
                <th>GR Document #</th>
                <th>Linked PO #</th>
                <th>Vendor</th>
                <th>Material</th>
                <th>Qty Received</th>
                <th>Received By</th>
                <th>Receipt Date</th>
              </tr>
            </thead>
            <tbody>
              {filterList(grs).map((gr) => (
                <tr key={gr.id}>
                  <td className="font-mono text-xs font-semibold text-indigo-700">{formatDocNumber('GR', gr.id)}</td>
                  <td className="font-mono text-xs text-gray-500">{formatDocNumber('PO', gr.po_id)}</td>
                  <td className="font-medium text-gray-800">{gr.vendor_name}</td>
                  <td>{gr.material_name}</td>
                  <td className="font-mono font-semibold text-green-700">{gr.quantity_received} units</td>
                  <td className="text-gray-600">{gr.received_by}</td>
                  <td className="text-xs text-gray-500">{new Date(gr.receipt_date).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 4. INVOICES TAB */}
      {activeSubTab === 'invoices' && (
        <div className="sap-card p-0 overflow-hidden">
          <table className="sap-table">
            <thead>
              <tr>
                <th>Invoice #</th>
                <th>Linked PO #</th>
                <th>Vendor</th>
                <th>Invoice Amount</th>
                <th>PO Total Amount</th>
                <th>Status</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {filterList(invoices).map((inv) => (
                <tr key={inv.id}>
                  <td className="font-mono text-xs font-semibold text-amber-800">{formatDocNumber('INV', inv.id)}</td>
                  <td className="font-mono text-xs text-gray-500">{formatDocNumber('PO', inv.po_id)}</td>
                  <td className="font-medium text-gray-800">{inv.vendor_name}</td>
                  <td className="font-mono font-bold text-gray-900">${Number(inv.invoice_amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                  <td className="font-mono text-gray-500">${Number(inv.po_total).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                  <td>
                    <span className={`sap-status-pill ${inv.status === 'Paid' ? 'active' : 'upcoming'}`}>
                      {inv.status}
                    </span>
                  </td>
                  <td className="text-right">
                    {inv.status === 'Pending' ? (
                      <button className="sap-btn sap-btn-primary text-xs py-1 px-3 bg-green-600 hover:bg-green-700" onClick={() => handlePayInvoice(inv.id)}>
                        <CreditCard className="w-3.5 h-3.5 mr-1 inline" /> Mark as Paid
                      </button>
                    ) : (
                      <span className="text-xs text-gray-400 font-medium">Cleared</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 5. PROCESS FLOW VIEW */}
      {activeSubTab === 'flow' && (
        <div className="sap-card">
          <div className="mb-6 flex items-center gap-4">
            <label className="sap-form-label mb-0">Select Purchase Requisition (PR):</label>
            <select className="sap-select w-64" value={flowPrId} onChange={(e) => setFlowPrId(e.target.value)}>
              {prs.map(pr => (
                <option key={pr.id} value={pr.id}>
                  {formatDocNumber('PR', pr.id)} ({pr.material_name} - {pr.status})
                </option>
              ))}
            </select>
          </div>

          {flowData && flowData.pr ? (
            <div className="space-y-8">
              <div className="grid grid-cols-4 gap-2 relative">
                <div className="absolute top-1/2 left-0 right-0 h-1 bg-gray-200 -z-0 transform -translate-y-1/2 px-12" />

                <div className={`p-4 rounded-lg border bg-white z-10 ${flowData.pr ? 'border-blue-500 ring-1 ring-blue-500' : 'border-gray-200'}`}>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="w-7 h-7 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center font-bold">1</span>
                    <h4 className="font-semibold text-gray-800 text-sm">Purchase Requisition</h4>
                  </div>
                  <div className="text-xs space-y-1 text-gray-600">
                    <p><span className="font-semibold">ID:</span> {formatDocNumber('PR', flowData.pr.id)}</p>
                    <p><span className="font-semibold">Material:</span> {flowData.pr.material_name}</p>
                    <p><span className="font-semibold">Status:</span> <span className="font-bold text-blue-600">{flowData.pr.status}</span></p>
                    {flowData.pr.approval_comment && (
                      <p className="text-gray-500 italic mt-1 flex items-start gap-1">
                        <MessageSquare className="w-3 h-3 text-blue-500 inline mt-0.5" /> "{flowData.pr.approval_comment}"
                      </p>
                    )}
                  </div>
                </div>

                <div className={`p-4 rounded-lg border bg-white z-10 ${flowData.po ? 'border-blue-500 ring-1 ring-blue-500' : 'border-gray-200 opacity-60'}`}>
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`w-7 h-7 rounded-full text-xs flex items-center justify-center font-bold ${flowData.po ? 'bg-blue-600 text-white' : 'bg-gray-300 text-gray-600'}`}>2</span>
                    <h4 className="font-semibold text-gray-800 text-sm">Purchase Order</h4>
                  </div>
                  {flowData.po ? (
                    <div className="text-xs space-y-1 text-gray-600">
                      <p><span className="font-semibold">ID:</span> {formatDocNumber('PO', flowData.po.id)}</p>
                      <p><span className="font-semibold">Vendor:</span> {flowData.po.vendor_name}</p>
                      <p><span className="font-semibold">Total:</span> ${Number(flowData.po.total_amount).toFixed(2)}</p>
                      <p><span className="font-semibold">Status:</span> <span className="font-bold text-blue-600">{flowData.po.status}</span></p>
                    </div>
                  ) : (<p className="text-xs text-gray-400">Awaiting PO</p>)}
                </div>

                <div className={`p-4 rounded-lg border bg-white z-10 ${flowData.gr ? 'border-indigo-500 ring-1 ring-indigo-500' : 'border-gray-200 opacity-60'}`}>
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`w-7 h-7 rounded-full text-xs flex items-center justify-center font-bold ${flowData.gr ? 'bg-indigo-600 text-white' : 'bg-gray-300 text-gray-600'}`}>3</span>
                    <h4 className="font-semibold text-gray-800 text-sm">Goods Receipt</h4>
                  </div>
                  {flowData.gr ? (
                    <div className="text-xs space-y-1 text-gray-600">
                      <p><span className="font-semibold">ID:</span> {formatDocNumber('GR', flowData.gr.id)}</p>
                      <p><span className="font-semibold">Qty Recv:</span> {flowData.gr.quantity_received}</p>
                      <p><span className="font-semibold">Status:</span> <span className="font-bold text-indigo-600">Received</span></p>
                    </div>
                  ) : (<p className="text-xs text-gray-400">Awaiting Goods Arrival</p>)}
                </div>

                <div className={`p-4 rounded-lg border bg-white z-10 ${flowData.invoice ? 'border-green-500 ring-1 ring-green-500' : 'border-gray-200 opacity-60'}`}>
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`w-7 h-7 rounded-full text-xs flex items-center justify-center font-bold ${flowData.invoice?.status === 'Paid' ? 'bg-green-600 text-white' : flowData.invoice ? 'bg-amber-500 text-white' : 'bg-gray-300 text-gray-600'}`}>4</span>
                    <h4 className="font-semibold text-gray-800 text-sm">Vendor Invoice</h4>
                  </div>
                  {flowData.invoice ? (
                    <div className="text-xs space-y-1 text-gray-600">
                      <p><span className="font-semibold">ID:</span> {formatDocNumber('INV', flowData.invoice.id)}</p>
                      <p><span className="font-semibold">Amount:</span> ${Number(flowData.invoice.invoice_amount).toFixed(2)}</p>
                      <p><span className="font-semibold">Status:</span> <span className={`font-bold ${flowData.invoice.status === 'Paid' ? 'text-green-600' : 'text-amber-600'}`}>{flowData.invoice.status}</span></p>
                    </div>
                  ) : (<p className="text-xs text-gray-400">Awaiting Invoice</p>)}
                </div>
              </div>
            </div>
          ) : (<p className="text-sm text-gray-500">No PR selected.</p>)}
        </div>
      )}

      {/* Approve PR Modal with SOFT BUDGET OVERRIDE */}
      {modalType === 'approve-pr' && selectedItem && (
        <div className="sap-modal-overlay">
          <div className="sap-modal">
            <div className="sap-modal-header">
              <h3 className="font-semibold text-gray-800">Review {formatDocNumber('PR', selectedItem.id)}</h3>
              <button onClick={() => setModalType(null)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
            </div>
            <div className="sap-modal-body">
              {formError && <div className="sap-form-error">{formError}</div>}

              {budgetWarning && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded text-xs text-amber-800 flex items-start gap-2 mb-3">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">{budgetWarning}</p>
                    <label className="flex items-center gap-2 mt-2 cursor-pointer font-semibold text-amber-900">
                      <input 
                        type="checkbox"
                        className="rounded"
                        checked={overrideChecked}
                        onChange={(e) => setOverrideChecked(e.target.checked)}
                      />
                      Approve despite exceeding budget
                    </label>
                  </div>
                </div>
              )}
              
              <div className="p-3 bg-gray-50 rounded border text-xs space-y-1">
                <p><span className="font-semibold">Material:</span> {selectedItem.material_name}</p>
                <p><span className="font-semibold">Quantity:</span> {selectedItem.quantity} {selectedItem.unit_of_measure}</p>
                <p><span className="font-semibold">Department:</span> {selectedItem.department}</p>
              </div>

              <div className="sap-form-group">
                <label className="sap-form-label">Approved By User *</label>
                <select className="sap-select" value={formData.approver} onChange={(e) => setFormData({ ...formData, approver: e.target.value })}>
                  {sampleUsers.map(u => <option key={u} value={u}>{u}</option>)}
                </select>
              </div>

              <div className="sap-form-group">
                <label className="sap-form-label">Approval / Rejection Comment *</label>
                <textarea 
                  required
                  rows="3"
                  className="sap-input"
                  placeholder="e.g. Approved - Necessary inventory restock within department budget"
                  value={formData.approval_comment || ''}
                  onChange={(e) => setFormData({ ...formData, approval_comment: e.target.value })}
                />
              </div>
            </div>
            <div className="sap-modal-footer">
              <button type="button" className="sap-btn sap-btn-secondary text-red-600 hover:bg-red-50" onClick={() => handlePRStatusUpdate(selectedItem.id, 'Rejected', formData.approver)}>
                Reject PR
              </button>
              <button type="button" className="sap-btn sap-btn-primary" onClick={() => handlePRStatusUpdate(selectedItem.id, 'Approved', formData.approver)}>
                Approve PR
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create PR Modal with Budget Warning */}
      {modalType === 'create-pr' && (
        <div className="sap-modal-overlay">
          <div className="sap-modal">
            <div className="sap-modal-header">
              <h3 className="font-semibold text-gray-800">Create Purchase Requisition (PR)</h3>
              <button onClick={() => setModalType(null)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleCreatePR}>
              <div className="sap-modal-body">
                {formError && <div className="sap-form-error">{formError}</div>}
                
                {budgetWarning && (
                  <div className="p-2.5 bg-amber-50 border border-amber-200 rounded text-xs text-amber-800 flex items-center gap-2 mb-3">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span className="font-medium">{budgetWarning}</span>
                  </div>
                )}

                <div className="sap-form-group">
                  <label className="sap-form-label">Select Material *</label>
                  <select 
                    className="sap-select" 
                    value={formData.material_id} 
                    onChange={(e) => handlePRFormChange({ ...formData, material_id: e.target.value })}
                  >
                    {materials.map(m => <option key={m.id} value={m.id}>{m.name} (${m.unit_price} / {m.unit_of_measure})</option>)}
                  </select>
                </div>
                <div className="sap-form-group">
                  <label className="sap-form-label">Quantity *</label>
                  <input 
                    type="number" 
                    min="1" 
                    required 
                    className="sap-input" 
                    value={formData.quantity} 
                    onChange={(e) => handlePRFormChange({ ...formData, quantity: e.target.value })} 
                  />
                </div>
                <div className="sap-form-group">
                  <label className="sap-form-label">Requested By *</label>
                  <select className="sap-select" value={formData.requested_by} onChange={(e) => handlePRFormChange({ ...formData, requested_by: e.target.value })}>
                    {sampleUsers.map(u => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
                <div className="sap-form-group">
                  <label className="sap-form-label">Department *</label>
                  <select className="sap-select" value={formData.department} onChange={(e) => handlePRFormChange({ ...formData, department: e.target.value })}>
                    {departments.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
              </div>
              <div className="sap-modal-footer">
                <button type="button" className="sap-btn sap-btn-secondary" onClick={() => setModalType(null)}>Cancel</button>
                <button type="submit" className="sap-btn sap-btn-primary">Create PR (Draft)</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create PO Modal */}
      {modalType === 'create-po' && selectedItem && (
        <div className="sap-modal-overlay">
          <div className="sap-modal">
            <div className="sap-modal-header">
              <h3 className="font-semibold text-gray-800">Create PO from {formatDocNumber('PR', selectedItem.id)}</h3>
              <button onClick={() => setModalType(null)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleCreatePO}>
              <div className="sap-modal-body">
                {formError && <div className="sap-form-error">{formError}</div>}
                
                <div className="sap-form-group">
                  <label className="sap-form-label">Select Vendor *</label>
                  <select className="sap-select" value={formData.vendor_id} onChange={(e) => setFormData({ ...formData, vendor_id: e.target.value })}>
                    {vendors.map(v => <option key={v.id} value={v.id}>{v.name} ({v.category})</option>)}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="sap-form-group">
                    <label className="sap-form-label">Quantity *</label>
                    <input type="number" min="1" required className="sap-input" value={formData.quantity} onChange={(e) => setFormData({ ...formData, quantity: e.target.value })} />
                  </div>
                  <div className="sap-form-group">
                    <label className="sap-form-label">Unit Price ($) *</label>
                    <input type="number" step="0.01" min="0" required className="sap-input" value={formData.unit_price} onChange={(e) => setFormData({ ...formData, unit_price: e.target.value })} />
                  </div>
                </div>

                <div className="sap-form-group">
                  <label className="sap-form-label">PO Issuance Comment *</label>
                  <input type="text" required className="sap-input" value={formData.approval_comment || ''} onChange={(e) => setFormData({ ...formData, approval_comment: e.target.value })} />
                </div>
              </div>
              <div className="sap-modal-footer">
                <button type="button" className="sap-btn sap-btn-secondary" onClick={() => setModalType(null)}>Cancel</button>
                <button type="submit" className="sap-btn sap-btn-primary">Issue Purchase Order</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Post GR Modal */}
      {modalType === 'create-gr' && selectedItem && (
        <div className="sap-modal-overlay">
          <div className="sap-modal">
            <div className="sap-modal-header">
              <h3 className="font-semibold text-gray-800">Post GR for {formatDocNumber('PO', selectedItem.id)}</h3>
              <button onClick={() => setModalType(null)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleCreateGR}>
              <div className="sap-modal-body">
                {formError && <div className="sap-form-error">{formError}</div>}
                <div className="sap-form-group">
                  <label className="sap-form-label">Quantity Received *</label>
                  <input type="number" min="1" max={selectedItem.quantity} required className="sap-input" value={formData.quantity_received} onChange={(e) => setFormData({ ...formData, quantity_received: e.target.value })} />
                </div>
                <div className="sap-form-group">
                  <label className="sap-form-label">Received By *</label>
                  <select className="sap-select" value={formData.received_by} onChange={(e) => setFormData({ ...formData, received_by: e.target.value })}>
                    {sampleUsers.map(u => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
              </div>
              <div className="sap-modal-footer">
                <button type="button" className="sap-btn sap-btn-secondary" onClick={() => setModalType(null)}>Cancel</button>
                <button type="submit" className="sap-btn sap-btn-primary bg-indigo-600 hover:bg-indigo-700">Confirm Goods Receipt</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Post Invoice Modal */}
      {modalType === 'create-invoice' && selectedItem && (
        <div className="sap-modal-overlay">
          <div className="sap-modal">
            <div className="sap-modal-header">
              <h3 className="font-semibold text-gray-800">Post Invoice for {formatDocNumber('PO', selectedItem.id)}</h3>
              <button onClick={() => setModalType(null)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleCreateInvoice}>
              <div className="sap-modal-body">
                {formError && <div className="sap-form-error font-semibold">{formError}</div>}
                <div className="sap-form-group">
                  <label className="sap-form-label">Billed Invoice Amount ($) *</label>
                  <input type="number" step="0.01" min="0" required className="sap-input" value={formData.invoice_amount} onChange={(e) => setFormData({ ...formData, invoice_amount: e.target.value })} />
                </div>
              </div>
              <div className="sap-modal-footer">
                <button type="button" className="sap-btn sap-btn-secondary" onClick={() => setModalType(null)}>Cancel</button>
                <button type="submit" className="sap-btn sap-btn-primary bg-amber-600 hover:bg-amber-700">Post Vendor Invoice</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
