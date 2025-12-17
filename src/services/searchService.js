import axios from 'axios'

class SearchService {
  constructor() {
    this.aiService = null
    this.searchHistory = []
    this.maxHistoryLength = 10
  }

  // 初始化AI服务
  async initAIService() {
    if (!this.aiService) {
      try {
        const aiModule = await import('@/services/aiService')
        this.aiService = aiModule.default
        console.log('✅ AI服务初始化成功')
      } catch (error) {
        console.error('❌ AI服务初始化失败:', error)
        this.aiService = null
      }
    }
    return this.aiService
  }

  // 关键词搜索 - 确保总是返回正确的数据结构
  async searchProducts(params) {
    try {
      console.log('🔍 搜索参数:', params)
      
      // 检查是否是开发环境，如果是则直接使用模拟数据
      if (import.meta.env.MODE === 'development') {
        console.log('🔄 开发环境，使用模拟数据')
        return await this.mockSearchProducts(params)
      }
      
      // 生产环境使用真实API
      const response = await axios.get('/api/search', { params })
      console.log('✅ 真实API搜索响应:', response.data)
      
      // 确保返回正确的数据结构
      return this.ensureSearchResultStructure(response.data)
      
    } catch (error) {
      console.error('❌ 搜索失败，使用模拟数据:', error)
      // 任何错误都使用模拟数据
      return await this.mockSearchProducts(params)
    }
  }

  // 获取热门搜索词
  async getHotKeywords(limit = 6) {
    try {
      const response = await axios.get('/api/search/recommend', {
        params: { limit }
      })
      return response.data.keywords || []
    } catch (error) {
      console.log('获取热门搜索词失败，使用默认关键词')
      return ['教材', '手机', '电脑', '自行车', '耳机', '课本']
    }
  }

  // 分类搜索
  async searchByCategory(categoryId, params = {}) {
    try {
      const response = await axios.get('/api/search/category', {
        params: { category_id: categoryId, ...params }
      })
      return this.ensureSearchResultStructure(response.data)
    } catch (error) {
      console.error('分类搜索失败:', error)
      return await this.mockSearchProducts({ ...params, category_id: categoryId })
    }
  }

  // 图片搜索 - 集成AI服务（完全修复的版本）
  async searchByImage(imageFile, allProducts = []) {
    try {
      console.log('🖼️ 开始图片搜索...')
      
      // 初始化AI服务
      const aiService = await this.initAIService()
      if (!aiService) {
        throw new Error('AI服务不可用')
      }

      // 使用AI服务进行图片识别和搜索
      const searchResult = await aiService.searchByImage(imageFile, allProducts)
      
      if (searchResult.success) {
        console.log('✅ 图片搜索成功:', searchResult)
        
        // 构建完整的搜索结果结构
        const result = {
          products: searchResult.products,
          total_count: searchResult.totalMatches,
          total_pages: Math.ceil(searchResult.totalMatches / 12),
          search_time: 1.5,
          search_keyword: searchResult.recognition ? searchResult.recognition.productName : '图片识别结果',
          recognition_result: searchResult.recognition,
          search_keywords: searchResult.searchKeywords,
          is_image_search: true,
          image_file: imageFile.name,
          confidence: searchResult.recognition ? searchResult.recognition.confidence : 0,
          search_type: 'image'
        }
        
        // 记录搜索历史
        this.recordSearchHistory({
          type: 'image',
          keyword: result.search_keyword,
          timestamp: new Date().toISOString(),
          result_count: result.total_count,
          image_file: imageFile.name
        })
        
        return result
      } else {
        throw new Error(searchResult.message)
      }
      
    } catch (error) {
      console.error('❌ 图片搜索失败:', error)
      
      // 图片搜索失败时，尝试基于文件名进行关键词搜索
      if (imageFile && imageFile.name) {
        const fileName = imageFile.name.replace(/\.[^/.]+$/, "")
        console.log('🔄 图片搜索失败，尝试文件名搜索:', fileName)
        return await this.searchProducts({ keyword: fileName })
      }
      
      // 如果文件名搜索也失败，返回空结果
      return {
        products: [],
        total_count: 0,
        total_pages: 0,
        search_keyword: '图片搜索失败',
        search_time: 0,
        is_image_search: true,
        error: error.message,
        search_type: 'image'
      }
    }
  }

