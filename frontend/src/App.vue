<template>
  <div class="app-container">
    <div v-if="!isLoggedIn" class="login-wrapper">
      <div class="login-card">
        <div class="login-header">
          <div class="login-icon">💊</div>
          <h1>家庭药品管理系统</h1>
          <p>请登录您的账户</p>
        </div>
        
        <form @submit.prevent="handleLogin" class="login-form">
          <div class="form-group">
            <label>用户名</label>
            <input
              v-model="loginForm.username"
              type="text"
              placeholder="请输入用户名"
              required
            />
          </div>
          
          <div class="form-group">
            <label>密码</label>
            <input
              v-model="loginForm.password"
              type="password"
              placeholder="请输入密码"
              required
            />
          </div>
          
          <button type="submit" class="login-btn" :disabled="loginLoading">
            {{ loginLoading ? '登录中...' : '登录' }}
          </button>
        </form>
        
        <div class="login-hint">
          <p>测试账户：</p>
          <p>管理员：admin / admin123</p>
          <p>爸爸：father / father123</p>
          <p>妈妈：mother / mother123</p>
        </div>
      </div>
    </div>

    <div v-else class="main-container">
      <div class="top-bar">
        <div class="user-info">
          <span class="user-avatar">{{ currentMember?.avatar || '👤' }}</span>
          <span class="user-name">{{ currentUser?.real_name || currentUser?.username }}</span>
          <span v-if="isCurrentUserAdmin" class="admin-badge">管理员</span>
        </div>
        <div class="top-bar-actions">
          <button v-if="currentView === 'home'" class="stats-btn" @click="goToDashboard">
            📊 数据看板
          </button>
          <button v-else class="back-btn" @click="goToHome">
            ← 返回首页
          </button>
          <button class="logout-btn" @click="handleLogout">退出登录</button>
        </div>
      </div>

      <div v-if="currentView === 'home'">
        <div class="header">
          <h1>💊 家庭药品管理系统</h1>
          <p>轻松管理家中药品，远离过期风险</p>
        </div>

        <div v-if="isCurrentUserAdmin" class="summary-panel">
        <div class="summary-header">
          <h3>📋 今日待服用汇总</h3>
          <span 
            v-if="selectedMemberId === null" 
            class="summary-total" 
            :class="{'all-completed': todaySummary?.overall?.is_all_completed}"
          >
            {{ todaySummary?.overall?.is_all_completed ? '✅ 全部完成' : `⏳ 剩余 ${todaySummary?.overall?.total_pending || 0} 项待打卡` }}
          </span>
          <span 
            v-else 
            class="summary-total" 
            :class="{'all-completed': currentMemberSummary?.is_all_completed}"
          >
            {{ currentMemberSummary?.is_all_completed ? '✅ 全部完成' : `⏳ 剩余 ${currentMemberSummary?.pending_count || 0} 项待打卡` }}
          </span>
        </div>
        
        <div class="member-summary-list" v-if="selectedMemberId === null">
          <div 
            v-for="item in todaySummary?.by_member" 
            :key="item.member_id" 
            class="member-summary-item"
            :class="{ 
              'clickable': isCurrentUserAdmin, 
              'active': selectedMemberId === item.member_id 
            }"
            @click="switchToMember(item.member_id)"
          >
            <span class="member-avatar">{{ item.member_avatar }}</span>
            <span class="member-name">{{ item.member_name }}</span>
            <span class="member-status" :class="{'completed': item.is_all_completed}">
              {{ item.is_all_completed ? '✅ 全部完成' : `${item.pending_count} 项待打卡` }}
            </span>
          </div>
        </div>
        
        <div class="single-member-summary" v-else-if="currentMemberSummary">
          <span class="member-avatar">{{ currentMemberSummary.member_avatar }}</span>
          <span class="member-name">{{ currentMemberSummary.member_name }}</span>
          <div class="summary-detail">
            <span class="detail-item">今日需服用：{{ currentMemberSummary.total_doses_today }} 次</span>
            <span class="detail-item">已完成：{{ currentMemberSummary.completed_doses_today }} 次</span>
            <span class="detail-item" :class="{'warning': !currentMemberSummary.is_all_completed}">
              待打卡：{{ currentMemberSummary.pending_count }} 次
            </span>
          </div>
        </div>
      </div>

      <div class="member-tabs" v-if="isCurrentUserAdmin">
        <button 
          class="tab-btn" 
          :class="{ 'active': selectedMemberId === null }"
          @click="selectedMemberId = null; fetchMedicines()"
        >
          全部
        </button>
        <button 
          v-for="member in familyMembers" 
          :key="member.id"
          class="tab-btn" 
          :class="{ 'active': selectedMemberId === member.id }"
          @click="switchToMember(member.id)"
        >
          {{ member.avatar }} {{ member.name }}
        </button>
      </div>

      <div class="stats-bar" v-if="medicines.length > 0">
        <div class="stat-item">
          <div class="stat-value">{{ medicines.length }}</div>
          <div class="stat-label">药品总数</div>
        </div>
        <div class="stat-item">
          <div class="stat-value">{{ expiringSoonCount }}</div>
          <div class="stat-label" style="color: #ffeb3b;">即将过期</div>
        </div>
        <div class="stat-item">
          <div class="stat-value">{{ expiredCount }}</div>
          <div class="stat-label" style="color: #ff8a80;">已过期</div>
        </div>
        <div class="stat-item">
          <div class="stat-value">{{ lowStockCount }}</div>
          <div class="stat-label" style="color: #ff8a80;">余量不足</div>
        </div>
      </div>

      <button class="add-button" @click="showAddModal = true">
        ➕ 新增药品
      </button>

      <div class="medicine-grid" v-if="medicines.length > 0">
        <div
          class="medicine-card"
          :class="{
            'expiring-soon': isExpiringSoon(medicine),
            'expired': isExpired(medicine),
            'low-stock': medicine.is_low_stock,
            'today-completed': medicine.is_today_completed
          }"
          v-for="medicine in medicines"
          :key="medicine.id"
        >
          <div class="member-tag" v-if="medicine.member_id && getMemberById(medicine.member_id)">
            {{ getMemberById(medicine.member_id)?.avatar }} {{ getMemberById(medicine.member_id)?.name }}
          </div>

          <div class="card-header" v-if="medicine.dosing_plan?.enabled">
            <button
              class="dosing-button"
              :class="{
                'available': !medicine.is_today_completed && medicine.quantity >= medicine.dosing_plan.pills_per_time && isMedicineOwner(medicine),
                'taken': medicine.is_today_completed,
                'empty': medicine.quantity < medicine.dosing_plan.pills_per_time,
                'disabled': !isMedicineOwner(medicine)
              }"
              :disabled="medicine.is_today_completed || medicine.quantity < medicine.dosing_plan.pills_per_time || !isMedicineOwner(medicine)"
              @click="handleTakeMedicine(medicine)"
            >
              <span v-if="!isMedicineOwner(medicine)">
                🔒 仅本人可操作
              </span>
              <span v-else-if="medicine.is_today_completed">
                ✅ 今日已完成
              </span>
              <span v-else-if="medicine.quantity < medicine.dosing_plan.pills_per_time">
                ⚠️ 余量不足
              </span>
              <span v-else>
                今日待服用 {{ medicine.dosing_plan.times_per_day - (medicine.today_taken || 0) }} 次
              </span>
            </button>
          </div>

          <div class="medicine-header">
            <div class="title-row">
              <h3 class="medicine-name">{{ medicine.name }}</h3>
              <span class="category-badge" :class="medicine.category">{{ medicine.category || '其他' }}</span>
            </div>
            <div class="badges">
              <span class="expiry-badge" :class="getExpiryClass(medicine)">
                {{ getExpiryStatus(medicine) }}
              </span>
            </div>
          </div>

          <div class="medicine-info">
            <div class="info-item" v-if="medicine.specification">
              <span class="label">规格</span>
              <span class="value">{{ medicine.specification }}</span>
            </div>
            <div class="info-item" v-if="medicine.expiry_date">
              <span class="label">有效期</span>
              <span class="value">{{ formatDate(medicine.expiry_date) }}</span>
            </div>
            <div class="info-item">
              <span class="label">余量</span>
              <span class="value">
                {{ medicine.quantity }} 粒
                <span v-if="medicine.remaining_days !== null" class="days-text">
                  (约{{ medicine.remaining_days }}天)
                </span>
              </span>
            </div>
            <div class="info-item" v-if="medicine.dosing_plan?.enabled">
              <span class="label">服用计划</span>
              <span class="value">
                每日{{ medicine.dosing_plan.times_per_day }}次，每次{{ medicine.dosing_plan.pills_per_time }}粒
                ({{ getTimingText(medicine.dosing_plan.timing) }})
              </span>
            </div>
            <div class="info-item" v-if="medicine.location">
              <span class="label">位置</span>
              <span class="value">{{ medicine.location }}</span>
            </div>
            <div class="info-item" v-if="medicine.notes">
              <span class="label">备注</span>
              <span class="value">{{ medicine.notes }}</span>
            </div>
          </div>

          <div class="low-stock-warning" v-if="medicine.is_low_stock">
            ⚠️ 余量不足，请及时补货
          </div>

          <div class="card-actions">
            <button class="edit-btn" @click="editMedicine(medicine)">
              ✏️ 编辑
            </button>
          </div>
        </div>
      </div>

      <div class="empty-state" v-else>
        <h3>暂无药品</h3>
        <p>点击"新增药品"按钮添加您的第一个药品</p>
      </div>
      </div>

      <div v-else-if="currentView === 'dashboard'" class="dashboard-container">
        <div class="dashboard-header">
          <h2>📊 数据看板</h2>
          <p>查看服药规律和补货预测</p>
        </div>

        <div class="dashboard-filter-tabs" v-if="isCurrentUserAdmin">
          <button 
            class="filter-tab-btn" 
            :class="{ 'active': selectedDashboardMemberId === null }"
            @click="selectedDashboardMemberId = null; fetchDashboardData()"
          >
            全部成员
          </button>
          <button 
            v-for="member in familyMembers" 
            :key="member.id"
            class="filter-tab-btn" 
            :class="{ 'active': selectedDashboardMemberId === member.id }"
            @click="selectedDashboardMemberId = member.id; fetchDashboardData()"
          >
            {{ member.avatar }} {{ member.name }}
          </button>
        </div>

        <div class="dashboard-section">
          <div class="section-header">
            <h3>📈 过去30天服用完成率</h3>
            <span class="section-desc">虚线=应服次数，实线=实际完成</span>
          </div>
          <div class="chart-container">
            <canvas ref="lineChartCanvas" class="chart-canvas"></canvas>
          </div>
          <div v-if="dailyDosingStats.length === 0" class="chart-empty">
            <p>暂无服药记录数据</p>
          </div>
        </div>

        <div class="dashboard-section" v-if="isCurrentUserAdmin || weeklyAdherence.length > 0">
          <div class="section-header">
            <h3>👥 家庭成员服药依从性对比（本周）</h3>
            <span class="section-desc">低于80%标红显示</span>
          </div>
          <div class="chart-container">
            <canvas ref="barChartCanvas" class="chart-canvas"></canvas>
          </div>
          <div v-if="weeklyAdherence.length === 0" class="chart-empty">
            <p>暂无成员服药数据</p>
          </div>
        </div>

        <div class="dashboard-section">
          <div class="section-header">
            <h3>💊 智能补货预测</h3>
            <span class="section-desc">基于实际打卡记录计算</span>
          </div>
          <div class="replenishment-list">
            <div 
              v-for="item in replenishmentData" 
              :key="item.medicine_id" 
              class="replenishment-item"
              :class="{ 'urgent': item.needs_replenish_soon }"
            >
              <div class="item-header">
                <span class="item-name">{{ item.name }}</span>
                <span v-if="item.needs_replenish_soon" class="urgent-badge">
                  🚨 建议{{ formatReplenishDate(item.replenish_date) }}补货
                </span>
              </div>
              <div class="item-details">
                <span class="detail-pill">当前余量：{{ item.current_quantity }} 粒</span>
                <span class="detail-pill">日均消耗：{{ item.daily_consumption.toFixed(1) }} 粒</span>
                <span class="detail-pill" :class="{'warning': item.remaining_days <= 7}">
                  还可用：{{ item.remaining_days !== null ? item.remaining_days + ' 天' : '未知' }}
                </span>
              </div>
            </div>
            <div v-if="replenishmentData.length === 0" class="chart-empty">
              <p>暂无需要补货的药品</p>
            </div>
          </div>
        </div>
      </div>

      <div class="modal-overlay" v-if="showAddModal" @click.self="closeModal">
        <div class="modal-content large-modal">
          <div class="modal-header">
            <h2>{{ editingMedicine ? '编辑药品' : '新增药品' }}</h2>
            <button class="close-button" @click="closeModal">&times;</button>
          </div>

          <form @submit.prevent="saveMedicine">
            <div class="form-section">
              <h3 class="section-subtitle">基本信息</h3>
              
              <div class="form-group" v-if="isCurrentUserAdmin">
                <label>所属成员 <span class="required">*</span></label>
                <select v-model="form.member_id">
                  <option :value="null">未分配</option>
                  <option v-for="member in familyMembers" :key="member.id" :value="member.id">
                    {{ member.avatar }} {{ member.name }}
                  </option>
                </select>
              </div>

              <div class="form-group">
                <label>药品名称 <span class="required">*</span></label>
                <input
                  v-model="form.name"
                  type="text"
                  placeholder="请输入药品名称"
                  required
                />
              </div>

              <div class="form-group">
                <label>药品类别</label>
                <select v-model="form.category">
                  <option v-for="cat in categories" :key="cat" :value="cat">{{ cat }}</option>
                </select>
              </div>

              <div class="form-group">
                <label>规格</label>
                <input
                  v-model="form.specification"
                  type="text"
                  placeholder="例如：0.25g × 24粒"
                />
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label>生产日期 <span class="required">*</span></label>
                  <input
                    v-model="form.production_date"
                    type="date"
                    required
                  />
                </div>

                <div class="form-group">
                  <label>有效期月数 <span class="required">*</span></label>
                  <input
                    v-model.number="form.validity_months"
                    type="number"
                    min="1"
                    placeholder="例如：24"
                    required
                  />
                </div>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label>余量（粒）</label>
                  <input
                    v-model.number="form.quantity"
                    type="number"
                    min="0"
                    placeholder="例如：24"
                  />
                </div>

                <div class="form-group">
                  <label>存放位置</label>
                  <input
                    v-model="form.location"
                    type="text"
                    placeholder="例如：客厅药箱第一层"
                  />
                </div>
              </div>

              <div class="form-group">
                <label>备注</label>
                <textarea
                  v-model="form.notes"
                  placeholder="其他说明信息..."
                ></textarea>
              </div>
            </div>

            <div class="form-section">
              <h3 class="section-subtitle">服用计划</h3>
              
              <div class="form-group">
                <label class="checkbox-label">
                  <input 
                    type="checkbox" 
                    v-model="form.dosing_plan.enabled"
                  />
                  启用服用计划
                </label>
              </div>

              <div v-if="form.dosing_plan.enabled" class="dosing-plan-form">
                <div class="form-row">
                  <div class="form-group">
                    <label>每日服用次数</label>
                    <input
                      v-model.number="form.dosing_plan.times_per_day"
                      type="number"
                      min="1"
                      max="10"
                      placeholder="例如：3"
                    />
                  </div>

                  <div class="form-group">
                    <label>每次服用粒数</label>
                    <input
                      v-model.number="form.dosing_plan.pills_per_time"
                      type="number"
                      min="1"
                      max="20"
                      placeholder="例如：2"
                    />
                  </div>
                </div>

                <div class="form-group">
                  <label>服用时间</label>
                  <select v-model="form.dosing_plan.timing">
                    <option value="before_meal">饭前</option>
                    <option value="after_meal">饭后</option>
                    <option value="with_meal">随餐</option>
                  </select>
                </div>
              </div>
            </div>

            <div class="form-actions">
              <button type="button" class="btn btn-secondary" @click="closeModal">
                取消
              </button>
              <button type="submit" class="btn btn-primary" :disabled="loading">
                {{ loading ? '保存中...' : (editingMedicine ? '保存修改' : '确认添加') }}
              </button>
            </div>
          </form>
        </div>
      </div>

      <div class="modal-overlay conflict-modal" v-if="showConflictModal">
        <div class="modal-content conflict-content">
          <div class="conflict-header">
            <div class="conflict-icon">⚠️</div>
            <h2 class="conflict-title">服用冲突提醒</h2>
          </div>
          
          <div class="conflict-body" v-if="currentConflict">
            <p class="conflict-message">{{ currentConflict.rule.message }}</p>
            
            <div class="conflict-details">
              <div class="detail-item">
                <span class="detail-label">当前药品：</span>
                <span class="detail-value">{{ currentMedicine?.name }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">已服药品：</span>
                <span class="detail-value">{{ currentConflict.existingMedicine?.name }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">建议间隔：</span>
                <span class="detail-value">{{ currentConflict.rule.intervalHours }} 小时</span>
              </div>
              <div class="detail-item highlight">
                <span class="detail-label">还需等待：</span>
                <span class="detail-value warning-text">{{ currentConflict.remainingHours }} 小时</span>
              </div>
            </div>
            
            <p class="conflict-note">是否确认服用？</p>
          </div>
          
          <div class="conflict-actions">
            <button class="btn btn-secondary" @click="cancelConflict">
              取消
            </button>
            <button class="btn btn-danger" @click="forceTakeMedicine">
              确认服用
            </button>
          </div>
        </div>
      </div>

      <div class="toast" :class="{ 'show': showToast }">
        {{ toastMessage }}
      </div>
    </div>
  </div>
</template>

<script>
import axios from 'axios'

const API_BASE = ''

axios.interceptors.request.use(config => {
  const userId = localStorage.getItem('userId')
  if (userId) {
    config.headers['X-User-Id'] = userId
  }
  return config
})

export default {
  name: 'App',
  data() {
    return {
      currentView: 'home',
      
      isLoggedIn: false,
      currentUser: null,
      currentMember: null,
      familyMembers: [],
      selectedMemberId: null,
      todaySummary: null,
      
      loginForm: {
        username: '',
        password: ''
      },
      loginLoading: false,

      medicines: [],
      categories: ['感冒药', '退烧药', '抗生素', '益生菌', '维生素', '外用药', '其他'],
      showAddModal: false,
      showConflictModal: false,
      loading: false,
      editingMedicine: null,
      currentMedicine: null,
      currentConflict: null,
      showToast: false,
      toastMessage: '',
      form: {
        member_id: null,
        name: '',
        category: '其他',
        specification: '',
        production_date: '',
        validity_months: '',
        quantity: '',
        location: '',
        notes: '',
        dosing_plan: {
          enabled: false,
          times_per_day: 1,
          pills_per_time: 1,
          timing: 'after_meal'
        }
      },

      selectedDashboardMemberId: null,
      dailyDosingStats: [],
      weeklyAdherence: [],
      replenishmentData: []
    }
  },
  computed: {
    isCurrentUserAdmin() {
      return this.currentUser?.role === 'admin'
    },
    currentMemberSummary() {
      if (!this.todaySummary || !this.todaySummary.by_member || this.selectedMemberId === null) {
        return null
      }
      return this.todaySummary.by_member.find(item => item.member_id === this.selectedMemberId)
    },
    expiringSoonCount() {
      return this.medicines.filter(m => this.isExpiringSoon(m)).length
    },
    expiredCount() {
      return this.medicines.filter(m => this.isExpired(m)).length
    },
    lowStockCount() {
      return this.medicines.filter(m => m.is_low_stock).length
    }
  },
  mounted() {
    this.checkAuth()
  },
  methods: {
    async checkAuth() {
      const userId = localStorage.getItem('userId')
      if (userId) {
        try {
          const response = await axios.get(`${API_BASE}/api/auth/me`)
          this.currentUser = response.data.user
          this.currentMember = response.data.family_member
          this.isLoggedIn = true
          this.afterLogin()
        } catch (error) {
          localStorage.removeItem('userId')
          this.isLoggedIn = false
        }
      }
    },

    async handleLogin() {
      this.loginLoading = true
      try {
        const response = await axios.post(`${API_BASE}/api/auth/login`, this.loginForm)
        this.currentUser = response.data.user
        this.currentMember = response.data.family_member
        localStorage.setItem('userId', response.data.user.id)
        this.isLoggedIn = true
        this.showToastMessage(`欢迎回来，${response.data.user.real_name || response.data.user.username}！`)
        this.afterLogin()
      } catch (error) {
        this.showToastMessage(error.response?.data?.error || '登录失败，请检查用户名和密码')
      } finally {
        this.loginLoading = false
      }
    },

    handleLogout() {
      localStorage.removeItem('userId')
      this.isLoggedIn = false
      this.currentUser = null
      this.currentMember = null
      this.medicines = []
      this.familyMembers = []
      this.todaySummary = null
      this.loginForm = { username: '', password: '' }
      this.showToastMessage('已退出登录')
    },

    async afterLogin() {
      await Promise.all([
        this.fetchFamilyMembers(),
        this.fetchMedicines()
      ])
      
      if (this.isCurrentUserAdmin) {
        this.fetchTodaySummary()
      }
    },

    async fetchFamilyMembers() {
      try {
        const response = await axios.get(`${API_BASE}/api/auth/family-members`)
        this.familyMembers = response.data
      } catch (error) {
        console.error('获取家庭成员失败:', error)
      }
    },

    async fetchTodaySummary() {
      try {
        const response = await axios.get(`${API_BASE}/api/admin/today-summary`)
        this.todaySummary = response.data
      } catch (error) {
        console.error('获取今日汇总失败:', error)
      }
    },

    async fetchMedicines() {
      try {
        const params = {}
        if (this.isCurrentUserAdmin && this.selectedMemberId !== null) {
          params.member_id = this.selectedMemberId
        }
        
        const response = await axios.get(`${API_BASE}/api/medicines`, { params })
        this.medicines = response.data
      } catch (error) {
        console.error('获取药品列表失败:', error)
        if (error.response?.status === 401) {
          this.handleLogout()
        } else {
          this.showToastMessage('获取药品列表失败，请检查后端服务是否启动')
        }
      }
    },

    switchToMember(memberId) {
      this.selectedMemberId = memberId
      this.fetchMedicines()
    },

    getMemberById(memberId) {
      return this.familyMembers.find(m => m.id === memberId)
    },

    isMedicineOwner(medicine) {
      if (!this.currentMember) return false
      return medicine.member_id === this.currentMember.id
    },

    getTimingText(timing) {
      const timingMap = {
        'before_meal': '饭前',
        'after_meal': '饭后',
        'with_meal': '随餐'
      }
      return timingMap[timing] || timing
    },

    showToastMessage(message) {
      this.toastMessage = message
      this.showToast = true
      setTimeout(() => {
        this.showToast = false
      }, 3000)
    },

    async handleTakeMedicine(medicine) {
      try {
        const response = await axios.post(`${API_BASE}/api/dosing/check-conflict`, {
          medicine_id: medicine.id
        })
        
        if (response.data.has_conflict) {
          this.currentMedicine = medicine
          this.currentConflict = response.data.conflict_info
          this.showConflictModal = true
        } else {
          await this.executeTakeMedicine(medicine.id, false)
        }
      } catch (error) {
        console.error('检查冲突失败:', error)
        this.showToastMessage('操作失败: ' + (error.response?.data?.error || error.message))
      }
    },

    async executeTakeMedicine(medicineId, skipConflict) {
      try {
        const response = await axios.post(`${API_BASE}/api/dosing/take`, {
          medicine_id: medicineId,
          skip_conflict: skipConflict
        })
        
        if (response.data.success) {
          this.showToastMessage(`✅ 服用打卡成功！剩余 ${response.data.medicine.quantity} 粒`)
          
          const index = this.medicines.findIndex(m => m.id === medicineId)
          if (index !== -1) {
            this.medicines[index] = {
              ...this.medicines[index],
              ...response.data.medicine
            }
          }
          
          if (this.isCurrentUserAdmin) {
            this.fetchTodaySummary()
          }
        }
      } catch (error) {
        console.error('打卡失败:', error)
        this.showToastMessage('打卡失败: ' + (error.response?.data?.error || error.message))
      }
    },

    async forceTakeMedicine() {
      if (this.currentMedicine) {
        await this.executeTakeMedicine(this.currentMedicine.id, true)
      }
      this.cancelConflict()
    },

    cancelConflict() {
      this.showConflictModal = false
      this.currentMedicine = null
      this.currentConflict = null
    },

    editMedicine(medicine) {
      this.editingMedicine = medicine
      this.form = {
        member_id: medicine.member_id !== undefined ? medicine.member_id : null,
        name: medicine.name,
        category: medicine.category || '其他',
        specification: medicine.specification || '',
        production_date: medicine.production_date || '',
        validity_months: medicine.validity_months || '',
        quantity: medicine.quantity || 0,
        location: medicine.location || '',
        notes: medicine.notes || '',
        dosing_plan: medicine.dosing_plan ? { ...medicine.dosing_plan } : {
          enabled: false,
          times_per_day: 1,
          pills_per_time: 1,
          timing: 'after_meal'
        }
      }
      this.showAddModal = true
    },

    async saveMedicine() {
      const name = this.form.name?.trim() || ''
      if (!name) {
        this.showToastMessage('药品名称不能为空')
        return
      }
      if (/^\d+$/.test(name)) {
        this.showToastMessage('药品名称不能为纯数字')
        return
      }

      this.loading = true
      try {
        const data = {
          name: this.form.name,
          category: this.form.category,
          specification: this.form.specification,
          production_date: this.form.production_date,
          validity_months: this.form.validity_months,
          quantity: this.form.quantity || 0,
          location: this.form.location,
          notes: this.form.notes,
          dosing_plan: this.form.dosing_plan
        }
        
        if (this.isCurrentUserAdmin) {
          data.member_id = this.form.member_id
        }
        
        if (this.editingMedicine) {
          await axios.put(`${API_BASE}/api/medicines/${this.editingMedicine.id}`, data)
          this.showToastMessage('药品更新成功！')
        } else {
          await axios.post(`${API_BASE}/api/medicines`, data)
          this.showToastMessage('药品添加成功！')
        }
        
        await this.fetchMedicines()
        if (this.isCurrentUserAdmin) {
          this.fetchTodaySummary()
        }
        this.closeModal()
      } catch (error) {
        console.error('保存失败:', error)
        this.showToastMessage('保存失败: ' + (error.response?.data?.error || error.message))
      } finally {
        this.loading = false
      }
    },

    closeModal() {
      this.showAddModal = false
      this.editingMedicine = null
      this.resetForm()
    },

    resetForm() {
      this.form = {
        member_id: this.isCurrentUserAdmin ? null : (this.currentMember?.id || null),
        name: '',
        category: '其他',
        specification: '',
        production_date: '',
        validity_months: '',
        quantity: '',
        location: '',
        notes: '',
        dosing_plan: {
          enabled: false,
          times_per_day: 1,
          pills_per_time: 1,
          timing: 'after_meal'
        }
      }
    },

    isExpired(medicine) {
      if (!medicine.expiry_date) return false
      const expiryDate = new Date(medicine.expiry_date)
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      return expiryDate < today
    },

    isExpiringSoon(medicine) {
      if (!medicine.expiry_date || this.isExpired(medicine)) return false
      const expiryDate = new Date(medicine.expiry_date)
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const thirtyDaysLater = new Date(today)
      thirtyDaysLater.setDate(thirtyDaysLater.getDate() + 30)
      return expiryDate <= thirtyDaysLater
    },

    getExpiryClass(medicine) {
      if (this.isExpired(medicine)) return 'expired'
      if (this.isExpiringSoon(medicine)) return 'expiring-soon'
      return 'normal'
    },

    getExpiryStatus(medicine) {
      if (this.isExpired(medicine)) return '已过期'
      if (this.isExpiringSoon(medicine)) return '即将过期'
      return '正常'
    },

    formatDate(dateStr) {
      if (!dateStr) return ''
      const date = new Date(dateStr)
      return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`
    },

    goToDashboard() {
      this.currentView = 'dashboard'
      this.selectedDashboardMemberId = this.isCurrentUserAdmin ? null : (this.currentMember?.id || null)
      this.$nextTick(() => {
        this.fetchDashboardData()
      })
    },

    goToHome() {
      this.currentView = 'home'
      this.fetchMedicines()
    },

    async fetchDashboardData() {
      await Promise.all([
        this.fetchDailyDosingStats(),
        this.fetchWeeklyAdherence(),
        this.fetchReplenishmentData()
      ])
      this.$nextTick(() => {
        this.drawLineChart()
        this.drawBarChart()
      })
    },

    async fetchDailyDosingStats() {
      try {
        const params = {}
        if (this.selectedDashboardMemberId !== null) {
          params.member_id = this.selectedDashboardMemberId
        }
        const response = await axios.get(`${API_BASE}/api/stats/daily-dosing`, { params })
        this.dailyDosingStats = response.data
      } catch (error) {
        console.error('获取30天服药统计失败:', error)
      }
    },

    async fetchWeeklyAdherence() {
      try {
        const response = await axios.get(`${API_BASE}/api/stats/weekly-adherence`)
        this.weeklyAdherence = response.data
      } catch (error) {
        console.error('获取成员依从性失败:', error)
      }
    },

    async fetchReplenishmentData() {
      try {
        const params = {}
        if (this.selectedDashboardMemberId !== null) {
          params.member_id = this.selectedDashboardMemberId
        }
        const response = await axios.get(`${API_BASE}/api/stats/replenishment`, { params })
        this.replenishmentData = response.data
      } catch (error) {
        console.error('获取补货预测失败:', error)
      }
    },

    formatReplenishDate(dateStr) {
      if (!dateStr) return ''
      const date = new Date(dateStr)
      return `${date.getMonth() + 1}月${date.getDate()}日`
    },

    drawLineChart() {
      const canvas = this.$refs.lineChartCanvas
      if (!canvas || this.dailyDosingStats.length === 0) return

      const ctx = canvas.getContext('2d')
      const data = this.dailyDosingStats

      const dpr = window.devicePixelRatio || 1
      const rect = canvas.getBoundingClientRect()
      canvas.width = rect.width * dpr
      canvas.height = 300 * dpr
      ctx.scale(dpr, dpr)

      const width = rect.width
      const height = 300
      const padding = { top: 40, right: 30, bottom: 60, left: 50 }
      const chartWidth = width - padding.left - padding.right
      const chartHeight = height - padding.top - padding.bottom

      ctx.clearRect(0, 0, width, height)

      const maxExpected = Math.max(...data.map(d => d.expected))
      const maxActual = Math.max(...data.map(d => d.actual))
      const maxValue = Math.max(maxExpected, maxActual, 1)
      const yStep = Math.ceil(maxValue / 5)
      const yTicks = []
      for (let i = 0; i <= Math.ceil(maxValue / yStep); i++) {
        yTicks.push(i * yStep)
      }

      ctx.strokeStyle = '#e0e0e0'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(padding.left, padding.top)
      ctx.lineTo(padding.left, height - padding.bottom)
      ctx.lineTo(width - padding.right, height - padding.bottom)
      ctx.stroke()

      ctx.fillStyle = '#666'
      ctx.font = '12px sans-serif'
      ctx.textAlign = 'right'
      ctx.textBaseline = 'middle'
      yTicks.forEach((tick, i) => {
        const y = height - padding.bottom - (tick / yTicks[yTicks.length - 1]) * chartHeight
        ctx.fillText(tick, padding.left - 10, y)

        ctx.strokeStyle = '#f0f0f0'
        ctx.beginPath()
        ctx.moveTo(padding.left, y)
        ctx.lineTo(width - padding.right, y)
        ctx.stroke()
      })

      const pointsToShow = data.length > 15 ? 
        data.filter((_, i) => i % Math.ceil(data.length / 10) === 0) : 
        data

      ctx.fillStyle = '#666'
      ctx.font = '11px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'top'
      pointsToShow.forEach((d, i) => {
        const x = padding.left + (data.indexOf(d) / (data.length - 1)) * chartWidth
        const date = new Date(d.date)
        const label = `${date.getMonth() + 1}/${date.getDate()}`
        ctx.fillText(label, x, height - padding.bottom + 10)
      })

      ctx.setLineDash([5, 5])
      ctx.strokeStyle = '#9e9e9e'
      ctx.lineWidth = 2
      ctx.beginPath()
      data.forEach((d, i) => {
        const x = padding.left + (i / (data.length - 1)) * chartWidth
        const y = height - padding.bottom - (d.expected / yTicks[yTicks.length - 1]) * chartHeight
        if (i === 0) {
          ctx.moveTo(x, y)
        } else {
          ctx.lineTo(x, y)
        }
      })
      ctx.stroke()
      ctx.setLineDash([])

      ctx.strokeStyle = '#4CAF50'
      ctx.lineWidth = 2
      ctx.beginPath()
      data.forEach((d, i) => {
        const x = padding.left + (i / (data.length - 1)) * chartWidth
        const y = height - padding.bottom - (d.actual / yTicks[yTicks.length - 1]) * chartHeight
        if (i === 0) {
          ctx.moveTo(x, y)
        } else {
          ctx.lineTo(x, y)
        }
      })
      ctx.stroke()

      ctx.fillStyle = '#4CAF50'
      data.forEach((d, i) => {
        const x = padding.left + (i / (data.length - 1)) * chartWidth
        const y = height - padding.bottom - (d.actual / yTicks[yTicks.length - 1]) * chartHeight
        ctx.beginPath()
        ctx.arc(x, y, 3, 0, Math.PI * 2)
        ctx.fill()
      })

      ctx.font = '12px sans-serif'
      ctx.textAlign = 'left'
      ctx.setLineDash([5, 5])
      ctx.strokeStyle = '#9e9e9e'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(padding.left, 15)
      ctx.lineTo(padding.left + 30, 15)
      ctx.stroke()
      ctx.setLineDash([])
      ctx.fillStyle = '#666'
      ctx.fillText('应服次数', padding.left + 35, 19)

      ctx.strokeStyle = '#4CAF50'
      ctx.beginPath()
      ctx.moveTo(padding.left + 120, 15)
      ctx.lineTo(padding.left + 150, 15)
      ctx.stroke()
      ctx.fillStyle = '#4CAF50'
      ctx.fillText('实际完成', padding.left + 155, 19)
    },

    drawBarChart() {
      const canvas = this.$refs.barChartCanvas
      if (!canvas || this.weeklyAdherence.length === 0) return

      const ctx = canvas.getContext('2d')
      const data = this.weeklyAdherence

      const dpr = window.devicePixelRatio || 1
      const rect = canvas.getBoundingClientRect()
      canvas.width = rect.width * dpr
      canvas.height = 250 * dpr
      ctx.scale(dpr, dpr)

      const width = rect.width
      const height = 250
      const padding = { top: 40, right: 30, bottom: 80, left: 50 }
      const chartWidth = width - padding.left - padding.right
      const chartHeight = height - padding.top - padding.bottom

      ctx.clearRect(0, 0, width, height)

      const barWidth = Math.min(60, chartWidth / data.length - 20)
      const gap = (chartWidth - barWidth * data.length) / (data.length + 1)

      ctx.strokeStyle = '#e0e0e0'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(padding.left, padding.top)
      ctx.lineTo(padding.left, height - padding.bottom)
      ctx.lineTo(width - padding.right, height - padding.bottom)
      ctx.stroke()

      const yTicks = [0, 20, 40, 60, 80, 100]
      ctx.fillStyle = '#666'
      ctx.font = '12px sans-serif'
      ctx.textAlign = 'right'
      ctx.textBaseline = 'middle'
      yTicks.forEach((tick, i) => {
        const y = height - padding.bottom - (tick / 100) * chartHeight
        ctx.fillText(tick + '%', padding.left - 10, y)

        ctx.strokeStyle = '#f0f0f0'
        ctx.beginPath()
        ctx.moveTo(padding.left, y)
        ctx.lineTo(width - padding.right, y)
        ctx.stroke()
      })

      ctx.strokeStyle = '#ff5252'
      ctx.setLineDash([3, 3])
      ctx.beginPath()
      const eightyY = height - padding.bottom - (80 / 100) * chartHeight
      ctx.moveTo(padding.left, eightyY)
      ctx.lineTo(width - padding.right, eightyY)
      ctx.stroke()
      ctx.setLineDash([])

      data.forEach((d, i) => {
        const x = padding.left + gap + i * (barWidth + gap)
        const barHeight = (d.adherence_rate / 100) * chartHeight
        const y = height - padding.bottom - barHeight

        ctx.fillStyle = d.is_low ? '#f44336' : '#4CAF50'
        ctx.fillRect(x, y, barWidth, barHeight)

        ctx.fillStyle = d.is_low ? '#f44336' : '#333'
        ctx.font = 'bold 14px sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText(d.adherence_rate + '%', x + barWidth / 2, y - 8)

        ctx.fillStyle = '#333'
        ctx.font = '12px sans-serif'
        const name = d.member_avatar + ' ' + d.member_name
        ctx.fillText(name, x + barWidth / 2, height - padding.bottom + 20)
      })

      ctx.font = '12px sans-serif'
      ctx.textAlign = 'left'
      ctx.fillStyle = '#666'
      ctx.fillText('虚线：80%阈值', padding.left, 19)
    }
  }
}
</script>
