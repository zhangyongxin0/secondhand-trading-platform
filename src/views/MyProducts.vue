<template>
  <div class="my-products-wrapper">
    <div class="my-products-container">
      <!-- 页面标题 -->
      <div class="page-header">
        <h1>我的商品</h1>
        <p class="page-desc">管理您发布的商品，查看商品状态</p>
        <p class="debug-info">用户: {{ userInfo.name }} (ID: {{ userInfo.student_id }}) | 商品数量: {{ products.length }}</p>
      </div>

      <!-- 操作栏 -->
      <el-card class="action-bar" shadow="hover">
        <div class="action-content">
          <div class="action-main">
            <el-button type="primary" @click="goToPublish" class="main-action-btn">
              <el-icon><Plus /></el-icon>发布新商品
            </el-button>
          </div>
          <div class="action-search">
            <el-input
              v-model="searchKeyword"
              placeholder="搜索我的商品..."
              style="width: 300px"
              clearable
              @keyup.enter="handleSearch"
              @clear="handleSearch"
            >
              <template #append>
                <el-button @click="handleSearch">
                  <el-icon><Search /></el-icon>
                </el-button>
              </template>
            </el-input>
          </div>
        </div>
      </el-card>

      <!-- 商品列表 -->
      <el-card class="products-section" shadow="hover">
        <template #header>
          <div class="card-header">
            <span>我发布的商品</span>
            <div class="header-stats">
              <span class="stat-item">共 {{ totalProducts }} 个商品</span>
              <span class="stat-item">在售: {{ onSaleCount }}</span>
              <span class="stat-item">已下架: {{ offSaleCount }}</span>
            </div>
          </div>
        </template>

        <!-- 加载状态 -->
        <div v-if="loading" class="loading-state">
          <el-skeleton :rows="6" animated />
        </div>

        <!-- 空状态 -->
        <div v-else-if="filteredProducts.length === 0" class="empty-state">
          <el-empty description="您还没有发布过商品">
            <el-button type="primary" @click="goToPublish">发布第一个商品</el-button>
          </el-empty>
        </div>

        <!-- 商品表格 -->
        <div v-else class="products-table">
          <el-table
            :data="displayedProducts"
            style="width: 100%"
            :border="true"
            stripe
            v-loading="loading"
          >
            <el-table-column label="商品信息" min-width="300">
              <template #default="{ row }">
                <div class="product-info-cell">
                  <el-image
                    :src="getProductImage(row)"
                    fit="cover"
                    class="product-image"
                    :preview-src-list="[getProductImage(row)]"
                  >
                    <template #error>
                      <div class="image-error">
                        <el-icon><Picture /></el-icon>
                      </div>
                    </template>
                  </el-image>
                  <div class="product-details">
                    <h4 class="product-title" :title="row.title">{{ row.title }}</h4>
                    <p class="product-desc">{{ getShortDescription(row.description) }}</p>
                    <div class="product-meta">
                      <el-tag :type="getConditionType(row.condition)" size="small">
                        {{ row.condition }}
                      </el-tag>
                      <span class="category">{{ getCategoryName(row.category_id) }}</span>
                    </div>
                    <div class="seller-info">
                      <small>卖家ID: {{ row.seller_info.id }} | 卖家: {{ row.seller_info.username }}</small>
                    </div>
                  </div>
                </div>
              </template>
            </el-table-column>

            <el-table-column label="价格" width="120" align="center">
              <template #default="{ row }">
                <div class="price-section">
                  <span class="current-price">¥{{ row.price }}</span>
                  <span v-if="row.original_price" class="original-price">
                    ¥{{ row.original_price }}
                  </span>
                </div>
              </template>
            </el-table-column>

            <el-table-column label="状态" width="100" align="center">
              <template #default="{ row }">
                <el-tag 
                  :type="row.status === 'active' ? 'success' : 'info'"
                  effect="light"
                >
                  {{ row.status === 'active' ? '在售' : '已下架' }}
                </el-tag>
              </template>
            </el-table-column>

            <el-table-column label="浏览/收藏" width="120" align="center">
              <template #default="{ row }">
                <div class="stats">
                  <span class="view-count">
                    <el-icon><View /></el-icon>
                    {{ row.view_count || 0 }}
                  </span>
                  <span class="favorite-count">
                    <el-icon><Star /></el-icon>
                    {{ row.favorite_count || 0 }}
                  </span>
                </div>
              </template>
            </el-table-column>

            <el-table-column label="发布时间" width="120" align="center">
              <template #default="{ row }">
                <span class="time">{{ formatTime(row.created_time) }}</span>
              </template>
            </el-table-column>

            <el-table-column label="操作" width="120" align="center" fixed="right">
              <template #default="{ row, $index }">
                <div class="action-buttons-vertical">
                  <el-button 
                    type="primary" 
                    size="small" 
                    @click="viewProductDetail(row.id)"
                    class="vertical-action-btn"
                  >
                    查看
                  </el-button>
                  <el-button 
                    type="warning" 
                    size="small" 
                    @click="editProduct(row)"
                    class="vertical-action-btn"
                  >
                    编辑
                  </el-button>
                  <el-button 
                    type="danger" 
                    size="small" 
                    @click="deleteProduct(row.id, $index)"
                    class="vertical-action-btn"
                  >
                    删除
                  </el-button>
                </div>
              </template>
            </el-table-column>
          </el-table>

          <!-- 分页 -->
          <div v-if="filteredProducts.length > pageSize" class="pagination-container">
            <el-pagination
              v-model:current-page="currentPage"
              v-model:page-size="pageSize"
              :page-sizes="[10, 20, 30, 50]"
              :background="true"
              layout="total, sizes, prev, pager, next, jumper"
              :total="filteredProducts.length"
              @size-change="handleSizeChange"
              @current-change="handleCurrentChange"
            />
          </div>
        </div>
      </el-card>

      <!-- 编辑商品对话框 -->
      <el-dialog
        v-model="editDialogVisible"
        :title="`编辑商品 - ${editForm.title}`"
        width="800px"
        :close-on-click-modal="false"
        @closed="handleEditDialogClosed"
      >
        <el-form
          ref="editFormRef"
          :model="editForm"
          :rules="editFormRules"
          label-width="100px"
          class="edit-form"
        >
          <!-- 图片上传 -->
          <el-form-item label="商品图片">
            <div class="image-upload-section">
              <el-upload
                action="#"
                list-type="picture-card"
                :file-list="editForm.uploadedImages"
                :before-upload="beforeImageUpload"
                :on-remove="handleEditImageRemove"
                :on-change="handleEditImageChange"
                :auto-upload="false"
                multiple
                accept="image/*"
              >
                <el-icon><Plus /></el-icon>
              </el-upload>
              <div class="upload-tips">
                <el-text type="info">支持 JPG、PNG 格式，单张图片不超过 5MB</el-text>
              </div>
            </div>
          </el-form-item>

          <!-- 商品标题 -->
          <el-form-item label="商品标题" prop="title">
            <el-input
              v-model="editForm.title"
              placeholder="请输入商品标题"
              maxlength="100"
              show-word-limit
            />
          </el-form-item>

          <!-- 商品描述 -->
          <el-form-item label="商品描述" prop="description">
            <el-input
              v-model="editForm.description"
              type="textarea"
              :rows="4"
              placeholder="请输入商品详细描述"
              maxlength="500"
              show-word-limit
            />
          </el-form-item>

          <!-- 价格和分类 -->
          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="商品价格" prop="price">
                <el-input-number
                  v-model="editForm.price"
                  :min="0.01"
                  :max="99999"
                  :precision="2"
                  controls-position="right"
                  style="width: 100%"
                />
                <span class="price-unit">元</span>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="原价" prop="original_price">
                <el-input-number
                  v-model="editForm.original_price"
                  :min="0"
                  :max="99999"
                  :precision="2"
                  controls-position="right"
                  style="width: 100%"
                />
                <span class="price-unit">元</span>
              </el-form-item>
            </el-col>
          </el-row>

          <!-- 分类和成色 -->
          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="商品分类" prop="category_id">
                <el-select v-model="editForm.category_id" placeholder="请选择分类" style="width: 100%">
                  <el-option label="图书资料" :value="1" />
                  <el-option label="数码产品" :value="2" />
                  <el-option label="生活用品" :value="3" />
                  <el-option label="服饰鞋包" :value="4" />
                  <el-option label="运动器材" :value="5" />
                  <el-option label="其他" :value="6" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="商品成色" prop="condition">
                <el-select v-model="editForm.condition" placeholder="请选择成色" style="width: 100%">
                  <el-option label="全新" value="全新" />
                  <el-option label="九成新" value="九成新" />
                  <el-option label="八成新" value="八成新" />
                  <el-option label="七成新" value="七成新" />
                  <el-option label="六成新及以下" value="六成新及以下" />
                </el-select>
              </el-form-item>
            </el-col>
          </el-row>

          <!-- 商品状态 -->
          <el-form-item label="商品状态">
            <div class="status-section">
              <el-radio-group v-model="editForm.status">
                <el-radio label="active">在售</el-radio>
                <el-radio label="inactive">下架</el-radio>
              </el-radio-group>
              <div class="status-tips">
                <el-text v-if="editForm.status === 'active'" type="success">
                  商品将在平台上展示，其他用户可以浏览和购买
                </el-text>
                <el-text v-else type="info">
                  商品已下架，其他用户无法看到此商品
                </el-text>
              </div>
            </div>
          </el-form-item>

          <!-- 商品标签 -->
          <el-form-item label="商品标签">
            <div class="tags-section">
              <div class="tags-display">
                <el-tag
                  v-for="tag in editForm.tags"
                  :key="tag"
                  closable
                  class="tag-item"
                  @close="removeTag(tag)"
                >
                  {{ tag }}
                </el-tag>
              </div>
              <div class="tag-input-section">
                <el-input
                  v-if="tagInputVisible"
                  ref="tagInputRef"
                  v-model="tagInputValue"
                  size="small"
                  style="width: 150px;"
                  placeholder="输入标签"
                  @keyup.enter="addTag"
                  @blur="addTag"
                />
                <el-button v-else size="small" @click="showTagInput" class="add-tag-btn">
                  <el-icon><Plus /></el-icon>添加标签
                </el-button>
              </div>
              <div class="tag-tips">
                <el-text type="info">添加标签可以帮助买家更好地找到您的商品（最多5个）</el-text>
              </div>
            </div>
          </el-form-item>

          <!-- 位置信息 -->
          <el-form-item label="交易位置">
            <el-input
              v-model="editForm.location"
              placeholder="请输入交易位置，如：大学城校区、教学楼等"
            />
          </el-form-item>

          <!-- 快速操作按钮 -->
          <el-form-item label="快速操作">
            <div class="quick-actions">
              <el-button 
                v-if="editForm.status === 'active'"
                type="info" 
                size="small"
                @click="quickToggleStatus('inactive')"
                class="quick-action-btn"
              >
                <el-icon><Remove /></el-icon>
                一键下架
              </el-button>
              <el-button 
                v-else
                type="success" 
                size="small"
                @click="quickToggleStatus('active')"
                class="quick-action-btn"
              >
                <el-icon><CircleCheck /></el-icon>
                一键上架
              </el-button>
              <el-button 
                type="warning" 
                size="small"
                @click="resetToOriginal"
                class="quick-action-btn"
              >
                <el-icon><RefreshRight /></el-icon>
                恢复原值
              </el-button>
            </div>
          </el-form-item>
        </el-form>

        <template #footer>
          <div class="dialog-footer">
            <div class="footer-actions">
              <el-button @click="editDialogVisible = false" class="footer-btn cancel-btn">
                取消
              </el-button>
              <el-button 
                type="danger" 
                @click="quickDelete" 
                :loading="editLoading"
                class="footer-btn delete-btn"
              >
                <el-icon><Delete /></el-icon>
                删除商品
              </el-button>
              <el-button 
                type="primary" 
                @click="confirmEdit" 
                :loading="editLoading"
                class="footer-btn save-btn"
              >
                <el-icon><Check /></el-icon>
                保存修改
              </el-button>
            </div>
          </div>
        </template>
      </el-dialog>

      <!-- 删除确认对话框 -->
      <el-dialog
        v-model="deleteDialogVisible"
        title="确认删除"
        width="400px"
        center
      >
        <span>确定要删除这个商品吗？此操作不可恢复。</span>
        <template #footer>
          <span class="dialog-footer">
            <el-button @click="deleteDialogVisible = false">取消</el-button>
            <el-button type="danger" @click="confirmDelete" :loading="deleteLoading">
              确认删除
            </el-button>
          </span>
        </template>
      </el-dialog>
    </div>
  </div>
