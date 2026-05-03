const express = require('express');
const router = express.Router();
const { 
  readMedicines, 
  readDosingRecords, 
  readFamilyMembers,
  getTodayDosingRecords
} = require('../database');
const { requireAuth, requireAdmin } = require('../middleware/auth');

router.get('/today-summary', requireAuth, requireAdmin, (req, res) => {
  try {
    const members = readFamilyMembers();
    const medicines = readMedicines();
    const today = new Date().toISOString().split('T')[0];
    
    const summary = members.map(member => {
      const memberMedicines = medicines.filter(m => m.member_id === member.id && m.dosing_plan?.enabled);
      
      const pendingCount = memberMedicines.reduce((count, medicine) => {
        const todayRecords = getTodayDosingRecords(medicine.id);
        const todayTaken = todayRecords.length;
        const maxDosesPerDay = medicine.dosing_plan?.times_per_day || 0;
        
        if (todayTaken < maxDosesPerDay) {
          return count + (maxDosesPerDay - todayTaken);
        }
        return count;
      }, 0);
      
      const totalDosesToday = memberMedicines.reduce((count, medicine) => {
        return count + (medicine.dosing_plan?.times_per_day || 0);
      }, 0);
      
      const completedDosesToday = memberMedicines.reduce((count, medicine) => {
        const todayRecords = getTodayDosingRecords(medicine.id);
        return count + todayRecords.length;
      }, 0);
      
      return {
        member_id: member.id,
        member_name: member.name,
        member_avatar: member.avatar,
        pending_count: pendingCount,
        total_doses_today: totalDosesToday,
        completed_doses_today: completedDosesToday,
        is_all_completed: pendingCount === 0
      };
    });
    
    const totalPending = summary.reduce((sum, s) => sum + s.pending_count, 0);
    const totalDoses = summary.reduce((sum, s) => sum + s.total_doses_today, 0);
    const totalCompleted = summary.reduce((sum, s) => sum + s.completed_doses_today, 0);
    
    res.json({
      overall: {
        total_pending: totalPending,
        total_doses: totalDoses,
        total_completed: totalCompleted,
        is_all_completed: totalPending === 0
      },
      by_member: summary
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/all-medicines', requireAuth, requireAdmin, (req, res) => {
  try {
    const members = readFamilyMembers();
    const medicines = readMedicines();
    
    const medicinesByMember = members.map(member => {
      const memberMedicines = medicines.filter(m => m.member_id === member.id);
      
      const medicinesWithDetails = memberMedicines.map(medicine => {
        const todayRecords = getTodayDosingRecords(medicine.id);
        const todayTaken = todayRecords.length;
        const maxDosesPerDay = medicine.dosing_plan?.enabled ? medicine.dosing_plan.times_per_day : 0;
        const isTodayCompleted = medicine.dosing_plan?.enabled && todayTaken >= maxDosesPerDay;
        
        return {
          ...medicine,
          today_taken: todayTaken,
          is_today_completed: isTodayCompleted
        };
      });
      
      return {
        member_id: member.id,
        member_name: member.name,
        member_avatar: member.avatar,
        medicines: medicinesWithDetails
      };
    });
    
    const unassignedMedicines = medicines.filter(m => m.member_id === null);
    if (unassignedMedicines.length > 0) {
      medicinesByMember.push({
        member_id: null,
        member_name: '未分配',
        member_avatar: '📦',
        medicines: unassignedMedicines
      });
    }
    
    res.json(medicinesByMember);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
