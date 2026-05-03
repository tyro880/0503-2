const { calculateExpiryDate, readMedicines, writeMedicines } = require('./database');

function initMockData() {
  const medicines = readMedicines();
  
  if (medicines.length > 0) {
    console.log('数据库已有数据，跳过初始化');
    return;
  }

  const mockMedicines = [
    {
      id: 1,
      name: '阿莫西林胶囊',
      specification: '0.25g × 24粒',
      production_date: '2025-10-01',
      validity_months: 24,
      quantity: 24,
      location: '客厅药箱第一层',
      notes: '消炎药，饭后服用',
      category: '抗生素',
      dosing_plan: {
        enabled: true,
        times_per_day: 3,
        pills_per_time: 2,
        timing: 'after_meal'
      },
      created_at: new Date().toISOString()
    },
    {
      id: 2,
      name: '布洛芬缓释胶囊',
      specification: '0.3g × 20粒',
      production_date: '2026-03-15',
      validity_months: 36,
      quantity: 20,
      location: '客厅药箱第一层',
      notes: '止痛药，头痛发热时使用',
      category: '退烧药',
      dosing_plan: {
        enabled: true,
        times_per_day: 2,
        pills_per_time: 1,
        timing: 'after_meal'
      },
      created_at: new Date().toISOString()
    },
    {
      id: 3,
      name: '复方感冒灵颗粒',
      specification: '10g × 10袋',
      production_date: '2025-11-20',
      validity_months: 18,
      quantity: 10,
      location: '客厅药箱第二层',
      notes: '感冒初期服用',
      category: '感冒药',
      dosing_plan: {
        enabled: true,
        times_per_day: 3,
        pills_per_time: 1,
        timing: 'after_meal'
      },
      created_at: new Date().toISOString()
    },
    {
      id: 4,
      name: '维生素C片',
      specification: '100mg × 100片',
      production_date: '2024-12-01',
      validity_months: 12,
      quantity: 100,
      location: '卧室床头柜',
      notes: '日常补充，已快过期',
      category: '维生素',
      dosing_plan: {
        enabled: true,
        times_per_day: 1,
        pills_per_time: 2,
        timing: 'after_meal'
      },
      created_at: new Date().toISOString()
    },
    {
      id: 5,
      name: '创可贴',
      specification: '70mm × 18mm × 100片',
      production_date: '2025-08-10',
      validity_months: 36,
      quantity: 100,
      location: '客厅药箱第三层',
      notes: '小伤口止血用',
      category: '外用药',
      dosing_plan: {
        enabled: false,
        times_per_day: 1,
        pills_per_time: 1,
        timing: 'anytime'
      },
      created_at: new Date().toISOString()
    },
    {
      id: 6,
      name: '藿香正气水',
      specification: '10ml × 10支',
      production_date: '2024-05-01',
      validity_months: 24,
      quantity: 10,
      location: '客厅药箱第二层',
      notes: '中暑时使用，已过期',
      category: '其他',
      dosing_plan: {
        enabled: false,
        times_per_day: 2,
        pills_per_time: 1,
        timing: 'before_meal'
      },
      created_at: new Date().toISOString()
    }
  ];

  const medicinesWithExpiry = mockMedicines.map(med => ({
    ...med,
    expiry_date: calculateExpiryDate(med.production_date, med.validity_months)
  }));

  writeMedicines(medicinesWithExpiry);
  console.log(`已初始化 ${medicinesWithExpiry.length} 条 mock 数据`);
}

initMockData();

module.exports = { initMockData };
