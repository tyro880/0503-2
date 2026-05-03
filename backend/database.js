const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'medicines.db');
const db = new Database(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS medicines (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    specification TEXT,
    production_date TEXT,
    validity_months INTEGER,
    expiry_date TEXT,
    quantity INTEGER,
    location TEXT,
    notes TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )
`);

function calculateExpiryDate(productionDate, validityMonths) {
  if (!productionDate || !validityMonths) return null;
  const date = new Date(productionDate);
  date.setMonth(date.getMonth() + validityMonths);
  return date.toISOString().split('T')[0];
}

module.exports = { db, calculateExpiryDate };
