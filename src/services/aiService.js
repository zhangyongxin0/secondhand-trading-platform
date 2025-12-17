import { BAIDU_AI_CONFIG, CATEGORY_MAPPING, validateAIConfig } from '@/utils/constants'

class AIService {
  constructor() {
    this.accessToken = null
    this.tokenExpireTime = null
    this.isConfigValid = validateAIConfig()
    this.useProxy = true
    console.log('AI服务初始化:', { 
      configValid: this.isConfigValid,
      useProxy: this.useProxy
    })
    
    // 增强的校园常见商品数据库（包含价格信息）
    this.campusProducts = [
      // 图书资料
      { name: '新视野大学英语', keywords: ['英语', 'english', '新视野', '大学英语'], confidence: 0.95, category: '图书资料', priceRange: { new: 45, used: 25 } },
      { name: 'C语言程序设计', keywords: ['c语言', '程序设计', '编程'], confidence: 0.92, category: '图书资料', priceRange: { new: 50, used: 30 } },
      { name: '高等数学', keywords: ['高数', '数学', '高等数学'], confidence: 0.90, category: '图书资料', priceRange: { new: 40, used: 22 } },
      { name: '考研政治', keywords: ['考研', '政治'], confidence: 0.88, category: '图书资料', priceRange: { new: 35, used: 18 } },
      { name: '四级词汇', keywords: ['四级', '词汇', 'cet4'], confidence: 0.85, category: '图书资料', priceRange: { new: 25, used: 12 } },
      { name: '六级真题', keywords: ['六级', 'cet6'], confidence: 0.83, category: '图书资料', priceRange: { new: 30, used: 15 } },
      { name: '数据结构', keywords: ['数据结构', '算法'], confidence: 0.82, category: '图书资料', priceRange: { new: 55, used: 32 } },
      { name: '计算机组成原理', keywords: ['计算机', '组成原理'], confidence: 0.80, category: '图书资料', priceRange: { new: 48, used: 28 } },
      
      // 数码产品
      { name: '笔记本电脑', keywords: ['电脑', '笔记本', 'laptop', 'macbook'], confidence: 0.88, category: '数码产品', priceRange: { new: 5999, used: 2999 } },
      { name: '智能手机', keywords: ['手机', 'iphone', '华为', '小米', 'oppo', 'vivo'], confidence: 0.85, category: '数码产品', priceRange: { new: 2999, used: 1299 } },
      { name: '无线耳机', keywords: ['耳机', 'airpods', '蓝牙耳机'], confidence: 0.82, category: '数码产品', priceRange: { new: 399, used: 199 } },
      { name: '平板电脑', keywords: ['平板', 'ipad'], confidence: 0.80, category: '数码产品', priceRange: { new: 2499, used: 1299 } },
      { name: '移动电源', keywords: ['充电宝', '移动电源'], confidence: 0.75, category: '数码产品', priceRange: { new: 99, used: 45 } },
      { name: 'U盘', keywords: ['u盘', 'usb'], confidence: 0.72, category: '数码产品', priceRange: { new: 59, used: 25 } },
      { name: '键盘', keywords: ['键盘', 'keyboard'], confidence: 0.70, category: '数码产品', priceRange: { new: 199, used: 89 } },
      { name: '鼠标', keywords: ['鼠标', 'mouse'], confidence: 0.68, category: '数码产品', priceRange: { new: 99, used: 45 } },
      
      // 运动器材
      { name: '篮球', keywords: ['篮球'], confidence: 0.80, category: '运动器材', priceRange: { new: 120, used: 60 } },
      { name: '羽毛球拍', keywords: ['羽毛球', '球拍'], confidence: 0.78, category: '运动器材', priceRange: { new: 150, used: 75 } },
      { name: '跑步鞋', keywords: ['跑鞋', '运动鞋'], confidence: 0.76, category: '运动器材', priceRange: { new: 299, used: 149 } },
      { name: '瑜伽垫', keywords: ['瑜伽', '瑜伽垫'], confidence: 0.72, category: '运动器材', priceRange: { new: 89, used: 45 } },
      { name: '足球', keywords: ['足球'], confidence: 0.70, category: '运动器材', priceRange: { new: 100, used: 50 } },
      { name: '乒乓球拍', keywords: ['乒乓球', '球拍'], confidence: 0.68, category: '运动器材', priceRange: { new: 80, used: 40 } },
      { name: '跳绳', keywords: ['跳绳'], confidence: 0.65, category: '运动器材', priceRange: { new: 25, used: 12 } },
      
      // 生活用品
      { name: '保温杯', keywords: ['水杯', '保温杯', '杯子'], confidence: 0.75, category: '生活用品', priceRange: { new: 89, used: 45 } },
      { name: '台灯', keywords: ['台灯', '灯'], confidence: 0.73, category: '生活用品', priceRange: { new: 99, used: 49 } },
      { name: '收纳箱', keywords: ['收纳', '箱子'], confidence: 0.70, category: '生活用品', priceRange: { new: 39, used: 19 } },
      { name: '吹风机', keywords: ['吹风', '吹风机'], confidence: 0.68, category: '生活用品', priceRange: { new: 129, used: 65 } },
      { name: '衣架', keywords: ['衣架'], confidence: 0.65, category: '生活用品', priceRange: { new: 15, used: 8 } },
      { name: '镜子', keywords: ['镜子'], confidence: 0.63, category: '生活用品', priceRange: { new: 29, used: 15 } },
      { name: '床上桌', keywords: ['床上桌', '小桌子'], confidence: 0.60, category: '生活用品', priceRange: { new: 59, used: 29 } },
      
      // 学习用品
      { name: '文具套装', keywords: ['文具', '笔袋', '文具盒'], confidence: 0.72, category: '学习用品', priceRange: { new: 25, used: 12 } },
      { name: '计算器', keywords: ['计算器'], confidence: 0.70, category: '学习用品', priceRange: { new: 89, used: 45 } },
      { name: '笔记本', keywords: ['本子', '记事本'], confidence: 0.65, category: '学习用品', priceRange: { new: 15, used: 8 } },
      { name: '钢笔', keywords: ['钢笔', '笔'], confidence: 0.63, category: '学习用品', priceRange: { new: 29, used: 15 } },
      { name: '铅笔', keywords: ['铅笔'], confidence: 0.60, category: '学习用品', priceRange: { new: 5, used: 2 } },
      { name: '橡皮', keywords: ['橡皮'], confidence: 0.58, category: '学习用品', priceRange: { new: 3, used: 1 } },
      { name: '尺子', keywords: ['尺子', '直尺'], confidence: 0.55, category: '学习用品', priceRange: { new: 8, used: 4 } },
      
      // 服饰鞋包
      { name: '双肩背包', keywords: ['背包', '书包', '双肩包', '背包'], confidence: 0.85, category: '服饰鞋包', priceRange: { new: 199, used: 99 } },
      { name: '单肩包', keywords: ['单肩包', '斜挎包'], confidence: 0.80, category: '服饰鞋包', priceRange: { new: 149, used: 75 } },
      { name: '运动鞋', keywords: ['运动鞋', '跑鞋', '球鞋'], confidence: 0.82, category: '服饰鞋包', priceRange: { new: 399, used: 199 } },
      { name: '休闲鞋', keywords: ['休闲鞋', '板鞋'], confidence: 0.78, category: '服饰鞋包', priceRange: { new: 299, used: 149 } },
      { name: '卫衣', keywords: ['卫衣', '运动服'], confidence: 0.75, category: '服饰鞋包', priceRange: { new: 159, used: 79 } },
      { name: '牛仔裤', keywords: ['牛仔裤', '裤子'], confidence: 0.73, category: '服饰鞋包', priceRange: { new: 129, used: 65 } },
      { name: 'T恤', keywords: ['t恤', '短袖'], confidence: 0.70, category: '服饰鞋包', priceRange: { new: 79, used: 39 } },
      { name: '外套', keywords: ['外套', '夹克'], confidence: 0.68, category: '服饰鞋包', priceRange: { new: 199, used: 99 } }
    ]

    // 描述润色模板库
    this.descriptionTemplates = {
      '图书资料': [
        "这本{condition}{productName}保存完好，内容清晰无缺页，{detail}适合{target}使用，是学习的良师益友。",
        "{condition}{productName}，{detail}内页整洁，重点标注清晰，{advantage}欢迎需要的同学联系。",
        "出{condition}{productName}，{detail}知识体系完整，{advantage}价格实惠，支持校内交易。"
      ],
      '数码产品': [
        "这款{condition}{productName}性能稳定，{detail}功能齐全，{advantage}适合{target}使用，性价比很高。",
        "{condition}{productName}，{detail}运行流畅，{advantage}保养得当，支持验货，欢迎咨询。",
        "转让{condition}{productName}，{detail}使用顺手，{advantage}无拆无修，学生党首选。"
      ],
      '服饰鞋包': [
        "这件{condition}{productName}款式时尚，{detail}穿戴舒适，{advantage}适合{target}场合，百搭实用。",
        "{condition}{productName}，{detail}质感优良，{advantage}保养精心，喜欢的同学不要错过。",
        "出{condition}{productName}，{detail}设计简洁，{advantage}质量可靠，校园生活必备。"
      ],
      '运动器材': [
        "这个{condition}{productName}质量可靠，{detail}使用顺手，{advantage}适合{target}锻炼，保持健康活力。",
        "{condition}{productName}，{detail}功能完好，{advantage}维护良好，运动爱好者首选。",
        "转让{condition}{productName}，{detail}操作简单，{advantage}耐用性强，让运动更轻松。"
      ],
      '生活用品': [
        "这件{condition}{productName}实用性强，{detail}使用方便，{advantage}适合{target}使用，提升生活品质。",
        "{condition}{productName}，{detail}设计合理，{advantage}保养得当，宿舍生活好帮手。",
        "出{condition}{productName}，{detail}功能完善，{advantage}性价比高，让校园生活更舒适。"
      ],
      '学习用品': [
        "这款{condition}{productName}学习必备，{detail}使用顺手，{advantage}适合{target}使用，助力学业进步。",
        "{condition}{productName}，{detail}质量上乘，{advantage}维护良好，学习效率倍增。",
        "转让{condition}{productName}，{detail}实用性强，{advantage}价格实惠，学生党福利。"
      ],
      '其他': [
        "这件{condition}{productName}品质优良，{detail}功能正常，{advantage}适合{target}使用，物超所值。",
        "{condition}{productName}，{detail}状态良好，{advantage}保养精心，欢迎需要的同学联系。",
        "出{condition}{productName}，{detail}实用耐用，{advantage}价格合理，支持校内交易。"
      ]
    }

    // 描述细节词库
    this.detailWords = {
      '图书资料': ['笔记清晰', '无涂鸦', '页面整洁', '内容完整', '知识点全面'],
      '数码产品': ['运行流畅', '反应灵敏', '续航良好', '屏幕完好', '音质清晰'],
      '服饰鞋包': ['面料舒适', '版型正', '颜色正', '做工精细', '款式新颖'],
      '运动器材': ['弹性好', '手感舒适', '耐用性强', '安全性高', '操作简单'],
      '生活用品': ['实用性强', '设计人性化', '易于清洁', '收纳方便', '使用安全'],
      '学习用品': ['书写流畅', '精准度高', '耐用性好', '使用舒适', '设计合理'],
      '其他': ['功能完善', '质量可靠', '使用方便', '维护简单', '性价比高']
    }

    // 优势词库
    this.advantageWords = {
      '图书资料': ['考点覆盖全面', '例题解析详细', '备考资料丰富', '学习效率高'],
      '数码产品': ['性能稳定可靠', '操作简单易用', '携带方便轻巧', '兼容性强'],
      '服饰鞋包': ['百搭不过时', '穿着舒适透气', '耐磨耐穿', '时尚潮流'],
      '运动器材': ['锻炼效果好', '安全系数高', '适合多种场景', '专业品质'],
      '生活用品': ['提升生活品质', '实用性强', '节省空间', '美观大方'],
      '学习用品': ['提高学习效率', '精准度高', '经久耐用', '使用便捷'],
      'other': ['物超所值', '实用性强', '品质保证', '使用放心']
    }

    // 目标用户词库
    this.targetUsers = {
      '图书资料': ['考研备考', '课程学习', '自学提升', '复习巩固'],
      '数码产品': ['学习办公', '娱乐休闲', '日常使用', '专业需求'],
      '服饰鞋包': ['日常穿搭', '运动健身', '上课出行', '聚会场合'],
      '运动器材': ['日常锻炼', '专业训练', '健身减肥', '体育课程'],
      '生活用品': ['宿舍生活', '日常使用', '收纳整理', '个人护理'],
      '学习用品': ['课堂笔记', '作业练习', '考试备考', '日常学习'],
      'other': ['日常使用', '学习工作', '生活所需', '个人爱好']
    }

    // 价格系数映射（根据成色调整价格）
    this.conditionPriceFactors = {
      '全新': 1.0,
      '九成新': 0.7,
      '八成新': 0.6,
      '七成新': 0.5,
      '六成新及以下': 0.4
    }
  }

