const { db, calculateExpiryDate } = require('./database');

function initMockData() {
  const count = db.prepare('SELECT COUNT(*) as count FROM medicines').get().count;
  
  if (count > 0) {
    console.log('数据库已有数据，跳过初始化');
    return;
  }

  const mockMedicines = [
    {
      name: '阿莫西林胶囊',
      specification: '0.25g × 24粒',
      production_date: '2025-10-01',
      validity_months: 24,
      quantity: 2,
      location: '客厅药箱第一层',
      notes: '消炎药，饭后服用'
    },
    {
      name: '布洛芬缓释胶囊',
      specification: '0.3g × 20粒',
      production_date: '2026-03-15',
      validity_months: 36,
      quantity: 1,
      location: '客厅药箱第一层',
      notes: '止痛药，头痛发热时使用'
    },
    {
      name: '复方感冒灵颗粒',
      specification: '10g × 10袋',
      production_date: '2025-11-20',
      validity_months: 18,
      quantity: 3,
      location: '客厅药箱第二层',
      notes: '感冒初期服用'
    },
    {
      name: '维生素C片',
      specification: '100mg × 100片',
      production_date: '2024-12-01',
      validity_months: 12,
      quantity: 1,
      location: '卧室床头柜',
      notes: '日常补充，已快过期'
    },
    {
      name: '创可贴',
      specification: '70mm × 18mm × 100片',
      production_date: '2025-08-10',
      validity_months: 36,
      quantity: 5,
      location: '客厅药箱第三层',
      notes: '小伤口止血用'
    },
    {
      name: '藿香正气水',
      specification: '10ml × 10支',
      production_date: '2024-05-01',
      validity_months: 24,
      quantity: 2,
      location: '客厅药箱第二层',
      notes: '中暑时使用，已过期'
    }
  ];

  const insertStmt = db.prepare(`
    INSERT INTO medicines (
      name, specification, production_date, validity_months, 
      expiry_date, quantity, location, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const transaction = db.transaction((medicines) => {
    for (const med of medicines) {
      const expiry_date = calculateExpiryDate(med.production_date, med.validity_months);
      insertStmt.run(
        med.name,
        med.specification,
        med.production_date,
        med.validity_months,
        expiry_date,
        med.quantity,
        med.location,
        med.notes
      );
    }
  });

  transaction(mockMedicines);
  console.log(`已初始化 ${mockMedicines.length} 条 mock 数据`);
}

initMockData();

module.exports = { initMockData };
