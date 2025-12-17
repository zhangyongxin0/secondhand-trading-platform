<template>
  <div class="search-page">
    <!-- 搜索框 -->
    <el-card class="search-box" shadow="hover">
      <div class="search-input-group">
        <el-input
          v-model="searchParams.keyword"
          placeholder="输入商品名称、描述等关键词..."
          size="large"
          class="search-input"
          @keyup.enter="handleSearch"
        >
          <template #prepend>
            <el-select v-model="searchParams.category_id" placeholder="全部分类" clearable>
              <el-option label="全部分类" value=""></el-option>
              <el-option label="图书资料" value="1"></el-option>
              <el-option label="数码产品" value="2"></el-option>
              <el-option label="生活用品" value="3"></el-option>
              <el-option label="服饰鞋包" value="4"></el-option>
              <el-option label="运动器材" value="5"></el-option>
              <el-option label="其他" value="6"></el-option>
            </el-select>
          </template>
          <template #append>
            <el-button type="primary" @click="handleSearch">
              <el-icon><Search /></el-icon>搜索
            </el-button>
          </template>
        </el-input>
      </div>

      <!-- 智能搜索提示 -->
      <div v-if="showSmartSearchHint" class="smart-search-hint">
        <el-alert
          title="智能搜索提示"
          :description="smartSearchHint"
          type="success"
          :closable="false"
          show-icon
        />
      </div>

      <!-- 图片搜索 -->
      <div class="image-search-section">
        <div class="image-upload-area">
          <el-upload
            class="image-upload"
            action="#"
            :show-file-list="false"
            :before-upload="beforeImageUpload"
            :http-request="handleImageSearch"
            accept="image/*"
          >
            <el-button type="success" :loading="imageSearchLoading" size="large">
              <el-icon><Picture /></el-icon>
              {{ imageSearchLoading ? 'AI识别中...' : '图片搜索' }}
            </el-button>
          </el-upload>
          <span class="image-search-tip">上传商品图片，AI智能识别并搜索相似商品</span>
        </div>
        
        <!-- 图片搜索结果展示 -->
        <div v-if="imageSearchResult" class="image-search-result">
          <div class="recognition-info">
            <h4>AI识别结果</h4>
            <div class="recognition-details">
              <p><strong>识别商品：</strong>{{ imageSearchResult.recognition.productName }}</p>
              <p><strong>商品分类：</strong>{{ imageSearchResult.recognition.category }}</p>
              <p><strong>可信度：</strong>
                <el-tag :type="getConfidenceTagType(imageSearchResult.recognition.confidenceType)" size="small">
                  {{ getConfidenceText(imageSearchResult.recognition.confidenceType) }}
                </el-tag>
              </p>
              <p><strong>搜索关键词：</strong>
                <el-tag
                  v-for="keyword in imageSearchResult.searchKeywords"
                  :key="keyword"
                  size="small"
                  style="margin-right: 5px; margin-bottom: 5px;"
                >
                  {{ keyword }}
                </el-tag>
              </p>
            </div>
          </div>
        </div>
      </div>

      <!-- 热门搜索 -->
      <div v-if="hotKeywords.length > 0" class="hot-keywords">
        <span class="hot-title">热门搜索：</span>
        <el-tag
          v-for="keyword in hotKeywords"
          :key="keyword"
          class="keyword-tag"
          @click="searchParams.keyword = keyword; handleSearch()"
        >
          {{ keyword }}
        </el-tag>
      </div>
    </el-card>

    <!-- 搜索结果 -->
    <div class="search-results">
      <!-- 搜索结果头部 -->
      <div class="results-header">
        <div class="results-info">
          <span v-if="searchResults.length > 0" class="results-count">
            找到 {{ totalCount }} 个商品
            <span v-if="searchType === 'image'" class="search-type-tag">
              <el-icon><Picture /></el-icon>
              图片搜索
            </span>
            <span v-if="matchedCategory" class="smart-search-tag">
              <el-icon><Star /></el-icon>
              智能匹配：{{ matchedCategory }}
            </span>
          </span>
          <span v-else-if="hasSearched" class="no-results">
            没有找到相关商品
          </span>
          <span v-else class="default-tip">
            请输入关键词搜索商品
          </span>
        </div>
        <div class="sort-options">
          <el-select v-model="searchParams.sort_by" placeholder="排序方式" @change="handleSearch">
            <el-option label="默认排序" value="default"></el-option>
            <el-option label="价格从低到高" value="price_asc"></el-option>
            <el-option label="价格从高到低" value="price_desc"></el-option>
            <el-option label="最新发布" value="newest"></el-option>
            <el-option label="最热收藏" value="popular"></el-option>
          </el-select>
        </div>
      </div>

      <!-- 商品列表 -->
      <div v-if="loading" class="loading-state">
        <el-skeleton :rows="6" animated />
      </div>

      <div v-else-if="searchResults.length > 0" class="products-grid">
        <el-card 
          v-for="product in searchResults" 
          :key="product.id"
          class="product-card"
          shadow="hover"
          @click="goToProductDetail(product.id)"
        >
          <div class="product-image">
            <div class="image-container">
              <el-icon v-if="!hasProductImage(product)" class="image-placeholder">
                <Picture />
              </el-icon>
              <el-image 
                v-else
                :src="getProductImage(product)"
                fit="cover"
                class="image"
              >
                <template #error>
                  <div class="image-error">
                    <el-icon><Picture /></el-icon>
                    <span>图片加载失败</span>
                  </div>
                </template>
              </el-image>
            </div>
            <!-- 图片搜索匹配度显示 -->
            <div v-if="product.matchScore" class="match-score">
              <el-tag type="success" size="small">
                匹配度: {{ Math.round(product.matchScore * 100) }}%
              </el-tag>
            </div>
          </div>
          <div class="product-info">
            <h3 class="product-title">{{ product.title }}</h3>
            <p class="product-description">{{ getShortDescription(product.description) }}</p>
            <div class="product-bottom">
              <span class="product-price">¥{{ product.price }}</span>
              <span class="product-condition">{{ getConditionText(product.condition) }}</span>
            </div>
            <div class="product-meta">
              <span class="product-category">{{ getCategoryName(product.category_id) }}</span>
              <span class="product-time">{{ formatTime(product.created_time) }}</span>
            </div>
            <div class="product-seller">
              <el-icon><User /></el-icon>
              {{ getSellerName(product) }}
            </div>
            <!-- 匹配原因 -->
            <div v-if="product.matchReason" class="match-reason">
              <el-text type="info" size="small">{{ product.matchReason }}</el-text>
            </div>
          </div>
        </el-card>
      </div>

      <!-- 空状态 -->
      <div v-else-if="hasSearched" class="empty-state">
        <el-empty description="没有找到相关商品">
          <div class="empty-suggestions">
            <p>建议：</p>
            <ul>
              <li>尝试其他关键词，如"教材"、"手机"、"篮球"等</li>
              <li>检查拼写是否正确</li>
              <li>尝试使用图片搜索功能</li>
              <li>浏览<a @click="$router.push('/')" class="link">全部商品</a></li>
            </ul>
          </div>
        </el-empty>
      </div>

      <!-- 分页 -->
      <div v-if="searchResults.length > 0 && totalCount > searchParams.page_size" class="pagination-container">
        <el-pagination
          v-model:current-page="searchParams.page"
          :page-size="searchParams.page_size"
          :total="totalCount"
          layout="total, prev, pager, next, jumper"
          @current-change="handlePageChange"
        />
      </div>
    </div>
  </div>
