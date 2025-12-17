<template>
  <div class="home-page-wrapper">
    <div class="home-container">
      <el-card class="welcome-card" shadow="hover">
        <div class="welcome-content">
          <h2>欢迎使用校园二手交易平台</h2>
          <p class="welcome-desc">让闲置物品找到新主人，让校园生活更环保更经济</p>
          
          <div class="action-buttons">
            <el-button 
              v-if="userInfo" 
              type="success" 
              size="large" 
              @click="goToPublish"
            >
              <el-icon><Plus /></el-icon>发布商品
            </el-button>
            <el-button 
              v-if="!userInfo" 
              type="success" 
              size="large" 
              @click="goToLogin"
            >
              <el-icon><User /></el-icon>登录后发布商品
            </el-button>
          </div>
        </div>
      </el-card>

      <!-- 搜索区域 -->
      <el-card class="search-card" shadow="hover">
        <template #header>
          <div class="card-header">
            <span>搜索商品</span>
          </div>
        </template>
        <div class="search-content">
          <!-- 搜索输入框 -->
          <div class="search-input-container">
            <el-input
              v-model="searchKeyword"
              placeholder="输入关键词搜索商品...（支持智能分类搜索，如：java书、手机、篮球等）"
              size="large"
              class="search-input"
              @keyup.enter="handleSearch"
              clearable
            />
            <el-button 
              type="primary" 
              size="large" 
              @click="handleSearch" 
              class="search-button"
              :loading="searchLoading"
            >
              <el-icon><Search /></el-icon>搜索
            </el-button>
            <!-- 图片搜索按钮 -->
            <el-button 
              type="success" 
              size="large" 
              @click="showImageSearch"
              class="image-search-button"
            >
              <el-icon><Camera /></el-icon>图片搜索
            </el-button>
          </div>
          
          <!-- 智能搜索提示 -->
          <div v-if="showSearchSuggestions" class="search-suggestions">
            <div class="suggestion-title">搜索建议：</div>
            <div class="suggestion-items">
              <el-tag
                v-for="suggestion in searchSuggestions"
                :key="suggestion"
                class="suggestion-tag"
                type="info"
                @click="applySuggestion(suggestion)"
              >
                {{ suggestion }}
              </el-tag>
            </div>
          </div>
          
          <!-- 热门搜索关键词 -->
          <div v-if="hotKeywords.length > 0" class="hot-search">
            <span class="hot-title">热门搜索：</span>
            <el-tag
              v-for="keyword in hotKeywords"
              :key="keyword"
              class="keyword-tag"
              @click="searchKeyword = keyword; handleSearch()"
            >
              {{ keyword }}
            </el-tag>
          </div>
        </div>
      </el-card>

      <!-- 图片搜索对话框 -->
      <el-dialog
        v-model="imageSearchDialogVisible"
        title="图片搜索商品"
        width="600px"
        :close-on-click-modal="false"
      >
        <div class="image-search-dialog">
          <!-- 图片上传区域 -->
          <div class="upload-section">
            <el-upload
              ref="imageUploadRef"
              class="image-uploader"
              action="#"
              :show-file-list="false"
              :before-upload="beforeImageUpload"
              :on-change="handleImageChange"
              :auto-upload="false"
              accept="image/*"
            >
              <div v-if="!searchImage" class="upload-area">
                <el-icon class="upload-icon"><Plus /></el-icon>
                <div class="upload-text">点击上传图片</div>
                <div class="upload-tip">支持 JPG、PNG 格式，最大 5MB</div>
              </div>
              <div v-else class="image-preview">
                <el-image
                  :src="searchImage.url"
                  fit="cover"
                  class="preview-image"
                />
                <div class="image-actions">
                  <el-button type="primary" size="small" @click.stop="startImageSearch">
                    <el-icon><Search /></el-icon>开始搜索
                  </el-button>
                  <el-button type="info" size="small" @click.stop="clearSearchImage">
                    <el-icon><Delete /></el-icon>重新选择
                  </el-button>
                </div>
              </div>
            </el-upload>
          </div>

          <!-- 识别结果 -->
          <div v-if="recognitionResult" class="recognition-section">
            <el-divider>识别结果</el-divider>
            <div class="recognition-info">
              <div class="recognition-item">
                <span class="label">识别商品：</span>
                <el-tag :type="getConfidenceTagType(recognitionResult.confidenceType)">
                  {{ recognitionResult.productName }}
                </el-tag>
              </div>
              <div class="recognition-item">
                <span class="label">可信度：</span>
                <span class="confidence" :class="recognitionResult.confidenceType">
                  {{ Math.round(recognitionResult.confidence * 100) }}%
                  ({{ getConfidenceText(recognitionResult.confidenceType) }})
                </span>
              </div>
              <div class="recognition-item">
                <span class="label">分类：</span>
                <el-tag type="info">{{ recognitionResult.category }}</el-tag>
              </div>
              <div v-if="recognitionResult.isCorrected" class="recognition-item">
                <el-text type="warning">
                  <el-icon><InfoFilled /></el-icon>
                  已根据图片信息自动修正识别结果
                </el-text>
              </div>
              <div v-if="recognitionResult.isMock" class="recognition-item">
                <el-text type="info">
                  <el-icon><InfoFilled /></el-icon>
                  当前为模拟识别结果
                </el-text>
              </div>
            </div>
          </div>

          <!-- 搜索结果 -->
          <div v-if="imageSearchResults.length > 0" class="search-results-section">
            <el-divider>搜索结果</el-divider>
            <div class="results-info">
              <el-text type="info">
                找到 {{ imageSearchResults.length }} 个相关商品
              </el-text>
            </div>
            <div class="results-list">
              <div
                v-for="product in imageSearchResults"
                :key="product.id"
                class="result-item"
                @click="goToProductDetail(product.id)"
              >
                <el-image
                  :src="getProductImage(product)"
                  fit="cover"
                  class="result-image"
                >
                  <template #error>
                    <div class="image-error">
                      <el-icon><Picture /></el-icon>
                    </div>
                  </template>
                </el-image>
                <div class="result-info">
                  <div class="result-title">{{ product.title }}</div>
                  <div class="result-price">¥{{ product.price }}</div>
                  <div class="result-category">{{ getCategoryName(product.category_id) }}</div>
                </div>
              </div>
            </div>
          </div>

          <!-- 加载状态 -->
          <div v-if="imageSearchLoading" class="loading-section">
            <div class="loading-content">
              <el-icon class="loading-icon"><Loading /></el-icon>
              <div>AI正在识别图片中...</div>
            </div>
          </div>

          <!-- 空状态 -->
          <div v-if="imageSearchCompleted && imageSearchResults.length === 0" class="empty-results">
            <el-empty description="没有找到相关商品">
              <el-button type="primary" @click="goToPublish">发布新商品</el-button>
            </el-empty>
          </div>
        </div>

        <template #footer>
          <div class="dialog-footer">
            <el-button @click="closeImageSearch">关闭</el-button>
            <el-button 
              type="primary" 
              :loading="imageSearchLoading"
              @click="startImageSearch"
              :disabled="!searchImage"
            >
              {{ imageSearchLoading ? '搜索中...' : '开始搜索' }}
            </el-button>
          </div>
        </template>
      </el-dialog>

      <!-- 商品展示区域 -->
      <el-card class="products-section" shadow="hover">
        <template #header>
          <div class="card-header">
            <span>全部商品</span>
            <div class="header-actions">
              <el-tooltip content="刷新商品列表">
                <el-button 
                  type="info" 
                  text 
                  :loading="loading"
                  @click="loadProducts"
                  class="refresh-btn"
                >
                  <el-icon><Refresh /></el-icon>
                </el-button>
              </el-tooltip>
            </div>
          </div>
        </template>
        <div class="products-content">
          <!-- 商品加载状态 -->
          <div v-if="loading" class="loading-state">
            <el-skeleton :rows="6" animated />
          </div>
          
          <!-- 商品列表 -->
          <div v-else-if="displayedProducts.length > 0" class="products-grid">
            <el-card 
              v-for="product in displayedProducts" 
              :key="product.id"
              class="product-card"
              shadow="hover"
              @click="goToProductDetail(product.id)"
            >
              <div class="product-image">
                <el-image 
                  :src="getProductImage(product)"
                  fit="cover"
                  class="image"
                  :preview-src-list="[getProductImage(product)]"
                >
                  <template #error>
                    <div class="image-error">
                      <el-icon><Picture /></el-icon>
                      <span>暂无图片</span>
                    </div>
                  </template>
                  <template #placeholder>
                    <div class="image-loading">
                      <el-icon><Loading /></el-icon>
                      <span>加载中...</span>
                    </div>
                  </template>
                </el-image>
                <div class="product-badges">
                  <span class="view-count">
                    <el-icon><View /></el-icon>
                    {{ product.view_count || 0 }}
                  </span>
                  <span class="favorite-count">
                    <el-icon><Star /></el-icon>
                    {{ product.favorite_count || 0 }}
                  </span>
                </div>
              </div>
              <div class="product-info">
                <h3 class="product-title" :title="product.title">{{ product.title }}</h3>
                <p class="product-description">{{ getShortDescription(product.description) }}</p>
                <div class="product-price-section">
                  <span class="product-price">¥{{ product.price }}</span>
                  <span v-if="product.original_price" class="original-price">
                    ¥{{ product.original_price }}
                  </span>
                </div>
                <div class="product-meta">
                  <el-tag 
                    :type="getConditionType(product.condition)" 
                    size="small"
                    class="condition-tag"
                  >
                    {{ product.condition }}
                  </el-tag>
                  <span class="product-category">{{ getCategoryName(product.category_id) }}</span>
                </div>
                <div class="product-seller">
                  <el-icon><User /></el-icon>
                  <span class="seller-name">{{ getSellerName(product) }}</span>
                  <el-rate
                    :model-value="getSellerRating(product)"
                    disabled
                    show-score
                    text-color="#ff9900"
                    score-template="{value}"
                    size="small"
                  />
                </div>
                <div class="product-time">
                  {{ formatTime(product.created_time) }}
                </div>
              </div>
            </el-card>
          </div>
          
          <!-- 空状态 -->
          <div v-else class="empty-state">
            <el-empty description="暂无商品，快去发布第一个商品吧！">
              <el-button type="primary" @click="goToPublish">发布商品</el-button>
            </el-empty>
          </div>

          <!-- 分页组件 -->
          <div v-if="products.length > pageSize" class="pagination-container">
            <el-pagination
              v-model:current-page="currentPage"
              v-model:page-size="pageSize"
              :page-sizes="[12, 24, 36, 48]"
              :small="false"
              :disabled="false"
              :background="true"
              layout="total, sizes, prev, pager, next, jumper"
              :total="products.length"
              @size-change="handleSizeChange"
              @current-change="handleCurrentChange"
            />
          </div>
        </div>
      </el-card>

      <!-- 平台特色 -->
      <div class="features-section">
        <el-row :gutter="20">
          <el-col :xs="24" :sm="8" class="feature-item">
            <el-card shadow="hover" class="feature-card">
              <div class="feature-icon">
                <el-icon size="48"><Trophy /></el-icon>
              </div>
              <h3>安全可靠</h3>
              <p>实名认证，学号验证，交易更安心</p>
            </el-card>
          </el-col>
          <el-col :xs="24" :sm="8" class="feature-item">
            <el-card shadow="hover" class="feature-card">
              <div class="feature-icon">
                <el-icon size="48"><Coin /></el-icon>
              </div>
              <h3>经济实惠</h3>
              <p>闲置物品再利用，省钱又环保</p>
            </el-card>
          </el-col>
          <el-col :xs="24" :sm="8" class="feature-item">
            <el-card shadow="hover" class="feature-card">
              <div class="feature-icon">
                <el-icon size="48"><ChatDotRound /></el-icon>
              </div>
              <h3>便捷沟通</h3>
              <p>在线留言，快速联系卖家</p>
            </el-card>
          </el-col>
        </el-row>
      </div>

      <!-- 平台统计 -->
      <el-card class="stats-card" shadow="hover" v-if="stats">
        <template #header>
          <div class="card-header">
            <span>平台统计</span>
          </div>
        </template>
        <div class="stats-content">
          <el-row :gutter="20">
            <el-col :xs="12" :sm="6" class="stat-item">
              <div class="stat-value">{{ stats.total_products }}</div>
              <div class="stat-label">商品数量</div>
            </el-col>
            <el-col :xs="12" :sm="6" class="stat-item">
              <div class="stat-value">{{ stats.total_views }}</div>
              <div class="stat-label">总浏览量</div>
            </el-col>
            <el-col :xs="12" :sm="6" class="stat-item">
              <div class="stat-value">{{ stats.total_favorites }}</div>
              <div class="stat-label">总收藏数</div>
            </el-col>
            <el-col :xs="12" :sm="6" class="stat-item">
              <div class="stat-value">{{ Object.keys(stats.categories).length }}</div>
              <div class="stat-label">商品分类</div>
            </el-col>
          </el-row>
        </div>
      </el-card>
    </div>
  </div>
