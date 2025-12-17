// 模拟数据管理服务
class MockDataService {
  constructor() {
    // 初始化时加载默认测试数据
    this.products = JSON.parse(localStorage.getItem('mock_products') || '[]');
    this.favorites = JSON.parse(localStorage.getItem('mock_favorites') || '[]');
    this.messages = JSON.parse(localStorage.getItem('mock_messages') || '[]');
    this.conversations = JSON.parse(localStorage.getItem('mock_conversations') || '[]');
    
    // 如果没有数据，初始化默认测试商品
    if (this.products.length === 0) {
      this.initializeDefaultProducts();
    }
    
    this.nextId = this.products.length > 0 ? Math.max(...this.products.map(p => p.id)) + 1 : 1;
    this.nextFavoriteId = this.favorites.length > 0 ? Math.max(...this.favorites.map(f => f.id)) + 1 : 1;
    this.nextMessageId = this.messages.length > 0 ? Math.max(...this.messages.map(m => m.id)) + 1 : 1;
    this.nextConversationId = this.conversations.length > 0 ? Math.max(...this.conversations.map(c => c.id)) + 1 : 1;
  }

  // 初始化默认测试商品
  initializeDefaultProducts() {
    const defaultProducts = [
      {
        id: 1,
        title: '计算机科学导论教材',
        description: '计算机科学导论课程教材，2023年最新版，几乎全新，无任何笔记和划痕。适合计算机专业新生使用，内容全面，讲解详细。原价68元，现半价出售。',
        price: 25.00,
        original_price: 68.00,
        category_id: '2',
        condition: '九成新',
        images: [this.getMockImageUrl('2', 0)],
        status: 'active',
        created_time: '2024-01-15T10:30:00Z',
        updated_time: '2024-01-15T10:30:00Z',
        seller_info: {
          id: '101',
          username: '张小明',
          college: '计算机学院',
          major: '计算机科学与技术',
          avatar: '',
          rating: 4.8,
          email: 'zhangxiaoming@example.com',
          phone: '13800138001',
          wechat: 'zhangxiaoming123',
          qq: '123456789'
        },
        view_count: 156,
        favorite_count: 23,
        location: '大学城校区',
        tags: ['教材', '计算机', '专业课'],
        comments: [
          {
            id: 1,
            user_id: 'user001',
            username: '李同学',
            content: '这本书还有吗？我想买',
            created_time: '2024-01-16T10:30:00Z'
          }
        ]
      },
      {
        id: 2,
        title: '二手笔记本电脑',
        description: '联想ThinkPad X1 Carbon，配置：i5处理器，8GB内存，256GB固态硬盘，14英寸屏幕。使用两年，保养良好，运行流畅。适合学习编程和日常办公使用。',
        price: 2999.00,
        original_price: 8999.00,
        category_id: '1',
        condition: '八成新',
        images: [this.getMockImageUrl('1', 1)],
        status: 'active',
        created_time: '2024-01-10T14:20:00Z',
        updated_time: '2024-01-10T14:20:00Z',
        seller_info: {
          id: '102',
          username: '李华',
          college: '信息工程学院',
          major: '软件工程',
          avatar: '',
          rating: 4.9,
          email: 'lihua@example.com',
          phone: '13900139001',
          wechat: 'lihua_tech',
          qq: '987654321'
        },
        view_count: 289,
        favorite_count: 45,
        location: '大学城校区',
        tags: ['电脑', 'ThinkPad', '学习工具'],
        comments: [
          {
            id: 1,
            user_id: 'user002',
            username: '王同学',
            content: '可以便宜点吗？',
            created_time: '2024-01-11T09:15:00Z'
          },
          {
            id: 2,
            user_id: 'user003',
            username: '赵同学',
            content: '配置很不错，支持面交吗？',
            created_time: '2024-01-12T16:45:00Z'
          }
        ]
      },
      {
        id: 3,
        title: '无线蓝牙耳机',
        description: 'AirPods Pro 二代，主动降噪，空间音频功能。使用半年，配件齐全，包装完好。音质清晰，续航能力强。',
        price: 899.00,
        original_price: 1899.00,
        category_id: '1',
        condition: '九成新',
        images: [this.getMockImageUrl('1', 2)],
        status: 'active',
        created_time: '2024-01-08T11:30:00Z',
        updated_time: '2024-01-08T11:30:00Z',
        seller_info: {
          id: '103',
          username: '王小红',
          college: '艺术学院',
          major: '音乐表演',
          avatar: '',
          rating: 4.7,
          email: 'wangxiaohong@example.com',
          phone: '13700137001',
          wechat: 'wangxh_music',
          qq: '456123789'
        },
        view_count: 167,
        favorite_count: 32,
        location: '大学城校区',
        tags: ['耳机', '蓝牙', '音乐'],
        comments: []
      },
      {
        id: 4,
        title: '考研数学复习资料',
        description: '2024年考研数学一全套复习资料，包括历年真题、模拟题、知识点总结。资料完整，重点标注清晰，适合考研复习使用。',
        price: 35.00,
        original_price: 80.00,
        category_id: '2',
        condition: '七成新',
        images: [this.getMockImageUrl('2', 1)],
        status: 'active',
        created_time: '2024-01-05T16:45:00Z',
        updated_time: '2024-01-05T16:45:00Z',
        seller_info: {
          id: '104',
          username: '刘大明',
          college: '理学院',
          major: '数学与应用数学',
          avatar: '',
          rating: 4.6,
          email: 'liudaming@example.com',
          phone: '13600136001',
          wechat: 'liudm_math',
          qq: '789456123'
        },
        view_count: 134,
        favorite_count: 18,
        location: '大学城校区',
        tags: ['考研', '数学', '复习资料'],
        comments: [
          {
            id: 1,
            user_id: 'user004',
            username: '陈同学',
            content: '资料是最新的吗？',
            created_time: '2024-01-06T10:20:00Z'
          }
        ]
      },
      {
        id: 5,
        title: '运动健身器材套装',
        description: '家庭健身器材套装，包括哑铃、瑜伽垫、弹力带等。器材完好，使用次数不多，适合宿舍健身使用。',
        price: 120.00,
        original_price: 280.00,
        category_id: '6',
        condition: '九成新',
        images: [this.getMockImageUrl('6', 0)],
        status: 'inactive',
        created_time: '2024-01-03T13:15:00Z',
        updated_time: '2024-01-03T13:15:00Z',
        seller_info: {
          id: '105',
          username: '陈小刚',
          college: '体育学院',
          major: '体育教育',
          avatar: '',
          rating: 4.8,
          email: 'chenxiaogang@example.com',
          phone: '13500135001',
          wechat: 'chenxg_sports',
          qq: '321654987'
        },
        view_count: 98,
        favorite_count: 12,
        location: '大学城校区',
        tags: ['健身', '运动', '器材'],
        comments: []
      }
    ];

    this.products = defaultProducts;
    this.saveToStorage();
  }