</template>

<script>
import { 
  Plus, Search, Picture, View, Star,
  Remove, CircleCheck, RefreshRight, Delete, Check
} from '@element-plus/icons-vue'
import mockDataService from '@/services/mockDataService'
import { ElMessage, ElMessageBox } from 'element-plus'

export default {
  name: 'MyProducts',
  components: {
    Plus, Search, Picture, View, Star,
    Remove, CircleCheck, RefreshRight, Delete, Check
  },
  data() {
    return {
      loading: false,
      products: [],
      searchKeyword: '',
      currentPage: 1,
      pageSize: 10,
      
      // 删除相关
      deleteDialogVisible: false,
      deleteLoading: false,
      productToDelete: null,
      deleteIndex: -1,
      
      // 编辑相关
      editDialogVisible: false,
      editLoading: false,
      editingProduct: null,
      originalEditData: null,
      editForm: {
        id: null,
        title: '',
        description: '',
        price: 0.01,
        original_price: 0,
        category_id: '',
        condition: '九成新',
        status: 'active',
        tags: [],
        location: '',
        uploadedImages: []
      },
      editFormRules: {
        title: [
          { required: true, message: '请输入商品标题', trigger: 'blur' },
          { min: 2, max: 100, message: '标题长度在 2 到 100 个字符', trigger: 'blur' }
        ],
        description: [
          { required: true, message: '请输入商品描述', trigger: 'blur' },
          { min: 10, max: 500, message: '描述长度在 10 到 500 个字符', trigger: 'blur' }
        ],
        price: [
          { required: true, message: '请输入商品价格', trigger: 'blur' },
          { type: 'number', min: 0.01, message: '价格必须大于0', trigger: 'blur' }
        ],
        category_id: [
          { required: true, message: '请选择商品分类', trigger: 'change' }
        ],
        condition: [
          { required: true, message: '请选择商品成色', trigger: 'change' }
        ]
      },
      
      // 标签相关
      tagInputVisible: false,
      tagInputValue: ''
    }
  },
  computed: {
    // 获取当前用户信息
    userInfo() {
      return JSON.parse(localStorage.getItem('userInfo') || '{}')
    },
    // 过滤商品（根据搜索关键词）
    filteredProducts() {
      if (!this.searchKeyword.trim()) {
        return this.products
      }
      
      const keyword = this.searchKeyword.toLowerCase()
      return this.products.filter(product => 
        product.title.toLowerCase().includes(keyword) ||
        product.description.toLowerCase().includes(keyword) ||
        this.getCategoryName(product.category_id).toLowerCase().includes(keyword)
      )
    },
    // 当前页显示的商品
    displayedProducts() {
      const start = (this.currentPage - 1) * this.pageSize
      const end = start + this.pageSize
      return this.filteredProducts.slice(start, end)
    },
    // 统计信息
    totalProducts() {
      return this.products.length
    },
    onSaleCount() {
      return this.products.filter(p => p.status === 'active').length
    },
    offSaleCount() {
      return this.products.filter(p => p.status !== 'active').length
    }
  },
  methods: {
    // 加载我的商品 - 使用多种匹配策略
    async loadMyProducts() {
      this.loading = true
      try {
        const allProducts = mockDataService.getAllProducts()
        const userInfo = this.userInfo
        
        console.log('🔍 开始加载我的商品...')
        console.log('当前用户:', userInfo.name, 'ID:', userInfo.student_id)
        
        // 使用多种匹配策略
        this.products = allProducts.filter(product => {
          if (!product.seller_info) {
            console.log(`❌ 商品 "${product.title}" 没有卖家信息`)
            return false
          }
          
          const sellerId = product.seller_info.id
          const sellerName = product.seller_info.username
          const userId = userInfo.student_id
          const userName = userInfo.name
          
          console.log(`检查商品: "${product.title}"`)
          console.log(`卖家ID: ${sellerId}, 卖家名称: ${sellerName}`)
          console.log(`用户ID: ${userId}, 用户名称: ${userName}`)
          
          // 策略1: 卖家ID匹配（主要策略）
          if (String(sellerId) === String(userId)) {
            console.log(`✅ 策略1匹配: ID匹配 ${sellerId} === ${userId}`)
            return true
          }
          
          // 策略2: 卖家名称匹配（备用策略）
          if (sellerName === userName) {
            console.log(`✅ 策略2匹配: 名称匹配 "${sellerName}" === "${userName}"`)
            return true
          }
          
          // 策略3: 卖家ID为4且卖家名称匹配（修复现有商品）
          if (sellerId === 4 && sellerName === userName) {
            console.log(`✅ 策略3匹配: ID为4且名称匹配 "${sellerName}" === "${userName}"`)
            return true
          }
          
          console.log(`❌ 所有策略都不匹配: "${product.title}"`)
          return false
        })
        
        console.log('✅ 加载完成，找到商品数量:', this.products.length)
        
        if (this.products.length === 0) {
          console.log('⚠️ 没有找到您的商品，可能原因：')
          console.log('1. 您还没有发布过商品')
          console.log('2. 商品卖家信息与您的信息不匹配')
          console.log('3. 现有商品需要修复')
        }
        
      } catch (error) {
        console.error('❌ 加载我的商品失败:', error)
        ElMessage.error('加载商品失败')
      } finally {
        this.loading = false
      }
    },

    // 搜索商品
    handleSearch() {
      this.currentPage = 1
    },

    // 查看商品详情
    viewProductDetail(productId) {
      this.$router.push(`/product/${productId}`)
    },

    // 编辑商品
    editProduct(product) {
      this.editingProduct = product
      
      // 保存原始数据用于恢复
      this.originalEditData = { ...product }
      
      // 填充编辑表单
      this.editForm = {
        id: product.id,
        title: product.title,
        description: product.description,
        price: product.price,
        original_price: product.original_price || 0,
        category_id: product.category_id,
        condition: product.condition,
        status: product.status,
        tags: product.tags || [],
        location: product.location || '大学城校区',
        uploadedImages: this.processImagesForUpload(product.images || [])
      }
      
      this.editDialogVisible = true
    },

    // 处理图片用于上传组件
    processImagesForUpload(images) {
      return images.map((image, index) => ({
        name: `product-image-${index}.jpg`,
        url: image
      }))
    },

    // 图片上传处理
    beforeImageUpload(file) {
      const isJPGOrPNG = file.type === 'image/jpeg' || file.type === 'image/png' || file.type === 'image/webp'
      const isLt5M = file.size / 1024 / 1024 < 5

      if (!isJPGOrPNG) {
        ElMessage.error('只能上传 JPG/PNG/WEBP 格式的图片!')
        return false
      }
      if (!isLt5M) {
        ElMessage.error('图片大小不能超过 5MB!')
        return false
      }
      return true
    },

    handleEditImageRemove(file, fileList) {
      this.editForm.uploadedImages = fileList
    },

    handleEditImageChange(file, fileList) {
      this.editForm.uploadedImages = fileList
    },

    // 标签管理
    showTagInput() {
      this.tagInputVisible = true
      this.$nextTick(() => {
        this.$refs.tagInputRef.focus()
      })
    },

    addTag() {
      if (this.tagInputValue) {
        if (this.editForm.tags.length >= 5) {
          ElMessage.warning('最多只能添加5个标签')
          return
        }
        if (!this.editForm.tags.includes(this.tagInputValue)) {
          this.editForm.tags.push(this.tagInputValue)
        }
      }
      this.tagInputVisible = false
      this.tagInputValue = ''
    },

    removeTag(tag) {
      this.editForm.tags = this.editForm.tags.filter(t => t !== tag)
    },

    // 快速切换状态
    quickToggleStatus(status) {
      this.editForm.status = status
      ElMessage.success(`商品已${status === 'active' ? '上架' : '下架'}`)
    },

    // 恢复原值
    resetToOriginal() {
      if (this.originalEditData) {
        this.editForm = {
          id: this.originalEditData.id,
          title: this.originalEditData.title,
          description: this.originalEditData.description,
          price: this.originalEditData.price,
          original_price: this.originalEditData.original_price || 0,
          category_id: this.originalEditData.category_id,
          condition: this.originalEditData.condition,
          status: this.originalEditData.status,
          tags: this.originalEditData.tags || [],
          location: this.originalEditData.location || '大学城校区',
          uploadedImages: this.processImagesForUpload(this.originalEditData.images || [])
        }
        ElMessage.info('已恢复原始数据')
      }
    },

    // 快速删除
    quickDelete() {
      ElMessageBox.confirm(
        '确定要删除这个商品吗？此操作不可恢复。',
        '确认删除',
        {
          confirmButtonText: '确认删除',
          cancelButtonText: '取消',
          type: 'warning',
        }
      ).then(() => {
        this.performDelete(this.editForm.id)
        this.editDialogVisible = false
      }).catch(() => {
        // 用户取消删除
      })
    },

    // 确认编辑
    async confirmEdit() {
      try {
        // 表单验证
        await this.$refs.editFormRef.validate()
        
        this.editLoading = true
        
        // 处理图片数据
        const processedImages = await this.processUploadedImages(this.editForm.uploadedImages)
        
        // 准备更新数据
        const updateData = {
          title: this.editForm.title,
          description: this.editForm.description,
          price: parseFloat(this.editForm.price),
          original_price: this.editForm.original_price ? parseFloat(this.editForm.original_price) : null,
          category_id: parseInt(this.editForm.category_id),
          condition: this.editForm.condition,
          status: this.editForm.status,
          tags: this.editForm.tags,
          location: this.editForm.location,
          images: processedImages,
          updated_time: new Date().toISOString()
        }
        
        // 更新商品
        const success = mockDataService.updateProduct(this.editForm.id, updateData)
        
        if (success) {
          ElMessage.success('商品更新成功')
          this.editDialogVisible = false
          this.loadMyProducts() // 重新加载商品列表
        } else {
          ElMessage.error('商品更新失败')
        }
        
      } catch (error) {
        console.error('编辑商品失败:', error)
        if (error.fields) {
          ElMessage.error('请完善表单信息')
        } else {
          ElMessage.error('编辑商品失败')
        }
      } finally {
        this.editLoading = false
      }
    },

    // 处理上传的图片
    async processUploadedImages(uploadedImages) {
      const processedImages = []
      
      for (const image of uploadedImages) {
        try {
          // 如果是文件对象，转换为数据URL
          if (image.raw && image.raw instanceof File) {
            const dataUrl = await this.fileToDataURL(image.raw)
            processedImages.push(dataUrl)
          } 
          // 如果已经有URL，直接使用
          else if (image.url) {
            processedImages.push(image.url)
          }
        } catch (error) {
          console.error('处理图片失败:', error)
        }
      }
      
      return processedImages
    },

    // 将文件转换为数据URL
    fileToDataURL(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = error => reject(error)
        reader.readAsDataURL(file)
      })
    },

    // 编辑对话框关闭处理
    handleEditDialogClosed() {
      this.$refs.editFormRef?.clearValidate()
      this.editingProduct = null
      this.originalEditData = null
      this.tagInputVisible = false
      this.tagInputValue = ''
    },

    // 删除商品
    deleteProduct(productId, index) {
      this.productToDelete = productId
      this.deleteIndex = index
      this.deleteDialogVisible = true
    },

    // 执行删除操作
    async performDelete(productId) {
      try {
        const success = mockDataService.deleteProduct(productId)
        
        if (success) {
          ElMessage.success('商品删除成功')
          this.loadMyProducts() // 重新加载
        } else {
          ElMessage.error('商品删除失败')
        }
      } catch (error) {
        console.error('删除商品失败:', error)
        ElMessage.error('删除商品失败')
      }
    },

    // 确认删除
    async confirmDelete() {
      this.deleteLoading = true
      try {
        await this.performDelete(this.productToDelete)
      } finally {
        this.deleteLoading = false
        this.deleteDialogVisible = false
        this.productToDelete = null
        this.deleteIndex = -1
      }
    },

    // 发布新商品
    goToPublish() {
      this.$router.push('/publish')
    },

    // 分页处理
    handleSizeChange(newSize) {
      this.pageSize = newSize
      this.currentPage = 1
    },

    handleCurrentChange(newPage) {
      this.currentPage = newPage
    },

    // 工具方法
    getProductImage(product) {
      const images = mockDataService.processProductImages(product)
      return images[0]
    },

    getCategoryName(categoryId) {
      return mockDataService.getCategoryName(categoryId)
    },

    getShortDescription(description) {
      if (!description) return '暂无描述'
      return description.length > 50 ? description.substring(0, 50) + '...' : description
    },

    getConditionType(condition) {
      const typeMap = {
        '全新': 'success',
        '九成新': 'primary',
        '八成新': '',
        '七成新': 'warning',
        '六成新及以下': 'danger'
      }
      return typeMap[condition] || 'info'
    },

    formatTime(timeString) {
      if (!timeString) return ''
      try {
        const date = new Date(timeString)
        return date.toLocaleDateString('zh-CN')
      } catch (error) {
        return ''
      }
    }
  },
  mounted() {
    this.loadMyProducts()
    window.addEventListener('productPublished', this.loadMyProducts)
  },
  beforeUnmount() {
    window.removeEventListener('productPublished', this.loadMyProducts)
  }
}
</script>