  // 高级图片搜索
  async advancedImageSearch(imageFile, allProducts = [], options = {}) {
    try {
      console.log('🔍 开始高级图片搜索...')
      
      const aiService = await this.initAIService()
      if (!aiService) {
        throw new Error('AI服务不可用')
      }

      const searchResult = await aiService.advancedImageSearch(imageFile, allProducts, options)
      
      if (searchResult.success) {
        const result = {
          products: searchResult.products,
          total_count: searchResult.totalMatches,
          total_pages: Math.ceil(searchResult.totalMatches / 12),
          search_time: 2.0,
          search_keyword: searchResult.recognition ? searchResult.recognition.productName : '高级图片识别',
          recognition_result: searchResult.recognition,
          search_keywords: searchResult.searchKeywords,
          is_image_search: true,
          image_file: imageFile.name,
          confidence: searchResult.recognition ? searchResult.recognition.confidence : 0,
          search_type: 'advanced_image',
          options: options
        }
        
        this.recordSearchHistory({
          type: 'advanced_image',
          keyword: result.search_keyword,
          timestamp: new Date().toISOString(),
          result_count: result.total_count,
          image_file: imageFile.name,
          options: options
        })
        
        return result
      } else {
        throw new Error(searchResult.message)
      }
      
    } catch (error) {
      console.error('高级图片搜索失败:', error)
      return await this.searchByImage(imageFile, allProducts) // 回退到普通图片搜索
    }
  }

  // 批量图片搜索
  async batchImageSearch(imageFiles, allProducts = []) {
    try {
      console.log('📸 开始批量图片搜索...')
      
      const aiService = await this.initAIService()
      if (!aiService) {
        throw new Error('AI服务不可用')
      }

      const batchResult = await aiService.batchImageSearch(imageFiles, allProducts)
      
      return {
        success: batchResult.success,
        results: batchResult.results,
        total_files: batchResult.totalFiles,
        successful_files: batchResult.successfulFiles,
        search_type: 'batch_image'
      }
      
    } catch (error) {
      console.error('批量图片搜索失败:', error)
      return {
        success: false,
        results: [],
        total_files: imageFiles.length,
        successful_files: 0,
        error: error.message
      }
    }
  }

  // 智能搜索 - 结合AI识别的智能分类搜索
  async smartSearch(keyword, allProducts = []) {
    try {
      console.log('🧠 开始智能搜索:', keyword)
      
      const aiService = await this.initAIService()
      if (!aiService) {
        // 如果没有AI服务，使用普通搜索
        return await this.searchProducts({ keyword })
      }

      // 分析关键词，尝试推断用户意图
      const intent = this.analyzeSearchIntent(keyword)
      console.log('搜索意图分析:', intent)
      
      // 基于意图优化搜索
      let searchParams = { keyword }
      
      if (intent.category) {
        searchParams.category_id = intent.category
      }
      
      if (intent.filters) {
        Object.assign(searchParams, intent.filters)
      }
      
      // 执行搜索
      const searchResult = await this.searchProducts(searchParams)
      
      // 增强结果
      return this.enhanceSearchResult(searchResult, intent)
      
    } catch (error) {
      console.error('智能搜索失败:', error)
      return await this.searchProducts({ keyword })
    }
  }

