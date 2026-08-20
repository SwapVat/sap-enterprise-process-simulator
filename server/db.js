const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

async function addColumnIfNotExists(table, columnDefinition) {
  try {
    await run(`ALTER TABLE ${table} ADD COLUMN ${columnDefinition}`);
  } catch (err) {
    // Ignore error if column already exists
  }
}

async function seedMasterData() {
  // 1. Chart of Accounts
  const accRow = await get('SELECT COUNT(*) AS count FROM chart_of_accounts');
  if (accRow && accRow.count === 0) {
    const defaultAccounts = [
      { account_name: 'Inventory', account_type: 'Asset', account_code: 1000 },
      { account_name: 'Accounts Payable', account_type: 'Liability', account_code: 2000 },
      { account_name: 'Accounts Receivable', account_type: 'Asset', account_code: 1100 },
      { account_name: 'Revenue', account_type: 'Revenue', account_code: 4000 },
      { account_name: 'Cash', account_type: 'Asset', account_code: 1010 },
    ];
    for (const acc of defaultAccounts) {
      await run(
        'INSERT INTO chart_of_accounts (account_name, account_type, account_code) VALUES (?, ?, ?)',
        [acc.account_name, acc.account_type, acc.account_code]
      );
    }
  }

  // 2. Vendors
  const vendorRow = await get('SELECT COUNT(*) AS count FROM vendors');
  if (vendorRow && vendorRow.count === 0) {
    await run('INSERT INTO vendors (name, category, contact_email, status) VALUES (?, ?, ?, ?)', ['Acme Metal Supplies', 'Raw Materials', 'procurement@acmemetal.com', 'Active']);
    await run('INSERT INTO vendors (name, category, contact_email, status) VALUES (?, ?, ?, ?)', ['Global Logistics Ltd', 'Services', 'contact@globallogistics.com', 'Active']);
    await run('INSERT INTO vendors (name, category, contact_email, status) VALUES (?, ?, ?, ?)', ['TechGear Hardware', 'Equipment', 'sales@techgear.io', 'Inactive']);
  }

  // 3. Customers
  const custRow = await get('SELECT COUNT(*) AS count FROM customers');
  if (custRow && custRow.count === 0) {
    await run('INSERT INTO customers (name, credit_limit, contact_email, status) VALUES (?, ?, ?, ?)', ['Apex Retail Solutions', 50000, 'billing@apexretail.com', 'Active']);
    await run('INSERT INTO customers (name, credit_limit, contact_email, status) VALUES (?, ?, ?, ?)', ['Omega Enterprises', 120000, 'orders@omegaent.com', 'Active']);
  }

  // 4. Materials
  const matRow = await get('SELECT COUNT(*) AS count FROM materials');
  if (matRow && matRow.count === 0) {
    await run('INSERT INTO materials (name, unit_price, unit_of_measure, category) VALUES (?, ?, ?, ?)', ['Steel Sheet 2mm', 45.50, 'KG', 'Raw Materials']);
    await run('INSERT INTO materials (name, unit_price, unit_of_measure, category) VALUES (?, ?, ?, ?)', ['Industrial Lubricant', 120.00, 'L', 'Maintenance']);
    await run('INSERT INTO materials (name, unit_price, unit_of_measure, category) VALUES (?, ?, ?, ?)', ['Packaging Carton Boxes', 15.00, 'BOX', 'Packaging']);
  }

  // 5. Department Budgets
  const budgetRow = await get('SELECT COUNT(*) AS count FROM department_budgets');
  if (budgetRow && budgetRow.count === 0) {
    await run('INSERT INTO department_budgets (department, annual_budget, fiscal_year) VALUES (?, ?, ?)', ['IT', 500000, 2026]);
    await run('INSERT INTO department_budgets (department, annual_budget, fiscal_year) VALUES (?, ?, ?)', ['Operations', 800000, 2026]);
    await run('INSERT INTO department_budgets (department, annual_budget, fiscal_year) VALUES (?, ?, ?)', ['Finance', 300000, 2026]);
    await run('INSERT INTO department_budgets (department, annual_budget, fiscal_year) VALUES (?, ?, ?)', ['HR', 200000, 2026]);
  }
}