  // ==================== 新增价格智能识别功能 ====================

  // 智能价格识别
  async recognizeProductPrice(imageFile, productInfo = {}) {
    try {
      console.log('开始智能价格识别...', { productInfo });

      // 首先识别商品
      const recognitionResult = await this.recognizeProduct(imageFile);
      
      // 基于识别结果计算智能价格
      const smartPrice = this.calculateSmartPrice(recognitionResult, productInfo.condition);
      
      return {
        success: true,
        recognizedProduct: recognitionResult.productName,
        recognizedCategory: recognitionResult.category,
        confidence: recognitionResult.confidence,
        suggestedPrice: smartPrice.price,
        priceRange: smartPrice.range,
        explanation: smartPrice.explanation,
        recognitionResult: recognitionResult
      };
      
    } catch (error) {
      console.error('价格识别失败:', error);
      return {
        success: false,
        suggestedPrice: 0,
        explanation: '价格识别失败，请手动设置价格',
        error: error.message
      };
    }
  }

  // 计算智能价格
  calculateSmartPrice(recognitionResult, condition = '九成新') {
    const productName = recognitionResult.productName;
    const category = recognitionResult.category;
    const confidence = recognitionResult.confidence;
    
    console.log('计算智能价格:', { productName, category, condition, confidence });

    // 1. 尝试在商品库中查找匹配的商品
    const matchedProduct = this.findProductInDatabase(productName, category);
    
    let basePrice = 0;
    let priceRange = { min: 0, max: 0 };
    let explanation = '';

    if (matchedProduct) {
      // 使用商品库中的价格范围
      const conditionFactor = this.conditionPriceFactors[condition] || 0.6;
      basePrice = matchedProduct.priceRange.used * conditionFactor;
      priceRange = {
        min: Math.round(matchedProduct.priceRange.used * conditionFactor * 0.8),
        max: Math.round(matchedProduct.priceRange.used * conditionFactor * 1.2)
      };
      explanation = `基于${matchedProduct.name}的市场行情和${condition}状况建议`;
    } else {
      // 2. 基于类别和置信度估算价格
      basePrice = this.estimatePriceByCategory(category, confidence);
      priceRange = {
        min: Math.round(basePrice * 0.7),
        max: Math.round(basePrice * 1.3)
      };
      explanation = `基于${category}类别和识别可信度估算`;
    }

    // 3. 应用成色系数
    const conditionFactor = this.conditionPriceFactors[condition] || 0.6;
    const finalPrice = Math.round(basePrice * conditionFactor);

    // 4. 调整价格到合理的区间
    const adjustedPrice = this.adjustToReasonablePrice(finalPrice, category);

    console.log('智能价格计算结果:', {
      basePrice,
      conditionFactor,
      finalPrice,
      adjustedPrice,
      explanation
    });

    return {
      price: adjustedPrice,
      range: priceRange,
      explanation: explanation
    };
  }

