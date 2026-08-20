import React, { useState } from 'react';
import { Settings, Save, CheckCircle2 } from 'lucide-react';

export const SystemSettings = () => {
  const [config, setConfig] = useState({
    companyName: 'SAP Enterprise Process Simulator Corp.',
    fiscalYear: 2026,
    baseCurrency: 'USD',
    dateFormat: 'YYYY-MM-DD',
    enableAutoPostings: true
  });
  const [saved, setSaved] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="sap-system-settings space-y-6">
      <div className="sap-page-header">
        <div>
          <h1 className="sap-page-title">System Configuration & Parameters</h1>
          <p className="sap-page-subtitle">Global company code parameters, fiscal settings, and ERP environment defaults</p>
        </div>
      </div>

      <div className="sap-card max-w-xl">
        <form onSubmit={handleSave} className="space-y-4">
          {saved && (
            <div className="p-3 bg-green-50 border border-green-200 text-green-800 rounded-lg text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-green-600" />
              System configuration saved successfully!
            </div>
          )}

          <div className="sap-form-group">
            <label className="sap-form-label">Company Name / Code *</label>
            <input 
              type="text" 
              className="sap-input" 
              value={config.companyName} 
              onChange={(e) => setConfig({ ...config, companyName: e.target.value })} 
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="sap-form-group">
              <label className="sap-form-label">Fiscal Year *</label>
              <input 
                type="number" 
                className="sap-input" 
                value={config.fiscalYear} 
                onChange={(e) => setConfig({ ...config, fiscalYear: Number(e.target.value) })} 
              />
            </div>

            <div className="sap-form-group">
              <label className="sap-form-label">Base Currency *</label>
              <select 
                className="sap-select" 
                value={config.baseCurrency} 
                onChange={(e) => setConfig({ ...config, baseCurrency: e.target.value })}
              >
                <option value="USD">USD ($)</option>
                <option value="INR">INR (₹)</option>
                <option value="EUR">EUR (€)</option>
              </select>
            </div>
          </div>

          <div className="sap-form-group">
            <label className="sap-form-label">Date Format *</label>
            <select 
              className="sap-select" 
              value={config.dateFormat} 
              onChange={(e) => setConfig({ ...config, dateFormat: e.target.value })}
            >
              <option value="YYYY-MM-DD">YYYY-MM-DD (ISO)</option>
              <option value="DD/MM/YYYY">DD/MM/YYYY</option>
              <option value="MM/DD/YYYY">MM/DD/YYYY</option>
            </select>
          </div>

          <div className="pt-2">
            <button type="submit" className="sap-btn sap-btn-primary">
              <Save className="w-4 h-4 mr-1.5 inline" /> Save Configuration Settings
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
