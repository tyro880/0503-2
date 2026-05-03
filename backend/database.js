const fs = require('fs');
const path = require('path');

const medicinesDbPath = path.join(__dirname, 'medicines.json');
const dosingRecordsDbPath = path.join(__dirname, 'dosing-records.json');
const conflictRulesDbPath = path.join(__dirname, 'conflict-rules.json');
const usersDbPath = path.join(__dirname, 'users.json');
const familyMembersDbPath = path.join(__dirname, 'family-members.json');

function calculateExpiryDate(productionDate, validityMonths) {
  if (!productionDate || !validityMonths) return null;
  const date = new Date(productionDate);
  date.setMonth(date.getMonth() + validityMonths);
  return date.toISOString().split('T')[0];
}

function readData(dbPath) {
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

function writeData(dbPath, data) {
  fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), 'utf8');
}

function readMedicines() {
  return readData(medicinesDbPath);
}

function writeMedicines(data) {
  writeData(medicinesDbPath, data);
}

function readDosingRecords() {
  return readData(dosingRecordsDbPath);
}

function writeDosingRecords(data) {
  writeData(dosingRecordsDbPath, data);
}

function readConflictRules() {
  const rules = readData(conflictRulesDbPath);
  if (rules.length === 0) {
    const defaultRules = [
      {
        id: 1,
        category1: '感冒药',
        category2: '退烧药',
        intervalHours: 4,
        message: '感冒药与退烧药建议间隔4小时服用'
      },
      {
        id: 2,
        category1: '退烧药',
        category2: '退烧药',
        intervalHours: 6,
        message: '退烧药建议间隔6小时以上服用'
      },
      {
        id: 3,
        category1: '抗生素',
        category2: '益生菌',
        intervalHours: 2,
        message: '抗生素与益生菌建议间隔2小时服用'
      }
    ];
    writeConflictRules(defaultRules);
    return defaultRules;
  }
  return rules;
}

function writeConflictRules(data) {
  writeData(conflictRulesDbPath, data);
}

function getNextId(dbPath) {
  const data = readData(dbPath);
  if (data.length === 0) return 1;
  return Math.max(...data.map(m => m.id)) + 1;
}

function getNextMedicineId() {
  return getNextId(medicinesDbPath);
}

function getNextDosingRecordId() {
  return getNextId(dosingRecordsDbPath);
}

function getTodayDosingRecords(medicineId = null) {
  const records = readDosingRecords();
  const today = new Date().toISOString().split('T')[0];
  
  return records.filter(record => {
    const recordDate = record.taken_at.split('T')[0];
    const matchesDate = recordDate === today;
    const matchesMedicine = medicineId === null || record.medicine_id === medicineId;
    return matchesDate && matchesMedicine;
  });
}

function calculateRemainingDays(medicine) {
  if (!medicine.dosing_plan || !medicine.dosing_plan.enabled) {
    return null;
  }
  
  const { times_per_day, pills_per_time } = medicine.dosing_plan;
  const dailyDose = times_per_day * pills_per_time;
  
  if (dailyDose === 0 || !medicine.quantity || medicine.quantity <= 0) {
    return 0;
  }
  
  return Math.floor(medicine.quantity / dailyDose);
}

function checkDosingConflict(medicine, existingRecords) {
  const rules = readConflictRules();
  
  if (!medicine.category || medicine.category === '其他') {
    return null;
  }
  
  const today = new Date().toISOString().split('T')[0];
  const now = new Date();
  
  for (const record of existingRecords) {
    const recordDate = record.taken_at.split('T')[0];
    if (recordDate !== today) continue;
    
    const recordMedicine = readMedicines().find(m => m.id === record.medicine_id);
    if (!recordMedicine || !recordMedicine.category) continue;
    if (recordMedicine.id === medicine.id) continue;
    
    for (const rule of rules) {
      const hasConflict = 
        (rule.category1 === medicine.category && rule.category2 === recordMedicine.category) ||
        (rule.category1 === recordMedicine.category && rule.category2 === medicine.category);
      
      if (hasConflict) {
        const recordTime = new Date(record.taken_at);
        const hoursDiff = (now - recordTime) / (1000 * 60 * 60);
        
        if (hoursDiff < rule.intervalHours) {
          return {
            conflict: true,
            rule: rule,
            existingMedicine: recordMedicine,
            hoursSinceLastDose: hoursDiff,
            remainingHours: Math.ceil(rule.intervalHours - hoursDiff)
          };
        }
      }
    }
  }
  
  return null;
}

function readUsers() {
  return readData(usersDbPath);
}

function writeUsers(data) {
  writeData(usersDbPath, data);
}

function readFamilyMembers() {
  return readData(familyMembersDbPath);
}

function writeFamilyMembers(data) {
  writeData(familyMembersDbPath, data);
}

function getNextUserId() {
  return getNextId(usersDbPath);
}

function getNextFamilyMemberId() {
  return getNextId(familyMembersDbPath);
}

function findUserByUsername(username) {
  const users = readUsers();
  return users.find(u => u.username === username);
}

function findUserById(id) {
  const users = readUsers();
  return users.find(u => u.id === parseInt(id));
}

function getFamilyMemberByUserId(userId) {
  const members = readFamilyMembers();
  return members.find(m => m.user_id === parseInt(userId));
}

function getFamilyMemberById(memberId) {
  const members = readFamilyMembers();
  return members.find(m => m.id === parseInt(memberId));
}

function isAdmin(userId) {
  const user = findUserById(userId);
  return user && user.role === 'admin';
}

module.exports = {
  calculateExpiryDate,
  readMedicines,
  writeMedicines,
  readDosingRecords,
  writeDosingRecords,
  readConflictRules,
  writeConflictRules,
  readUsers,
  writeUsers,
  readFamilyMembers,
  writeFamilyMembers,
  getNextMedicineId,
  getNextDosingRecordId,
  getNextUserId,
  getNextFamilyMemberId,
  getTodayDosingRecords,
  calculateRemainingDays,
  checkDosingConflict,
  findUserByUsername,
  findUserById,
  getFamilyMemberByUserId,
  getFamilyMemberById,
  isAdmin
};