</template>

<script>
import { 
  Search, Plus, User, Trophy, Coin, ChatDotRound, 
  Picture, Refresh, View, Star, Loading, Camera, Delete, InfoFilled
} from '@element-plus/icons-vue'
import mockDataService from '@/services/mockDataService'
import searchService from '@/services/searchService'
import { CATEGORY_MAPPING, CATEGORIES } from '@/utils/constants'
import { ElMessage } from 'element-plus'

export default {
  name: 'HomePage',
  components: {
    Search, Plus, User, Trophy, Coin, ChatDotRound, 
    Picture, Refresh, View, Star, Loading, Camera, Delete, InfoFilled
  },
  props: {
    userInfo: {
      type: Object,
      default: null
    }
  },
  data() {
    return {
      searchKeyword: '',
      loading: false,
      searchLoading: false,
      products: [],
      stats: null,
      hotKeywords: ['教材', '手机', '电脑', '自行车', '耳机', '课本', '运动鞋', 'Java编程'],
      searchSuggestions: [],
      showSearchSuggestions: false,
      // 分页相关数据
      currentPage: 1,
      pageSize: 12,
      
      // 图片搜索相关
      imageSearchDialogVisible: false,
      imageSearchLoading: false,
      imageSearchCompleted: false,
      searchImage: null,
      recognitionResult: null,
      imageSearchResults: []
    }
  },
  computed: {
    // 计算当前页显示的商品
    displayedProducts() {
      const startIndex = (this.currentPage - 1) * this.pageSize
      const endIndex = startIndex + this.pageSize
      return this.products.slice(startIndex, endIndex)
    }
  },
  watch: {
    searchKeyword(newVal) {
      this.updateSearchSuggestions(newVal)
    }
  },
  methods: {
    // 图片搜索相关方法
    showImageSearch() {
      this.imageSearchDialogVisible = true
      this.resetImageSearch()
    },

    closeImageSearch() {
      this.imageSearchDialogVisible = false
      this.resetImageSearch()
    },

    resetImageSearch() {
      this.searchImage = null
      this.recognitionResult = null
      this.imageSearchResults = []
      this.imageSearchLoading = false
      this.imageSearchCompleted = false
    },

    // 图片上传处理
    beforeImageUpload(file) {
      console.log('文件上传前检查:', file)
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
      
      console.log('文件检查通过')
      return true
    },

    handleImageChange(file, fileList) {
      console.log('文件上传变化:', file)
      
      // 确保有正确的文件对象
      if (!file) {
        ElMessage.error('文件上传失败')
        return
      }

      // 创建预览URL
      const fileObj = file.raw || file
      if (fileObj) {
        const previewUrl = URL.createObjectURL(fileObj)
        this.searchImage = {
          ...file,
          url: previewUrl,
          raw: fileObj
        }
      } else {
        this.searchImage = file
      }
      
      this.recognitionResult = null
      this.imageSearchResults = []
      this.imageSearchCompleted = false
      
      console.log('设置搜索图片:', this.searchImage)
    },

    clearSearchImage() {
      if (this.searchImage && this.searchImage.url) {
        URL.revokeObjectURL(this.searchImage.url)
      }
      this.searchImage = null
      this.recognitionResult = null
      this.imageSearchResults = []
      this.imageSearchCompleted = false
    },

    // 开始图片搜索
    async startImageSearch() {
      if (!this.searchImage) {
        ElMessage.warning('请先选择图片')
        return
      }

      this.imageSearchLoading = true
      this.imageSearchCompleted = false
      this.imageSearchResults = []

      try {
        console.log('开始图片搜索，图片文件:', this.searchImage)
        
        // 确保使用正确的文件对象
        const imageFile = this.searchImage.raw || this.searchImage
        
        if (!imageFile) {
          throw new Error('无效的图片文件')
        }

        console.log('使用文件对象:', imageFile)
        
        let searchResult
        
        // 尝试使用 SearchService 进行图片搜索
        try {
          searchResult = await searchService.searchByImage(imageFile, this.products)
          console.log('SearchService 图片搜索结果:', searchResult)
        } catch (serviceError) {
          console.warn('SearchService 搜索失败，使用模拟搜索:', serviceError)
          searchResult = await this.mockImageSearch(imageFile)
        }
        
        // 设置识别结果
        if (searchResult.recognition_result) {
          this.recognitionResult = searchResult.recognition_result
        } else {
          // 如果没有识别结果，创建一个基于搜索关键词的简单结果
          this.recognitionResult = {
            productName: searchResult.search_keyword || '未知商品',
            confidence: 0.7,
            confidenceType: 'medium',
            category: '其他',
            isMock: true
          }
        }
        
        // 设置搜索结果
        this.imageSearchResults = searchResult.products || []
        
        ElMessage.success(`搜索完成，找到 ${this.imageSearchResults.length} 个相关商品`)
        
      } catch (error) {
        console.error('图片搜索失败:', error)
        ElMessage.error('图片搜索失败: ' + error.message)
        
        // 设置默认的识别结果
        this.recognitionResult = {
          productName: '搜索失败',
          confidence: 0.1,
          confidenceType: 'low',
          category: '其他',
          isMock: true
        }
      } finally {
        this.imageSearchLoading = false
        this.imageSearchCompleted = true
      }
    },

    // 模拟图片搜索（备用方法）
    async mockImageSearch(imageFile) {
      console.log('使用模拟图片搜索')
      
      // 模拟处理时间
      await new Promise(resolve => setTimeout(resolve, 1500))
      
      // 基于文件名猜测商品类型
      const fileName = imageFile.name ? imageFile.name.toLowerCase() : ''
      let productName = '未知商品'
      let category = '其他'
      
      if (fileName.includes('手机') || fileName.includes('phone')) {
        productName = '智能手机'
        category = '数码产品'
      } else if (fileName.includes('书') || fileName.includes('book')) {
        productName = '教材书籍'
        category = '图书资料'
      } else if (fileName.includes('耳机')) {
        productName = '无线耳机'
        category = '数码产品'
      } else if (fileName.includes('篮球')) {
        productName = '篮球'
        category = '运动器材'
      } else if (fileName.includes('电脑') || fileName.includes('laptop')) {
        productName = '笔记本电脑'
        category = '数码产品'
      } else if (fileName.includes('鞋')) {
        productName = '运动鞋'
        category = '服饰鞋包'
      } else if (fileName.includes('包')) {
        productName = '双肩背包'
        category = '服饰鞋包'
      }
      
      // 在现有商品中搜索相关商品
      const relatedProducts = this.products.filter(product => 
        product.title.toLowerCase().includes(productName.toLowerCase()) || 
        this.getCategoryName(product.category_id) === category
      ).slice(0, 6)
      
      return {
        products: relatedProducts,
        total_count: relatedProducts.length,
        search_keyword: productName,
        recognition_result: {
          productName: productName,
          confidence: 0.8,
          confidenceType: 'high',
          category: category,
          isMock: true
        }
      }
    },

    // 将文件转换为base64（备用方法）
    fileToBase64(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = error => reject(error)
        reader.readAsDataURL(file)
      })
    },

    // 获取可信度标签类型
    getConfidenceTagType(confidenceType) {
      const typeMap = {
        'high': 'success',
        'medium': 'warning',
        'low': 'danger'
      }
      return typeMap[confidenceType] || 'info'
    },

    // 获取可信度文本
    getConfidenceText(confidenceType) {
      const textMap = {
        'high': '高可信度',
        'medium': '中等可信度',
        'low': '低可信度'
      }
      return textMap[confidenceType] || '未知'
    },

    goToPublish() {
      this.$router.push('/publish')
    },
    
    goToLogin() {
      this.$router.push('/login')
    },
    
    goToProductDetail(productId) {
      if (productId) {
        this.$router.push(`/product/${productId}`)
      } else {
        ElMessage.warning('商品ID无效')
      }
    },
    
    // 智能搜索方法
    handleSearch() {
      const keyword = this.searchKeyword.trim()
      
      if (keyword) {
        this.searchLoading = true
        
        this.$router.push({
          path: '/search',
          query: {
            keyword: keyword,
            smartSearch: 'true'
          }
        }).then(() => {
          this.searchLoading = false
        }).catch((error) => {
          console.error('路由跳转失败:', error)
          this.searchLoading = false
        })
      } else {
        ElMessage.warning('请输入搜索关键词')
      }
    },

    // 更新搜索建议
    updateSearchSuggestions(keyword) {
      if (!keyword.trim()) {
        this.showSearchSuggestions = false
        this.searchSuggestions = []
        return
      }

      const lowerKeyword = keyword.toLowerCase()
      const suggestions = new Set()

      // 分类关键词匹配建议
      for (const itemKeyword of Object.keys(CATEGORY_MAPPING)) {
        if (itemKeyword.toLowerCase().includes(lowerKeyword) && 
            itemKeyword.toLowerCase() !== lowerKeyword) {
          suggestions.add(itemKeyword)
        }
      }

      // 热门关键词匹配
      for (const hotKeyword of this.hotKeywords) {
        if (hotKeyword.toLowerCase().includes(lowerKeyword) && 
            hotKeyword.toLowerCase() !== lowerKeyword) {
          suggestions.add(hotKeyword)
        }
      }

      // 智能分类建议
      const matchedCategories = this.findMatchingCategories(lowerKeyword)
      if (matchedCategories.length > 0) {
        matchedCategories.forEach(categoryId => {
          const category = CATEGORIES.find(cat => cat.category_id === categoryId)
          if (category) {
            suggestions.add(`搜索${category.category_name}类商品`)
          }
        })
      }

      this.searchSuggestions = Array.from(suggestions).slice(0, 6)
      this.showSearchSuggestions = this.searchSuggestions.length > 0
    },

    // 查找匹配的分类
    findMatchingCategories(keyword) {
      const matchedCategories = new Set()
      
      for (const [itemKeyword, categoryName] of Object.entries(CATEGORY_MAPPING)) {
        if (keyword.includes(itemKeyword.toLowerCase()) || 
            itemKeyword.toLowerCase().includes(keyword)) {
          const category = CATEGORIES.find(cat => cat.category_name === categoryName)
          if (category) {
            matchedCategories.add(category.category_id)
          }
        }
      }
      
      return Array.from(matchedCategories)
    },

    // 应用搜索建议
    applySuggestion(suggestion) {
      if (suggestion.startsWith('搜索') && suggestion.endsWith('类商品')) {
        const categoryName = suggestion.replace('搜索', '').replace('类商品', '')
        const category = CATEGORIES.find(cat => cat.category_name === categoryName)
        if (category) {
          this.$router.push({
            path: '/products',
            query: {
              category: category.category_id
            }
          })
          return
        }
      }
      
      this.searchKeyword = suggestion
      this.handleSearch()
    },
    
    // 加载所有商品数据
    async loadProducts() {
      this.loading = true
      try {
        this.products = mockDataService.getAllProducts()
        this.stats = mockDataService.getProductStats()
        
        console.log('✅ 加载所有商品成功，数量:', this.products.length)
        
        // 重置到第一页
        this.currentPage = 1
      } catch (error) {
        console.error('加载商品失败:', error)
        ElMessage.error('加载商品失败')
        this.products = []
      } finally {
        this.loading = false
      }
    },

    // 分页大小改变
    handleSizeChange(newSize) {
      this.pageSize = newSize
      this.currentPage = 1 // 重置到第一页
    },

    // 当前页改变
    handleCurrentChange(newPage) {
      this.currentPage = newPage
      // 滚动到顶部
      this.$nextTick(() => {
        const productsSection = document.querySelector('.products-section')
        if (productsSection) {
          productsSection.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
      })
    },

    // 获取商品图片
    getProductImage(product) {
      const images = mockDataService.processProductImages(product)
      return images[0]
    },

    // 获取分类名称
    getCategoryName(categoryId) {
      return mockDataService.getCategoryName(categoryId)
    },

    // 获取卖家名称
    getSellerName(product) {
      return product.seller_info?.username || product.seller_name || '匿名用户'
    },

    // 获取卖家评分
    getSellerRating(product) {
      return product.seller_info?.rating || 0
    },

    // 获取简短描述
    getShortDescription(description) {
      if (!description) return '暂无描述'
      return description.length > 50 ? description.substring(0, 50) + '...' : description
    },

    // 获取成色标签类型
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
    
    // 格式化时间
    formatTime(timeString) {
      if (!timeString) return ''
      try {
        const date = new Date(timeString)
        const now = new Date()
        const diff = now - date
        
        if (diff < 24 * 60 * 60 * 1000) {
          return date.toLocaleTimeString('zh-CN', { 
            hour: '2-digit', 
            minute: '2-digit' 
          })
        }
        
        if (date.getFullYear() === now.getFullYear()) {
          return date.toLocaleDateString('zh-CN', { 
            month: '2-digit', 
            day: '2-digit' 
          })
        }
        
        return date.toLocaleDateString('zh-CN')
      } catch (error) {
        return ''
      }
    }
  },
  mounted() {
    this.loadProducts()
    
    // 监听商品发布事件，当有新商品发布时刷新列表
    window.addEventListener('productPublished', this.loadProducts)
    
    // 将当前实例暴露给全局，供发布页面调用
    window.homePageRef = this
  },
  beforeUnmount() {
    // 清理事件监听器
    window.removeEventListener('productPublished', this.loadProducts)
    window.homePageRef = null
    
    // 清理图片URL
    if (this.searchImage && this.searchImage.url) {
      URL.revokeObjectURL(this.searchImage.url)
    }
  }
}
</script>