  // 保存到本地存储
  saveToStorage() {
    localStorage.setItem('mock_products', JSON.stringify(this.products));
    localStorage.setItem('mock_favorites', JSON.stringify(this.favorites));
    localStorage.setItem('mock_messages', JSON.stringify(this.messages));
    localStorage.setItem('mock_conversations', JSON.stringify(this.conversations));
  }

  // ==================== 新增：删除商品功能 ====================

  // 删除商品
  deleteProduct(productId) {
    try {
      console.log('🗑️ 开始删除商品:', productId);
      
      // 确保 productId 是数字
      const id = parseInt(productId);
      if (isNaN(id)) {
        console.error('❌ 无效的商品ID:', productId);
        throw new Error('无效的商品ID');
      }

      // 查找商品索引
      const productIndex = this.products.findIndex(product => product.id === id);
      
      if (productIndex === -1) {
        console.error('❌ 商品不存在:', id);
        throw new Error('商品不存在');
      }

      const deletedProduct = this.products[productIndex];
      
      // 从数组中移除商品
      this.products.splice(productIndex, 1);
      
      // 清理相关的收藏记录
      this.favorites = this.favorites.filter(fav => fav.product_id !== id);
      console.log('✅ 清理收藏记录完成');
      
      // 清理相关的消息记录
      this.messages = this.messages.filter(msg => msg.product_id !== id);
      console.log('✅ 清理消息记录完成');
      
      // 清理相关的对话记录
      this.conversations = this.conversations.filter(conv => conv.product_id !== id);
      console.log('✅ 清理对话记录完成');
      
      // 更新本地存储
      this.saveToStorage();
      
      console.log('✅ 商品删除成功:', { 
        id: deletedProduct.id, 
        title: deletedProduct.title,
        remainingProducts: this.products.length 
      });
      return true;
      
    } catch (error) {
      console.error('❌ 删除商品失败:', error);
      return false;
    }
  }