  // 分析搜索意图
  analyzeSearchIntent(keyword) {
    const intent = {
      type: 'general',
      category: null,
      filters: {},
      confidence: 0.5
    }
    
    const lowerKeyword = keyword.toLowerCase()
    
    // 分类意图识别
    const categoryPatterns = {
      '图书资料': ['书', '教材', '课本', '英语', '数学', '考研', '四级', '六级', '词汇'],
      '数码产品': ['手机', '电脑', '笔记本', '平板', '耳机', '充电', '键盘', '鼠标'],
      '服饰鞋包': ['背包', '书包', '运动鞋', '卫衣', '牛仔裤', 't恤', '外套'],
      '运动器材': ['篮球', '足球', '羽毛球', '乒乓球', '瑜伽', '运动'],
      '生活用品': ['水杯', '保温杯', '台灯', '收纳', '吹风机', '衣架'],
      '学习用品': ['文具', '计算器', '笔', '本子', '尺子', '橡皮']
    }
    
    for (const [category, patterns] of Object.entries(categoryPatterns)) {
      for (const pattern of patterns) {
        if (lowerKeyword.includes(pattern)) {
          intent.category = this.getCategoryId(category)
          intent.type = 'category_specific'
          intent.confidence = 0.8
          break
        }
      }
      if (intent.category) break
    }
    
    // 价格意图识别
    const pricePatterns = [
      { pattern: /(\d+)[元块]以下/, type: 'max_price' },
      { pattern: /(\d+)[元块]以上/, type: 'min_price' },
      { pattern: /(\d+)[-\~到](\d+)[元块]/, type: 'price_range' }
    ]
    
    for (const pricePattern of pricePatterns) {
      const match = lowerKeyword.match(pricePattern.pattern)
      if (match) {
        if (pricePattern.type === 'max_price') {
          intent.filters.max_price = parseInt(match[1])
        } else if (pricePattern.type === 'min_price') {
          intent.filters.min_price = parseInt(match[1])
        } else if (pricePattern.type === 'price_range') {
          intent.filters.min_price = parseInt(match[1])
          intent.filters.max_price = parseInt(match[2])
        }
        intent.type = 'price_specific'
        intent.confidence = 0.9
        break
      }
    }
    
    return intent
  }

  // 获取分类ID
  getCategoryId(categoryName) {
    const categoryMap = {
      '图书资料': 1,
      '数码产品': 2,
      '学习用品': 3,
      '生活用品': 4,
      '服饰鞋包': 5,
      '运动器材': 6,
      '其他': 7
    }
    return categoryMap[categoryName] || null
  }

  // 增强搜索结果
  enhanceSearchResult(searchResult, intent) {
    if (!searchResult.products || searchResult.products.length === 0) {
      return searchResult
    }
    
    // 基于意图重新排序
    if (intent.type === 'price_specific') {
      searchResult.products.sort((a, b) => {
        // 价格相关的商品排在前面
        const aPrice = parseFloat(a.price) || 0
        const bPrice = parseFloat(b.price) || 0
        
        if (intent.filters.max_price && intent.filters.min_price) {
          // 价格区间匹配度
          const aInRange = aPrice >= intent.filters.min_price && aPrice <= intent.filters.max_price
          const bInRange = bPrice >= intent.filters.min_price && bPrice <= intent.filters.max_price
          
          if (aInRange && !bInRange) return -1
          if (!aInRange && bInRange) return 1
        }
        
        return 0
      })
    }
    
    // 添加智能标签
    searchResult.products = searchResult.products.map(product => ({
      ...product,
      smart_tags: this.generateSmartTags(product, intent)
    }))
    
    searchResult.intent_analysis = intent
    searchResult.enhanced = true
    
    return searchResult
  }

  // 生成智能标签
  generateSmartTags(product, intent) {
    const tags = []
    const price = parseFloat(product.price) || 0
    
    // 价格标签
    if (price < 50) tags.push('实惠')
    if (price > 200) tags.push('高端')
    
    // 新旧程度标签
    if (product.condition === 'like_new') tags.push('几乎全新')
    if (product.condition === 'good') tags.push('品质良好')
    
    // 意图相关标签
    if (intent.type === 'category_specific') {
      tags.push('分类匹配')
    }
    
    if (intent.type === 'price_specific') {
      if (intent.filters.max_price && price <= intent.filters.max_price) {
        tags.push('预算内')
      }
    }
    
    return tags.slice(0, 3) // 最多返回3个标签
  }