<style scoped>
.home-page-wrapper {
  min-height: 100vh;
  background-color: #f5f7fa;
  overflow-y: auto;
  padding: 0;
}

.home-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
  min-height: calc(100vh - 140px);
}

.welcome-card {
  margin-bottom: 20px;
  border: none;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.welcome-content {
  text-align: center;
  padding: 40px 20px;
  color: white;
}

.welcome-content h2 {
  font-size: 32px;
  margin-bottom: 15px;
  font-weight: 600;
}

.welcome-desc {
  font-size: 18px;
  margin-bottom: 30px;
  opacity: 0.9;
}

.action-buttons {
  display: flex;
  gap: 15px;
  justify-content: center;
  flex-wrap: wrap;
}

.search-card {
  margin-bottom: 30px;
  border: none;
}

.search-content {
  padding: 10px 0;
}

.search-input-container {
  display: flex;
  gap: 10px;
  margin-bottom: 15px;
}

.search-input {
  flex: 1;
}

.search-button, .image-search-button {
  width: 120px;
}

.search-suggestions {
  margin-bottom: 15px;
  padding: 12px;
  background: #f8f9fa;
  border-radius: 8px;
  border: 1px solid #e9ecef;
}

.suggestion-title {
  font-size: 14px;
  color: #606266;
  margin-bottom: 8px;
  font-weight: 500;
}

.suggestion-items {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.suggestion-tag {
  cursor: pointer;
  transition: all 0.3s;
  border: 1px dashed #dcdfe6;
}

.suggestion-tag:hover {
  background-color: #409eff;
  color: white;
  transform: translateY(-1px);
  border-color: #409eff;
}

.hot-search {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 15px;
}

.hot-title {
  color: #606266;
  font-size: 14px;
  white-space: nowrap;
}

.keyword-tag {
  cursor: pointer;
  transition: all 0.3s;
}

.keyword-tag:hover {
  transform: translateY(-2px);
  box-shadow: 0 2px 8px rgba(64, 158, 255, 0.2);
}

/* 图片搜索对话框样式 */
.image-search-dialog {
  max-height: 70vh;
  overflow-y: auto;
}

.upload-section {
  margin-bottom: 20px;
}

.image-uploader {
  width: 100%;
}

.upload-area {
  border: 2px dashed #dcdfe6;
  border-radius: 6px;
  padding: 40px;
  text-align: center;
  cursor: pointer;
  transition: border-color 0.3s;
}

.upload-area:hover {
  border-color: #409eff;
}

.upload-icon {
  font-size: 48px;
  color: #c0c4cc;
  margin-bottom: 16px;
}

.upload-text {
  font-size: 16px;
  color: #606266;
  margin-bottom: 8px;
}

.upload-tip {
  font-size: 12px;
  color: #909399;
}

.image-preview {
  position: relative;
  border: 1px solid #dcdfe6;
  border-radius: 6px;
  padding: 20px;
  text-align: center;
}

.preview-image {
  width: 200px;
  height: 200px;
  border-radius: 4px;
  object-fit: cover;
}

.image-actions {
  margin-top: 16px;
  display: flex;
  gap: 10px;
  justify-content: center;
}

.recognition-section {
  margin: 20px 0;
}

.recognition-info {
  background: #f8f9fa;
  padding: 16px;
  border-radius: 6px;
}

.recognition-item {
  display: flex;
  align-items: center;
  margin-bottom: 12px;
}

.recognition-item:last-child {
  margin-bottom: 0;
}

.recognition-item .label {
  font-weight: 500;
  color: #606266;
  min-width: 80px;
}

.confidence {
  font-weight: 500;
}

.confidence.high {
  color: #67c23a;
}

.confidence.medium {
  color: #e6a23c;
}

.confidence.low {
  color: #f56c6c;
}

.search-results-section {
  margin: 20px 0;
}

.results-info {
  margin-bottom: 16px;
}

.results-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 16px;
}

.result-item {
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  padding: 12px;
  cursor: pointer;
  transition: all 0.3s;
}

.result-item:hover {
  border-color: #409eff;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
}

.result-image {
  width: 100%;
  height: 120px;
  border-radius: 4px;
  margin-bottom: 8px;
  object-fit: cover;
}

.result-info {
  text-align: center;
}

.result-title {
  font-size: 14px;
  font-weight: 500;
  color: #303133;
  margin-bottom: 4px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.result-price {
  font-size: 16px;
  font-weight: bold;
  color: #f56c6c;
  margin-bottom: 4px;
}

.result-category {
  font-size: 12px;
  color: #909399;
}

.loading-section {
  padding: 40px 0;
  text-align: center;
}

.loading-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.loading-icon {
  font-size: 48px;
  color: #409eff;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.empty-results {
  padding: 40px 0;
}

.products-section {
  margin-bottom: 30px;
  border: none;
}

.products-section .card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-actions {
  display: flex;
  gap: 10px;
  align-items: center;
}

.products-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
  padding: 10px 0;
  margin-bottom: 20px;
}

.product-card {
  cursor: pointer;
  transition: all 0.3s;
  border: none;
  overflow: hidden;
}

.product-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
}

