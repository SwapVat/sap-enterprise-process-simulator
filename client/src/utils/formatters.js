// Document Number Formatter Utility for SAP Enterprise Process Simulator
// Formats plain internal integer IDs into SAP-style document codes (e.g., PO-2026-001)

export const formatDocNumber = (prefix, id, year = 2026) => {
  if (!id) return '—';
  const paddedId = id.toString().padStart(3, '0');
  return `${prefix}-${year}-${paddedId}`;
};

export const getDocPrefix = (docType) => {
  switch (docType) {
    case 'PR': return 'PR';
    case 'PO': return 'PO';
    case 'GR': return 'GR';
    case 'Vendor Invoice':
    case 'INV': return 'INV';
    case 'SO': return 'SO';
    case 'Delivery':
    case 'DL': return 'DL';
    case 'Customer Billing':
    case 'BL': return 'BL';
    case 'JE': return 'JE';
    default: return 'DOC';
  }
};