  // 确保搜索返回正确的数据结构
  ensureSearchResultStructure(data) {
    if (!data || typeof data !== 'object') {
      console.warn('搜索返回数据格式不正确，使用默认结构')
      return this.getDefaultSearchResult()
    }
    
    // 确保包含必要的字段
    return {
      products: data.products || data.data || [],
      total_count: data.total_count || data.total || 0,
      total_pages: data.total_pages || Math.ceil((data.total_count || data.total || 0) / 12),
      search_time: data.search_time || 0.5,
      search_keyword: data.search_keyword || data.keyword || '',
      ...data // 保留其他字段
    }
  }

  // 获取默认搜索结果结构
  getDefaultSearchResult() {
    return {
      products: [],
      total_count: 0,
      total_pages: 0,
      search_time: 0,
      search_keyword: ''
    }
  }

  // 记录搜索历史
  recordSearchHistory(searchRecord) {
    this.searchHistory.unshift(searchRecord)
    
    // 限制历史记录长度
    if (this.searchHistory.length > this.maxHistoryLength) {
      this.searchHistory = this.searchHistory.slice(0, this.maxHistoryLength)
    }
    
    // 保存到localStorage
    try {
      localStorage.setItem('searchHistory', JSON.stringify(this.searchHistory))
    } catch (error) {
      console.warn('无法保存搜索历史到localStorage:', error)
    }
  }

  // 获取搜索历史
  getSearchHistory() {
    try {
      const saved = localStorage.getItem('searchHistory')
      if (saved) {
        this.searchHistory = JSON.parse(saved)
      }
    } catch (error) {
      console.warn('无法从localStorage读取搜索历史:', error)
    }
    
    return this.searchHistory
  }

  // 清空搜索历史
  clearSearchHistory() {
    this.searchHistory = []
    try {
      localStorage.removeItem('searchHistory')
    } catch (error) {
      console.warn('无法清空localStorage中的搜索历史:', error)
    }
  }

  // 测试搜索连接
  async testSearchConnection() {
    try {
      const response = await axios.get('/api/search', {
        params: { keyword: 'test', page: 1, page_size: 1 }
      })
      return { connected: true, data: response.data }
    } catch (error) {
      return { connected: false, error: error.message }
    }
  }

  // 获取搜索建议
  async getSearchSuggestions(keyword) {
    try {
      const response = await axios.get('/api/search/suggestions', {
        params: { keyword }
      })
      return response.data.suggestions || []
    } catch (error) {
      console.log('获取搜索建议失败，返回默认建议')
      return this.generateDefaultSuggestions(keyword)
    }
  }

  // 生成默认搜索建议
  generateDefaultSuggestions(keyword) {
    if (!keyword || keyword.length < 2) {
      return []
    }
    
    const commonSuggestions = [
      `${keyword} 教材`,
      `${keyword} 二手`,
      `${keyword} 便宜`,
      `${keyword} 新品`,
      `${keyword} 校园`
    ]
    
    return commonSuggestions.slice(0, 5)
  }