  // 在商品库中查找匹配的商品
  findProductInDatabase(productName, category) {
    const lowerProductName = productName.toLowerCase();
    
    // 精确匹配
    for (const product of this.campusProducts) {
      if (product.name === productName || 
          product.keywords.some(keyword => lowerProductName.includes(keyword))) {
        return product;
      }
    }

    // 类别匹配
    const categoryProducts = this.campusProducts.filter(p => p.category === category);
    if (categoryProducts.length > 0) {
      // 返回该类别的平均价格商品
      return categoryProducts[Math.floor(categoryProducts.length / 2)];
    }

    return null;
  }

  // 基于类别估算价格
  estimatePriceByCategory(category, confidence) {
    const categoryBasePrices = {
      '图书资料': 25,
      '数码产品': 800,
      '服饰鞋包': 80,
      '运动器材': 60,
      '生活用品': 35,
      '学习用品': 15,
      '其他': 50
    };

    let basePrice = categoryBasePrices[category] || 50;
    
    // 根据置信度调整价格（置信度越高，价格越精确）
    if (confidence > 0.8) {
      // 高置信度，价格变化范围小
      basePrice = basePrice * (0.9 + confidence * 0.2);
    } else if (confidence > 0.5) {
      // 中等置信度，价格变化范围中等
      basePrice = basePrice * (0.7 + confidence * 0.6);
    } else {
      // 低置信度，价格变化范围大
      basePrice = basePrice * (0.5 + confidence * 1.0);
    }

    return Math.round(basePrice);
  }

  // 调整到合理价格
  adjustToReasonablePrice(price, category) {
    // 确保价格在合理范围内
    const categoryConstraints = {
      '图书资料': { min: 5, max: 100, roundTo: 5 },
      '数码产品': { min: 50, max: 5000, roundTo: 50 },
      '服饰鞋包': { min: 10, max: 500, roundTo: 10 },
      '运动器材': { min: 10, max: 300, roundTo: 10 },
      '生活用品': { min: 5, max: 200, roundTo: 5 },
      '学习用品': { min: 1, max: 100, roundTo: 5 },
      '其他': { min: 5, max: 200, roundTo: 5 }
    };

    const constraints = categoryConstraints[category] || categoryConstraints['其他'];
    let adjustedPrice = Math.max(constraints.min, Math.min(price, constraints.max));
    
    // 四舍五入到指定精度
    adjustedPrice = Math.round(adjustedPrice / constraints.roundTo) * constraints.roundTo;
    
    return adjustedPrice;
  }

  // ==================== 描述润色功能 ====================

  // 商品描述润色
  async polishProductDescription(originalDescription, productInfo = {}) {
    try {
      console.log('开始商品描述润色...', { originalDescription, productInfo })

      // 如果提供了商品信息，使用智能润色
      if (productInfo.title || productInfo.category) {
        return this.smartPolishDescription(originalDescription, productInfo)
      }

      // 通用润色
      return this.generalPolishDescription(originalDescription)
      
    } catch (error) {
      console.error('描述润色失败:', error)
      // 失败时返回原描述
      return originalDescription
    }
  }

  // 智能润色描述
  smartPolishDescription(originalDescription, productInfo) {
    const {
      title = '',
      category = '其他',
      condition = '九成新',
      price = 0
    } = productInfo

    // 提取商品名称
    const productName = this.extractProductName(title, condition)
    
    // 选择模板
    const categoryKey = this.inferCategory(category) || '其他'
    const templates = this.descriptionTemplates[categoryKey] || this.descriptionTemplates['其他']
    const template = templates[Math.floor(Math.random() * templates.length)]

    // 选择细节词
    const detailWords = this.detailWords[categoryKey] || this.detailWords['其他']
    const detail = detailWords[Math.floor(Math.random() * detailWords.length)]

    // 选择优势词
    const advantageWords = this.advantageWords[categoryKey] || this.advantageWords['other']
    const advantage = advantageWords[Math.floor(Math.random() * advantageWords.length)]

    // 选择目标用户
    const targetUsers = this.targetUsers[categoryKey] || this.targetUsers['other']
    const target = targetUsers[Math.floor(Math.random() * targetUsers.length)]

    // 生成润色后的描述
    let polishedDescription = template
      .replace(/{condition}/g, condition)
      .replace(/{productName}/g, productName)
      .replace(/{detail}/g, detail)
      .replace(/{advantage}/g, advantage)
      .replace(/{target}/g, target)

    // 如果原描述有特殊信息，尝试保留
    if (originalDescription && originalDescription.length > 10) {
      const specialInfo = this.extractSpecialInfo(originalDescription)
      if (specialInfo) {
        polishedDescription += ` ${specialInfo}`
      }
    }

    // 添加价格提示（如果提供了价格）
    if (price > 0) {
      polishedDescription += ` 价格实惠，欢迎咨询详谈。`
    } else {
      polishedDescription += ` 诚心转让，价格可议。`
    }

    console.log('描述润色完成:', { originalDescription, polishedDescription })
    return polishedDescription
  }

