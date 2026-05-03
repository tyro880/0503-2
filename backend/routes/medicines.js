const express = require('express');
const router = express.Router();
const { calculateExpiryDate, readData, writeData, getNextId } = require('../database');

router.get('/', (req, res) => {
  try {
    let medicines = readData();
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
    const medicines = readData();
    const medicine = medicines.find(m => m.id === parseInt(req.params.id));
    
    if (!medicine) {
      return res.status(404).json({ error: '药品不存在' });
    }
    res.json(medicine);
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
      notes 
    } = req.body;

    if (!name) {
      return res.status(400).json({ error: '药品名称不能为空' });
    }

    const expiry_date = calculateExpiryDate(production_date, validity_months);
    const medicines = readData();
    const newId = getNextId();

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
      created_at: new Date().toISOString()
    };

    medicines.push(newMedicine);
    writeData(medicines);

    res.status(201).json(newMedicine);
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
      notes 
    } = req.body;

    if (!name) {
      return res.status(400).json({ error: '药品名称不能为空' });
    }

    const medicines = readData();
    const index = medicines.findIndex(m => m.id === parseInt(req.params.id));

    if (index === -1) {
      return res.status(404).json({ error: '药品不存在' });
    }

    const expiry_date = calculateExpiryDate(production_date, validity_months);

    medicines[index] = {
      ...medicines[index],
      name,
      specification: specification || null,
      production_date: production_date || null,
      validity_months: validity_months || null,
      expiry_date,
      quantity: quantity || 0,
      location: location || null,
      notes: notes || null
    };

    writeData(medicines);
    res.json(medicines[index]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/:id', (req, res) => {
  try {
    const medicines = readData();
    const index = medicines.findIndex(m => m.id === parseInt(req.params.id));

    if (index === -1) {
      return res.status(404).json({ error: '药品不存在' });
    }

    medicines.splice(index, 1);
    writeData(medicines);
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
