const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, 'medicines.json');

function calculateExpiryDate(productionDate, validityMonths) {
  if (!productionDate || !validityMonths) return null;
  const date = new Date(productionDate);
  date.setMonth(date.getMonth() + validityMonths);
  return date.toISOString().split('T')[0];
}

function readData() {
  if (!fs.existsSync(dbPath)) {
    return [];
  }
  try {
    const data = fs.readFileSync(dbPath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    return [];
  }
}

function writeData(data) {
  fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), 'utf8');
}

function getNextId() {
  const medicines = readData();
  if (medicines.length === 0) return 1;
  return Math.max(...medicines.map(m => m.id)) + 1;
}

module.exports = {
  calculateExpiryDate,
  readData,
  writeData,
  getNextId
};