</template>

<script>
import { Search, Picture, User, Star } from '@element-plus/icons-vue'
import mockDataService from '@/services/mockDataService'
import { CATEGORY_MAPPING, CATEGORIES } from '@/utils/constants'

export default {
  name: 'SearchPage',
  components: {
    Search,
    Picture,
    User,
    Star
  },
  data() {
    return {
      searchParams: {
        keyword: '',
        category_id: '',
        sort_by: 'default',
        page: 1,
        page_size: 12
      },
      searchResults: [],
      totalCount: 0,
      loading: false,
      hasSearched: false,
      hotKeywords: ['教材', '手机', '电脑', '自行车', '耳机', '课本', '运动鞋', 'Java编程'],
      imageSearchLoading: false,
      searchType: 'keyword',
      searchKeyword: '',
      matchedCategory: '',
      showSmartSearchHint: false,
      smartSearchHint: '',
      imageSearchResult: null
    }
  },
  computed: {
    currentQuery() {
      return this.$route.query.keyword || ''
    },
    isSmartSearch() {
      return this.$route.query.smartSearch === 'true'
    }
  },
  watch: {
    '$route.query': {
      handler(newQuery) {
        if (newQuery.keyword) {
          this.searchParams.keyword = newQuery.keyword
          this.$nextTick(() => {
            this.performSearch()
          })
        }
      },
      immediate: true,
      deep: true
    }
  },
  methods: {
    async performSearch() {
      const keyword = this.searchParams.keyword.trim()
      if (!keyword && !this.searchParams.category_id) {
        if (this.hasSearched) {
          this.$message.warning('请输入搜索关键词或选择分类')
        }
        return
      }

      this.loading = true
      this.hasSearched = true
      this.searchType = 'keyword'
      this.imageSearchResult = null
      
      try {
        let allProducts = mockDataService.getAllProducts()
        this.searchResults = this.smartSearch(keyword, allProducts)
        
        if (this.searchResults.length === 0 && this.hasSearched) {
          this.$message.info('没有找到相关商品')
        }
        
      } catch (error) {
        console.error('搜索失败:', error)
        this.$message.error('搜索失败，请稍后重试')
        this.searchResults = []
        this.totalCount = 0
      } finally {
        this.loading = false
      }
    },

    smartSearch(keyword, products) {
      const lowerKeyword = keyword.toLowerCase()
      this.matchedCategory = ''
      this.showSmartSearchHint = false
      this.smartSearchHint = ''

      if (this.searchParams.category_id) {
        const filtered = products.filter(product => 
          product.category_id == this.searchParams.category_id
        )
        this.totalCount = filtered.length
        return this.applySorting(filtered)
      }

      const matchedCategoryIds = this.findMatchingCategories(lowerKeyword)
      
      if (matchedCategoryIds.length > 0 && this.isSmartSearch) {
        const category = CATEGORIES.find(cat => cat.category_id === matchedCategoryIds[0])
        this.matchedCategory = category ? category.category_name : ''
        
        const categoryResults = products.filter(product => 
          matchedCategoryIds.includes(product.category_id)
        )
        
        if (categoryResults.length > 0) {
          this.showSmartSearchHint = true
          this.smartSearchHint = `检测到您可能想搜索"${this.matchedCategory}"类商品，已为您展示相关结果`
          this.totalCount = categoryResults.length
          return this.applySorting(categoryResults)
        }
      }

      const keywordResults = products.filter(product => 
        product.title.toLowerCase().includes(lowerKeyword) ||
        (product.description && product.description.toLowerCase().includes(lowerKeyword)) ||
        this.getCategoryName(product.category_id).toLowerCase().includes(lowerKeyword)
      )
      
      this.totalCount = keywordResults.length
      return this.applySorting(keywordResults)
    },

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

    applySorting(products) {
      const sorted = [...products]
      switch (this.searchParams.sort_by) {
        case 'price_asc':
          return sorted.sort((a, b) => a.price - b.price)
        case 'price_desc':
          return sorted.sort((a, b) => b.price - a.price)
        case 'newest':
          return sorted.sort((a, b) => new Date(b.created_time) - new Date(a.created_time))
        case 'popular':
          return sorted.sort((a, b) => (b.favorite_count || 0) - (a.favorite_count || 0))
        default:
          return sorted
      }
    },

    handleSearch() {
      this.searchParams.page = 1
      this.performSearch()
    },

    beforeImageUpload(file) {
      const isImage = file.type.startsWith('image/')
      const isLt5M = file.size / 1024 / 1024 < 5

      if (!isImage) {
        this.$message.error('只能上传图片文件!')
        return false
      }
      if (!isLt5M) {
        this.$message.error('图片大小不能超过 5MB!')
        return false
      }
      return true
    },

    async handleImageSearch(options) {
      this.imageSearchLoading = true
      this.loading = true
      this.hasSearched = true
      this.searchType = 'image'
      this.searchParams.keyword = ''
      this.searchParams.page = 1

      try {
        const file = options.file
        
        // 动态导入AI服务
        const aiModule = await import('@/services/aiService')
        const aiService = aiModule.default
        
        // 调用图片搜索功能
        const searchResult = await aiService.searchByImage(file, mockDataService.getAllProducts())
        
        if (searchResult.success) {
          this.imageSearchResult = searchResult
          this.searchResults = searchResult.products
          this.totalCount = searchResult.totalMatches
          
          this.$message.success(`找到 ${searchResult.totalMatches} 个相关商品`)
        } else {
          this.$message.error(searchResult.message)
          this.searchResults = []
          this.totalCount = 0
        }
        
      } catch (error) {
        console.error('图片搜索失败:', error)
        this.$message.error('图片搜索失败，请重试')
        this.searchResults = []
        this.totalCount = 0
      } finally {
        this.imageSearchLoading = false
        this.loading = false
      }
    },

    // 获取置信度标签类型
    getConfidenceTagType(confidenceType) {
      const typeMap = {
        'high': 'success',
        'medium': 'warning',
        'low': 'info'
      }
      return typeMap[confidenceType] || 'info'
    },

    // 获取置信度文本
    getConfidenceText(confidenceType) {
      const textMap = {
        'high': '高可信度',
        'medium': '中等可信度', 
        'low': '低可信度'
      }
      return textMap[confidenceType] || '未知可信度'
    },

    hasProductImage(product) {
      const images = mockDataService.processProductImages(product)
      return images && images.length > 0 && images[0]
    },

    getProductImage(product) {
      const images = mockDataService.processProductImages(product)
      return images[0]
    },

    getShortDescription(description) {
      if (!description) return '暂无描述'
      return description.length > 50 ? description.substring(0, 50) + '...' : description
    },

    getSellerName(product) {
      return product.seller_info?.username || '匿名用户'
    },

    getConditionText(condition) {
      const conditionMap = {
        'new': '全新',
        'like_new': '九成新',
        'good': '八成新',
        'fair': '七成新',
        'poor': '六成新及以下',
        '全新': '全新',
        '九成新': '九成新',
        '七成新': '七成新',
        '五成新': '五成新'
      }
      return conditionMap[condition] || condition || '未知'
    },

    getCategoryName(categoryId) {
      return mockDataService.getCategoryName(categoryId)
    },

    goToProductDetail(productId) {
      if (productId) {
        this.$router.push(`/product/${productId}`)
      } else {
        this.$message.warning('商品ID无效')
      }
    },

    handlePageChange(page) {
      this.searchParams.page = page
      this.performSearch()
      window.scrollTo({ top: 0, behavior: 'smooth' })
    },

    resetSearch() {
      this.searchParams.keyword = ''
      this.searchParams.page = 1
      this.searchParams.category_id = ''
      this.searchParams.sort_by = 'default'
      this.searchResults = []
      this.totalCount = 0
      this.hasSearched = false
      this.searchType = 'keyword'
      this.searchKeyword = ''
      this.matchedCategory = ''
      this.showSmartSearchHint = false
      this.imageSearchResult = null
    },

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
    if (this.$route.query.keyword) {
      this.searchParams.keyword = this.$route.query.keyword
      setTimeout(() => {
        this.performSearch()
      }, 300)
    }
  }
}
</script>