  // 通用润色描述
  generalPolishDescription(originalDescription) {
    if (!originalDescription || originalDescription.trim().length < 5) {
      return '商品状况良好，功能正常，保养得当，欢迎咨询购买。'
    }

    // 简单的润色规则
    let polished = originalDescription

    // 确保以句号结尾
    if (!polished.endsWith('。') && !polished.endsWith('.')) {
      polished += '。'
    }

    // 添加礼貌用语
    const endings = [
      ' 欢迎需要的同学联系。',
      ' 诚心转让，非诚勿扰。',
      ' 支持校内交易，可当面验货。',
      ' 价格实惠，学生党福利。'
    ]
    
    const randomEnding = endings[Math.floor(Math.random() * endings.length)]
    if (!polished.includes('欢迎') && !polished.includes('联系') && !polished.includes('咨询')) {
      polished += randomEnding
    }

    return polished
  }

  // 提取商品名称（从标题中去除成色信息）
  extractProductName(title, condition) {
    if (!title) return '商品'
    
    let productName = title
    // 移除成色信息
    const conditionPatterns = [
      condition, '全新', '九成新', '八成新', '七成新', '六成新'
    ]
    
    for (const pattern of conditionPatterns) {
      productName = productName.replace(pattern, '').trim()
    }
    
    return productName || '商品'
  }

  // 提取特殊信息（联系方式、特殊说明等）
  extractSpecialInfo(description) {
    const specialPatterns = [
      /(微信|电话|手机|qq|QQ)[：:\s]*[\d\w-]+/gi,
      /(送货|自提|包邮|面交|校内)/g,
      /(急出|急售|急需|紧急)/g
    ]

    for (const pattern of specialPatterns) {
      const matches = description.match(pattern)
      if (matches && matches.length > 0) {
        return matches[0]
      }
    }

    return null
  }

  // 批量润色描述
  async batchPolishDescriptions(descriptions, productInfos = []) {
    try {
      console.log('开始批量描述润色...', descriptions.length)

      const results = []
      
      for (let i = 0; i < descriptions.length; i++) {
        try {
          const originalDesc = descriptions[i]
          const productInfo = productInfos[i] || {}
          
          const polishedDesc = await this.polishProductDescription(originalDesc, productInfo)
          results.push({
            original: originalDesc,
            polished: polishedDesc,
            success: true
          })
        } catch (error) {
          results.push({
            original: descriptions[i],
            polished: descriptions[i], // 失败时返回原描述
            success: false,
            error: error.message
          })
        }
      }

      return {
        success: true,
        results: results,
        total: results.length,
        successful: results.filter(r => r.success).length
      }
      
    } catch (error) {
      console.error('批量描述润色失败:', error)
      return {
        success: false,
        results: [],
        total: descriptions.length,
        successful: 0,
        error: error.message
      }
    }
  }

  // 检查AI服务状态
  checkAIStatus() {
    return this.isConfigValid
  }