  // ==================== 新增：更新商品功能 ====================

  // 更新商品信息
  updateProduct(productId, updateData) {
    try {
      console.log('✏️ 开始更新商品:', productId, updateData);
      
      const product = this.getProductById(productId);
      if (!product) {
        console.error('❌ 商品不存在:', productId);
        throw new Error('商品不存在');
      }

      // 更新商品信息
      Object.assign(product, {
        ...updateData,
        updated_time: new Date().toISOString()
      });

      // 确保价格是数字类型
      if (updateData.price) {
        product.price = parseFloat(updateData.price);
      }
      if (updateData.original_price) {
        product.original_price = parseFloat(updateData.original_price);
      }

      // 更新本地存储
      this.saveToStorage();
      
      console.log('✅ 商品更新成功:', { 
        id: product.id, 
        title: product.title,
        updatedFields: Object.keys(updateData) 
      });
      return true;
      
    } catch (error) {
      console.error('❌ 更新商品失败:', error);
      return false;
    }
  }

  // ==================== 新增：批量删除功能 ====================

  // 批量删除商品
  deleteMultipleProducts(productIds) {
    try {
      console.log('🗑️ 开始批量删除商品:', productIds);
      
      const results = [];
      let successCount = 0;
      
      for (const productId of productIds) {
        const result = this.deleteProduct(productId);
        results.push({
          productId,
          success: result,
          message: result ? '删除成功' : '删除失败'
        });
        
        if (result) {
          successCount++;
        }
      }
      
      console.log('✅ 批量删除完成:', { 
        total: productIds.length, 
        successCount, 
        failCount: productIds.length - successCount 
      });
      
      return {
        success: true,
        results: results,
        total: productIds.length,
        successCount: successCount,
        failCount: productIds.length - successCount
      };
      
    } catch (error) {
      console.error('❌ 批量删除商品失败:', error);
      return {
        success: false,
        message: `批量删除失败: ${error.message}`,
        error: error.message
      };
    }
  }

  // ==================== 新增：获取用户商品功能 ====================

  // 获取用户发布的商品
  getUserProducts(userId) {
    try {
      console.log('🔍 获取用户商品:', userId);
      
      const userProducts = this.products.filter(product => {
        if (!product.seller_info) {
          return false;
        }
        
        const sellerId = product.seller_info.id;
        const sellerName = product.seller_info.username;
        
        // 多种匹配策略
        return (
          String(sellerId) === String(userId) || // ID匹配
          sellerName === userId || // 名称匹配
          (sellerId === 4 && sellerName === userId) // 兼容现有数据
        );
      });
      
      console.log('✅ 找到用户商品数量:', userProducts.length);
      return userProducts;
      
    } catch (error) {
      console.error('❌ 获取用户商品失败:', error);
      return [];
    }
  }

  // ==================== 原有方法保持不变 ====================

  // 添加商品
  addProduct(productData) {
    const product = {
      id: this.nextId++,
      title: productData.title,
      description: productData.description,
      price: parseFloat(productData.price),
      category_id: productData.category_id,
      condition: productData.condition,
      images: this.processImagesForStorage(productData.images || []),
      status: 'active',
      created_time: new Date().toISOString(),
      updated_time: new Date().toISOString(),
      seller_info: {
        id: productData.seller_id || 'mock-user-1',
        username: productData.seller_name || '当前用户',
        college: productData.college || '未知学院',
        major: productData.major || '未知专业',
        avatar: '',
        rating: 4.5,
        email: productData.email || '',
        phone: productData.phone || '',
        wechat: productData.wechat || '',
        qq: productData.qq || ''
      },
      view_count: 0,
      favorite_count: 0,
      location: productData.location || '大学城校区',
      tags: productData.tags || [],
      comments: []
    };

    this.products.unshift(product);
    this.saveToStorage();
    return product;
  }

