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

function getDateString(date) {
  return date.toISOString().split('T')[0];
}

function getLast30DaysDates() {
  const dates = [];
  const today = new Date();
  for (let i = 29; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    dates.push(getDateString(date));
  }
  return dates;
}

function getThisWeekDates() {
  const dates = [];
  const today = new Date();
  const dayOfWeek = today.getDay();
  const monday = new Date(today);
  monday.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
  for (let i = 0; i < 7; i++) {
    const date = new Date(monday);
    date.setDate(monday.getDate() + i);
    dates.push(getDateString(date));
  }
  return dates;
}

function getDailyDosingStats(memberId = null) {
  const medicines = readMedicines();
  const records = readDosingRecords();
  const dates = getLast30DaysDates();
  
  const activeMedicines = medicines.filter(m => 
    m.dosing_plan?.enabled && 
    (memberId === null || m.member_id === memberId)
  );

  const stats = dates.map(dateStr => {
    const date = new Date(dateStr);
    const dateRecords = records.filter(r => {
      const recordDate = r.taken_at.split('T')[0];
      const matchesMember = memberId === null || r.member_id === memberId;
      return recordDate === dateStr && matchesMember;
    });

    let expectedDoses = 0;
    activeMedicines.forEach(med => {
      if (med.dosing_plan?.enabled) {
        const medCreatedAt = new Date(med.created_at);
        if (date >= medCreatedAt) {
          expectedDoses += med.dosing_plan.times_per_day;
        }
      }
    });

    const actualDoses = dateRecords.length;

    return {
      date: dateStr,
      expected: expectedDoses,
      actual: actualDoses,
      completion_rate: expectedDoses > 0 ? Math.round((actualDoses / expectedDoses) * 100) : 100
    };
  });

  return stats;
}

function getWeeklyMemberAdherence() {
  const members = readFamilyMembers();
  const medicines = readMedicines();
  const records = readDosingRecords();
  const weekDates = getThisWeekDates();
  const todayStr = getDateString(new Date());

  const result = members.map(member => {
    const memberMedicines = medicines.filter(m => 
      m.dosing_plan?.enabled && m.member_id === member.id
    );

    let totalExpected = 0;
    let totalActual = 0;

    weekDates.forEach(dateStr => {
      if (dateStr > todayStr) return;

      const dateRecords = records.filter(r => {
        const recordDate = r.taken_at.split('T')[0];
        return recordDate === dateStr && r.member_id === member.id;
      });

      let dayExpected = 0;
      const date = new Date(dateStr);
      memberMedicines.forEach(med => {
        const medCreatedAt = new Date(med.created_at);
        if (date >= medCreatedAt) {
          dayExpected += med.dosing_plan.times_per_day;
        }
      });

      totalExpected += dayExpected;
      totalActual += dateRecords.length;
    });

    const adherenceRate = totalExpected > 0 
      ? Math.round((totalActual / totalExpected) * 100) 
      : 100;

    return {
      member_id: member.id,
      member_name: member.name,
      member_avatar: member.avatar,
      adherence_rate: adherenceRate,
      total_expected: totalExpected,
      total_actual: totalActual,
      is_low: adherenceRate < 80
    };
  });

  return result.sort((a, b) => b.adherence_rate - a.adherence_rate);
}

function calculateReplenishmentPrediction() {
  const medicines = readMedicines();
  const records = readDosingRecords();
  const today = new Date();

  const result = medicines
    .filter(m => m.dosing_plan?.enabled && m.quantity !== undefined)
    .map(med => {
      const medRecords = records.filter(r => r.medicine_id === med.id);
      
      const thirtyDaysAgo = new Date(today);
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const recentRecords = medRecords.filter(r => 
        new Date(r.taken_at) >= thirtyDaysAgo
      );

      let dailyConsumption = 0;
      if (recentRecords.length > 0) {
        const firstRecordDate = new Date(Math.min(...recentRecords.map(r => new Date(r.taken_at))));
        const daysSinceFirstRecord = Math.max(1, Math.ceil((today - firstRecordDate) / (1000 * 60 * 60 * 24)));
        const totalPills = recentRecords.reduce((sum, r) => sum + (r.pills_taken || 1), 0);
        dailyConsumption = totalPills / Math.min(daysSinceFirstRecord, 30);
      } else {
        dailyConsumption = med.dosing_plan.times_per_day * med.dosing_plan.pills_per_time;
      }

      const remainingDays = dailyConsumption > 0 
        ? Math.floor(med.quantity / dailyConsumption) 
        : null;

      const replenishDate = remainingDays !== null
        ? new Date(today.getTime() + remainingDays * 24 * 60 * 60 * 1000)
        : null;

      const needsReplenishSoon = remainingDays !== null && remainingDays <= 7;

      return {
        medicine_id: med.id,
        name: med.name,
        current_quantity: med.quantity,
        daily_consumption: dailyConsumption,
        remaining_days: remainingDays,
        replenish_date: replenishDate ? replenishDate.toISOString().split('T')[0] : null,
        needs_replenish_soon: needsReplenishSoon,
        member_id: med.member_id
      };
    });

  return result.sort((a, b) => {
    if (a.needs_replenish_soon && !b.needs_replenish_soon) return -1;
    if (!a.needs_replenish_soon && b.needs_replenish_soon) return 1;
    if (a.remaining_days === null) return 1;
    if (b.remaining_days === null) return -1;
    return a.remaining_days - b.remaining_days;
  });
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
  isAdmin,
  getDailyDosingStats,
  getWeeklyMemberAdherence,
  calculateReplenishmentPrediction
};
