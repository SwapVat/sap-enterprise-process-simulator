import React from 'react';
import { HelpCircle, BookOpen } from 'lucide-react';

const glossaryTerms = [
  { term: 'PR (Purchase Requisition)', module: 'MM', definition: 'An internal document created by a department requesting the purchasing team to procure goods or services. Starts as a Draft until approved by an authorized manager.' },
  { term: 'PO (Purchase Order)', module: 'MM', definition: 'A legally binding commercial document issued to a vendor committing to purchase goods at specified prices and quantities.' },
  { term: 'GR (Goods Receipt)', module: 'MM', definition: 'A posting confirming that ordered goods have arrived at the warehouse. Triggers an automated G/L posting: Debit Inventory / Credit Accounts Payable.' },
  { term: 'Invoice (Vendor Invoice)', module: 'MM', definition: 'A bill received from a vendor. Subject to 3-Way Match verification against the PO total and Goods Receipt before payment.' },
  { term: '3-Way Match', module: 'MM / FI', definition: 'A core SAP internal control verifying that Purchase Order, Goods Receipt, and Vendor Invoice details (quantities and amounts) match perfectly prior to releasing payment.' },
  { term: 'SO (Sales Order)', module: 'SD', definition: 'A customer agreement detailing ordered products, quantities, prices, and delivery terms. Subject to automated customer credit limit validation.' },
  { term: 'Outbound Delivery', module: 'SD', definition: 'A posting recording the dispatch of goods from the warehouse to the customer.' },
  { term: 'Billing Document', module: 'SD', definition: 'An invoice issued to the customer. Triggers an automated financial posting: Debit Accounts Receivable / Credit Revenue.' },
  { term: 'G/L (General Ledger)', module: 'FI', definition: 'The centralized double-entry accounting ledger recording all automated debit and credit postings across MM and SD transactions.' },
  { term: 'Trial Balance Report', module: 'FI', definition: 'A financial report summarizing debits and credits across all G/L accounts, verifying that Total Debits equal Total Credits.' },
  { term: 'Segregation of Duties (SoD)', module: 'GRC', definition: 'An essential governance control ensuring that a single user cannot both create and approve the same transaction, preventing fraud and unauthorized spending.' },
  { term: 'Credit Limit Check', module: 'SD / GRC', definition: 'An automated risk control blocking sales order approval if the customer\'s total credit exposure exceeds their pre-configured master credit limit.' },
  { term: 'Budget Control', module: 'MM', definition: 'A financial management control tracking department spending against annual budget allocations, emitting soft warnings and requiring approver sign-off on overages.' }
];

export const HelpDocs = () => {
  return (
    <div className="sap-help-docs space-y-6">
      <div className="sap-page-header">
        <div>
          <h1 className="sap-page-title">SAP Terminology Glossary & Reference Guide</h1>
          <p className="sap-page-subtitle">Plain-English reference guide explaining key SAP ERP concepts, controls, and workflows</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {glossaryTerms.map((t, idx) => (
          <div key={idx} className="sap-card space-y-2">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="font-bold text-gray-800 text-sm flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-blue-600" />
                {t.term}
              </h3>
              <span className="sap-status-pill blue text-xs">{t.module}</span>
            </div>
            <p className="text-xs text-gray-600 leading-relaxed">{t.definition}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
