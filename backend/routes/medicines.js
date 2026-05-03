const express = require('express');
const router = express.Router();
const { db, calculateExpiryDate } = require('../database');

router.get('/', (req, res) => {
  try {
    const medicines = db.prepare(`
      SELECT id, name, specification, production_date, validity_months, 
             expiry_date, quantity, location, notes, created_at
      FROM medicines
      ORDER BY expiry_date ASC
    `).all();
    res.json(medicines);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/:id', (req, res) => {
  try {
    const medicine = db.prepare(`
      SELECT id, name, specification, production_date, validity_months, 
             expiry_date, quantity, location, notes, created_at
      FROM medicines
      WHERE id = ?
    `).get(req.params.id);
    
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

    const result = db.prepare(`
      INSERT INTO medicines (
        name, specification, production_date, validity_months, 
        expiry_date, quantity, location, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      name, 
      specification || null, 
      production_date || null, 
      validity_months || null, 
      expiry_date, 
      quantity || 0, 
      location || null, 
      notes || null
    );

    const newMedicine = db.prepare(`
      SELECT id, name, specification, production_date, validity_months, 
             expiry_date, quantity, location, notes, created_at
      FROM medicines
      WHERE id = ?
    `).get(result.lastInsertRowid);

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

    const expiry_date = calculateExpiryDate(production_date, validity_months);

    const result = db.prepare(`
      UPDATE medicines 
      SET name = ?, specification = ?, production_date = ?, 
          validity_months = ?, expiry_date = ?, quantity = ?, 
          location = ?, notes = ?
      WHERE id = ?
    `).run(
      name, 
      specification || null, 
      production_date || null, 
      validity_months || null, 
      expiry_date, 
      quantity || 0, 
      location || null, 
      notes || null,
      req.params.id
    );

    if (result.changes === 0) {
      return res.status(404).json({ error: '药品不存在' });
    }

    const updatedMedicine = db.prepare(`
      SELECT id, name, specification, production_date, validity_months, 
             expiry_date, quantity, location, notes, created_at
      FROM medicines
      WHERE id = ?
    `).get(req.params.id);

    res.json(updatedMedicine);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/:id', (req, res) => {
  try {
    const result = db.prepare('DELETE FROM medicines WHERE id = ?').run(req.params.id);
    
    if (result.changes === 0) {
      return res.status(404).json({ error: '药品不存在' });
    }
    
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