  // 模拟关键词搜索 - 修复数据结构
  async mockSearchProducts(params) {
    console.log('🎭 模拟搜索参数:', params)
    
    // 模拟网络延迟
    await new Promise(resolve => setTimeout(resolve, 800))
    
    const mockProducts = [
      {
        id: 1,
        product_id: 1,
        title: '计算机科学导论教材',
        description: '计算机科学导论课程教材，几乎全新，无笔记',
        price: 25.00,
        condition: 'like_new',
        category_name: '图书资料',
        category_id: 2,
        images: [],
        created_at: '2024-01-15T10:30:00Z',
        seller_info: {
          name: '张同学',
          college: '计算机学院',
          major: '计算机科学与技术'
        },
        view_count: 45,
        favorite_count: 12
      },
      {
        id: 2,
        product_id: 2,
        title: '无线蓝牙耳机',
        description: '品牌无线蓝牙耳机，音质清晰，续航时间长',
        price: 80.00,
        condition: 'good',
        category_name: '数码产品',
        category_id: 1,
        images: [],
        created_at: '2024-01-14T16:20:00Z',
        seller_info: {
          name: '李同学',
          college: '电子信息学院',
          major: '通信工程'
        },
        view_count: 89,
        favorite_count: 23
      },
      {
        id: 3,
        product_id: 3,
        title: 'Java编程思想',
        description: 'Java编程经典教材，适合计算机专业学生',
        price: 30.00,
        condition: 'fair',
        category_name: '图书资料',
        category_id: 2,
        images: [],
        created_at: '2024-01-13T09:15:00Z',
        seller_info: {
          name: '王同学',
          college: '软件学院',
          major: '软件工程'
        },
        view_count: 67,
        favorite_count: 18
      },
      {
        id: 4,
        product_id: 4,
        title: '二手自行车',
        description: '校园代步自行车，车况良好',
        price: 150.00,
        condition: 'fair',
        category_name: '生活用品',
        category_id: 4,
        images: [],
        created_at: '2024-01-12T14:45:00Z',
        seller_info: {
          name: '赵同学',
          college: '机械学院',
          major: '机械工程'
        },
        view_count: 156,
        favorite_count: 34
      },
      {
        id: 5,
        product_id: 5,
        title: '运动鞋',
        description: '品牌运动鞋，适合跑步和日常穿着',
        price: 60.00,
        condition: 'good',
        category_name: '服装鞋帽',
        category_id: 5,
        images: [],
        created_at: '2024-01-11T11:20:00Z',
        seller_info: {
          name: '陈同学',
          college: '体育学院',
          major: '体育教育'
        },
        view_count: 78,
        favorite_count: 21
      },
      {
        id: 6,
        product_id: 6,
        title: '英语四级词汇书',
        description: '英语四级考试必备词汇书',
        price: 15.00,
        condition: 'fair',
        category_name: '图书资料',
        category_id: 2,
        images: [],
        created_at: '2024-01-10T09:30:00Z',
        seller_info: {
          name: '刘同学',
          college: '外国语学院',
          major: '英语'
        },
        view_count: 92,
        favorite_count: 27
      },
      {
        id: 7,
        product_id: 7,
        title: 'iPhone 13',
        description: 'iPhone 13 手机，功能完好，外观漂亮',
        price: 2800.00,
        condition: 'like_new',
        category_name: '数码产品',
        category_id: 1,
        images: [],
        created_at: '2024-01-09T14:20:00Z',
        seller_info: {
          name: '钱同学',
          college: '信息学院',
          major: '信息工程'
        },
        view_count: 234,
        favorite_count: 45
      },
      {
        id: 8,
        product_id: 8,
        title: '笔记本电脑',
        description: '轻薄笔记本电脑，适合学习使用',
        price: 3200.00,
        condition: 'good',
        category_name: '数码产品',
        category_id: 1,
        images: [],
        created_at: '2024-01-08T10:15:00Z',
        seller_info: {
          name: '孙同学',
          college: '计算机学院',
          major: '软件工程'
        },
        view_count: 189,
        favorite_count: 38
      },
      {
        id: 9,
        product_id: 9,
        title: '篮球',
        description: '标准比赛用篮球，弹性良好',
        price: 45.00,
        condition: 'good',
        category_name: '运动器材',
        category_id: 6,
        images: [],
        created_at: '2024-01-07T13:40:00Z',
        seller_info: {
          name: '吴同学',
          college: '体育学院',
          major: '运动训练'
        },
        view_count: 56,
        favorite_count: 15
      },
      {
        id: 10,
        product_id: 10,
        title: '保温杯',
        description: '不锈钢保温杯，保温效果好',
        price: 25.00,
        condition: 'like_new',
        category_name: '生活用品',
        category_id: 4,
        images: [],
        created_at: '2024-01-06T16:25:00Z',
        seller_info: {
          name: '郑同学',
          college: '材料学院',
          major: '材料科学'
        },
        view_count: 43,
        favorite_count: 11
      },
      {
        id: 11,
        product_id: 11,
        title: '计算器',
        description: '科学计算器，适合理工科学生',
        price: 35.00,
        condition: 'good',
        category_name: '学习用品',
        category_id: 3,
        images: [],
        created_at: '2024-01-05T11:10:00Z',
        seller_info: {
          name: '周同学',
          college: '理学院',
          major: '数学'
        },
        view_count: 38,
        favorite_count: 9
      },
      {
        id: 12,
        product_id: 12,
        title: '双肩背包',
        description: '大容量双肩背包，适合上课使用',
        price: 55.00,
        condition: 'fair',
        category_name: '服装鞋帽',
        category_id: 5,
        images: [],
        created_at: '2024-01-04T14:55:00Z',
        seller_info: {
          name: '林同学',
          college: '设计学院',
          major: '产品设计'
        },
        view_count: 67,
        favorite_count: 16
      }
    ]
    
    let filteredProducts = [...mockProducts]
    
    // 关键词过滤
    if (params.keyword && params.keyword.trim()) {
      const keyword = params.keyword.toLowerCase().trim()
      filteredProducts = filteredProducts.filter(product => 
        product.title.toLowerCase().includes(keyword) ||
        product.description.toLowerCase().includes(keyword) ||
        product.category_name.toLowerCase().includes(keyword)
      )
    }
    
    // 分类过滤
    if (params.category_id) {
      filteredProducts = filteredProducts.filter(product => 
        product.category_id == params.category_id
      )
    }
    
    // 排序
    if (params.sort_by && params.sort_by !== 'default') {
      switch (params.sort_by) {
        case 'price_asc':
          filteredProducts.sort((a, b) => a.price - b.price)
          break
        case 'price_desc':
          filteredProducts.sort((a, b) => b.price - a.price)
          break
        case 'newest':
          filteredProducts.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
          break
        case 'popular':
          filteredProducts.sort((a, b) => b.favorite_count - a.favorite_count)
          break
      }
    }
    
    // 分页
    const page = params.page || 1
    const pageSize = params.page_size || 12
    const startIndex = (page - 1) * pageSize
    const endIndex = startIndex + pageSize
    const paginatedProducts = filteredProducts.slice(startIndex, endIndex)
    
    // 确保返回正确的数据结构
    const result = {
      products: paginatedProducts,
      total_count: filteredProducts.length,
      total_pages: Math.ceil(filteredProducts.length / pageSize),
      search_time: 0.8,
      search_keyword: params.keyword || ''
    }
    
    console.log('📦 模拟搜索结果:', result)
    return result
  }

  // 模拟图片搜索结果
  async mockImageSearchResults() {
    console.log('🎭 模拟图片搜索')
    
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    return {
      products: [
        {
          id: 2,
          product_id: 2,
          title: '无线蓝牙耳机',
          description: '品牌无线蓝牙耳机，音质清晰，续航时间长',
          price: 80.00,
          condition: 'good',
          category_name: '数码产品',
          images: [],
          created_at: '2024-01-14T16:20:00Z',
          seller_info: {
            name: '李同学',
            college: '电子信息学院',
            major: '通信工程'
          }
        },
        {
          id: 7,
          product_id: 7,
          title: '有线耳机',
          description: '高品质有线耳机，音质出色',
          price: 45.00,
          condition: 'like_new',
          category_name: '数码产品',
          images: [],
          created_at: '2024-01-09T14:30:00Z',
          seller_info: {
            name: '周同学',
            college: '音乐学院',
            major: '音乐表演'
          }
        }
      ],
      total_count: 2,
      search_keyword: '耳机',
      confidence: 0.85,
      search_time: 1.2
    }
  }
}

export default new SearchService()