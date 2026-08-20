import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, X, AlertCircle } from 'lucide-react';
import { TableSearchFilter } from './TableSearchFilter';
import { API_BASE } from '../config/apiConfig';

export const MasterData = ({ refreshStats }) => {
  const [activeSubTab, setActiveSubTab] = useState('vendors');
  const [data, setData] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(false);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({});
  const [formError, setFormError] = useState('');

  const vendorCategories = ['Raw Materials', 'Services', 'Equipment', 'Office Supplies'];
  const uomOptions = ['EA', 'KG', 'L', 'BOX'];
  const accountTypes = ['Asset', 'Liability', 'Revenue', 'Expense'];
  const departmentOptions = ['IT', 'Operations', 'Finance', 'HR'];

  const fetchData = async () => {
    setLoading(true);
    try {
      const endpoint = activeSubTab === 'accounts' ? 'accounts' : activeSubTab === 'budgets' ? 'budgets' : activeSubTab;
      const res = await fetch(`${API_BASE}/${endpoint}`);
      const json = await res.json();
      if (activeSubTab === 'budgets') {
        setBudgets(Array.isArray(json) ? json : []);
      } else {
        setData(Array.isArray(json) ? json : []);
      }
    } catch (err) {
      console.error('Error fetching data:', err);
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    setSearchQuery('');
    setStatusFilter('ALL');
  }, [activeSubTab]);

  const handleOpenModal = (item = null) => {
    setEditingItem(item);
    setFormError('');
    if (item) {
      setFormData({ ...item });
    } else {
      if (activeSubTab === 'vendors') {
        setFormData({ name: '', category: 'Raw Materials', contact_email: '', status: 'Active' });
      } else if (activeSubTab === 'customers') {
        setFormData({ name: '', credit_limit: 10000, contact_email: '', status: 'Active' });
      } else if (activeSubTab === 'materials') {
        setFormData({ name: '', unit_price: 0, unit_of_measure: 'EA', category: 'Raw Materials' });
      } else if (activeSubTab === 'accounts') {
        setFormData({ account_name: '', account_type: 'Asset', account_code: '' });
      } else if (activeSubTab === 'budgets') {
        setFormData({ department: 'IT', annual_budget: 500000, fiscal_year: 2026 });
      }
    }
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (activeSubTab === 'customers' && Number(formData.credit_limit) < 0) {
      setFormError('Credit Limit must be a positive number or zero.');
      return;
    }
    if (activeSubTab === 'materials' && Number(formData.unit_price) < 0) {
      setFormError('Unit Price must be a positive number or zero.');
      return;
    }

    const endpoint = activeSubTab === 'accounts' ? 'accounts' : activeSubTab === 'budgets' ? 'budgets' : activeSubTab;
    const isEdit = !!editingItem;
    const url = isEdit ? `${API_BASE}/${endpoint}/${editingItem.id}` : `${API_BASE}/${endpoint}`;
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Failed to save record');

      setModalOpen(false);
      fetchData();
      if (refreshStats) refreshStats();
    } catch (err) {
      setFormError(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this master data record?')) return;
    const endpoint = activeSubTab === 'accounts' ? 'accounts' : activeSubTab;
    try {
      const res = await fetch(`${API_BASE}/${endpoint}/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const result = await res.json();
        alert(result.error || 'Failed to delete record');
        return;
      }
      fetchData();
      if (refreshStats) refreshStats();
    } catch (err) {
      alert('Error deleting record: ' + err.message);
    }
  };

  const currentList = activeSubTab === 'budgets' ? budgets : data;

  const filteredData = currentList.filter(item => {
    const q = searchQuery.toLowerCase();
    if (statusFilter !== 'ALL' && item.status && item.status !== statusFilter) {
      return false;
    }
    return Object.values(item).some(val => 
      String(val ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="sap-master-data">
      <div className="sap-page-header">
        <div>
          <h1 className="sap-page-title">Master Data Maintenance</h1>
          <p className="sap-page-subtitle">Manage enterprise entities, department budgets, and financial chart of accounts</p>
        </div>
        <button className="sap-btn sap-btn-primary" onClick={() => handleOpenModal()}>
          <Plus className="w-4 h-4 mr-1.5 inline" /> Add New Record
        </button>
      </div>

      <div className="sap-tabs-bar">
        <button className={`sap-tab-btn ${activeSubTab === 'vendors' ? 'active' : ''}`} onClick={() => setActiveSubTab('vendors')}>Vendors</button>
        <button className={`sap-tab-btn ${activeSubTab === 'customers' ? 'active' : ''}`} onClick={() => setActiveSubTab('customers')}>Customers</button>
        <button className={`sap-tab-btn ${activeSubTab === 'materials' ? 'active' : ''}`} onClick={() => setActiveSubTab('materials')}>Materials</button>
        <button className={`sap-tab-btn ${activeSubTab === 'accounts' ? 'active' : ''}`} onClick={() => setActiveSubTab('accounts')}>Chart of Accounts</button>
        <button className={`sap-tab-btn ${activeSubTab === 'budgets' ? 'active' : ''}`} onClick={() => setActiveSubTab('budgets')}>Department Budgets</button>
      </div>

      <TableSearchFilter 
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        placeholder={`Search ${activeSubTab}...`}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        statusOptions={['vendors', 'customers'].includes(activeSubTab) ? ['Active', 'Inactive'] : []}
      />

      <div className="sap-card p-0 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading master data records...</div>
        ) : filteredData.length === 0 ? (
          <div className="p-8 text-center text-gray-500">No records found matching filters.</div>
        ) : (
          <table className="sap-table">
            <thead>
              {activeSubTab === 'vendors' && (
                <tr>
                  <th>Vendor Code</th>
                  <th>Vendor Name</th>
                  <th>Category</th>
                  <th>Contact Email</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              )}
              {activeSubTab === 'customers' && (
                <tr>
                  <th>Customer Code</th>
                  <th>Customer Name</th>
                  <th>Credit Limit</th>
                  <th>Contact Email</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              )}
              {activeSubTab === 'materials' && (
                <tr>
                  <th>Material Code</th>
                  <th>Material Name</th>
                  <th>Category</th>
                  <th>Unit Price</th>
                  <th>UoM</th>
                  <th className="text-right">Actions</th>
                </tr>
              )}
              {activeSubTab === 'accounts' && (
                <tr>
                  <th>Account Code</th>
                  <th>Account Name</th>
                  <th>Type</th>
                  <th className="text-right">Actions</th>
                </tr>
              )}
              {activeSubTab === 'budgets' && (
                <tr>
                  <th>Department</th>
                  <th>Fiscal Year</th>
                  <th className="text-right">Annual Budget ($)</th>
                  <th className="text-right">Used Amount ($)</th>
                  <th className="text-right">Remaining Budget ($)</th>
                  <th className="text-right">Actions</th>
                </tr>
              )}
            </thead>
            <tbody>
              {filteredData.map((row) => (
                <tr key={row.id}>
                  {activeSubTab === 'vendors' && (
                    <>
                      <td className="font-mono text-xs text-gray-500">VND-2026-{row.id.toString().padStart(3, '0')}</td>
                      <td className="font-medium text-gray-800">{row.name}</td>
                      <td><span className="sap-tag">{row.category}</span></td>
                      <td className="text-gray-600">{row.contact_email}</td>
                      <td>
                        <span className={`sap-status-pill ${row.status === 'Active' ? 'active' : 'inactive'}`}>
                          {row.status}
                        </span>
                      </td>
                    </>
                  )}

                  {activeSubTab === 'customers' && (
                    <>
                      <td className="font-mono text-xs text-gray-500">CUST-2026-{row.id.toString().padStart(3, '0')}</td>
                      <td className="font-medium text-gray-800">{row.name}</td>
                      <td className="font-mono font-medium">${Number(row.credit_limit).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                      <td className="text-gray-600">{row.contact_email}</td>
                      <td>
                        <span className={`sap-status-pill ${row.status === 'Active' ? 'active' : 'inactive'}`}>
                          {row.status}
                        </span>
                      </td>
                    </>
                  )}

                  {activeSubTab === 'materials' && (
                    <>
                      <td className="font-mono text-xs text-gray-500">MAT-2026-{row.id.toString().padStart(3, '0')}</td>
                      <td className="font-medium text-gray-800">{row.name}</td>
                      <td><span className="sap-tag">{row.category}</span></td>
                      <td className="font-mono">${Number(row.unit_price).toFixed(2)}</td>
                      <td><span className="font-semibold text-xs text-gray-700">{row.unit_of_measure}</span></td>
                    </>
                  )}

                  {activeSubTab === 'accounts' && (
                    <>
                      <td className="font-mono font-semibold text-blue-700">{row.account_code}</td>
                      <td className="font-medium text-gray-800">{row.account_name}</td>
                      <td>
                        <span className={`sap-type-pill ${row.account_type.toLowerCase()}`}>
                          {row.account_type}
                        </span>
                      </td>
                    </>
                  )}

                  {activeSubTab === 'budgets' && (
                    <>
                      <td className="font-bold text-gray-800">{row.department}</td>
                      <td className="font-mono text-gray-500">{row.fiscal_year}</td>
                      <td className="font-mono font-bold text-gray-900 text-right">
                        ${Number(row.annual_budget).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="font-mono text-blue-700 text-right">
                        ${Number(row.used_amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </td>
                      <td className={`font-mono font-bold text-right ${row.remaining_budget < 0 ? 'text-red-600' : 'text-green-700'}`}>
                        ${Number(row.remaining_budget).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </td>
                    </>
                  )}

                  <td className="text-right">
                    <div className="sap-icon-btn-group">
                      <button className="sap-icon-btn edit" onClick={() => handleOpenModal(row)} title="Edit Record">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      {activeSubTab !== 'budgets' && (
                        <button className="sap-icon-btn delete" onClick={() => handleDelete(row.id)} title="Delete Record">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal */}
      {modalOpen && (
        <div className="sap-modal-overlay">
          <div className="sap-modal">
            <div className="sap-modal-header">
              <h3 className="font-semibold text-gray-800">
                {editingItem ? 'Edit Master Record' : 'Create New Master Record'} ({activeSubTab.toUpperCase()})
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="sap-modal-body">
                {formError && <div className="sap-form-error"><AlertCircle className="w-4 h-4 mr-2 inline" /> {formError}</div>}

                {activeSubTab === 'vendors' && (
                  <>
                    <div className="sap-form-group">
                      <label className="sap-form-label">Vendor Name *</label>
                      <input type="text" required className="sap-input" value={formData.name || ''} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
                    </div>
                    <div className="sap-form-group">
                      <label className="sap-form-label">Category *</label>
                      <select className="sap-select" value={formData.category || 'Raw Materials'} onChange={(e) => setFormData({ ...formData, category: e.target.value })}>
                        {vendorCategories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                      </select>
                    </div>
                    <div className="sap-form-group">
                      <label className="sap-form-label">Contact Email *</label>
                      <input type="email" required className="sap-input" value={formData.contact_email || ''} onChange={(e) => setFormData({ ...formData, contact_email: e.target.value })} />
                    </div>
                    <div className="sap-form-group">
                      <label className="sap-form-label">Status</label>
                      <select className="sap-select" value={formData.status || 'Active'} onChange={(e) => setFormData({ ...formData, status: e.target.value })}>
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                    </div>
                  </>
                )}

                {activeSubTab === 'customers' && (
                  <>
                    <div className="sap-form-group">
                      <label className="sap-form-label">Customer Name *</label>
                      <input type="text" required className="sap-input" value={formData.name || ''} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
                    </div>
                    <div className="sap-form-group">
                      <label className="sap-form-label">Credit Limit ($) *</label>
                      <input type="number" required min="0" step="0.01" className="sap-input" value={formData.credit_limit ?? 10000} onChange={(e) => setFormData({ ...formData, credit_limit: e.target.value })} />
                    </div>
                    <div className="sap-form-group">
                      <label className="sap-form-label">Contact Email *</label>
                      <input type="email" required className="sap-input" value={formData.contact_email || ''} onChange={(e) => setFormData({ ...formData, contact_email: e.target.value })} />
                    </div>
                    <div className="sap-form-group">
                      <label className="sap-form-label">Status</label>
                      <select className="sap-select" value={formData.status || 'Active'} onChange={(e) => setFormData({ ...formData, status: e.target.value })}>
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                    </div>
                  </>
                )}

                {activeSubTab === 'materials' && (
                  <>
                    <div className="sap-form-group">
                      <label className="sap-form-label">Material Name *</label>
                      <input type="text" required className="sap-input" value={formData.name || ''} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
                    </div>
                    <div className="sap-form-group">
                      <label className="sap-form-label">Category *</label>
                      <input type="text" required className="sap-input" value={formData.category || ''} onChange={(e) => setFormData({ ...formData, category: e.target.value })} />
                    </div>
                    <div className="sap-form-group">
                      <label className="sap-form-label">Unit Price ($) *</label>
                      <input type="number" required min="0" step="0.01" className="sap-input" value={formData.unit_price ?? 0} onChange={(e) => setFormData({ ...formData, unit_price: e.target.value })} />
                    </div>
                    <div className="sap-form-group">
                      <label className="sap-form-label">Unit of Measure (UoM) *</label>
                      <select className="sap-select" value={formData.unit_of_measure || 'EA'} onChange={(e) => setFormData({ ...formData, unit_of_measure: e.target.value })}>
                        {uomOptions.map(uom => <option key={uom} value={uom}>{uom}</option>)}
                      </select>
                    </div>
                  </>
                )}

                {activeSubTab === 'accounts' && (
                  <>
                    <div className="sap-form-group">
                      <label className="sap-form-label">Account Code (Number) *</label>
                      <input type="number" required className="sap-input" value={formData.account_code || ''} onChange={(e) => setFormData({ ...formData, account_code: e.target.value })} />
                    </div>
                    <div className="sap-form-group">
                      <label className="sap-form-label">Account Name *</label>
                      <input type="text" required className="sap-input" value={formData.account_name || ''} onChange={(e) => setFormData({ ...formData, account_name: e.target.value })} />
                    </div>
                    <div className="sap-form-group">
                      <label className="sap-form-label">Account Type *</label>
                      <select className="sap-select" value={formData.account_type || 'Asset'} onChange={(e) => setFormData({ ...formData, account_type: e.target.value })}>
                        {accountTypes.map(type => <option key={type} value={type}>{type}</option>)}
                      </select>
                    </div>
                  </>
                )}

                {activeSubTab === 'budgets' && (
                  <>
                    <div className="sap-form-group">
                      <label className="sap-form-label">Department *</label>
                      <select className="sap-select" disabled={!!editingItem} value={formData.department || 'IT'} onChange={(e) => setFormData({ ...formData, department: e.target.value })}>
                        {departmentOptions.map(dept => <option key={dept} value={dept}>{dept}</option>)}
                      </select>
                    </div>
                    <div className="sap-form-group">
                      <label className="sap-form-label">Annual Budget ($) *</label>
                      <input type="number" min="0" step="1000" required className="sap-input" value={formData.annual_budget ?? 500000} onChange={(e) => setFormData({ ...formData, annual_budget: e.target.value })} />
                    </div>
                    <div className="sap-form-group">
                      <label className="sap-form-label">Fiscal Year *</label>
                      <input type="number" required className="sap-input" value={formData.fiscal_year ?? 2026} onChange={(e) => setFormData({ ...formData, fiscal_year: e.target.value })} />
                    </div>
                  </>
                )}
              </div>

              <div className="sap-modal-footer">
                <button type="button" className="sap-btn sap-btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="sap-btn sap-btn-primary">{editingItem ? 'Save Changes' : 'Create Record'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