async function initDb() {
  db.serialize(async () => {
    db.run('PRAGMA foreign_keys = ON');

    db.run(`
      CREATE TABLE IF NOT EXISTS vendors (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        category TEXT NOT NULL CHECK(category IN ('Raw Materials', 'Services', 'Equipment', 'Office Supplies')),
        contact_email TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'Active' CHECK(status IN ('Active', 'Inactive')),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS customers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        credit_limit REAL NOT NULL CHECK(credit_limit >= 0),
        contact_email TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'Active' CHECK(status IN ('Active', 'Inactive')),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS materials (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        unit_price REAL NOT NULL CHECK(unit_price >= 0),
        unit_of_measure TEXT NOT NULL CHECK(unit_of_measure IN ('EA', 'KG', 'L', 'BOX')),
        category TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS chart_of_accounts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        account_name TEXT NOT NULL,
        account_type TEXT NOT NULL CHECK(account_type IN ('Asset', 'Liability', 'Revenue', 'Expense')),
        account_code INTEGER UNIQUE NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS department_budgets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        department TEXT UNIQUE NOT NULL CHECK(department IN ('IT', 'Operations', 'Finance', 'HR')),
        annual_budget REAL NOT NULL CHECK(annual_budget >= 0),
        fiscal_year INTEGER NOT NULL DEFAULT 2026,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS purchase_requisitions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        material_id INTEGER NOT NULL REFERENCES materials(id),
        quantity INTEGER NOT NULL CHECK(quantity > 0),
        requested_by TEXT NOT NULL,
        department TEXT NOT NULL CHECK(department IN ('IT', 'Operations', 'Finance', 'HR')),
        status TEXT NOT NULL DEFAULT 'Draft' CHECK(status IN ('Draft', 'Approved', 'Rejected')),
        approved_by TEXT,
        approval_comment TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS purchase_orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        pr_id INTEGER NOT NULL REFERENCES purchase_requisitions(id),
        vendor_id INTEGER NOT NULL REFERENCES vendors(id),
        material_id INTEGER NOT NULL REFERENCES materials(id),
        quantity INTEGER NOT NULL CHECK(quantity > 0),
        unit_price REAL NOT NULL CHECK(unit_price >= 0),
        total_amount REAL NOT NULL CHECK(total_amount >= 0),
        status TEXT NOT NULL DEFAULT 'Open' CHECK(status IN ('Open', 'Goods Received', 'Invoiced', 'Closed')),
        created_by TEXT NOT NULL,
        approved_by TEXT NOT NULL,
        approval_comment TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS goods_receipts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        po_id INTEGER NOT NULL REFERENCES purchase_orders(id),
        quantity_received INTEGER NOT NULL CHECK(quantity_received > 0),
        received_by TEXT NOT NULL,
        receipt_date DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS invoices (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        po_id INTEGER NOT NULL REFERENCES purchase_orders(id),
        invoice_amount REAL NOT NULL CHECK(invoice_amount >= 0),
        status TEXT NOT NULL DEFAULT 'Pending' CHECK(status IN ('Pending', 'Paid')),
        invoice_date DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS sales_orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_id INTEGER NOT NULL REFERENCES customers(id),
        material_id INTEGER NOT NULL REFERENCES materials(id),
        quantity INTEGER NOT NULL CHECK(quantity > 0),
        unit_price REAL NOT NULL CHECK(unit_price >= 0),
        total_amount REAL NOT NULL CHECK(total_amount >= 0),
        created_by TEXT NOT NULL,
        approved_by TEXT,
        approval_comment TEXT,
        status TEXT NOT NULL DEFAULT 'Draft' CHECK(status IN ('Draft', 'Approved', 'Rejected', 'Delivered', 'Billed', 'Closed')),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS deliveries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        so_id INTEGER NOT NULL REFERENCES sales_orders(id),
        quantity_delivered INTEGER NOT NULL CHECK(quantity_delivered > 0),
        status TEXT NOT NULL DEFAULT 'Pending' CHECK(status IN ('Pending', 'Delivered')),
        delivery_date DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS billings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        so_id INTEGER NOT NULL REFERENCES sales_orders(id),
        billing_amount REAL NOT NULL CHECK(billing_amount >= 0),
        status TEXT NOT NULL DEFAULT 'Pending' CHECK(status IN ('Pending', 'Paid')),
        billing_date DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS journal_entries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        entry_date DATETIME DEFAULT CURRENT_TIMESTAMP,
        debit_account_id INTEGER NOT NULL REFERENCES chart_of_accounts(id),
        credit_account_id INTEGER NOT NULL REFERENCES chart_of_accounts(id),
        amount REAL NOT NULL CHECK(amount > 0),
        source_module TEXT NOT NULL CHECK(source_module IN ('MM', 'SD')),
        source_doc_type TEXT NOT NULL CHECK(source_doc_type IN ('GR', 'Vendor Invoice', 'Customer Billing', 'Customer Payment')),
        source_doc_id INTEGER NOT NULL
      )
    `);

    await addColumnIfNotExists('purchase_requisitions', 'approval_comment TEXT');
    await addColumnIfNotExists('purchase_orders', 'approval_comment TEXT');
    await addColumnIfNotExists('sales_orders', 'approval_comment TEXT');

    await seedMasterData();
  });
}

initDb();

