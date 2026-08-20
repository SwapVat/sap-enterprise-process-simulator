import React from 'react';
import { Search, Filter } from 'lucide-react';

export const TableSearchFilter = ({ 
  searchQuery, 
  setSearchQuery, 
  placeholder = "Search records...", 
  statusFilter, 
  setStatusFilter, 
  statusOptions = [],
  extraFilters
}) => {
  return (
    <div className="sap-table-toolbar">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="sap-search-input-wrapper">
          <Search className="sap-search-icon" />
          <input 
            type="text" 
            placeholder={placeholder}
            className="sap-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {statusOptions && statusOptions.length > 0 && (
          <div className="flex items-center gap-2 text-xs">
            <Filter className="w-4 h-4 text-gray-500" />
            <span className="font-semibold text-gray-700">Status:</span>
            <select 
              className="sap-filter-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All Statuses</option>
              {statusOptions.map(opt => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>
        )}

        {extraFilters}
      </div>
    </div>
  );
};