<style scoped>
.my-products-wrapper {
  min-height: 100vh;
  background-color: #f5f7fa;
  padding: 0;
}

.my-products-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
  min-height: calc(100vh - 140px);
}

.page-header {
  text-align: center;
  margin-bottom: 30px;
  padding: 20px 0;
}

.page-header h1 {
  font-size: 32px;
  color: #303133;
  margin-bottom: 10px;
  font-weight: 600;
}

.page-desc {
  font-size: 16px;
  color: #606266;
}

.debug-info {
  font-size: 12px;
  color: #909399;
  background: #f0f9ff;
  padding: 8px;
  border-radius: 4px;
  margin-top: 10px;
}

.action-bar {
  margin-bottom: 20px;
  border: none;
}

.action-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 20px;
}

.action-main {
  display: flex;
  gap: 10px;
}

.main-action-btn {
  padding: 12px 24px;
  font-size: 14px;
  font-weight: 500;
}

.action-search {
  display: flex;
  align-items: center;
}

.products-section {
  border: none;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-stats {
  display: flex;
  gap: 20px;
  font-size: 14px;
  color: #606266;
}

.stat-item {
  padding: 4px 8px;
  background: #f5f7fa;
  border-radius: 4px;
}

.loading-state {
  padding: 40px 0;
}

.empty-state {
  padding: 60px 0;
}

.products-table {
  margin-top: 10px;
}

.product-info-cell {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 8px 0;
}

.product-image {
  width: 60px;
  height: 60px;
  border-radius: 6px;
  flex-shrink: 0;
}

.image-error {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  background: #f5f7fa;
  color: #c0c4cc;
}

.product-details {
  flex: 1;
  min-width: 0;
}

.product-title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  margin: 0 0 6px 0;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.product-desc {
  font-size: 12px;
  color: #909399;
  margin: 0 0 8px 0;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.product-meta {
  display: flex;
  align-items: center;
  gap: 8px;
}

.category {
  font-size: 12px;
  color: #909399;
  background: #f5f7fa;
  padding: 2px 6px;
  border-radius: 3px;
}

.seller-info {
  margin-top: 4px;
}

.seller-info small {
  color: #909399;
  font-size: 11px;
}

.price-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.current-price {
  font-size: 16px;
  font-weight: bold;
  color: #f56c6c;
}

.original-price {
  font-size: 12px;
  color: #909399;
  text-decoration: line-through;
}

.stats {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: #606266;
}

.view-count, .favorite-count {
  display: flex;
  align-items: center;
  gap: 4px;
}

.time {
  font-size: 12px;
  color: #909399;
}

/* 垂直排列的操作按钮 - 每个按钮单独一行 */
.action-buttons-vertical {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: center;
}

.vertical-action-btn {
  width: 70px;
  height: 32px;
  justify-content: center;
  margin: 0;
}

.pagination-container {
  display: flex;
  justify-content: center;
  margin-top: 30px;
  padding: 20px 0;
}

/* 编辑表单样式 */
.edit-form {
  padding: 10px 0;
}

.image-upload-section {
  margin-bottom: 10px;
}

.upload-tips {
  margin-top: 8px;
  text-align: center;
}

.price-unit {
  margin-left: 8px;
  color: #606266;
}

.status-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.status-tips {
  margin-top: 8px;
}

.tags-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.tags-display {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tag-item {
  margin: 0;
}

.tag-input-section {
  display: flex;
  align-items: center;
  gap: 8px;
}

.add-tag-btn {
  margin: 0;
}

.tag-tips {
  margin-top: 4px;
}

.quick-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.quick-action-btn {
  display: flex;
  align-items: center;
  gap: 4px;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
}

.footer-actions {
  display: flex;
  gap: 12px;
  align-items: center;
}

.footer-btn {
  display: flex;
  align-items: center;
  gap: 4px;
}

.cancel-btn {
  color: #606266;
  border-color: #dcdfe6;
}

.delete-btn {
  background-color: #f56c6c;
  border-color: #f56c6c;
}

.save-btn {
  background-color: #409eff;
  border-color: #409eff;
}

@media (max-width: 768px) {
  .my-products-container {
    padding: 10px;
  }

  .page-header h1 {
    font-size: 24px;
  }

  .action-content {
    flex-direction: column;
    align-items: stretch;
  }

  .action-main {
    justify-content: center;
  }

  .action-search {
    justify-content: center;
  }

  .header-stats {
    flex-wrap: wrap;
    gap: 8px;
    justify-content: center;
  }

  .product-info-cell {
    flex-direction: column;
    align-items: flex-start;
  }

  .product-image {
    width: 80px;
    height: 80px;
  }

  /* 编辑对话框响应式 */
  :deep(.el-dialog) {
    width: 95% !important;
    margin: 20px auto;
  }

  .footer-actions {
    flex-direction: column;
    width: 100%;
  }

  .footer-btn {
    width: 100%;
    justify-content: center;
  }

  .quick-actions {
    flex-direction: column;
  }
}
</style>