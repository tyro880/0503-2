const { 
  calculateExpiryDate, 
  readMedicines, 
  writeMedicines,
  readUsers,
  writeUsers,
  readFamilyMembers,
  writeFamilyMembers,
  getNextUserId,
  getNextFamilyMemberId
} = require('./database');

function initMockData() {
  initUsersAndMembers();
  initMedicines();
}

function initUsersAndMembers() {
  const users = readUsers();
  const members = readFamilyMembers();
  
  if (users.length > 0 && members.length > 0) {
    console.log('用户和家庭成员数据已存在，跳过初始化');
    return;
  }

  const mockUsers = [
    {
      id: 1,
      username: 'admin',
      password: 'admin123',
      real_name: '我',
      role: 'admin',
      created_at: new Date().toISOString()
    },
    {
      id: 2,
      username: 'father',
      password: 'father123',
      real_name: '爸爸',
      role: 'user',
      created_at: new Date().toISOString()
    },
    {
      id: 3,
      username: 'mother',
      password: 'mother123',
      real_name: '妈妈',
      role: 'user',
      created_at: new Date().toISOString()
    }
  ];

  const mockMembers = [
    {
      id: 1,
      user_id: 1,
      name: '我',
      avatar: '👤',
      created_at: new Date().toISOString()
    },
    {
      id: 2,
      user_id: 2,
      name: '爸爸',
      avatar: '👨',
      created_at: new Date().toISOString()
    },
    {
      id: 3,
      user_id: 3,
      name: '妈妈',
      avatar: '👩',
      created_at: new Date().toISOString()
    },
    {
      id: 4,
      user_id: null,
      name: '孩子',
      avatar: '👶',
      created_at: new Date().toISOString()
    }
  ];

  if (users.length === 0) {
    writeUsers(mockUsers);
    console.log(`已初始化 ${mockUsers.length} 个用户`);
  }

  if (members.length === 0) {
    writeFamilyMembers(mockMembers);
    console.log(`已初始化 ${mockMembers.length} 个家庭成员`);
  }
}

function initMedicines() {
  const medicines = readMedicines();
  
  if (medicines.length > 0) {
    console.log('药品数据已存在，跳过初始化');
    return;
  }

  const mockMedicines = [
    {
      id: 1,
      member_id: 1,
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
      member_id: 2,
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
      member_id: 3,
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
      member_id: 4,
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
      member_id: null,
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
      member_id: null,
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