.product-image {
  position: relative;
  width: 100%;
  height: 200px;
  overflow: hidden;
  border-radius: 8px 8px 0 0;
}

.product-image .image {
  width: 100%;
  height: 100%;
  transition: transform 0.3s;
  object-fit: cover;
}

.product-card:hover .product-image .image {
  transform: scale(1.05);
}

.image-error, .image-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #909399;
  background: #f5f7fa;
}

.image-error .el-icon, .image-loading .el-icon {
  font-size: 48px;
  margin-bottom: 8px;
}

.product-badges {
  position: absolute;
  top: 10px;
  right: 10px;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.view-count, .favorite-count {
  background: rgba(0, 0, 0, 0.6);
  color: white;
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 12px;
  display: flex;
  align-items: center;
  gap: 4px;
}

.product-info {
  padding: 15px;
}

.product-title {
  font-size: 16px;
  color: #303133;
  margin: 0 0 8px;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  font-weight: 600;
}

.product-description {
  font-size: 14px;
  color: #606266;
  margin: 0 0 12px;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.product-price-section {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.product-price {
  font-size: 20px;
  font-weight: bold;
  color: #f56c6c;
}

.original-price {
  font-size: 14px;
  color: #909399;
  text-decoration: line-through;
}

.product-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.condition-tag {
  font-size: 12px;
}

.product-category {
  font-size: 12px;
  color: #909399;
  background: #f5f7fa;
  padding: 2px 6px;
  border-radius: 3px;
}

.product-seller {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
  font-size: 12px;
  color: #666;
}

.seller-name {
  flex: 1;
}

.product-time {
  font-size: 12px;
  color: #909399;
  text-align: right;
}

.loading-state {
  padding: 40px 0;
}

.empty-state {
  padding: 40px 0;
}

/* 分页样式 */
.pagination-container {
  display: flex;
  justify-content: center;
  margin-top: 30px;
  padding: 20px 0;
}

.features-section {
  margin: 40px 0;
}

.feature-card {
  text-align: center;
  border: none;
  transition: transform 0.3s;
  height: 100%;
}

.feature-card:hover {
  transform: translateY(-5px);
}

.feature-icon {
  margin-bottom: 15px;
  color: #409eff;
}

.feature-card h3 {
  color: #303133;
  margin-bottom: 10px;
  font-size: 18px;
}

.feature-card p {
  color: #606266;
  line-height: 1.6;
  font-size: 14px;
}

.stats-card {
  border: none;
  margin-top: 30px;
}

.stats-content {
  padding: 20px 0;
}

.stat-item {
  text-align: center;
  padding: 20px 0;
}

.stat-value {
  font-size: 36px;
  font-weight: bold;
  color: #409eff;
  margin-bottom: 8px;
}

.stat-label {
  font-size: 14px;
  color: #606266;
}

@media (max-width: 768px) {
  .home-page-wrapper {
    padding: 0;
  }
  
  .home-container {
    padding: 10px;
    min-height: calc(100vh - 120px);
  }
  
  .welcome-content h2 {
    font-size: 24px;
  }
  
  .welcome-desc {
    font-size: 16px;
  }
  
  .action-buttons {
    flex-direction: column;
    align-items: center;
  }
  
  .action-buttons .el-button {
    width: 200px;
  }
  
  .search-content {
    padding: 5px 0;
  }
  
  .search-input-container {
    flex-direction: column;
  }
  
  .search-button, .image-search-button {
    width: 100%;
  }
  
  .search-suggestions {
    padding: 8px;
  }
  
  .suggestion-items {
    gap: 6px;
  }
  
  .hot-search {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
  
  /* 图片搜索响应式 */
  .results-list {
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  }

  .preview-image {
    width: 150px;
    height: 150px;
  }
  
  .products-grid {
    grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
    gap: 15px;
  }
  
  .product-image {
    height: 140px;
  }
  
  .product-title {
    font-size: 14px;
  }
  
  .product-price {
    font-size: 18px;
  }
  
  .product-meta {
    flex-direction: column;
    align-items: flex-start;
    gap: 5px;
  }
  
  .stat-value {
    font-size: 28px;
  }

  .pagination-container {
    padding: 15px 0;
  }
}
</style>