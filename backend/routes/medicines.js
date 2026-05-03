const express = require('express');
const router = express.Router();
const { 
  calculateExpiryDate, 
  readMedicines, 
  writeMedicines, 
  getNextMedicineId,
  calculateRemainingDays,
  getTodayDosingRecords,
  readFamilyMembers,
  getFamilyMemberByUserId,
  isAdmin
} = require('../database');
const { requireAuth } = require('../middleware/auth');

const MEDICINE_CATEGORIES = [
  '感冒药',
  '退烧药',
  '抗生素',
  '益生菌',
  '维生素',
  '外用药',
  '其他'
];

router.get('/categories', (req, res) => {
  res.json(MEDICINE_CATEGORIES);
});

router.get('/', requireAuth, (req, res) => {
  try {
    const { member_id } = req.query;
    const userId = req.user.id;
    const userIsAdmin = isAdmin(userId);
    const userMember = getFamilyMemberByUserId(userId);
    
    let medicines = readMedicines();
    
    if (!userIsAdmin) {
      if (userMember) {
        medicines = medicines.filter(m => m.member_id === userMember.id);
      } else {
        medicines = [];
      }
    } else if (member_id) {
      const targetMemberId = parseInt(member_id);
      if (targetMemberId > 0) {
        medicines = medicines.filter(m => m.member_id === targetMemberId);
      }
    }
    
    medicines = medicines.map(medicine => {
      const remainingDays = calculateRemainingDays(medicine);
      const todayRecords = getTodayDosingRecords(medicine.id);
      const todayTaken = todayRecords.length;
      const maxDosesPerDay = medicine.dosing_plan?.enabled ? medicine.dosing_plan.times_per_day : 0;
      const isTodayCompleted = medicine.dosing_plan?.enabled && todayTaken >= maxDosesPerDay;
      
      return {
        ...medicine,
        remaining_days: remainingDays,
        is_low_stock: remainingDays !== null && remainingDays <= 3,
        today_taken: todayTaken,
        is_today_completed: isTodayCompleted
      };
    });
    
    medicines.sort((a, b) => {
      if (!a.expiry_date) return 1;
      if (!b.expiry_date) return -1;
      return new Date(a.expiry_date) - new Date(b.expiry_date);
    });
    
    res.json(medicines);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/:id', requireAuth, (req, res) => {
  try {
    const userId = req.user.id;
    const userIsAdmin = isAdmin(userId);
    const userMember = getFamilyMemberByUserId(userId);
    
    const medicines = readMedicines();
    const medicine = medicines.find(m => m.id === parseInt(req.params.id));
    
    if (!medicine) {
      return res.status(404).json({ error: '药品不存在' });
    }
    
    if (!userIsAdmin && userMember && medicine.member_id !== userMember.id) {
      return res.status(403).json({ error: '权限不足，无法查看此药品' });
    }
    
    const todayRecords = getTodayDosingRecords(medicine.id);
    const todayTaken = todayRecords.length;
    const maxDosesPerDay = medicine.dosing_plan?.enabled ? medicine.dosing_plan.times_per_day : 0;
    const isTodayCompleted = medicine.dosing_plan?.enabled && todayTaken >= maxDosesPerDay;
    
    const medicineWithDetails = {
      ...medicine,
      remaining_days: calculateRemainingDays(medicine),
      is_low_stock: calculateRemainingDays(medicine) !== null && calculateRemainingDays(medicine) <= 3,
      today_taken: todayTaken,
      is_today_completed: isTodayCompleted
    };
    
    res.json(medicineWithDetails);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/', requireAuth, (req, res) => {
  try {
    const { 
      name, 
      specification, 
      production_date, 
      validity_months, 
      quantity, 
      location, 
      notes,
      category,
      dosing_plan,
      member_id
    } = req.body;

    const trimmedName = name?.trim() || '';
    if (!trimmedName) {
      return res.status(400).json({ error: '药品名称不能为空' });
    }
    if (/^\d+$/.test(trimmedName)) {
      return res.status(400).json({ error: '药品名称不能为纯数字' });
    }

    const userId = req.user.id;
    const userIsAdmin = isAdmin(userId);
    const userMember = getFamilyMemberByUserId(userId);
    
    let targetMemberId = member_id;
    if (!userIsAdmin) {
      if (userMember) {
        targetMemberId = userMember.id;
      } else {
        return res.status(403).json({ error: '用户未关联家庭成员，无法添加药品' });
      }
    }

    if (targetMemberId && targetMemberId > 0) {
      const members = readFamilyMembers();
      const member = members.find(m => m.id === parseInt(targetMemberId));
      if (!member) {
        return res.status(400).json({ error: '指定的家庭成员不存在' });
      }
    }

    const expiry_date = calculateExpiryDate(production_date, validity_months);
    const medicines = readMedicines();
    const newId = getNextMedicineId();

    const newMedicine = {
      id: newId,
      member_id: targetMemberId ? parseInt(targetMemberId) : null,
      name,
      specification: specification || null,
      production_date: production_date || null,
      validity_months: validity_months || null,
      expiry_date,
      quantity: quantity || 0,
      location: location || null,
      notes: notes || null,
      category: category || '其他',
      dosing_plan: dosing_plan || {
        enabled: false,
        times_per_day: 1,
        pills_per_time: 1,
        timing: 'after_meal'
      },
      created_at: new Date().toISOString()
    };

    medicines.push(newMedicine);
    writeMedicines(medicines);

    const remainingDays = calculateRemainingDays(newMedicine);
    const medicineWithDetails = {
      ...newMedicine,
      remaining_days: remainingDays,
      is_low_stock: remainingDays !== null && remainingDays <= 3,
      today_taken: 0,
      is_today_completed: false
    };

    res.status(201).json(medicineWithDetails);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/:id', requireAuth, (req, res) => {
  try {
    const { 
      name, 
      specification, 
      production_date, 
      validity_months, 
      quantity, 
      location, 
      notes,
      category,
      dosing_plan,
      member_id
    } = req.body;

    const trimmedName = name?.trim() || '';
    if (!trimmedName) {
      return res.status(400).json({ error: '药品名称不能为空' });
    }
    if (/^\d+$/.test(trimmedName)) {
      return res.status(400).json({ error: '药品名称不能为纯数字' });
    }

    const userId = req.user.id;
    const userIsAdmin = isAdmin(userId);
    const userMember = getFamilyMemberByUserId(userId);

    const medicines = readMedicines();
    const index = medicines.findIndex(m => m.id === parseInt(req.params.id));

    if (index === -1) {
      return res.status(404).json({ error: '药品不存在' });
    }

    if (!userIsAdmin && userMember && medicines[index].member_id !== userMember.id) {
      return res.status(403).json({ error: '权限不足，无法修改此药品' });
    }

    let targetMemberId = member_id;
    if (!userIsAdmin) {
      if (userMember) {
        targetMemberId = userMember.id;
      }
    }

    if (targetMemberId && targetMemberId > 0 && targetMemberId !== medicines[index].member_id) {
      const members = readFamilyMembers();
      const member = members.find(m => m.id === parseInt(targetMemberId));
      if (!member) {
        return res.status(400).json({ error: '指定的家庭成员不存在' });
      }
    }

    const expiry_date = calculateExpiryDate(production_date, validity_months);
    const currentDosingPlan = medicines[index].dosing_plan || {
      enabled: false,
      times_per_day: 1,
      pills_per_time: 1,
      timing: 'after_meal'
    };

    medicines[index] = {
      ...medicines[index],
      member_id: targetMemberId !== undefined ? (targetMemberId ? parseInt(targetMemberId) : null) : medicines[index].member_id,
      name,
      specification: specification || null,
      production_date: production_date || null,
      validity_months: validity_months || null,
      expiry_date,
      quantity: quantity !== undefined ? quantity : medicines[index].quantity,
      location: location || null,
      notes: notes || null,
      category: category || '其他',
      dosing_plan: dosing_plan !== undefined ? dosing_plan : currentDosingPlan
    };

    writeMedicines(medicines);
    
    const todayRecords = getTodayDosingRecords(medicines[index].id);
    const todayTaken = todayRecords.length;
    const maxDosesPerDay = medicines[index].dosing_plan?.enabled ? medicines[index].dosing_plan.times_per_day : 0;
    const isTodayCompleted = medicines[index].dosing_plan?.enabled && todayTaken >= maxDosesPerDay;
    
    const remainingDays = calculateRemainingDays(medicines[index]);
    const medicineWithDetails = {
      ...medicines[index],
      remaining_days: remainingDays,
      is_low_stock: remainingDays !== null && remainingDays <= 3,
      today_taken: todayTaken,
      is_today_completed: isTodayCompleted
    };

    res.json(medicineWithDetails);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/:id', requireAuth, (req, res) => {
  try {
    const userId = req.user.id;
    const userIsAdmin = isAdmin(userId);
    const userMember = getFamilyMemberByUserId(userId);

    const medicines = readMedicines();
    const index = medicines.findIndex(m => m.id === parseInt(req.params.id));

    if (index === -1) {
      return res.status(404).json({ error: '药品不存在' });
    }

    if (!userIsAdmin && userMember && medicines[index].member_id !== userMember.id) {
      return res.status(403).json({ error: '权限不足，无法删除此药品' });
    }

    medicines.splice(index, 1);
    writeMedicines(medicines);
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
