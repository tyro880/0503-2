<template>
  <div class="container">
    <div class="header">
      <h1>💊 家庭药品管理系统</h1>
      <p>轻松管理家中药品，远离过期风险</p>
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
    </div>

    <button class="add-button" @click="showAddModal = true">
      ➕ 新增药品
    </button>

    <div class="medicine-grid" v-if="medicines.length > 0">
      <div
        class="medicine-card"
        :class="{
          'expiring-soon': isExpiringSoon(medicine),
          'expired': isExpired(medicine)
        }"
        v-for="medicine in medicines"
        :key="medicine.id"
      >
        <div class="medicine-header">
          <h3 class="medicine-name">{{ medicine.name }}</h3>
          <span class="expiry-badge" :class="getExpiryClass(medicine)">
            {{ getExpiryStatus(medicine) }}
          </span>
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
          <div class="info-item" v-if="medicine.quantity !== null">
            <span class="label">余量</span>
            <span class="value">{{ medicine.quantity }} 盒</span>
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
      </div>
    </div>

    <div class="empty-state" v-else>
      <h3>暂无药品</h3>
      <p>点击"新增药品"按钮添加您的第一个药品</p>
    </div>

    <div class="modal-overlay" v-if="showAddModal" @click.self="closeModal">
      <div class="modal-content">
        <div class="modal-header">
          <h2>新增药品</h2>
          <button class="close-button" @click="closeModal">&times;</button>
        </div>

        <form @submit.prevent="addMedicine">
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
              <label>余量（盒）</label>
              <input
                v-model.number="form.quantity"
                type="number"
                min="0"
                placeholder="例如：2"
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

          <div class="form-actions">
            <button type="button" class="btn btn-secondary" @click="closeModal">
              取消
            </button>
            <button type="submit" class="btn btn-primary" :disabled="loading">
              {{ loading ? '添加中...' : '确认添加' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script>
import axios from 'axios'

export default {
  name: 'App',
  data() {
    return {
      medicines: [],
      showAddModal: false,
      loading: false,
      form: {
        name: '',
        specification: '',
        production_date: '',
        validity_months: '',
        quantity: '',
        location: '',
        notes: ''
      }
    }
  },
  computed: {
    expiringSoonCount() {
      return this.medicines.filter(m => this.isExpiringSoon(m)).length
    },
    expiredCount() {
      return this.medicines.filter(m => this.isExpired(m)).length
    }
  },
  mounted() {
    this.fetchMedicines()
  },
  methods: {
    async fetchMedicines() {
      try {
        const response = await axios.get('/api/medicines')
        this.medicines = response.data
      } catch (error) {
        console.error('获取药品列表失败:', error)
        alert('获取药品列表失败，请检查后端服务是否启动')
      }
    },

    async addMedicine() {
      this.loading = true
      try {
        const data = {
          ...this.form,
          quantity: this.form.quantity || 0
        }
        await axios.post('/api/medicines', data)
        await this.fetchMedicines()
        this.closeModal()
      } catch (error) {
        console.error('添加药品失败:', error)
        alert('添加药品失败: ' + (error.response?.data?.error || error.message))
      } finally {
        this.loading = false
      }
    },

    closeModal() {
      this.showAddModal = false
      this.resetForm()
    },

    resetForm() {
      this.form = {
        name: '',
        specification: '',
        production_date: '',
        validity_months: '',
        quantity: '',
        location: '',
        notes: ''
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
    }
  }
}
</script>
