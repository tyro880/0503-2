const express = require('express');
const router = express.Router();
const { 
  readMedicines, 
  writeMedicines, 
  readDosingRecords, 
  writeDosingRecords, 
  getNextDosingRecordId,
  getTodayDosingRecords,
  checkDosingConflict,
  calculateRemainingDays,
  getFamilyMemberByUserId,
  isAdmin
} = require('../database');
const { requireAuth } = require('../middleware/auth');

router.post('/check-conflict', requireAuth, (req, res) => {
  try {
    const { medicine_id } = req.body;
    
    if (!medicine_id) {
      return res.status(400).json({ error: '药品ID不能为空' });
    }
    
    const userId = req.user.id;
    const userIsAdmin = isAdmin(userId);
    const userMember = getFamilyMemberByUserId(userId);
    
    const medicines = readMedicines();
    const medicine = medicines.find(m => m.id === parseInt(medicine_id));
    
    if (!medicine) {
      return res.status(404).json({ error: '药品不存在' });
    }
    
    if (!userIsAdmin && userMember && medicine.member_id !== userMember.id) {
      return res.status(403).json({ error: '权限不足，无法操作此药品' });
    }
    
    const existingRecords = readDosingRecords();
    const conflict = checkDosingConflict(medicine, existingRecords);
    
    if (conflict) {
      res.json({
        has_conflict: true,
        conflict_info: conflict
      });
    } else {
      res.json({
        has_conflict: false
      });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/take', requireAuth, (req, res) => {
  try {
    const { medicine_id, skip_conflict } = req.body;
    
    if (!medicine_id) {
      return res.status(400).json({ error: '药品ID不能为空' });
    }
    
    const userId = req.user.id;
    const userIsAdmin = isAdmin(userId);
    const userMember = getFamilyMemberByUserId(userId);
    
    const medicines = readMedicines();
    const medicineIndex = medicines.findIndex(m => m.id === parseInt(medicine_id));
    
    if (medicineIndex === -1) {
      return res.status(404).json({ error: '药品不存在' });
    }
    
    const medicine = medicines[medicineIndex];
    
    if (!userIsAdmin && userMember && medicine.member_id !== userMember.id) {
      return res.status(403).json({ error: '权限不足，无法操作此药品' });
    }
    
    if (!medicine.dosing_plan || !medicine.dosing_plan.enabled) {
      return res.status(400).json({ error: '该药品未启用服用计划' });
    }
    
    if (medicine.quantity < medicine.dosing_plan.pills_per_time) {
      return res.status(400).json({ error: '药品余量不足' });
    }
    
    if (!skip_conflict) {
      const existingRecords = readDosingRecords();
      const conflict = checkDosingConflict(medicine, existingRecords);
      
      if (conflict) {
        return res.status(400).json({ 
          error: '存在服用冲突',
          has_conflict: true,
          conflict_info: conflict
        });
      }
    }
    
    const dosingRecords = readDosingRecords();
    const newRecord = {
      id: getNextDosingRecordId(),
      medicine_id: medicine.id,
      member_id: medicine.member_id,
      user_id: userId,
      taken_at: new Date().toISOString(),
      pills_taken: medicine.dosing_plan.pills_per_time
    };
    
    dosingRecords.push(newRecord);
    writeDosingRecords(dosingRecords);
    
    medicines[medicineIndex].quantity -= medicine.dosing_plan.pills_per_time;
    writeMedicines(medicines);
    
    const updatedMedicine = medicines[medicineIndex];
    const todayRecords = getTodayDosingRecords(updatedMedicine.id);
    const todayTaken = todayRecords.length;
    const maxDosesPerDay = updatedMedicine.dosing_plan?.enabled ? updatedMedicine.dosing_plan.times_per_day : 0;
    const isTodayCompleted = updatedMedicine.dosing_plan?.enabled && todayTaken >= maxDosesPerDay;
    
    const medicineWithDetails = {
      ...updatedMedicine,
      remaining_days: calculateRemainingDays(updatedMedicine),
      is_low_stock: calculateRemainingDays(updatedMedicine) !== null && calculateRemainingDays(updatedMedicine) <= 3,
      today_taken: todayTaken,
      is_today_completed: isTodayCompleted
    };
    
    res.json({
      success: true,
      medicine: medicineWithDetails
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