  // 获取所有商品
  getAllProducts() {
    return this.products;
  }

  // 根据ID获取商品
  getProductById(id) {
    const product = this.products.find(product => 
      product.id === parseInt(id) || product.id === id
    );
    
    if (product) {
      product.view_count = (product.view_count || 0) + 1;
      this.saveToStorage();
    }
    
    return product;
  }

  // 收藏功能相关方法
  addFavorite(userId, productId) {
    const existingFavorite = this.favorites.find(
      fav => fav.user_id === userId && fav.product_id === productId
    );
    
    if (existingFavorite) {
      return existingFavorite;
    }
    
    const product = this.getProductById(productId);
    if (!product) {
      return null;
    }
    
    const favorite = {
      id: this.nextFavoriteId++,
      user_id: userId,
      product_id: productId,
      product_info: { ...product },
      created_time: new Date().toISOString()
    };
    
    this.favorites.push(favorite);
    this.incrementFavoriteCount(productId);
    this.saveToStorage();
    return favorite;
  }

  removeFavorite(userId, productId) {
    const index = this.favorites.findIndex(
      fav => fav.user_id === userId && fav.product_id === productId
    );
    
    if (index !== -1) {
      const removed = this.favorites.splice(index, 1)[0];
      this.decrementFavoriteCount(productId);
      this.saveToStorage();
      return true;
    }
    
    return false;
  }

  checkFavoriteStatus(userId, productId) {
    return this.favorites.some(
      fav => fav.user_id === userId && fav.product_id === productId
    );
  }

  getUserFavorites(userId) {
    const userFavorites = this.favorites.filter(fav => fav.user_id === userId);
    
    const favoritesWithProductInfo = userFavorites.map(fav => {
      if (!fav.product_info) {
        const product = this.getProductById(fav.product_id);
        return {
          ...fav,
          product_info: product || {
            id: fav.product_id,
            title: '商品已删除',
            price: 0,
            condition: 'unknown',
            description: '该商品可能已被删除',
            images: []
          }
        };
      }
      return fav;
    });
    
    return favoritesWithProductInfo;
  }

  // 留言功能相关方法
  addComment(productId, userId, username, content) {
    const product = this.getProductById(productId);
    if (!product) {
      return null;
    }
    
    if (!product.comments) {
      product.comments = [];
    }
    
    const newCommentId = product.comments.length > 0 ? 
      Math.max(...product.comments.map(c => c.id)) + 1 : 1;
    
    const comment = {
      id: newCommentId,
      user_id: userId,
      username: username,
      content: content,
      created_time: new Date().toISOString()
    };
    
    product.comments.push(comment);
    this.saveToStorage();
    return comment;
  }

  deleteComment(productId, commentId, userId) {
    const product = this.getProductById(productId);
    if (!product || !product.comments) {
      return false;
    }
    
    const commentIndex = product.comments.findIndex(
      comment => comment.id === commentId && comment.user_id === userId
    );
    
    if (commentIndex === -1) {
      return false;
    }
    
    product.comments.splice(commentIndex, 1);
    this.saveToStorage();
    return true;
  }

  getProductComments(productId) {
    const product = this.getProductById(productId);
    if (!product || !product.comments) {
      return [];
    }
    
    return [...product.comments].sort((a, b) => new Date(b.created_time) - new Date(a.created_time));
  }

  // 消息功能相关方法 - 修复版本
  sendMessage(senderId, senderName, receiverId, receiverName, productId, content) {
    const message = {
      id: this.nextMessageId++,
      sender_id: senderId,
      sender_name: senderName,
      receiver_id: receiverId,
      receiver_name: receiverName,
      product_id: productId,
      content: content,
      created_time: new Date().toISOString(),
      read: false
    };
    
    this.messages.push(message);
    
    // 创建或更新对话
    this.createOrUpdateConversation(senderId, senderName, receiverId, receiverName, productId, content);
    
    this.saveToStorage();
    return message;
  }