// Demo Reset & Seed Handler
async function resetDemoData() {
  await run('DELETE FROM journal_entries');
  await run('DELETE FROM billings');
  await run('DELETE FROM deliveries');
  await run('DELETE FROM sales_orders');
  await run('DELETE FROM invoices');
  await run('DELETE FROM goods_receipts');
  await run('DELETE FROM purchase_orders');
  await run('DELETE FROM purchase_requisitions');
  
  await run('DELETE FROM department_budgets');
  await run('DELETE FROM materials');
  await run('DELETE FROM customers');
  await run('DELETE FROM vendors');
  await run('DELETE FROM chart_of_accounts');

  // Reset sqlite_sequence counters to 0
  await run("DELETE FROM sqlite_sequence");

  // Re-seed Master Data
  await seedMasterData();

  // Seed 1 Completed P2P Cycle
  const mat = await get('SELECT id FROM materials LIMIT 1');
  const ven = await get('SELECT id FROM vendors LIMIT 1');
  const cust = await get('SELECT id FROM customers LIMIT 1');

  if (mat && ven && cust) {
    // 1. P2P Transaction
    const prRes = await run(
      `INSERT INTO purchase_requisitions (material_id, quantity, requested_by, department, status, approved_by, approval_comment)
       VALUES (?, 100, 'Aditi Sharma', 'Operations', 'Approved', 'Rohan Mehta', 'Approved - Standard stock replenishment')`,
      [mat.id]
    );
    const poRes = await run(
      `INSERT INTO purchase_orders (pr_id, vendor_id, material_id, quantity, unit_price, total_amount, status, created_by, approved_by, approval_comment)
       VALUES (?, ?, ?, 100, 45.50, 4550.00, 'Closed', 'Aditi Sharma', 'Rohan Mehta', 'Issued from Approved PR')`,
      [prRes.lastID, ven.id, mat.id]
    );
    const grRes = await run(
      `INSERT INTO goods_receipts (po_id, quantity_received, received_by) VALUES (?, 100, 'Priya Nair')`,
      [poRes.lastID]
    );
    const invRes = await run(
      `INSERT INTO invoices (po_id, invoice_amount, status) VALUES (?, 4550.00, 'Paid')`,
      [poRes.lastID]
    );

    // Auto-Post Journal Entries
    const invAcc = await get("SELECT id FROM chart_of_accounts WHERE account_name = 'Inventory'");
    const apAcc = await get("SELECT id FROM chart_of_accounts WHERE account_name = 'Accounts Payable'");
    const cashAcc = await get("SELECT id FROM chart_of_accounts WHERE account_name = 'Cash'");
    const arAcc = await get("SELECT id FROM chart_of_accounts WHERE account_name = 'Accounts Receivable'");
    const revAcc = await get("SELECT id FROM chart_of_accounts WHERE account_name = 'Revenue'");

    if (invAcc && apAcc && cashAcc) {
      await run(
        `INSERT INTO journal_entries (debit_account_id, credit_account_id, amount, source_module, source_doc_type, source_doc_id)
         VALUES (?, ?, 4550.00, 'MM', 'GR', ?)`,
        [invAcc.id, apAcc.id, grRes.lastID]
      );
      await run(
        `INSERT INTO journal_entries (debit_account_id, credit_account_id, amount, source_module, source_doc_type, source_doc_id)
         VALUES (?, ?, 4550.00, 'MM', 'Vendor Invoice', ?)`,
        [apAcc.id, cashAcc.id, invRes.lastID]
      );
    }

    // 2. O2C Transaction
    const soRes = await run(
      `INSERT INTO sales_orders (customer_id, material_id, quantity, unit_price, total_amount, created_by, approved_by, approval_comment, status)
       VALUES (?, ?, 20, 120.00, 2400.00, 'Rohan Mehta', 'Aditi Sharma', 'Approved - Credit check verified', 'Closed')`,
      [cust.id, mat.id]
    );
    const delRes = await run(
      `INSERT INTO deliveries (so_id, quantity_delivered, status) VALUES (?, 20, 'Delivered')`,
      [soRes.lastID]
    );
    const bilRes = await run(
      `INSERT INTO billings (so_id, billing_amount, status) VALUES (?, 2400.00, 'Paid')`,
      [soRes.lastID]
    );

    if (arAcc && revAcc && cashAcc) {
      await run(
        `INSERT INTO journal_entries (debit_account_id, credit_account_id, amount, source_module, source_doc_type, source_doc_id)
         VALUES (?, ?, 2400.00, 'SD', 'Customer Billing', ?)`,
        [arAcc.id, revAcc.id, bilRes.lastID]
      );
      await run(
        `INSERT INTO journal_entries (debit_account_id, credit_account_id, amount, source_module, source_doc_type, source_doc_id)
         VALUES (?, ?, 2400.00, 'SD', 'Customer Payment', ?)`,
        [cashAcc.id, arAcc.id, bilRes.lastID]
      );
    }
  }

  return { message: 'Demo data successfully reset and re-seeded' };
}

module.exports = {
  db,
  run,
  get,
  all,
  resetDemoData
};