  // 获取百度AI访问令牌
  async getAccessToken() {
    if (!this.isConfigValid) {
      throw new Error('AI配置无效，请检查API_KEY和SECRET_KEY')
    }

    // 检查token是否过期
    if (this.accessToken && this.tokenExpireTime && Date.now() < this.tokenExpireTime) {
      console.log('使用缓存的Access Token')
      return this.accessToken
    }

    try {
      console.log('正在通过后端代理获取百度AI访问令牌...')
      
      const response = await fetch('/api/baidu-ai/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      })

      if (!response.ok) {
        throw new Error(`获取token失败: ${response.status}`)
      }

      const result = await response.json()
      
      if (!result.success) {
        throw new Error(`百度AI认证失败: ${result.error}`)
      }

      // 保存token和过期时间
      this.accessToken = result.data.access_token
      // 提前60秒过期，避免边缘情况
      this.tokenExpireTime = Date.now() + (result.data.expires_in - 60) * 1000
      
      console.log('百度AI访问令牌获取成功')
      console.log('Token过期时间:', new Date(this.tokenExpireTime).toLocaleString())
      
      return this.accessToken
    } catch (error) {
      console.error('获取百度AI访问令牌失败:', error)
      throw new Error('AI服务暂时不可用，请稍后重试')
    }
  }

  // 主识别方法（增强版，包含价格识别）
  async recognizeProduct(imageFile) {
    console.log('开始AI商品识别...')
    
    try {
      // 直接使用修复后的百度AI识别
      const baiduResult = await this.recognizeWithBaiduFixed(imageFile)
      console.log('百度AI识别成功:', baiduResult)
      
      // 优化结果
      const optimizedResult = this.optimizeRecognitionResult(baiduResult, imageFile)
      console.log('优化后结果:', optimizedResult)
      
      return optimizedResult
      
    } catch (error) {
      console.error('百度AI识别失败，使用智能模拟:', error)
      return await this.contextAwareMockRecognition(imageFile)
    }
  }

  // 修复的百度AI识别方法
  async recognizeWithBaiduFixed(imageFile) {
    console.log('开始修复版百度AI识别...')
    
    try {
      // 1. 获取访问令牌
      const tokenResponse = await fetch('/api/baidu-ai/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      })

      if (!tokenResponse.ok) {
        throw new Error(`Token请求失败: ${tokenResponse.status}`)
      }

      const tokenResult = await tokenResponse.json()
      console.log('Token获取结果:', tokenResult)

      if (!tokenResult.success) {
        throw new Error(`获取AI令牌失败: ${tokenResult.error}`)
      }

      const accessToken = tokenResult.data.access_token
      console.log('获取到Access Token')

      // 2. 图片转base64 - 使用修复的方法
      const base64Image = await this.fileToBase64Fixed(imageFile)
      console.log('图片转base64完成，长度:', base64Image.length)

      // 3. 调用识别接口
      const recognizeResponse = await fetch('/api/baidu-ai/recognize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          access_token: accessToken,
          image_base64: base64Image
        })
      })

      console.log('识别响应状态:', recognizeResponse.status, recognizeResponse.statusText)

      const recognizeResult = await recognizeResponse.json()
      console.log('识别接口完整响应:', recognizeResult)

      if (!recognizeResponse.ok) {
        throw new Error(`HTTP ${recognizeResponse.status}: ${recognizeResult.error || '识别失败'}`)
      }

      if (!recognizeResult.success) {
        throw new Error(`识别失败: ${recognizeResult.error}`)
      }

      console.log('百度AI识别成功，原始数据:', recognizeResult.data)
      
      // 4. 解析结果
      return this.parseBaiduAIResult(recognizeResult.data)
      
    } catch (error) {
      console.error('百度AI识别失败:', error)
      throw error
    }
  }

  // 修复的 fileToBase64 方法
  async fileToBase64Fixed(file) {
    return new Promise((resolve, reject) => {
      console.log('开始转换图片为base64:', file)
      
      if (!file) {
        reject(new Error('文件参数为空'))
        return
      }

      // 获取真实的文件对象
      const fileObj = file.raw || file
      console.log('文件对象:', fileObj)
      
      if (!(fileObj instanceof File) && !(fileObj instanceof Blob)) {
        console.error('无效的文件对象:', fileObj)
        reject(new Error('参数不是有效的File或Blob对象'))
        return
      }

      // 检查文件类型
      if (!fileObj.type.startsWith('image/')) {
        reject(new Error('请选择图片文件'))
        return
      }

      console.log('文件信息:', {
        name: fileObj.name,
        type: fileObj.type,
        size: fileObj.size
      })

      const reader = new FileReader()
      
      reader.onload = (event) => {
        try {
          const dataUrl = event.target.result
          console.log('DataURL长度:', dataUrl.length)
          console.log('DataURL前100字符:', dataUrl.substring(0, 100))
          
          // 提取base64部分（去掉 data:image/xxx;base64, 前缀）
          const base64 = dataUrl.split(',')[1]
          
          if (!base64) {
            reject(new Error('Base64数据提取失败'))
            return
          }
          
          console.log('Base64数据长度:', base64.length)
          console.log('Base64前50字符:', base64.substring(0, 50))
          
          resolve(base64)
        } catch (error) {
          reject(new Error('Base64转换失败: ' + error.message))
        }
      }
      
      reader.onerror = (error) => {
        console.error('文件读取错误:', error)
        reject(new Error('文件读取失败: ' + error))
      }
      
      reader.onabort = () => {
        reject(new Error('文件读取被中止'))
      }
      
      try {
        console.log('开始读取文件...')
        reader.readAsDataURL(fileObj)
      } catch (error) {
        console.error('文件读取异常:', error)
        reject(new Error('文件读取异常: ' + error.message))
      }
    })
  }

  // 解析百度AI结果
  parseBaiduAIResult(baiduResult) {
    console.log('解析百度AI结果:', baiduResult)
    
    // 检查不同的返回格式
    let items = []
    
    if (baiduResult.result && Array.isArray(baiduResult.result)) {
      // 通用物体识别格式
      items = baiduResult.result
    } else if (baiduResult.result && baiduResult.result.result && Array.isArray(baiduResult.result.result)) {
      // 嵌套格式
      items = baiduResult.result.result
    } else {
      throw new Error('AI识别返回数据格式错误')
    }

    if (items.length === 0) {
      return {
        productName: '未识别到商品',
        confidence: 0.1,
        confidenceType: 'low',
        category: '其他',
        source: 'baidu_ai'
      }
    }

    // 取置信度最高的结果
    const bestMatch = items[0]
    const productName = bestMatch.keyword || bestMatch.root || bestMatch.name || '未知商品'
    const confidence = bestMatch.score || bestMatch.confidence || 0.5
    
    console.log('最佳匹配项:', { productName, confidence, bestMatch })
    
    return {
      productName,
      confidence,
      confidenceType: this.getConfidenceType(confidence),
      category: this.inferCategory(productName),
      isBaiduAI: true,
      rawResult: baiduResult,
      source: 'baidu_ai'
    }
  }

  // 优化识别结果
  optimizeRecognitionResult(baiduResult, imageFile) {
    const fileName = imageFile.name ? imageFile.name.toLowerCase() : ''
    const productName = baiduResult.productName
    
    console.log('优化识别结果:', { fileName, productName })
    
    // 1. 检查是否是明显的错误识别
    if (this.isObviousMismatch(productName, fileName)) {
      console.log('检测到明显错误识别，进行修正')
      const correctedResult = this.correctObviousMistake(productName, fileName)
      if (correctedResult) {
        return correctedResult
      }
    }
    
    // 2. 基于文件名增强结果
    const enhancedResult = this.enhanceWithFileName(baiduResult, fileName)
    
    // 3. 提升校园相关商品的置信度
    if (this.isCampusRelated(enhancedResult.productName)) {
      enhancedResult.confidence = Math.min(enhancedResult.confidence + 0.15, 0.95)
      enhancedResult.confidenceType = this.getConfidenceType(enhancedResult.confidence)
      console.log('提升校园商品置信度:', enhancedResult.confidence)
    }
    
    return enhancedResult
  }

  // 检查明显的不匹配
  isObviousMismatch(productName, fileName) {
    const lowerProductName = productName.toLowerCase()
    const lowerFileName = fileName.toLowerCase()
    
    // 书本被识别成运动器材
    if ((lowerFileName.includes('英语') || lowerFileName.includes('book')) && 
        (lowerProductName.includes('篮球') || lowerProductName.includes('运动'))) {
      return true
    }
    
    // 电子设备被识别成日常用品
    if ((lowerFileName.includes('手机') || lowerFileName.includes('laptop')) && 
        (lowerProductName.includes('水杯') || lowerProductName.includes('瓶子'))) {
      return true
    }
    
    // 学习用品被识别成其他
    if ((lowerFileName.includes('文具') || lowerFileName.includes('笔')) && 
        (lowerProductName.includes('食物') || lowerProductName.includes('饮料'))) {
      return true
    }
    
    // 背包被识别成其他
    if ((lowerFileName.includes('背包') || lowerFileName.includes('书包')) && 
        (lowerProductName.includes('书') || lowerProductName.includes('本子'))) {
      return true
    }
    
    return false
  }

  // 修正明显错误
  correctObviousMistake(wrongProductName, fileName) {
    const lowerFileName = fileName.toLowerCase()
    
    // 根据文件名关键词猜测正确商品
    for (const product of this.campusProducts) {
      for (const keyword of product.keywords) {
        if (lowerFileName.includes(keyword)) {
          return {
            productName: product.name,
            confidence: product.confidence,
            confidenceType: this.getConfidenceType(product.confidence),
            category: product.category,
            suggestedPrice: product.priceRange.used,
            isCorrected: true,
            originalResult: wrongProductName,
            source: 'corrected'
          }
        }
      }
    }
    
    return null
  }

  // 基于文件名增强结果
  enhanceWithFileName(baiduResult, fileName) {
    if (!fileName) return baiduResult
    
    const lowerFileName = fileName.toLowerCase()
    const enhancedResult = { ...baiduResult }
    
    // 检查文件名中是否包含更具体的商品信息
    for (const product of this.campusProducts) {
      for (const keyword of product.keywords) {
        if (lowerFileName.includes(keyword)) {
          // 如果文件名提供了更具体的信息，使用文件名信息
          if (this.isMoreSpecific(product.name, baiduResult.productName)) {
            enhancedResult.productName = product.name
            enhancedResult.confidence = Math.max(baiduResult.confidence, product.confidence)
            enhancedResult.category = product.category
            enhancedResult.suggestedPrice = product.priceRange.used
            enhancedResult.enhancedByFileName = true
            console.log('基于文件名增强:', product.name)
          }
          break
        }
      }
    }
    
    return enhancedResult
  }

  // 判断是否更具体
  isMoreSpecific(newName, oldName) {
    const specificKeywords = ['英语', '数学', '手机', '电脑', '篮球', '耳机', '钢笔', '计算器', '背包', '书包', '运动鞋']
    const generalKeywords = ['书', '设备', '球', '物品', '工具', '用品', '包']
    
    const newSpecific = specificKeywords.some(keyword => newName.includes(keyword))
    const oldGeneral = generalKeywords.some(keyword => oldName.includes(keyword))
    
    return newSpecific && oldGeneral
  }

  // 智能模拟识别 - 基于上下文
  async contextAwareMockRecognition(imageFile) {
    console.log('使用智能模拟识别...')
    
    // 模拟处理时间
    await new Promise(resolve => setTimeout(resolve, 800 + Math.random() * 400))
    
    const fileName = imageFile.name ? imageFile.name.toLowerCase() : ''
    
    // 1. 基于文件名的精确匹配
    const exactMatch = this.findExactMatch(fileName)
    if (exactMatch) {
      console.log('找到精确匹配:', exactMatch)
      return exactMatch
    }
    
    // 2. 基于关键词的模糊匹配
    const fuzzyMatch = this.findFuzzyMatch(fileName)
    if (fuzzyMatch) {
      console.log('找到模糊匹配:', fuzzyMatch)
      return fuzzyMatch
    }
    
    // 3. 返回最相关的校园商品
    const relevantProduct = this.getMostRelevantProduct(fileName)
    console.log('返回相关商品:', relevantProduct)
    return relevantProduct
  }

  // 精确匹配
  findExactMatch(fileName) {
    for (const product of this.campusProducts) {
      for (const keyword of product.keywords) {
        if (fileName.includes(keyword)) {
          return {
            productName: product.name,
            confidence: product.confidence,
            confidenceType: this.getConfidenceType(product.confidence),
            category: product.category,
            suggestedPrice: product.priceRange.used,
            isMock: true,
            matchType: 'exact'
          }
        }
      }
    }
    return null
  }

  // 模糊匹配
  findFuzzyMatch(fileName) {
    if (!fileName) return null
    
    // 简单的模糊匹配逻辑
    for (const product of this.campusProducts) {
      for (const keyword of product.keywords) {
        // 检查部分匹配
        if (this.fuzzyContains(fileName, keyword)) {
          return {
            productName: product.name,
            confidence: product.confidence * 0.9, // 模糊匹配置信度稍低
            confidenceType: this.getConfidenceType(product.confidence * 0.9),
            category: product.category,
            suggestedPrice: product.priceRange.used * 0.9,
            isMock: true,
            matchType: 'fuzzy'
          }
        }
      }
    }
    return null
  }

  // 简单模糊包含检查
  fuzzyContains(text, keyword) {
    if (text.includes(keyword)) return true
    
    // 检查去掉空格和特殊字符后的匹配
    const cleanText = text.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '')
    const cleanKeyword = keyword.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '')
    
    return cleanText.includes(cleanKeyword)
  }

  // 获取最相关的商品
  getMostRelevantProduct(fileName) {
    // 默认返回校园常见商品
    const commonCampusProducts = this.campusProducts.filter(p => 
      p.confidence >= 0.8
    )
    
    const randomProduct = commonCampusProducts[
      Math.floor(Math.random() * commonCampusProducts.length)
    ] || this.campusProducts[0]
    
    return {
      productName: randomProduct.name,
      confidence: randomProduct.confidence * 0.8, // 随机选择置信度较低
      confidenceType: this.getConfidenceType(randomProduct.confidence * 0.8),
      category: randomProduct.category,
      suggestedPrice: randomProduct.priceRange.used * 0.8,
      isMock: true,
      matchType: 'random'
    }
  }

  // 检查是否与校园相关
  isCampusRelated(productName) {
    const campusKeywords = [
      '英语', '数学', '教材', '考研', '四级', '六级', '词汇', '真题',
      '笔记本', '手机', '耳机', '电脑', '平板', '充电', '键盘', '鼠标',
      '篮球', '羽毛球', '运动', '跑步', '足球', '乒乓球', '瑜伽',
      '水杯', '台灯', '文具', '计算器', '笔', '本子', '尺子', '橡皮',
      '背包', '书包', '运动鞋', '卫衣', '牛仔裤', 't恤', '外套'
    ]
    
    return campusKeywords.some(keyword => 
      productName.toLowerCase().includes(keyword.toLowerCase())
    )
  }

  // 测试AI服务状态
  async testAIService() {
    try {
      console.log('测试AI服务状态...')
      
      if (!this.isConfigValid) {
        return {
          available: false,
          message: 'AI配置无效，请检查百度云API配置',
          mode: '模拟模式'
        }
      }

      try {
        const token = await this.getAccessToken()
        if (token) {
          return {
            available: true,
            message: '百度AI服务可用',
            mode: '真实模式',
            token: token.substring(0, 20) + '...'
          }
        }
      } catch (tokenError) {
        return {
          available: false,
          message: `百度AI服务不可用: ${tokenError.message}`,
          mode: '智能模拟模式'
        }
      }
    } catch (error) {
      return {
        available: false,
        message: `AI服务测试失败: ${error.message}`,
        mode: '智能模拟模式'
      }
    }
  }

  // 保留原来的fileToBase64方法用于兼容
  async fileToBase64(file) {
    return this.fileToBase64Fixed(file)
  }

  // 改进的分类推断方法
  inferCategory(productName) {
    if (!productName) return '其他'

    const lowerName = productName.toLowerCase()
    
    // 优先使用增强的分类映射
    const enhancedCategoryMapping = {
      // 图书资料
      '英语': '图书资料', '数学': '图书资料', '教材': '图书资料', '考研': '图书资料',
      '四级': '图书资料', '六级': '图书资料', '词汇': '图书资料', '真题': '图书资料',
      '程序设计': '图书资料', '数据结构': '图书资料', '算法': '图书资料', '计算机': '图书资料',
      '书': '图书资料', '课本': '图书资料',
      
      // 数码产品
      '手机': '数码产品', '电脑': '数码产品', '笔记本': '数码产品', '平板': '数码产品',
      '耳机': '数码产品', '充电': '数码产品', '键盘': '数码产品', '鼠标': '数码产品',
      'u盘': '数码产品', '移动电源': '数码产品', '蓝牙': '数码产品',
      
      // 服饰鞋包
      '背包': '服饰鞋包', '书包': '服饰鞋包', '双肩包': '服饰鞋包', '单肩包': '服饰鞋包',
      '运动鞋': '服饰鞋包', '跑鞋': '服饰鞋包', '球鞋': '服饰鞋包', '休闲鞋': '服饰鞋包',
      '卫衣': '服饰鞋包', '牛仔裤': '服饰鞋包', 't恤': '服饰鞋包', '外套': '服饰鞋包',
      '夹克': '服饰鞋包', '裤子': '服饰鞋包', '短袖': '服饰鞋包', '运动服': '服饰鞋包',
      
      // 运动器材
      '篮球': '运动器材', '足球': '运动器材', '羽毛球': '运动器材', '乒乓球': '运动器材',
      '瑜伽': '运动器材', '跳绳': '运动器材', '球拍': '运动器材', '运动': '运动器材',
      
      // 生活用品
      '水杯': '生活用品', '保温杯': '生活用品', '杯子': '生活用品', '台灯': '生活用品',
      '收纳': '生活用品', '箱子': '生活用品', '吹风机': '生活用品', '衣架': '生活用品',
      '镜子': '生活用品', '床上桌': '生活用品', '桌子': '生活用品',
      
      // 学习用品
      '文具': '学习用品', '笔袋': '学习用品', '计算器': '学习用品', '笔记本': '学习用品',
      '钢笔': '学习用品', '铅笔': '学习用品', '橡皮': '学习用品', '尺子': '学习用品',
      '直尺': '学习用品', '笔': '学习用品', '本子': '学习用品'
    }
    
    for (const [keyword, category] of Object.entries(enhancedCategoryMapping)) {
      if (lowerName.includes(keyword.toLowerCase())) {
        return category
      }
    }

    return '其他'
  }

  getConfidenceType(confidence) {
    if (confidence >= 0.8) {
      return 'high'
    } else if (confidence >= 0.5) {
      return 'medium'
    } else {
      return 'low'
    }
  }

  // 改进的商品描述生成
  generateDescription(productName, condition, category) {
    if (!productName) {
      return '这是一件优质二手商品，功能完好，欢迎咨询购买。'
    }
    
    const conditionText = this.getConditionText(condition)
    
    // 根据不同类别生成更贴切的描述
    const categoryDescriptions = {
      '图书资料': `这是一本${conditionText}${productName}，内容完整无缺页，适合学习使用。`,
      '数码产品': `这是一款${conditionText}${productName}，功能正常，性能良好，欢迎体验购买。`,
      '服饰鞋包': `这是一件${conditionText}${productName}，款式时尚，穿戴舒适，保养良好。`,
      '运动器材': `这是一个${conditionText}${productName}，质量可靠，适合运动锻炼使用。`,
      '生活用品': `这是一件${conditionText}${productName}，实用性强，日常生活必备。`,
      '学习用品': `这是一件${conditionText}${productName}，学习辅助工具，使用方便。`
    }
    
    return categoryDescriptions[category] || `这是一件${conditionText}${productName}，属于${category}类别。商品状况良好，功能正常，欢迎咨询购买。`
  }

  // 改进的商品标题生成
  generateTitle(productName, condition) {
    if (!productName) {
      return '优质二手商品'
    }
    
    const conditionText = this.getConditionText(condition)
    
    // 根据商品类型优化标题
    if (productName.includes('背包') || productName.includes('书包')) {
      return `${conditionText}${productName} - 校园实用款`
    } else if (productName.includes('英语') || productName.includes('数学')) {
      return `${conditionText}${productName} - 学习教材`
    } else if (productName.includes('手机') || productName.includes('电脑')) {
      return `${conditionText}${productName} - 数码产品`
    } else if (productName.includes('篮球') || productName.includes('运动')) {
      return `${conditionText}${productName} - 运动器材`
    }
    
    return `${conditionText}${productName}`
  }

  getConditionText(condition) {
    const conditionMap = {
      '全新': '全新',
      '九成新': '九成新',
      '八成新': '八成新', 
      '七成新': '七成新',
      '六成新及以下': '六成新'
    }
    return conditionMap[condition] || condition || '二手'
  }

  // 获取可信度说明文本
  getConfidenceExplanation(confidence, confidenceType) {
    const confidencePercent = Math.round(confidence * 100)
    
    const explanations = {
      'high': `识别可信度很高（${confidencePercent}%）。基本确定是：`,
      'medium': `识别可信度中等（${confidencePercent}%）。可能为：`,
      'low': `识别可信度较低（${confidencePercent}%）。可能为：`
    }
    
    return explanations[confidenceType] || `识别可信度（${confidencePercent}%）：`
  }

  getConfig() {
    return {
      ...BAIDU_AI_CONFIG,
      isValid: this.isConfigValid,
      useProxy: this.useProxy
    }
  }

  // ==================== 图片搜索方法 ====================

  // 基于AI识别结果的图片搜索
  async searchByImage(imageFile, allProducts = []) {
    try {
      console.log('🖼️ 开始基于AI识别的图片搜索...')
      
      // 1. 使用AI识别图片内容
      const recognitionResult = await this.recognizeProduct(imageFile)
      console.log('AI识别结果:', recognitionResult)
      
      // 2. 基于识别结果搜索商品
      const searchKeywords = this.generateSearchKeywords(recognitionResult)
      console.log('生成的搜索关键词:', searchKeywords)
      
      // 3. 在商品列表中搜索匹配的商品
      const matchedProducts = this.searchProductsByKeywords(allProducts, searchKeywords)
      console.log('匹配到的商品数量:', matchedProducts.length)
      
      // 4. 返回搜索结果
      return {
        success: true,
        products: matchedProducts,
        totalMatches: matchedProducts.length,
        recognition: recognitionResult,
        searchKeywords: searchKeywords,
        message: `识别到商品: ${recognitionResult.productName}，找到 ${matchedProducts.length} 个相关商品`
      }
      
    } catch (error) {
      console.error('图片搜索失败:', error)
      return {
        success: false,
        products: [],
        totalMatches: 0,
        recognition: null,
        searchKeywords: [],
        message: `图片搜索失败: ${error.message}`
      }
    }
  }

  // 生成搜索关键词
  generateSearchKeywords(recognitionResult) {
    const keywords = []
    const productName = recognitionResult.productName
    
    // 添加主要商品名称
    keywords.push(productName)
    
    // 添加商品类别
    if (recognitionResult.category && recognitionResult.category !== '其他') {
      keywords.push(recognitionResult.category)
    }
    
    // 基于商品名称提取更多关键词
    const nameKeywords = this.extractKeywordsFromName(productName)
    keywords.push(...nameKeywords)
    
    // 基于类别添加相关关键词
    const categoryKeywords = this.getCategoryKeywords(recognitionResult.category)
    keywords.push(...categoryKeywords)
    
    // 去重并过滤空值
    return [...new Set(keywords.filter(keyword => keyword && keyword.trim()))]
  }

  // 从商品名称提取关键词
  extractKeywordsFromName(productName) {
    const keywords = []
    const lowerName = productName.toLowerCase()
    
    // 常见商品类型关键词
    const commonKeywords = [
      '英语', '数学', '教材', '考研', '四级', '六级', '词汇', '真题',
      '手机', '电脑', '笔记本', '平板', '耳机', '充电', '键盘', '鼠标',
      '篮球', '足球', '羽毛球', '乒乓球', '瑜伽', '运动', '跑步',
      '水杯', '保温杯', '台灯', '收纳', '吹风机', '衣架', '镜子',
      '文具', '计算器', '笔', '本子', '尺子', '橡皮',
      '背包', '书包', '运动鞋', '卫衣', '牛仔裤', 't恤', '外套'
    ]
    
    for (const keyword of commonKeywords) {
      if (lowerName.includes(keyword.toLowerCase())) {
        keywords.push(keyword)
      }
    }
    
    return keywords
  }

  // 获取类别相关关键词
  getCategoryKeywords(category) {
    const categoryKeywordsMap = {
      '图书资料': ['书', '教材', '课本', '学习', '考试', '参考书'],
      '数码产品': ['电子', '数码', '设备', '科技', '智能'],
      '服饰鞋包': ['服装', '衣服', '鞋子', '包包', '穿戴'],
      '运动器材': ['体育', '健身', '锻炼', '器材', '运动'],
      '生活用品': ['日常', '生活', '家居', '用品', '实用'],
      '学习用品': ['学习', '文具', '办公', '工具', '用品']
    }
    
    return categoryKeywordsMap[category] || []
  }

  // 根据关键词搜索商品
  searchProductsByKeywords(products, keywords) {
    if (!products || !Array.isArray(products) || products.length === 0) {
      return []
    }
    
    if (!keywords || keywords.length === 0) {
      return products.slice(0, 10) // 返回前10个商品
    }
    
    const scoredProducts = products.map(product => {
      let score = 0
      const productText = `${product.title || ''} ${product.description || ''} ${product.category_name || ''}`.toLowerCase()
      
      // 计算关键词匹配分数
      for (const keyword of keywords) {
        const lowerKeyword = keyword.toLowerCase()
        if (productText.includes(lowerKeyword)) {
          score += 1
          
          // 标题匹配权重更高
          if (product.title && product.title.toLowerCase().includes(lowerKeyword)) {
            score += 2
          }
          
          // 类别匹配权重更高
          if (product.category_name && product.category_name.toLowerCase().includes(lowerKeyword)) {
            score += 1.5
          }
        }
      }
      
      return { product, score }
    })
    
    // 过滤并排序
    const filteredProducts = scoredProducts
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .map(item => item.product)
    
    return filteredProducts.slice(0, 20) // 返回最多20个相关商品
  }

  // 高级图片搜索 - 结合多个识别结果
  async advancedImageSearch(imageFile, allProducts = [], options = {}) {
    try {
      console.log('🔍 开始高级图片搜索...')
      
      const defaultOptions = {
        useMultipleResults: true,
        minConfidence: 0.3,
        maxResults: 20,
        ...options
      }
      
      // 获取AI识别结果
      const recognitionResult = await this.recognizeProduct(imageFile)
      
      let searchKeywords = this.generateSearchKeywords(recognitionResult)
      
      // 如果使用多个识别结果且原始结果有多个项目
      if (defaultOptions.useMultipleResults && recognitionResult.rawResult && 
          recognitionResult.rawResult.result && Array.isArray(recognitionResult.rawResult.result)) {
        
        const allResults = recognitionResult.rawResult.result.slice(0, 3) // 取前3个结果
        for (let i = 1; i < allResults.length; i++) {
          const additionalResult = allResults[i]
          const additionalKeywords = this.extractKeywordsFromName(
            additionalResult.keyword || additionalResult.root || ''
          )
          searchKeywords.push(...additionalKeywords)
        }
      }
      
      // 去重
      searchKeywords = [...new Set(searchKeywords.filter(k => k && k.trim()))]
      
      console.log('高级搜索关键词:', searchKeywords)
      
      // 搜索商品
      const matchedProducts = this.searchProductsByKeywords(allProducts, searchKeywords)
      
      return {
        success: true,
        products: matchedProducts.slice(0, defaultOptions.maxResults),
        totalMatches: matchedProducts.length,
        recognition: recognitionResult,
        searchKeywords: searchKeywords,
        searchType: 'advanced',
        message: `高级搜索完成，找到 ${matchedProducts.length} 个相关商品`
      }
      
    } catch (error) {
      console.error('高级图片搜索失败:', error)
      return {
        success: false,
        products: [],
        totalMatches: 0,
        recognition: null,
        searchKeywords: [],
        message: `高级图片搜索失败: ${error.message}`
      }
    }
  }

  // 批量图片搜索
  async batchImageSearch(imageFiles, allProducts = []) {
    try {
      console.log('📸 开始批量图片搜索...')
      
      const results = []
      
      for (const imageFile of imageFiles) {
        try {
          const result = await this.searchByImage(imageFile, allProducts)
          results.push({
            file: imageFile.name,
            success: result.success,
            recognition: result.recognition,
            productCount: result.products.length,
            keywords: result.searchKeywords
          })
        } catch (error) {
          results.push({
            file: imageFile.name,
            success: false,
            error: error.message,
            productCount: 0,
            keywords: []
          })
        }
      }
      
      return {
        success: true,
        results: results,
        totalFiles: imageFiles.length,
        successfulFiles: results.filter(r => r.success).length
      }
      
    } catch (error) {
      console.error('批量图片搜索失败:', error)
      return {
        success: false,
        results: [],
        totalFiles: imageFiles.length,
        successfulFiles: 0,
        error: error.message
      }
    }
  }
}

// 创建单例实例
const aiService = new AIService()

export default aiService