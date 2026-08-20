import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  ShoppingCart, 
  Truck, 
  Receipt, 
  CreditCard, 
  AlertTriangle,
  Download,
  X,
  MessageSquare
} from 'lucide-react';
import { formatDocNumber } from '../utils/formatters';
import { exportToCSV } from '../utils/csvExport';
import { TableSearchFilter } from './TableSearchFilter';
import { API_BASE } from '../config/apiConfig';
const sampleUsers = ['Aditi Sharma', 'Rohan Mehta', 'Priya Nair'];

export const Sales = ({ currentUser }) => {
  const [activeSubTab, setActiveSubTab] = useState('so');

  const [sos, setSos] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [billings, setBillings] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [materials, setMaterials] = useState([]);

  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [modalType, setModalType] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);

  const [formData, setFormData] = useState({});
  const [formError, setFormError] = useState('');

  const [flowSoId, setFlowSoId] = useState('');
  const [flowData, setFlowData] = useState(null);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [soRes, delRes, bilRes, custRes, matRes] = await Promise.all([
        fetch(`${API_BASE}/so`),
        fetch(`${API_BASE}/deliveries`),
        fetch(`${API_BASE}/billings`),
        fetch(`${API_BASE}/customers`),
        fetch(`${API_BASE}/materials`)
      ]);

      const soData = await soRes.json();
      const delData = await delRes.json();
      const bilData = await bilRes.json();
      const custData = await custRes.json();
      const matData = await matRes.json();

      setSos(Array.isArray(soData) ? soData : []);
      setDeliveries(Array.isArray(delData) ? delData : []);
      setBillings(Array.isArray(bilData) ? bilData : []);
      setCustomers(Array.isArray(custData) ? custData : []);
      setMaterials(Array.isArray(matData) ? matData : []);

      if (soData.length > 0 && !flowSoId) {
        setFlowSoId(soData[0].id.toString());
      }
    } catch (err) {
      console.error('Error fetching sales data:', err);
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
    if (!flowSoId) return;
    fetch(`${API_BASE}/sales/flow/${flowSoId}`)
      .then(res => res.json())
      .then(data => setFlowData(data))
      .catch(err => console.error('Error fetching sales flow:', err));
  }, [flowSoId, sos, deliveries, billings]);

  const openCreateSOModal = () => {
    setFormError('');
    const firstMat = materials[0];
    setFormData({
      customer_id: customers[0]?.id || '',
      material_id: firstMat?.id || '',
      quantity: 10,
      unit_price: firstMat ? firstMat.unit_price : 0,
      created_by: currentUser.name
    });
    setModalType('create-so');
  };

  const handleMaterialChange = (matId) => {
    const mat = materials.find(m => m.id === Number(matId));
    setFormData({
      ...formData,
      material_id: matId,
      unit_price: mat ? mat.unit_price : formData.unit_price
    });
  };

  const handleCreateSO = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      const res = await fetch(`${API_BASE}/so`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Failed to create Sales Order');
      setModalType(null);
      loadAllData();
    } catch (err) {
      setFormError(err.message);
    }
  };

  // Approve / Reject Sales Order with REQUIRED Approval Comment
  const handleSOStatusUpdate = async (soId, status, approver) => {
    if (!formData.approval_comment || !formData.approval_comment.trim()) {
      setFormError('An approval or rejection comment is required.');
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/so/${soId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          status, 
          approved_by: approver,
          approval_comment: formData.approval_comment.trim() 
        })
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Sales Order approval failed');
      setModalType(null);
      loadAllData();
    } catch (err) {
      setFormError(err.message);
    }
  };

  const openCreateDeliveryModal = (so) => {
    setFormError('');
    setSelectedItem(so);
    setFormData({
      so_id: so.id,
      quantity_delivered: so.quantity
    });
    setModalType('create-delivery');
  };

  const handleCreateDelivery = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      const res = await fetch(`${API_BASE}/deliveries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Outbound Delivery Failed');
      setModalType(null);
      loadAllData();
    } catch (err) {
      setFormError(err.message);
    }
  };

  const openCreateBillingModal = (so) => {
    setFormError('');
    setSelectedItem(so);
    setFormData({
      so_id: so.id,
      billing_amount: so.total_amount
    });
    setModalType('create-billing');
  };

  const handleCreateBilling = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      const res = await fetch(`${API_BASE}/billings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Billing Posting Failed');
      setModalType(null);
      loadAllData();
    } catch (err) {
      setFormError(err.message);
    }
  };

  const handlePayBilling = async (billingId) => {
    try {
      const res = await fetch(`${API_BASE}/billings/${billingId}/pay`, { method: 'PUT' });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Payment clearing failed');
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

  // CSV Export for Sales Orders
  const handleExportSOCSV = () => {
    const filteredSOs = filterList(sos).map(s => ({
      'SO Number': formatDocNumber('SO', s.id),
      'Customer': s.customer_name,
      'Material': s.material_name,
      'Quantity': s.quantity,
      'Unit Price ($)': s.unit_price,
      'Total Amount ($)': s.total_amount,
      'Status': s.status,
      'Created By': s.created_by,
      'Approved By': s.approved_by || '',
      'Approval Comment': s.approval_comment || ''
    }));
    exportToCSV(filteredSOs, 'Sales_Orders_Report.csv');
  };

  return (
    <div className="sap-sales">
      <div className="sap-page-header">
        <div>
          <h1 className="sap-page-title">Sales & Distribution (SD) — Order to Cash (O2C)</h1>
          <p className="sap-page-subtitle">Standard SAP Sales Order workflow, Customer Credit Limit Checks & Billing</p>
        </div>
        {activeSubTab === 'so' && (
          <button className="sap-btn sap-btn-primary" onClick={openCreateSOModal}>
            <Plus className="w-4 h-4 mr-1.5 inline" /> Create Sales Order (SO)
          </button>
        )}
      </div>

      <div className="sap-tabs-bar">
        <button className={`sap-tab-btn ${activeSubTab === 'so' ? 'active' : ''}`} onClick={() => setActiveSubTab('so')}>Sales Orders ({sos.length})</button>
        <button className={`sap-tab-btn ${activeSubTab === 'deliveries' ? 'active' : ''}`} onClick={() => setActiveSubTab('deliveries')}>Deliveries ({deliveries.length})</button>
        <button className={`sap-tab-btn ${activeSubTab === 'billings' ? 'active' : ''}`} onClick={() => setActiveSubTab('billings')}>Billing Documents ({billings.length})</button>
        <button className={`sap-tab-btn ${activeSubTab === 'flow' ? 'active' : ''}`} onClick={() => setActiveSubTab('flow')}>Process Flow View</button>
      </div>

      {activeSubTab !== 'flow' && (
        <TableSearchFilter 
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          placeholder={`Search ${activeSubTab.toUpperCase()} records...`}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          statusOptions={
            activeSubTab === 'so' ? ['Draft', 'Approved', 'Rejected', 'Delivered', 'Billed', 'Closed'] :
            activeSubTab === 'billings' ? ['Pending', 'Paid'] : []
          }
          extraFilters={
            activeSubTab === 'so' && (
              <button className="sap-btn sap-btn-secondary text-xs" onClick={handleExportSOCSV}>
                <Download className="w-3.5 h-3.5 mr-1 inline" /> Export to CSV
              </button>
            )
          }
        />
      )}

      {/* 1. SO TAB */}
      {activeSubTab === 'so' && (
        <div className="sap-card p-0 overflow-hidden">
          <table className="sap-table">
            <thead>
              <tr>
                <th>SO Number</th>
                <th>Customer</th>
                <th>Available Credit</th>
                <th>Material</th>
                <th>Qty</th>
                <th>Total Amount</th>
                <th>Status</th>
                <th>Approver Comment</th>
                <th className="text-right">Workflow Action</th>
              </tr>
            </thead>
            <tbody>
              {filterList(sos).map((so) => (
                <tr key={so.id}>
                  <td className="font-mono text-xs font-semibold text-blue-700">{formatDocNumber('SO', so.id)}</td>
                  <td className="font-medium text-gray-800">{so.customer_name}</td>
                  <td>
                    <span className={`font-mono text-xs font-semibold ${so.remaining_credit < so.total_amount && so.status === 'Draft' ? 'text-red-600 font-bold' : 'text-gray-600'}`}>
                      ${Number(so.remaining_credit).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </span>
                  </td>
                  <td>{so.material_name}</td>
                  <td className="font-mono">{so.quantity} {so.unit_of_measure}</td>
                  <td className="font-mono font-bold text-gray-900">${Number(so.total_amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                  <td>
                    <span className={`sap-status-pill ${so.status === 'Closed' ? 'active' : so.status === 'Billed' ? 'amber' : so.status === 'Delivered' ? 'blue' : so.status === 'Approved' ? 'active' : so.status === 'Rejected' ? 'inactive' : 'upcoming'}`}>
                      {so.status}
                    </span>
                  </td>
                  <td className="text-xs text-gray-500 italic">
                    {so.approval_comment ? (
                      <span title={so.approval_comment}>"{so.approval_comment}"</span>
                    ) : ('—')}
                  </td>
                  <td className="text-right">
                    {so.status === 'Draft' && (
                      <button 
                        className="sap-btn sap-btn-primary text-xs py-1 px-2.5"
                        onClick={() => {
                          setSelectedItem(so);
                          setFormError('');
                          setFormData({ 
                            approver: sampleUsers.find(u => u !== so.created_by) || 'Rohan Mehta',
                            approval_comment: 'Approved - Customer credit verified'
                          });
                          setModalType('approve-so');
                        }}
                      >
                        Approve (Credit Check)
                      </button>
                    )}
                    {so.status === 'Approved' && (
                      <button className="sap-btn sap-btn-secondary text-xs py-1 px-2.5 border-blue-200 text-blue-700 hover:bg-blue-50" onClick={() => openCreateDeliveryModal(so)}>
                        <Truck className="w-3.5 h-3.5 mr-1 inline" /> Post Delivery
                      </button>
                    )}
                    {so.status === 'Delivered' && (
                      <button className="sap-btn sap-btn-secondary text-xs py-1 px-2.5 border-amber-200 text-amber-800 hover:bg-amber-50" onClick={() => openCreateBillingModal(so)}>
                        <Receipt className="w-3.5 h-3.5 mr-1 inline" /> Create Billing
                      </button>
                    )}
                    {so.status === 'Billed' && <span className="sap-table-status-label text-amber-700 font-semibold">Awaiting Payment</span>}
                    {so.status === 'Closed' && <span className="sap-table-status-label text-green-700 font-semibold">SO Completed</span>}
                    {so.status === 'Rejected' && (
                      <span className="sap-table-status-label text-red-500 font-semibold" title={so.approval_comment}>
                        SO Rejected ({so.approval_comment || 'Credit Block'})
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 2. DELIVERIES TAB */}
      {activeSubTab === 'deliveries' && (
        <div className="sap-card p-0 overflow-hidden">
          <table className="sap-table">
            <thead>
              <tr>
                <th>Delivery Note #</th>
                <th>Linked SO #</th>
                <th>Customer</th>
                <th>Material</th>
                <th>Qty Delivered</th>
                <th>Status</th>
                <th>Delivery Date</th>
              </tr>
            </thead>
            <tbody>
              {filterList(deliveries).map((del) => (
                <tr key={del.id}>
                  <td className="font-mono text-xs font-semibold text-blue-700">{formatDocNumber('DL', del.id)}</td>
                  <td className="font-mono text-xs text-gray-500">{formatDocNumber('SO', del.so_id)}</td>
                  <td className="font-medium text-gray-800">{del.customer_name}</td>
                  <td>{del.material_name}</td>
                  <td className="font-mono font-semibold text-blue-700">{del.quantity_delivered} units</td>
                  <td><span className="sap-status-pill active">{del.status}</span></td>
                  <td className="text-xs text-gray-500">{new Date(del.delivery_date).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 3. BILLING TAB */}
      {activeSubTab === 'billings' && (
        <div className="sap-card p-0 overflow-hidden">
          <table className="sap-table">
            <thead>
              <tr>
                <th>Billing Doc #</th>
                <th>Linked SO #</th>
                <th>Customer</th>
                <th>Billed Amount</th>
                <th>Status</th>
                <th>Billing Date</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {filterList(billings).map((bil) => (
                <tr key={bil.id}>
                  <td className="font-mono text-xs font-semibold text-amber-800">{formatDocNumber('BL', bil.id)}</td>
                  <td className="font-mono text-xs text-gray-500">{formatDocNumber('SO', bil.so_id)}</td>
                  <td className="font-medium text-gray-800">{bil.customer_name}</td>
                  <td className="font-mono font-bold text-gray-900">${Number(bil.billing_amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                  <td><span className={`sap-status-pill ${bil.status === 'Paid' ? 'active' : 'upcoming'}`}>{bil.status}</span></td>
                  <td className="text-xs text-gray-500">{new Date(bil.billing_date).toLocaleDateString()}</td>
                  <td className="text-right">
                    {bil.status === 'Pending' ? (
                      <button className="sap-btn sap-btn-primary text-xs py-1 px-3 bg-green-600 hover:bg-green-700" onClick={() => handlePayBilling(bil.id)}>
                        <CreditCard className="w-3.5 h-3.5 mr-1 inline" /> Receive Payment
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

      {/* 4. PROCESS FLOW VIEW */}
      {activeSubTab === 'flow' && (
        <div className="sap-card">
          <div className="mb-6 flex items-center gap-4">
            <label className="sap-form-label mb-0">Select Sales Order (SO):</label>
            <select className="sap-select w-64" value={flowSoId} onChange={(e) => setFlowSoId(e.target.value)}>
              {sos.map(so => (
                <option key={so.id} value={so.id}>
                  {formatDocNumber('SO', so.id)} ({so.customer_name} - ${so.total_amount})
                </option>
              ))}
            </select>
          </div>

          {flowData && flowData.so ? (
            <div className="space-y-8">
              <div className="grid grid-cols-3 gap-4 relative">
                <div className="absolute top-1/2 left-0 right-0 h-1 bg-gray-200 -z-0 transform -translate-y-1/2 px-16" />

                {/* SO */}
                <div className={`p-4 rounded-lg border bg-white z-10 ${flowData.so ? 'border-blue-500 ring-1 ring-blue-500' : 'border-gray-200'}`}>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="w-7 h-7 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center font-bold">1</span>
                    <h4 className="font-semibold text-gray-800 text-sm">Sales Order</h4>
                  </div>
                  <div className="text-xs space-y-1 text-gray-600">
                    <p><span className="font-semibold">ID:</span> {formatDocNumber('SO', flowData.so.id)}</p>
                    <p><span className="font-semibold">Customer:</span> {flowData.so.customer_name}</p>
                    <p><span className="font-semibold">Status:</span> <span className="font-bold text-blue-600">{flowData.so.status}</span></p>
                    {flowData.so.approval_comment && (
                      <p className="text-gray-500 italic mt-1 flex items-start gap-1">
                        <MessageSquare className="w-3 h-3 text-blue-500 inline mt-0.5" /> "{flowData.so.approval_comment}"
                      </p>
                    )}
                  </div>
                </div>

                {/* Delivery */}
                <div className={`p-4 rounded-lg border bg-white z-10 ${flowData.delivery ? 'border-blue-500 ring-1 ring-blue-500' : 'border-gray-200 opacity-60'}`}>
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`w-7 h-7 rounded-full text-xs flex items-center justify-center font-bold ${flowData.delivery ? 'bg-blue-600 text-white' : 'bg-gray-300 text-gray-600'}`}>2</span>
                    <h4 className="font-semibold text-gray-800 text-sm">Outbound Delivery</h4>
                  </div>
                  {flowData.delivery ? (
                    <div className="text-xs space-y-1 text-gray-600">
                      <p><span className="font-semibold">Doc #:</span> {formatDocNumber('DL', flowData.delivery.id)}</p>
                      <p><span className="font-semibold">Qty Delivered:</span> {flowData.delivery.quantity_delivered}</p>
                    </div>
                  ) : (<p className="text-xs text-gray-400">Awaiting Outbound Delivery</p>)}
                </div>

                {/* Billing */}
                <div className={`p-4 rounded-lg border bg-white z-10 ${flowData.billing ? 'border-green-500 ring-1 ring-green-500' : 'border-gray-200 opacity-60'}`}>
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`w-7 h-7 rounded-full text-xs flex items-center justify-center font-bold ${flowData.billing?.status === 'Paid' ? 'bg-green-600 text-white' : flowData.billing ? 'bg-amber-500 text-white' : 'bg-gray-300 text-gray-600'}`}>3</span>
                    <h4 className="font-semibold text-gray-800 text-sm">Customer Billing</h4>
                  </div>
                  {flowData.billing ? (
                    <div className="text-xs space-y-1 text-gray-600">
                      <p><span className="font-semibold">Doc #:</span> {formatDocNumber('BL', flowData.billing.id)}</p>
                      <p><span className="font-semibold">Status:</span> <span className={`font-bold ${flowData.billing.status === 'Paid' ? 'text-green-600' : 'text-amber-600'}`}>{flowData.billing.status}</span></p>
                    </div>
                  ) : (<p className="text-xs text-gray-400">Awaiting Billing</p>)}
                </div>
              </div>
            </div>
          ) : (<p className="text-sm text-gray-500">No SO selected.</p>)}
        </div>
      )}

      {/* Approve SO Modal with REQUIRED Approval Comment */}
      {modalType === 'approve-so' && selectedItem && (
        <div className="sap-modal-overlay">
          <div className="sap-modal">
            <div className="sap-modal-header">
              <h3 className="font-semibold text-gray-800">Approve {formatDocNumber('SO', selectedItem.id)}</h3>
              <button onClick={() => setModalType(null)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
            </div>
            <div className="sap-modal-body">
              {formError && <div className="sap-form-error"><AlertTriangle className="w-4 h-4 mr-1.5 inline" />{formError}</div>}

              <div className="p-3 bg-gray-50 rounded border text-xs space-y-1">
                <p><span className="font-semibold">Customer:</span> {selectedItem.customer_name}</p>
                <p><span className="font-semibold">Total Order Amount:</span> ${Number(selectedItem.total_amount).toFixed(2)}</p>
              </div>

              <div className="sap-form-group">
                <label className="sap-form-label">Approver User *</label>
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
                  placeholder="e.g. Approved - Customer credit exposure verified under $50,000 limit"
                  value={formData.approval_comment || ''}
                  onChange={(e) => setFormData({ ...formData, approval_comment: e.target.value })}
                />
              </div>
            </div>
            <div className="sap-modal-footer">
              <button type="button" className="sap-btn sap-btn-secondary text-red-600 hover:bg-red-50" onClick={() => handleSOStatusUpdate(selectedItem.id, 'Rejected', formData.approver)}>
                Reject Order
              </button>
              <button type="button" className="sap-btn sap-btn-primary" onClick={() => handleSOStatusUpdate(selectedItem.id, 'Approved', formData.approver)}>
                Approve Order
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create SO Modal */}
      {modalType === 'create-so' && (
        <div className="sap-modal-overlay">
          <div className="sap-modal">
            <div className="sap-modal-header">
              <h3 className="font-semibold text-gray-800">Create Sales Order (SO)</h3>
              <button onClick={() => setModalType(null)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleCreateSO}>
              <div className="sap-modal-body">
                {formError && <div className="sap-form-error">{formError}</div>}
                
                <div className="sap-form-group">
                  <label className="sap-form-label">Customer *</label>
                  <select className="sap-select" value={formData.customer_id} onChange={(e) => setFormData({ ...formData, customer_id: e.target.value })}>
                    {customers.map(c => <option key={c.id} value={c.id}>{c.name} (Credit Limit: ${Number(c.credit_limit).toLocaleString()})</option>)}
                  </select>
                </div>

                <div className="sap-form-group">
                  <label className="sap-form-label">Material *</label>
                  <select className="sap-select" value={formData.material_id} onChange={(e) => handleMaterialChange(e.target.value)}>
                    {materials.map(m => <option key={m.id} value={m.id}>{m.name} (Default Price: ${m.unit_price} / {m.unit_of_measure})</option>)}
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
              </div>
              <div className="sap-modal-footer">
                <button type="button" className="sap-btn sap-btn-secondary" onClick={() => setModalType(null)}>Cancel</button>
                <button type="submit" className="sap-btn sap-btn-primary">Create Sales Order (Draft)</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Post Delivery Modal */}
      {modalType === 'create-delivery' && selectedItem && (
        <div className="sap-modal-overlay">
          <div className="sap-modal">
            <div className="sap-modal-header">
              <h3 className="font-semibold text-gray-800">Post Delivery for {formatDocNumber('SO', selectedItem.id)}</h3>
              <button onClick={() => setModalType(null)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleCreateDelivery}>
              <div className="sap-modal-body">
                {formError && <div className="sap-form-error">{formError}</div>}
                <div className="sap-form-group">
                  <label className="sap-form-label">Delivered Quantity *</label>
                  <input type="number" min="1" max={selectedItem.quantity} required className="sap-input" value={formData.quantity_delivered} onChange={(e) => setFormData({ ...formData, quantity_delivered: e.target.value })} />
                </div>
              </div>
              <div className="sap-modal-footer">
                <button type="button" className="sap-btn sap-btn-secondary" onClick={() => setModalType(null)}>Cancel</button>
                <button type="submit" className="sap-btn sap-btn-primary">Post Outbound Delivery</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Post Billing Modal */}
      {modalType === 'create-billing' && selectedItem && (
        <div className="sap-modal-overlay">
          <div className="sap-modal">
            <div className="sap-modal-header">
              <h3 className="font-semibold text-gray-800">Post Billing for {formatDocNumber('SO', selectedItem.id)}</h3>
              <button onClick={() => setModalType(null)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleCreateBilling}>
              <div className="sap-modal-body">
                {formError && <div className="sap-form-error">{formError}</div>}
                <div className="sap-form-group">
                  <label className="sap-form-label">Billing Amount ($) *</label>
                  <input type="number" step="0.01" min="0" required className="sap-input" value={formData.billing_amount} onChange={(e) => setFormData({ ...formData, billing_amount: e.target.value })} />
                </div>
              </div>
              <div className="sap-modal-footer">
                <button type="button" className="sap-btn sap-btn-secondary" onClick={() => setModalType(null)}>Cancel</button>
                <button type="submit" className="sap-btn sap-btn-primary bg-amber-600 hover:bg-amber-700">Issue Billing Document</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