  // 创建或更新对话
  createOrUpdateConversation(senderId, senderName, receiverId, receiverName, productId, content) {
    const existingConversation = this.conversations.find(conv => 
      (conv.user1_id === senderId && conv.user2_id === receiverId && conv.product_id === productId) ||
      (conv.user1_id === receiverId && conv.user2_id === senderId && conv.product_id === productId)
    );
    
    if (existingConversation) {
      existingConversation.last_message = content;
      existingConversation.last_message_time = new Date().toISOString();
      existingConversation.unread_count = (existingConversation.unread_count || 0) + 1;
    } else {
      const conversation = {
        id: this.nextConversationId++,
        user1_id: senderId,
        user1_name: senderName,
        user2_id: receiverId,
        user2_name: receiverName,
        product_id: productId,
        product_title: this.getProductById(productId)?.title || '未知商品',
        last_message: content,
        last_message_time: new Date().toISOString(),
        unread_count: 1,
        created_time: new Date().toISOString()
      };
      
      this.conversations.push(conversation);
    }
    this.saveToStorage();
  }

  // 获取用户对话列表
  getUserConversations(userId) {
    const conversations = this.conversations.filter(conv => 
      conv.user1_id === userId || conv.user2_id === userId
    ).sort((a, b) => new Date(b.last_message_time) - new Date(a.last_message_time));
    
    // 为每个对话计算未读消息数量
    return conversations.map(conv => ({
      ...conv,
      unread_count: this.getConversationUnreadCount(conv.id, userId)
    }));
  }

  // 获取对话的未读消息数量
  getConversationUnreadCount(conversationId, userId) {
    const conversation = this.conversations.find(conv => conv.id === conversationId);
    if (!conversation) return 0;
    
    const unreadCount = this.messages.filter(msg => {
      return (
        ((msg.sender_id === conversation.user1_id && msg.receiver_id === conversation.user2_id) ||
         (msg.sender_id === conversation.user2_id && msg.receiver_id === conversation.user1_id)) &&
        msg.receiver_id === userId &&
        !msg.read
      );
    }).length;
    
    return unreadCount;
  }

  // 标记对话为已读 - 修复版本
  markConversationAsRead(conversationId, userId) {
    const conversation = this.conversations.find(conv => conv.id === conversationId);
    if (!conversation) return false;

    let updated = false;
    
    // 标记该对话中所有未读消息为已读
    this.messages.forEach(message => {
      if (
        ((message.sender_id === conversation.user1_id && message.receiver_id === conversation.user2_id) ||
         (message.sender_id === conversation.user2_id && message.receiver_id === conversation.user1_id)) &&
        message.receiver_id === userId && 
        !message.read
      ) {
        message.read = true;
        updated = true;
      }
    });
    
    if (updated) {
      // 更新对话的未读计数
      conversation.unread_count = 0;
      this.saveToStorage();
      console.log('✅ 标记对话为已读:', conversationId);
    }
    
    return true;
  }

  // 清除对话记录
  clearConversation(conversationId) {
    const index = this.conversations.findIndex(conv => conv.id === conversationId);
    if (index !== -1) {
      this.conversations.splice(index, 1);
      
      // 同时删除相关的消息
      const conversation = this.conversations[index];
      if (conversation) {
        this.messages = this.messages.filter(msg => 
          !((msg.sender_id === conversation.user1_id && msg.receiver_id === conversation.user2_id) ||
            (msg.sender_id === conversation.user2_id && msg.receiver_id === conversation.user1_id))
        );
      }
      
      this.saveToStorage();
      return true;
    }
    return false;
  }

  // 获取用户消息列表
  getUserMessages(userId) {
    const userMessages = this.messages.filter(
      msg => msg.sender_id === userId || msg.receiver_id === userId
    );
    
    return userMessages.sort((a, b) => new Date(b.created_time) - new Date(a.created_time));
  }

  // 获取用户未读消息数量 - 修复版本
  getUnreadMessageCount(userId) {
    const count = this.messages.filter(
      msg => msg.receiver_id === userId && !msg.read
    ).length;
    
    console.log('📊 未读消息数量:', { userId, count });
    return count;
  }

  // 标记消息为已读 - 修复版本
  markMessageAsRead(messageId) {
    const message = this.messages.find(msg => msg.id === messageId);
    if (message) {
      message.read = true;
      this.saveToStorage();
      console.log('✅ 标记消息为已读:', messageId);
      return true;
    }
    return false;
  }

