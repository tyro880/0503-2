const express = require('express');
const router = express.Router();
const { 
  calculateExpiryDate, 
  readMedicines, 
  writeMedicines, 
  getNextMedicineId,
  calculateRemainingDays,
  getTodayDosingRecords
} = require('../database');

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

router.get('/', (req, res) => {
  try {
    let medicines = readMedicines();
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

router.get('/:id', (req, res) => {
  try {
    const medicines = readMedicines();
    const medicine = medicines.find(m => m.id === parseInt(req.params.id));
    
    if (!medicine) {
      return res.status(404).json({ error: '药品不存在' });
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

router.post('/', (req, res) => {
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
      dosing_plan
    } = req.body;

    if (!name) {
      return res.status(400).json({ error: '药品名称不能为空' });
    }

    const expiry_date = calculateExpiryDate(production_date, validity_months);
    const medicines = readMedicines();
    const newId = getNextMedicineId();

    const newMedicine = {
      id: newId,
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

router.put('/:id', (req, res) => {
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
      dosing_plan
    } = req.body;

    if (!name) {
      return res.status(400).json({ error: '药品名称不能为空' });
    }

    const medicines = readMedicines();
    const index = medicines.findIndex(m => m.id === parseInt(req.params.id));

    if (index === -1) {
      return res.status(404).json({ error: '药品不存在' });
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

router.delete('/:id', (req, res) => {
  try {
    const medicines = readMedicines();
    const index = medicines.findIndex(m => m.id === parseInt(req.params.id));

    if (index === -1) {
      return res.status(404).json({ error: '药品不存在' });
    }

    medicines.splice(index, 1);
    writeMedicines(medicines);
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