<style scoped>
.search-page {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

.search-box {
  margin-bottom: 30px;
  border: none;
}

.search-input-group {
  margin-bottom: 15px;
}

.search-input {
  width: 100%;
}

.smart-search-hint {
  margin-bottom: 15px;
}

.smart-search-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-left: 10px;
  padding: 2px 8px;
  background: #f0f9ff;
  color: #1890ff;
  border-radius: 4px;
  font-size: 12px;
}

.image-search-section {
  margin-bottom: 15px;
}

.image-upload-area {
  display: flex;
  align-items: center;
  gap: 15px;
  margin-bottom: 15px;
  padding: 15px;
  background: #f8f9fa;
  border-radius: 4px;
}

.image-search-tip {
  font-size: 14px;
  color: #666;
}

.image-search-result {
  background: #f0f9ff;
  border-radius: 8px;
  padding: 16px;
  border: 1px solid #91d5ff;
  margin-top: 10px;
}

.recognition-info h4 {
  margin: 0 0 12px 0;
  color: #1890ff;
  font-size: 16px;
}

.recognition-details p {
  margin: 8px 0;
  color: #606266;
}

.recognition-details strong {
  color: #303133;
}

.hot-keywords {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.hot-title {
  color: #606266;
  font-size: 14px;
}

.keyword-tag {
  cursor: pointer;
  transition: all 0.3s;
}

.keyword-tag:hover {
  transform: translateY(-2px);
  box-shadow: 0 2px 8px rgba(64, 158, 255, 0.2);
}

.search-results {
  min-height: 400px;
}

.results-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding: 0 10px;
}

