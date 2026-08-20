const express = require('express');
const cors = require('cors');
const { run, get, all, resetDemoData } = require('./db');

const app = express();
const PORT = process.env.PORT || 5001;

app.use(cors());
app.use(express.json());

// --- AUTOMATED JOURNAL ENTRY HELPER ---
async function postJournalEntry({ debitAccountName, creditAccountName, amount, sourceModule, sourceDocType, sourceDocId }) {
  if (amount <= 0) return;
  try {
    const debitAcc = await get('SELECT id FROM chart_of_accounts WHERE account_name = ?', [debitAccountName]);
    const creditAcc = await get('SELECT id FROM chart_of_accounts WHERE account_name = ?', [creditAccountName]);

    if (!debitAcc || !creditAcc) return;

    await run(`
      INSERT INTO journal_entries (debit_account_id, credit_account_id, amount, source_module, source_doc_type, source_doc_id)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [debitAcc.id, creditAcc.id, Number(amount), sourceModule, sourceDocType, sourceDocId]);
  } catch (err) {
    console.error('Failed to create automated journal entry:', err);
  }
}

// --- DEMO DATA RESET API ---
app.post('/api/demo/reset', async (req, res) => {
  try {
    const result = await resetDemoData();
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- DASHBOARD REAL-TIME METRICS & CHARTS API ---
app.get('/api/dashboard', async (req, res) => {
  try {
    const openPOs = (await get("SELECT COUNT(*) AS count FROM purchase_orders WHERE status = 'Open'")).count;
    const openSOs = (await get("SELECT COUNT(*) AS count FROM sales_orders WHERE status IN ('Approved', 'Draft')")).count;
    const pendingInvoices = (await get("SELECT COUNT(*) AS count FROM invoices WHERE status = 'Pending'")).count;
    const pendingBillings = (await get("SELECT COUNT(*) AS count FROM billings WHERE status = 'Pending'")).count;

    const poViolations = await all("SELECT id FROM purchase_orders WHERE created_by = approved_by");
    const soViolations = await all("SELECT id FROM sales_orders WHERE created_by = approved_by AND status != 'Draft'");
    const grcViolationsCount = poViolations.length + soViolations.length;

    const vendorPurchases = await all(`
      SELECT v.name AS vendor_name, COALESCE(SUM(po.total_amount), 0) AS total_volume
      FROM vendors v
      LEFT JOIN purchase_orders po ON v.id = po.vendor_id
      GROUP BY v.id
    `);

    const customerSales = await all(`
      SELECT c.name AS customer_name, COALESCE(SUM(so.total_amount), 0) AS total_volume
      FROM customers c
      LEFT JOIN sales_orders so ON c.id = so.customer_id
      GROUP BY c.id
    `);

    const prActivities = (await all(`
      SELECT 'MM' AS module, 'Purchase Requisition Created' AS action, id AS raw_id, 'PR' AS prefix, created_at AS date
      FROM purchase_requisitions ORDER BY id DESC LIMIT 4
    `));
    const poActivities = (await all(`
      SELECT 'MM' AS module, 'Purchase Order Issued' AS action, id AS raw_id, 'PO' AS prefix, created_at AS date
      FROM purchase_orders ORDER BY id DESC LIMIT 4
    `));
    const grActivities = (await all(`
      SELECT 'MM' AS module, 'Goods Receipt Posted' AS action, id AS raw_id, 'GR' AS prefix, receipt_date AS date
      FROM goods_receipts ORDER BY id DESC LIMIT 4
    `));
    const invActivities = (await all(`
      SELECT 'MM' AS module, 'Vendor Invoice Posted' AS action, id AS raw_id, 'INV' AS prefix, invoice_date AS date
      FROM invoices ORDER BY id DESC LIMIT 4
    `));
    const soActivities = (await all(`
      SELECT 'SD' AS module, 'Sales Order Created' AS action, id AS raw_id, 'SO' AS prefix, created_at AS date
      FROM sales_orders ORDER BY id DESC LIMIT 4
    `));
    const delActivities = (await all(`
      SELECT 'SD' AS module, 'Outbound Delivery Posted' AS action, id AS raw_id, 'DL' AS prefix, delivery_date AS date
      FROM deliveries ORDER BY id DESC LIMIT 4
    `));
    const bilActivities = (await all(`
      SELECT 'SD' AS module, 'Customer Billing Issued' AS action, id AS raw_id, 'BL' AS prefix, billing_date AS date
      FROM billings ORDER BY id DESC LIMIT 4
    `));

    const allActivities = [
      ...prActivities,
      ...poActivities,
      ...grActivities,
      ...invActivities,
      ...soActivities,
      ...delActivities,
      ...bilActivities
    ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 10);

    res.json({
      kpis: {
        open_pos: openPOs,
        open_sos: openSOs,
        pending_invoices: pendingInvoices,
        pending_billings: pendingBillings,
        grc_violations: grcViolationsCount,
        is_balanced: true
      },
      charts: {
        vendor_purchases: vendorPurchases,
        customer_sales: customerSales
      },
      recent_activity: allActivities
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- DEPARTMENT BUDGETS & UTILIZATION API ---
app.get('/api/budgets', async (req, res) => {
  try {
    const budgets = await all('SELECT * FROM department_budgets ORDER BY department ASC');

    const utilizationReport = await Promise.all(budgets.map(async (b) => {
      const prSumRow = await get(`
        SELECT COALESCE(SUM(pr.quantity * m.unit_price), 0) AS used_amount
        FROM purchase_requisitions pr
        JOIN materials m ON pr.material_id = m.id
        WHERE pr.department = ? AND pr.status IN ('Approved')
      `, [b.department]);

      const usedAmount = prSumRow ? prSumRow.used_amount : 0;
      const remainingBudget = b.annual_budget - usedAmount;
      const utilizationPct = b.annual_budget > 0 ? Number(((usedAmount / b.annual_budget) * 100).toFixed(1)) : 0;

      return {
        ...b,
        used_amount: usedAmount,
        remaining_budget: remainingBudget,
        utilization_pct: utilizationPct
      };
    }));

    res.json(utilizationReport);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/budgets', async (req, res) => {
  const { department, annual_budget, fiscal_year } = req.body;
  if (!department || annual_budget === undefined) {
    return res.status(400).json({ error: 'Department and annual budget are required' });
  }
  try {
    const result = await run(
      `INSERT INTO department_budgets (department, annual_budget, fiscal_year) VALUES (?, ?, ?)`,
      [department, Number(annual_budget), fiscal_year || 2026]
    );
    const created = await get('SELECT * FROM department_budgets WHERE id = ?', [result.lastID]);
    res.status(201).json(created);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/budgets/:id', async (req, res) => {
  const { annual_budget, fiscal_year } = req.body;
  const { id } = req.params;
  try {
    const result = await run(
      `UPDATE department_budgets SET annual_budget = ?, fiscal_year = ? WHERE id = ?`,
      [Number(annual_budget), fiscal_year || 2026, id]
    );
    if (result.changes === 0) return res.status(404).json({ error: 'Budget record not found' });
    const updated = await get('SELECT * FROM department_budgets WHERE id = ?', [id]);
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- VENDORS API ---
app.get('/api/vendors', async (req, res) => {
  try {
    const vendors = await all('SELECT * FROM vendors ORDER BY id DESC');
    res.json(vendors);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/vendors', async (req, res) => {
  const { name, category, contact_email, status } = req.body;
  if (!name || !category || !contact_email) {
    return res.status(400).json({ error: 'Name, category, and contact email are required' });
  }
  try {
    const result = await run(
      `INSERT INTO vendors (name, category, contact_email, status) VALUES (?, ?, ?, ?)`,
      [name, category, contact_email, status || 'Active']
    );
    const created = await get('SELECT * FROM vendors WHERE id = ?', [result.lastID]);
    res.status(201).json(created);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/vendors/:id', async (req, res) => {
  const { name, category, contact_email, status } = req.body;
  const { id } = req.params;
  try {
    const result = await run(
      `UPDATE vendors SET name = ?, category = ?, contact_email = ?, status = ? WHERE id = ?`,
      [name, category, contact_email, status, id]
    );
    if (result.changes === 0) return res.status(404).json({ error: 'Vendor not found' });
    const updated = await get('SELECT * FROM vendors WHERE id = ?', [id]);
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/vendors/:id', async (req, res) => {
  try {
    const result = await run('DELETE FROM vendors WHERE id = ?', [req.params.id]);
    if (result.changes === 0) return res.status(404).json({ error: 'Vendor not found' });
    res.json({ message: 'Vendor deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- CUSTOMERS API ---
app.get('/api/customers', async (req, res) => {
  try {
    const customers = await all('SELECT * FROM customers ORDER BY id DESC');
    res.json(customers);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/customers', async (req, res) => {
  const { name, credit_limit, contact_email, status } = req.body;
  if (!name || credit_limit === undefined || !contact_email) {
    return res.status(400).json({ error: 'Name, credit limit, and contact email are required' });
  }
  if (Number(credit_limit) < 0) {
    return res.status(400).json({ error: 'Credit limit must be a non-negative number' });
  }
  try {
    const result = await run(
      `INSERT INTO customers (name, credit_limit, contact_email, status) VALUES (?, ?, ?, ?)`,
      [name, Number(credit_limit), contact_email, status || 'Active']
    );
    const created = await get('SELECT * FROM customers WHERE id = ?', [result.lastID]);
    res.status(201).json(created);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/customers/:id', async (req, res) => {
  const { name, credit_limit, contact_email, status } = req.body;
  const { id } = req.params;
  if (Number(credit_limit) < 0) {
    return res.status(400).json({ error: 'Credit limit must be a non-negative number' });
  }
  try {
    const result = await run(
      `UPDATE customers SET name = ?, credit_limit = ?, contact_email = ?, status = ? WHERE id = ?`,
      [name, Number(credit_limit), contact_email, status, id]
    );
    if (result.changes === 0) return res.status(404).json({ error: 'Customer not found' });
    const updated = await get('SELECT * FROM customers WHERE id = ?', [id]);
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/customers/:id', async (req, res) => {
  try {
    const result = await run('DELETE FROM customers WHERE id = ?', [req.params.id]);
    if (result.changes === 0) return res.status(404).json({ error: 'Customer not found' });
    res.json({ message: 'Customer deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- MATERIALS API ---
app.get('/api/materials', async (req, res) => {
  try {
    const materials = await all('SELECT * FROM materials ORDER BY id DESC');
    res.json(materials);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/materials', async (req, res) => {
  const { name, unit_price, unit_of_measure, category } = req.body;
  if (!name || unit_price === undefined || !unit_of_measure || !category) {
    return res.status(400).json({ error: 'All material fields are required' });
  }
  if (Number(unit_price) < 0) {
    return res.status(400).json({ error: 'Unit price must be non-negative' });
  }
  try {
    const result = await run(
      `INSERT INTO materials (name, unit_price, unit_of_measure, category) VALUES (?, ?, ?, ?)`,
      [name, Number(unit_price), unit_of_measure, category]
    );
    const created = await get('SELECT * FROM materials WHERE id = ?', [result.lastID]);
    res.status(201).json(created);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/materials/:id', async (req, res) => {
  const { name, unit_price, unit_of_measure, category } = req.body;
  const { id } = req.params;
  if (Number(unit_price) < 0) {
    return res.status(400).json({ error: 'Unit price must be non-negative' });
  }
  try {
    const result = await run(
      `UPDATE materials SET name = ?, unit_price = ?, unit_of_measure = ?, category = ? WHERE id = ?`,
      [name, Number(unit_price), unit_of_measure, category, id]
    );
    if (result.changes === 0) return res.status(404).json({ error: 'Material not found' });
    const updated = await get('SELECT * FROM materials WHERE id = ?', [id]);
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/materials/:id', async (req, res) => {
  try {
    const result = await run('DELETE FROM materials WHERE id = ?', [req.params.id]);
    if (result.changes === 0) return res.status(404).json({ error: 'Material not found' });
    res.json({ message: 'Material deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- CHART OF ACCOUNTS API ---
app.get('/api/accounts', async (req, res) => {
  try {
    const accounts = await all('SELECT * FROM chart_of_accounts ORDER BY account_code ASC');
    res.json(accounts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- PHASE 2: PROCUREMENT (MM) ---
app.get('/api/pr', async (req, res) => {
  try {
    const prs = await all(`
      SELECT pr.*, m.name AS material_name, m.unit_of_measure, m.unit_price AS default_unit_price
      FROM purchase_requisitions pr
      JOIN materials m ON pr.material_id = m.id
      ORDER BY pr.id DESC
    `);
    res.json(prs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/pr', async (req, res) => {
  const { material_id, quantity, requested_by, department } = req.body;
  if (!material_id || !quantity || !requested_by || !department) {
    return res.status(400).json({ error: 'Material, quantity, requested_by, and department are required' });
  }
  if (Number(quantity) <= 0) {
    return res.status(400).json({ error: 'Quantity must be greater than zero' });
  }
  try {
    const result = await run(
      `INSERT INTO purchase_requisitions (material_id, quantity, requested_by, department, status)
       VALUES (?, ?, ?, ?, 'Draft')`,
      [Number(material_id), Number(quantity), requested_by, department]
    );
    const created = await get(`
      SELECT pr.*, m.name AS material_name, m.unit_of_measure
      FROM purchase_requisitions pr
      JOIN materials m ON pr.material_id = m.id
      WHERE pr.id = ?
    `, [result.lastID]);
    res.status(201).json(created);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/pr/:id/status', async (req, res) => {
  const { status, approved_by, approval_comment } = req.body;
  const { id } = req.params;

  if (!['Approved', 'Rejected'].includes(status)) {
    return res.status(400).json({ error: 'Status must be Approved or Rejected' });
  }

  if (!approval_comment || !approval_comment.trim()) {
    return res.status(400).json({ error: 'An approval/rejection comment is required' });
  }

  try {
    const pr = await get('SELECT * FROM purchase_requisitions WHERE id = ?', [id]);
    if (!pr) return res.status(404).json({ error: 'Purchase Requisition not found' });

    if (status === 'Approved' && !approved_by) {
      return res.status(400).json({ error: 'Approver user selection is required to approve a PR' });
    }

    await run(
      `UPDATE purchase_requisitions SET status = ?, approved_by = ?, approval_comment = ? WHERE id = ?`,
      [status, status === 'Approved' ? approved_by : null, approval_comment.trim(), id]
    );
    const updated = await get('SELECT * FROM purchase_requisitions WHERE id = ?', [id]);
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/po', async (req, res) => {
  try {
    const pos = await all(`
      SELECT po.*, v.name AS vendor_name, m.name AS material_name, m.unit_of_measure
      FROM purchase_orders po
      JOIN vendors v ON po.vendor_id = v.id
      JOIN materials m ON po.material_id = m.id
      ORDER BY po.id DESC
    `);
    res.json(pos);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/po', async (req, res) => {
  const { pr_id, vendor_id, quantity, unit_price, created_by, approval_comment } = req.body;
  if (!pr_id || !vendor_id || !quantity || unit_price === undefined || !created_by) {
    return res.status(400).json({ error: 'PR, vendor, quantity, unit price, and created_by are required' });
  }

  try {
    const pr = await get('SELECT * FROM purchase_requisitions WHERE id = ?', [pr_id]);
    if (!pr) return res.status(404).json({ error: 'Linked PR not found' });
    if (pr.status !== 'Approved') {
      return res.status(400).json({ error: 'Purchase Order can only be created from an APPROVED Purchase Requisition' });
    }

    const total_amount = Number(quantity) * Number(unit_price);
    const result = await run(
      `INSERT INTO purchase_orders (pr_id, vendor_id, material_id, quantity, unit_price, total_amount, status, created_by, approved_by, approval_comment)
       VALUES (?, ?, ?, ?, ?, ?, 'Open', ?, ?, ?)`,
      [pr_id, vendor_id, pr.material_id, Number(quantity), Number(unit_price), total_amount, created_by, pr.approved_by || created_by, approval_comment || 'PO Issued from Approved PR']
    );

    const created = await get(`
      SELECT po.*, v.name AS vendor_name, m.name AS material_name
      FROM purchase_orders po
      JOIN vendors v ON po.vendor_id = v.id
      JOIN materials m ON po.material_id = m.id
      WHERE po.id = ?
    `, [result.lastID]);

    res.status(201).json(created);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/gr', async (req, res) => {
  try {
    const grs = await all(`
      SELECT gr.*, po.total_amount, po.quantity AS po_quantity, m.name AS material_name, v.name AS vendor_name
      FROM goods_receipts gr
      JOIN purchase_orders po ON gr.po_id = po.id
      JOIN materials m ON po.material_id = m.id
      JOIN vendors v ON po.vendor_id = v.id
      ORDER BY gr.id DESC
    `);
    res.json(grs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/gr', async (req, res) => {
  const { po_id, quantity_received, received_by } = req.body;
  if (!po_id || !quantity_received || !received_by) {
    return res.status(400).json({ error: 'PO, quantity received, and received_by are required' });
  }

  try {
    const po = await get('SELECT * FROM purchase_orders WHERE id = ?', [po_id]);
    if (!po) return res.status(404).json({ error: 'Linked Purchase Order not found' });
    if (po.status !== 'Open') {
      return res.status(400).json({ error: `Goods Receipt can only be posted for an OPEN PO (Current PO status: ${po.status})` });
    }

    if (Number(quantity_received) > po.quantity) {
      return res.status(400).json({ error: `Quantity received (${quantity_received}) cannot exceed PO ordered quantity (${po.quantity})` });
    }

    const result = await run(
      `INSERT INTO goods_receipts (po_id, quantity_received, received_by)
       VALUES (?, ?, ?)`,
      [po_id, Number(quantity_received), received_by]
    );
    const grId = result.lastID;

    await run(`UPDATE purchase_orders SET status = 'Goods Received' WHERE id = ?`, [po_id]);

    const grAmount = Number(quantity_received) * Number(po.unit_price);
    await postJournalEntry({
      debitAccountName: 'Inventory',
      creditAccountName: 'Accounts Payable',
      amount: grAmount,
      sourceModule: 'MM',
      sourceDocType: 'GR',
      sourceDocId: grId
    });

    const created = await get('SELECT * FROM goods_receipts WHERE id = ?', [grId]);
    res.status(201).json(created);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/invoices', async (req, res) => {
  try {
    const invoices = await all(`
      SELECT inv.*, po.total_amount AS po_total, po.status AS po_status, v.name AS vendor_name
      FROM invoices inv
      JOIN purchase_orders po ON inv.po_id = po.id
      JOIN vendors v ON po.vendor_id = v.id
      ORDER BY inv.id DESC
    `);
    res.json(invoices);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/invoices', async (req, res) => {
  const { po_id, invoice_amount } = req.body;
  if (!po_id || invoice_amount === undefined) {
    return res.status(400).json({ error: 'PO and invoice amount are required' });
  }

  try {
    const po = await get('SELECT * FROM purchase_orders WHERE id = ?', [po_id]);
    if (!po) return res.status(404).json({ error: 'Linked Purchase Order not found' });

    const gr = await get('SELECT * FROM goods_receipts WHERE po_id = ?', [po_id]);
    if (!gr || po.status !== 'Goods Received') {
      return res.status(400).json({ error: 'Invoice can ONLY be created for a PO that has a completed Goods Receipt' });
    }

    if (Number(invoice_amount) > po.total_amount) {
      return res.status(400).json({
        error: `Invoice amount ($${invoice_amount}) exceeds PO amount ($${po.total_amount}) — 3-way match failed`
      });
    }

    const result = await run(
      `INSERT INTO invoices (po_id, invoice_amount, status) VALUES (?, ?, 'Pending')`,
      [po_id, Number(invoice_amount)]
    );

    await run(`UPDATE purchase_orders SET status = 'Invoiced' WHERE id = ?`, [po_id]);

    const created = await get('SELECT * FROM invoices WHERE id = ?', [result.lastID]);
    res.status(201).json(created);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/invoices/:id/pay', async (req, res) => {
  const { id } = req.params;
  try {
    const invoice = await get('SELECT * FROM invoices WHERE id = ?', [id]);
    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });

    await run(`UPDATE invoices SET status = 'Paid' WHERE id = ?`, [id]);
    await run(`UPDATE purchase_orders SET status = 'Closed' WHERE id = ?`, [invoice.po_id]);

    await postJournalEntry({
      debitAccountName: 'Accounts Payable',
      creditAccountName: 'Cash',
      amount: invoice.invoice_amount,
      sourceModule: 'MM',
      sourceDocType: 'Vendor Invoice',
      sourceDocId: invoice.id
    });

    const updated = await get('SELECT * FROM invoices WHERE id = ?', [id]);
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/procurement/flow/:prId', async (req, res) => {
  const { prId } = req.params;
  try {
    const pr = await get(`
      SELECT pr.*, m.name AS material_name, m.unit_of_measure
      FROM purchase_requisitions pr
      JOIN materials m ON pr.material_id = m.id
      WHERE pr.id = ?
    `, [prId]);

    if (!pr) return res.status(404).json({ error: 'PR not found' });

    const po = await get(`
      SELECT po.*, v.name AS vendor_name
      FROM purchase_orders po
      JOIN vendors v ON po.vendor_id = v.id
      WHERE po.pr_id = ?
    `, [prId]);

    let gr = null;
    let invoice = null;

    if (po) {
      gr = await get('SELECT * FROM goods_receipts WHERE po_id = ?', [po.id]);
      invoice = await get('SELECT * FROM invoices WHERE po_id = ?', [po.id]);
    }

    res.json({ pr, po, gr, invoice });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- PHASE 3: SALES (SD) ---
async function getCustomerRemainingCredit(customerId) {
  const customer = await get('SELECT * FROM customers WHERE id = ?', [customerId]);
  if (!customer) return 0;

  const openOrdersRow = await get(`
    SELECT COALESCE(SUM(total_amount), 0) AS open_total
    FROM sales_orders
    WHERE customer_id = ? AND status IN ('Approved', 'Delivered', 'Billed')
  `, [customerId]);

  const openTotal = openOrdersRow ? openOrdersRow.open_total : 0;
  return customer.credit_limit - openTotal;
}

app.get('/api/so', async (req, res) => {
  try {
    const sos = await all(`
      SELECT so.*, c.name AS customer_name, c.credit_limit AS customer_credit_limit, m.name AS material_name, m.unit_of_measure
      FROM sales_orders so
      JOIN customers c ON so.customer_id = c.id
      JOIN materials m ON so.material_id = m.id
      ORDER BY so.id DESC
    `);

    const enhancedSos = await Promise.all(sos.map(async (so) => {
      const remainingCredit = await getCustomerRemainingCredit(so.customer_id);
      return {
        ...so,
        remaining_credit: remainingCredit
      };
    }));

    res.json(enhancedSos);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/so', async (req, res) => {
  const { customer_id, material_id, quantity, unit_price, created_by } = req.body;
  if (!customer_id || !material_id || !quantity || unit_price === undefined || !created_by) {
    return res.status(400).json({ error: 'Customer, material, quantity, unit price, and created_by are required' });
  }
  if (Number(quantity) <= 0) {
    return res.status(400).json({ error: 'Quantity must be greater than zero' });
  }

  try {
    const total_amount = Number(quantity) * Number(unit_price);
    const result = await run(
      `INSERT INTO sales_orders (customer_id, material_id, quantity, unit_price, total_amount, created_by, status)
       VALUES (?, ?, ?, ?, ?, ?, 'Draft')`,
      [customer_id, material_id, Number(quantity), Number(unit_price), total_amount, created_by]
    );

    const created = await get(`
      SELECT so.*, c.name AS customer_name, m.name AS material_name
      FROM sales_orders so
      JOIN customers c ON so.customer_id = c.id
      JOIN materials m ON so.material_id = m.id
      WHERE so.id = ?
    `, [result.lastID]);

    res.status(201).json(created);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/so/:id/status', async (req, res) => {
  const { status, approved_by, approval_comment } = req.body;
  const { id } = req.params;

  if (!['Approved', 'Rejected'].includes(status)) {
    return res.status(400).json({ error: 'Status must be Approved or Rejected' });
  }

  if (!approval_comment || !approval_comment.trim()) {
    return res.status(400).json({ error: 'An approval/rejection comment is required' });
  }

  try {
    const so = await get('SELECT * FROM sales_orders WHERE id = ?', [id]);
    if (!so) return res.status(404).json({ error: 'Sales Order not found' });

    if (status === 'Approved') {
      if (!approved_by) {
        return res.status(400).json({ error: 'Approver user selection is required' });
      }

      const remainingCredit = await getCustomerRemainingCredit(so.customer_id);
      const customer = await get('SELECT * FROM customers WHERE id = ?', [so.customer_id]);

      if (so.total_amount > remainingCredit) {
        return res.status(400).json({
          error: `Order blocked — exceeds customer credit limit of $${customer.credit_limit.toLocaleString('en-US', { minimumFractionDigits: 2 })} (Available Credit: $${remainingCredit.toLocaleString('en-US', { minimumFractionDigits: 2 })}, Order Total: $${so.total_amount.toLocaleString('en-US', { minimumFractionDigits: 2 })})`
        });
      }
    }

    await run(
      `UPDATE sales_orders SET status = ?, approved_by = ?, approval_comment = ? WHERE id = ?`,
      [status, status === 'Approved' ? approved_by : null, approval_comment.trim(), id]
    );

    const updated = await get('SELECT * FROM sales_orders WHERE id = ?', [id]);
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/deliveries', async (req, res) => {
  try {
    const deliveries = await all(`
      SELECT d.*, so.quantity AS so_quantity, c.name AS customer_name, m.name AS material_name
      FROM deliveries d
      JOIN sales_orders so ON d.so_id = so.id
      JOIN customers c ON so.customer_id = c.id
      JOIN materials m ON so.material_id = m.id
      ORDER BY d.id DESC
    `);
    res.json(deliveries);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/deliveries', async (req, res) => {
  const { so_id, quantity_delivered } = req.body;
  if (!so_id || !quantity_delivered) {
    return res.status(400).json({ error: 'SO and quantity delivered are required' });
  }

  try {
    const so = await get('SELECT * FROM sales_orders WHERE id = ?', [so_id]);
    if (!so) return res.status(404).json({ error: 'Linked Sales Order not found' });

    if (so.status !== 'Approved') {
      return res.status(400).json({ error: 'Outbound Delivery can ONLY be created for an APPROVED Sales Order' });
    }

    if (Number(quantity_delivered) > so.quantity) {
      return res.status(400).json({ error: `Delivered quantity (${quantity_delivered}) cannot exceed ordered SO quantity (${so.quantity})` });
    }

    const result = await run(
      `INSERT INTO deliveries (so_id, quantity_delivered, status) VALUES (?, ?, 'Delivered')`,
      [so_id, Number(quantity_delivered)]
    );

    await run(`UPDATE sales_orders SET status = 'Delivered' WHERE id = ?`, [so_id]);

    const created = await get('SELECT * FROM deliveries WHERE id = ?', [result.lastID]);
    res.status(201).json(created);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/billings', async (req, res) => {
  try {
    const billings = await all(`
      SELECT b.*, so.total_amount AS so_total, c.name AS customer_name
      FROM billings b
      JOIN sales_orders so ON b.so_id = so.id
      JOIN customers c ON so.customer_id = c.id
      ORDER BY b.id DESC
    `);
    res.json(billings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/billings', async (req, res) => {
  const { so_id, billing_amount } = req.body;
  if (!so_id || billing_amount === undefined) {
    return res.status(400).json({ error: 'SO and billing amount are required' });
  }

  try {
    const so = await get('SELECT * FROM sales_orders WHERE id = ?', [so_id]);
    if (!so) return res.status(404).json({ error: 'Linked Sales Order not found' });

    const del = await get('SELECT * FROM deliveries WHERE so_id = ?', [so_id]);
    if (!del || so.status !== 'Delivered') {
      return res.status(400).json({ error: 'Billing Document can ONLY be created for a Sales Order that has been DELIVERED' });
    }

    if (Number(billing_amount) > so.total_amount) {
      return res.status(400).json({ error: `Billing amount ($${billing_amount}) cannot exceed Sales Order total ($${so.total_amount})` });
    }

    const result = await run(
      `INSERT INTO billings (so_id, billing_amount, status) VALUES (?, ?, 'Pending')`,
      [so_id, Number(billing_amount)]
    );
    const billingId = result.lastID;

    await run(`UPDATE sales_orders SET status = 'Billed' WHERE id = ?`, [so_id]);

    await postJournalEntry({
      debitAccountName: 'Accounts Receivable',
      creditAccountName: 'Revenue',
      amount: billing_amount,
      sourceModule: 'SD',
      sourceDocType: 'Customer Billing',
      sourceDocId: billingId
    });

    const created = await get('SELECT * FROM billings WHERE id = ?', [billingId]);
    res.status(201).json(created);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/billings/:id/pay', async (req, res) => {
  const { id } = req.params;
  try {
    const billing = await get('SELECT * FROM billings WHERE id = ?', [id]);
    if (!billing) return res.status(404).json({ error: 'Billing document not found' });

    await run(`UPDATE billings SET status = 'Paid' WHERE id = ?`, [id]);
    await run(`UPDATE sales_orders SET status = 'Closed' WHERE id = ?`, [billing.so_id]);

    await postJournalEntry({
      debitAccountName: 'Cash',
      creditAccountName: 'Accounts Receivable',
      amount: billing.billing_amount,
      sourceModule: 'SD',
      sourceDocType: 'Customer Payment',
      sourceDocId: billing.id
    });

    const updated = await get('SELECT * FROM billings WHERE id = ?', [id]);
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/sales/flow/:soId', async (req, res) => {
  const { soId } = req.params;
  try {
    const so = await get(`
      SELECT so.*, c.name AS customer_name, c.credit_limit, m.name AS material_name, m.unit_of_measure
      FROM sales_orders so
      JOIN customers c ON so.customer_id = c.id
      JOIN materials m ON so.material_id = m.id
      WHERE so.id = ?
    `, [soId]);

    if (!so) return res.status(404).json({ error: 'Sales Order not found' });

    const delivery = await get('SELECT * FROM deliveries WHERE so_id = ?', [soId]);
    const billing = await get('SELECT * FROM billings WHERE so_id = ?', [soId]);

    res.json({ so, delivery, billing });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- PHASE 4: FINANCE (FI) ---
app.get('/api/fi/journal-entries', async (req, res) => {
  const { module, account_id } = req.query;
  try {
    let query = `
      SELECT je.*, 
             da.account_name AS debit_account_name, da.account_code AS debit_account_code,
             ca.account_name AS credit_account_name, ca.account_code AS credit_account_code
      FROM journal_entries je
      JOIN chart_of_accounts da ON je.debit_account_id = da.id
      JOIN chart_of_accounts ca ON je.credit_account_id = ca.id
    `;
    const params = [];
    const conditions = [];

    if (module && ['MM', 'SD'].includes(module)) {
      conditions.push('je.source_module = ?');
      params.push(module);
    }

    if (account_id) {
      conditions.push('(je.debit_account_id = ? OR je.credit_account_id = ?)');
      params.push(account_id, account_id);
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ' ORDER BY je.id DESC';

    const entries = await all(query, params);
    res.json(entries);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/fi/trial-balance', async (req, res) => {
  try {
    const accounts = await all('SELECT * FROM chart_of_accounts ORDER BY account_code ASC');

    const report = await Promise.all(accounts.map(async (acc) => {
      const debitRow = await get(`
        SELECT COALESCE(SUM(amount), 0) AS total_debit
        FROM journal_entries
        WHERE debit_account_id = ?
      `, [acc.id]);

      const creditRow = await get(`
        SELECT COALESCE(SUM(amount), 0) AS total_credit
        FROM journal_entries
        WHERE credit_account_id = ?
      `, [acc.id]);

      const totalDebit = debitRow ? debitRow.total_debit : 0;
      const totalCredit = creditRow ? creditRow.total_credit : 0;
      
      let netBalance = 0;
      if (['Asset', 'Expense'].includes(acc.account_type)) {
        netBalance = totalDebit - totalCredit;
      } else {
        netBalance = totalCredit - totalDebit;
      }

      return {
        id: acc.id,
        account_code: acc.account_code,
        account_name: acc.account_name,
        account_type: acc.account_type,
        total_debit: totalDebit,
        total_credit: totalCredit,
        net_balance: netBalance
      };
    }));

    const grandTotalDebit = report.reduce((sum, r) => sum + r.total_debit, 0);
    const grandTotalCredit = report.reduce((sum, r) => sum + r.total_credit, 0);
    const isBalanced = Math.abs(grandTotalDebit - grandTotalCredit) < 0.001;

    res.json({
      accounts: report,
      grand_total_debit: grandTotalDebit,
      grand_total_credit: grandTotalCredit,
      is_balanced: isBalanced
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/fi/account-ledger/:accountId', async (req, res) => {
  const { accountId } = req.params;
  try {
    const account = await get('SELECT * FROM chart_of_accounts WHERE id = ?', [accountId]);
    if (!account) return res.status(404).json({ error: 'Account not found' });

    const entries = await all(`
      SELECT je.*, 
             da.account_name AS debit_account_name, da.account_code AS debit_account_code,
             ca.account_name AS credit_account_name, ca.account_code AS credit_account_code
      FROM journal_entries je
      JOIN chart_of_accounts da ON je.debit_account_id = da.id
      JOIN chart_of_accounts ca ON je.credit_account_id = ca.id
      WHERE je.debit_account_id = ? OR je.credit_account_id = ?
      ORDER BY je.id ASC
    `, [accountId, accountId]);

    let runningBalance = 0;
    const isAssetOrExpense = ['Asset', 'Expense'].includes(account.account_type);

    const history = entries.map((entry) => {
      const isDebit = entry.debit_account_id === Number(accountId);
      const debitAmt = isDebit ? entry.amount : 0;
      const creditAmt = !isDebit ? entry.amount : 0;

      if (isAssetOrExpense) {
        runningBalance += (debitAmt - creditAmt);
      } else {
        runningBalance += (creditAmt - debitAmt);
      }

      return {
        ...entry,
        entry_type: isDebit ? 'DEBIT' : 'CREDIT',
        debit: debitAmt,
        credit: creditAmt,
        running_balance: runningBalance
      };
    });

    res.json({
      account,
      history: history.reverse()
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- PHASE 5: COMPLIANCE (GRC) ---
app.get('/api/grc/audit', async (req, res) => {
  try {
    const poViolations = await all(`
      SELECT 'Purchase Order' AS doc_type, po.id AS doc_id, po.created_by AS user_involved, po.created_at AS date, po.total_amount AS amount
      FROM purchase_orders po
      WHERE po.created_by = po.approved_by
    `);

    const soViolations = await all(`
      SELECT 'Sales Order' AS doc_type, so.id AS doc_id, so.created_by AS user_involved, so.created_at AS date, so.total_amount AS amount
      FROM sales_orders so
      WHERE so.created_by = so.approved_by AND so.status != 'Draft'
    `);

    const allViolations = [...poViolations, ...soViolations].sort((a, b) => new Date(b.date) - new Date(a.date));

    const totalPOs = (await get('SELECT COUNT(*) AS count FROM purchase_orders')).count;
    const totalSOs = (await get('SELECT COUNT(*) AS count FROM sales_orders WHERE status != \'Draft\'')).count;
    const totalChecked = totalPOs + totalSOs;
    const violationsCount = allViolations.length;

    const complianceRate = totalChecked > 0 ? (((totalChecked - violationsCount) / totalChecked) * 100).toFixed(1) : 100;

    const complianceRules = [
      { id: 1, title: 'Segregation of Duties (PO)', description: 'Same user cannot both create and approve a Purchase Order.', status: 'Active Monitoring' },
      { id: 2, title: 'Segregation of Duties (SO)', description: 'Same user cannot both create and approve a Sales Order.', status: 'Active Monitoring' },
      { id: 3, title: 'Customer Credit Limit Protection', description: 'Sales orders exceeding customer credit exposure are automatically blocked from approval.', status: 'Automated Control' },
      { id: 4, title: 'SAP 3-Way Match Verification', description: 'Vendor Invoices cannot exceed the corresponding Purchase Order amount or be posted prior to Goods Receipt.', status: 'Automated Control' }
    ];

    res.json({
      summary: {
        total_pos_checked: totalPOs,
        total_sos_checked: totalSOs,
        total_checked: totalChecked,
        violations_count: violationsCount,
        compliance_rate: Number(complianceRate)
      },
      violations: allViolations,
      rules: complianceRules
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- PHASE 7: REPORTS API ---
app.get('/api/reports/vendor-spend', async (req, res) => {
  try {
    const report = await all(`
      SELECT 
        v.id AS vendor_id,
        v.name AS vendor_name,
        COUNT(po.id) AS po_count,
        COALESCE(SUM(po.total_amount), 0) AS total_spend,
        MAX(po.created_at) AS last_transaction_date
      FROM vendors v
      LEFT JOIN purchase_orders po ON v.id = po.vendor_id
      GROUP BY v.id
      ORDER BY total_spend DESC
    `);
    res.json(report);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/reports/customer-revenue', async (req, res) => {
  try {
    const report = await all(`
      SELECT 
        c.id AS customer_id,
        c.name AS customer_name,
        COUNT(so.id) AS order_count,
        COALESCE(SUM(b.billing_amount), 0) AS total_revenue,
        MAX(so.created_at) AS last_transaction_date
      FROM customers c
      LEFT JOIN sales_orders so ON c.id = so.customer_id
      LEFT JOIN billings b ON so.id = b.so_id
      GROUP BY c.id
      ORDER BY total_revenue DESC
    `);
    res.json(report);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/reports/open-items', async (req, res) => {
  try {
    // Unpaid Vendor Invoices (AP)
    const openInvoices = await all(`
      SELECT 
        'Invoice' AS doc_type,
        inv.id AS raw_id,
        'INV' AS prefix,
        v.name AS party_name,
        inv.invoice_amount AS amount,
        inv.invoice_date AS date_created
      FROM invoices inv
      JOIN purchase_orders po ON inv.po_id = po.id
      JOIN vendors v ON po.vendor_id = v.id
      WHERE inv.status = 'Pending'
    `);

    // Unpaid Customer Billings (AR)
    const openBillings = await all(`
      SELECT 
        'Billing' AS doc_type,
        b.id AS raw_id,
        'BL' AS prefix,
        c.name AS party_name,
        b.billing_amount AS amount,
        b.billing_date AS date_created
      FROM billings b
      JOIN sales_orders so ON b.so_id = so.id
      JOIN customers c ON so.customer_id = c.id
      WHERE b.status = 'Pending'
    `);

    const now = new Date();
    const allOpenItems = [...openInvoices, ...openBillings].map(item => {
      const createdDate = new Date(item.date_created);
      const diffTime = Math.abs(now - createdDate);
      const daysOutstanding = Math.floor(diffTime / (1000 * 60 * 60 * 24));

      return {
        ...item,
        days_outstanding: daysOutstanding,
        is_overdue: daysOutstanding >= 30
      };
    }).sort((a, b) => b.days_outstanding - a.days_outstanding);

    res.json(allOpenItems);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`SAP Simulator Server running on http://localhost:${PORT}`);
});