  // 标记所有消息为已读 - 新增方法
  markAllMessagesAsRead(userId) {
    let updated = false;
    this.messages.forEach(message => {
      if (message.receiver_id === userId && !message.read) {
        message.read = true;
        updated = true;
      }
    });
    
    if (updated) {
      // 更新所有对话的未读计数
      this.conversations.forEach(conv => {
        if (conv.user1_id === userId || conv.user2_id === userId) {
          conv.unread_count = 0;
        }
      });
      
      this.saveToStorage();
      console.log('✅ 标记所有消息为已读，用户:', userId);
    }
    return updated;
  }

  // 获取潜在收件人
  getPotentialRecipients() {
    const sellers = this.products.map(product => product.seller_info);
    
    const uniqueSellers = sellers.filter((seller, index, self) => 
      index === self.findIndex(s => s.id === seller.id)
    );
    
    return uniqueSellers.map(seller => ({
      id: seller.id,
      name: seller.username
    }));
  }

  // 工具方法
  incrementFavoriteCount(productId) {
    const product = this.getProductById(productId);
    if (product) {
      product.favorite_count = (product.favorite_count || 0) + 1;
      this.saveToStorage();
    }
  }

  decrementFavoriteCount(productId) {
    const product = this.getProductById(productId);
    if (product && product.favorite_count > 0) {
      product.favorite_count = product.favorite_count - 1;
      this.saveToStorage();
    }
  }

  processImagesForStorage(images) {
    return images.map(image => {
      if (typeof image === 'string') {
        return image;
      }
      if (image.raw && image.raw instanceof File) {
        return this.fileToDataURL(image.raw);
      }
      return this.getMockImageUrl();
    });
  }

  fileToDataURL(file) {
    console.warn('文件转换功能需要在真实环境中实现');
    return this.getMockImageUrl();
  }

  processProductImages(product) {
    if (!product.images || product.images.length === 0) {
      return [this.getMockImageUrl(product.category_id)];
    }
    
    return product.images.map(image => {
      if (typeof image === 'string' && 
          (image.startsWith('http') || image.startsWith('https') || image.startsWith('data:'))) {
        return image;
      }
      return this.getMockImageUrl(product.category_id);
    });
  }

  getCategoryName(categoryId) {
    const categories = {
      '1': '电子产品',
      '2': '图书资料',
      '3': '学习用品',
      '4': '生活用品',
      '5': '服装鞋帽',
      '6': '运动器材',
      '7': '其他'
    };
    return categories[categoryId] || '未知分类';
  }

  getMockImageUrl(categoryId = '7', imageIndex = 0) {
    const categoryImages = {
      '1': [
        'https://images.unsplash.com/photo-1498049794561-7780e7231661?w=400&h=300&fit=crop&auto=format',
        'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=300&fit=crop&auto=format',
        'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=400&h=300&fit=crop&auto=format'
      ],
      '2': [
        'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=400&h=300&fit=crop&auto=format',
        'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400&h=300&fit=crop&auto=format',
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=300&fit=crop&auto=format'
      ],
      '6': [
        'https://images.unsplash.com/photo-1536922246289-88c42f957773?w=400&h=300&fit=crop&auto=format',
        'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=300&fit=crop&auto=format',
        'https://images.unsplash.com/photo-1576678927484-cc907957088c?w=400&h=300&fit=crop&auto=format'
      ],
      '7': [
        'https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=400&h=300&fit=crop&auto=format',
        'https://images.unsplash.com/photo-1556228453-efd6c1ff04f6?w=400&h=300&fit=crop&auto=format',
        'https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=400&h=300&fit=crop&auto=format'
      ]
    };
    
    const images = categoryImages[categoryId] || categoryImages['7'];
    const index = imageIndex % images.length;
    return images[index];
  }

  getProductStats() {
    return {
      total_products: this.products.length,
      total_views: this.products.reduce((sum, product) => sum + (product.view_count || 0), 0),
      total_favorites: this.products.reduce((sum, product) => sum + (product.favorite_count || 0), 0),
      total_user_favorites: this.favorites.length,
      total_messages: this.messages.length,
      total_conversations: this.conversations.length,
      categories: this.products.reduce((acc, product) => {
        const category = this.getCategoryName(product.category_id);
        acc[category] = (acc[category] || 0) + 1;
        return acc;
      }, {})
    };
  }
}

// 创建单例实例
export default new MockDataService();