.results-count {
  font-size: 16px;
  color: #303133;
  font-weight: 500;
}

.search-type-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-left: 10px;
  padding: 2px 8px;
  background: #e6f7ff;
  color: #1890ff;
  border-radius: 4px;
  font-size: 12px;
}

.no-results, .default-tip {
  font-size: 16px;
  color: #909399;
}

.products-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
  margin-bottom: 30px;
}

.product-card {
  cursor: pointer;
  transition: all 0.3s;
  border: none;
  height: 100%;
}

.product-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
}

.product-image {
  position: relative;
  width: 100%;
  height: 200px;
  overflow: hidden;
  border-radius: 4px;
}

.image-container {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f5f7fa;
}

.image-placeholder {
  font-size: 48px;
  color: #909399;
}

.product-image .image {
  width: 100%;
  height: 100%;
}

.image-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #909399;
  background: #f5f7fa;
}

.image-error .el-icon {
  font-size: 48px;
  margin-bottom: 8px;
}

.match-score {
  position: absolute;
  top: 10px;
  right: 10px;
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

.product-bottom {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.product-price {
  font-size: 18px;
  font-weight: bold;
  color: #f56c6c;
}

.product-condition {
  padding: 2px 8px;
  background: #f0f9ff;
  color: #409eff;
  border-radius: 3px;
  font-size: 12px;
}

.product-meta {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: #909399;
  margin-bottom: 8px;
}

.product-category {
  background: #f0f9ff;
  padding: 2px 6px;
  border-radius: 3px;
}

.product-seller {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: #666;
}

.match-reason {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid #f0f0f0;
}

.loading-state {
  padding: 40px 0;
}

.empty-state {
  padding: 60px 0;
}

.empty-suggestions {
  text-align: left;
  color: #606266;
  margin-top: 15px;
}

.empty-suggestions p {
  margin-bottom: 8px;
  font-weight: 500;
}

.empty-suggestions ul {
  margin: 0;
  padding-left: 20px;
}

.empty-suggestions li {
  margin-bottom: 4px;
}

.link {
  color: #409eff;
  cursor: pointer;
  text-decoration: none;
}

.link:hover {
  text-decoration: underline;
}

.pagination-container {
  display: flex;
  justify-content: center;
  margin-top: 30px;
}

@media (max-width: 768px) {
  .search-page {
    padding: 10px;
  }
  
  .results-header {
    flex-direction: column;
    gap: 10px;
    align-items: flex-start;
  }
  
  .image-upload-area {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .products-grid {
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
    gap: 15px;
  }
  
  .product-image {
    height: 120px;
  }
  
  .hot-keywords {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .product-title {
    font-size: 14px;
  }
  
  .product-description {
    font-size: 12px;
  }
}
</style>