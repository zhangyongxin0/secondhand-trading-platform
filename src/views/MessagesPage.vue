<template>
  <div class="messages-page-wrapper">
    <div class="page-container">
      <el-card>
        <template #header>
          <div class="card-header">
            <span>消息中心</span>
            <div class="header-actions">
              <el-button type="primary" @click="showNewMessageDialog = true">
                <el-icon><Plus /></el-icon>
                新消息
              </el-button>
              <el-badge :value="unreadCount" v-if="unreadCount > 0" class="unread-badge">
                <el-button @click="toggleViewMode">
                  {{ viewMode === 'conversations' ? '查看消息列表' : '查看对话' }}
                </el-button>
              </el-badge>
              <el-button 
                v-if="unreadCount > 0 && viewMode === 'list'" 
                type="text" 
                @click="markAllAsRead"
                :loading="markAllLoading"
              >
                标记全部已读
              </el-button>
            </div>
          </div>
        </template>

        <!-- 对话视图 -->
        <div v-if="viewMode === 'conversations'" class="messages-content">
          <!-- 消息列表 -->
          <div class="conversations-list">
            <div 
              v-for="conversation in conversations" 
              :key="conversation.id"
              class="conversation-item"
              :class="{ active: activeConversation?.id === conversation.id, unread: conversation.unread_count > 0 }"
              @click="selectConversation(conversation)"
            >
              <div class="conversation-avatar">
                <el-avatar :size="40" :src="conversation.avatar">
                  {{ getConversationName(conversation).charAt(0) }}
                </el-avatar>
                <el-badge 
                  :value="conversation.unread_count" 
                  :max="99" 
                  :hidden="conversation.unread_count === 0"
                  class="conversation-badge"
                />
              </div>
              <div class="conversation-info">
                <div class="conversation-header">
                  <span class="conversation-name">{{ getConversationName(conversation) }}</span>
                  <span class="conversation-time">{{ formatTime(conversation.last_message_time) }}</span>
                </div>
                <div class="conversation-preview">
                  {{ conversation.last_message }}
                </div>
                <div class="conversation-meta">
                  <span class="product-info" v-if="conversation.product_title">
                    相关商品: {{ conversation.product_title }}
                  </span>
                </div>
              </div>
            </div>
            
            <!-- 空状态 -->
            <div v-if="conversations.length === 0" class="empty-conversations">
              <el-empty description="暂无对话记录">
                <el-button type="primary" @click="showNewMessageDialog = true">发送新消息</el-button>
              </el-empty>
            </div>
          </div>

          <!-- 消息对话框 -->
          <div class="message-dialog" v-if="activeConversation">
            <div class="dialog-header">
              <h3>{{ getConversationName(activeConversation) }}</h3>
              <div class="header-actions">
                <el-button type="text" @click="showUserInfo(activeConversation)">
                  <el-icon><InfoFilled /></el-icon>
                  用户信息
                </el-button>
                <el-button type="text" @click="clearConversation(activeConversation.id)">
                  <el-icon><Delete /></el-icon>
                  清除记录
                </el-button>
              </div>
            </div>

            <div class="messages-list" ref="messagesList">
              <div 
                v-for="message in activeConversationMessages" 
                :key="message.id"
                class="message-item"
                :class="{ 'own-message': message.sender_id === currentUserId }"
              >
                <div class="message-content">
                  <div class="message-text">{{ message.content }}</div>
                  <div class="message-time">{{ formatMessageTime(message.created_time) }}</div>
                </div>
              </div>
            </div>

            <div class="message-input">
              <el-input
                v-model="newMessage"
                type="textarea"
                :rows="3"
                placeholder="输入消息..."
                @keyup.enter="sendMessage"
              />
              <div class="input-actions">
                <el-button type="primary" @click="sendMessage" :disabled="!newMessage.trim()">
                  发送
                </el-button>
              </div>
            </div>
          </div>

          <!-- 空状态 -->
          <div v-else class="empty-state">
            <el-empty description="选择对话开始聊天" />
          </div>
        </div>

        <!-- 消息列表视图 -->
        <div v-else class="messages-list-view">
          <!-- 加载状态 -->
          <div v-if="loading" class="loading-state">
            <el-skeleton :rows="6" animated />
          </div>

          <!-- 消息列表 -->
          <div v-else-if="messages.length > 0" class="messages-list">
            <el-card 
              v-for="message in messages" 
              :key="message.id"
              class="message-item"
              :class="{ 'unread': !message.read && message.receiver_id === currentUserId }"
              shadow="hover"
            >
              <div class="message-content">
                <div class="message-header">
                  <div class="message-info">
                    <span class="message-type">
                      <el-tag v-if="message.sender_id === currentUserId" type="success" size="small">
                        我发送的
                      </el-tag>
                      <el-tag v-else type="primary" size="small">
                        收到的
                      </el-tag>
                    </span>
                    <span class="message-party">
                      {{ message.sender_id === currentUserId ? '发给' : '来自' }} 
                      <strong>{{ message.sender_id === currentUserId ? message.receiver_name : message.sender_name }}</strong>
                    </span>
                    <span class="message-time">{{ formatTime(message.created_time) }}</span>
                  </div>
                  <div class="message-status">
                    <el-tag v-if="!message.read && message.receiver_id === currentUserId" type="warning" size="small">
                      未读
                    </el-tag>
                  </div>
                </div>
                
                <div class="message-body">
                  <p class="message-text">{{ message.content }}</p>
                  <div class="message-product" v-if="message.product_id">
                    <el-link 
                      type="primary" 
                      :underline="false" 
                      @click="goToProductDetail(message.product_id)"
                    >
                      相关商品: {{ getProductTitle(message.product_id) }}
                    </el-link>
                  </div>
                </div>
                
                <div class="message-actions" v-if="!message.read && message.receiver_id === currentUserId">
                  <el-button 
                    type="text" 
                    size="small" 
                    @click="markAsRead(message.id)"
                  >
                    标记为已读
                  </el-button>
                </div>
              </div>
            </el-card>
          </div>

          <!-- 空状态 -->
          <div v-else class="empty-state">
            <el-empty description="暂无消息">
              <el-button type="primary" @click="$router.push('/products')">去逛逛</el-button>
            </el-empty>
          </div>
        </div>
      </el-card>

      <!-- 新消息对话框 -->
      <el-dialog
        v-model="showNewMessageDialog"
        title="新消息"
        width="500px"
      >
        <div class="new-message-dialog">
          <el-form :model="newMessageForm" label-width="80px">
            <el-form-item label="收件人">
              <el-select
                v-model="newMessageForm.recipientId"
                placeholder="选择收件人"
                filterable
                style="width: 100%"
              >
                <el-option
                  v-for="user in potentialRecipients"
                  :key="user.id"
                  :label="user.name"
                  :value="user.id"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="相关商品">
              <el-select
                v-model="newMessageForm.productId"
                placeholder="选择商品（可选）"
                filterable
                style="width: 100%"
              >
                <el-option
                  v-for="product in userProducts"
                  :key="product.id"
                  :label="product.title"
                  :value="product.id"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="消息内容">
              <el-input
                v-model="newMessageForm.content"
                type="textarea"
                :rows="4"
                placeholder="输入消息内容..."
              />
            </el-form-item>
          </el-form>
          <div class="dialog-actions">
            <el-button @click="showNewMessageDialog = false">取消</el-button>
            <el-button type="primary" @click="createNewConversation" :disabled="!newMessageForm.content.trim()">
              发送
            </el-button>
          </div>
        </div>
      </el-dialog>
    </div>
  </div>
</template>

<script>
import { Plus, InfoFilled, Delete } from '@element-plus/icons-vue'
import mockDataService from '@/services/mockDataService'
import { ElMessage, ElMessageBox } from 'element-plus'

export default {
  name: 'MessagesPage',
  components: {
    Plus,
    InfoFilled,
    Delete
  },
  data() {
    return {
      conversations: [],
      activeConversation: null,
      activeConversationMessages: [],
      newMessage: '',
      showNewMessageDialog: false,
      newMessageForm: {
        recipientId: '',
        productId: '',
        content: ''
      },
      potentialRecipients: [],
      userProducts: [],
      viewMode: 'conversations', // 'conversations' or 'list'
      messages: [],
      loading: false,
      unreadCount: 0,
      markAllLoading: false
    }
  },
  computed: {
    currentUserId() {
      return this.getCurrentUserId()
    }
  },
  methods: {
    // 加载对话列表
    loadConversations() {
      const userId = this.getCurrentUserId()
      if (!userId) {
        ElMessage.warning('请先登录')
        this.$router.push('/login')
        return
      }

      this.conversations = mockDataService.getUserConversations(userId)
      this.updateUnreadCount()
      console.log('💬 加载对话列表:', this.conversations)
    },

    // 加载消息列表
    async loadMessages() {
      this.loading = true
      try {
        const userId = this.getCurrentUserId()
        if (!userId) {
          ElMessage.warning('请先登录')
          this.$router.push('/login')
          return
        }

        this.messages = mockDataService.getUserMessages(userId)
        this.updateUnreadCount()
        console.log('📨 加载消息列表:', this.messages)
      } catch (error) {
        console.error('❌ 加载消息列表失败:', error)
        ElMessage.error('加载消息列表失败')
      } finally {
        this.loading = false
      }
    },

    // 选择对话
    selectConversation(conversation) {
      this.activeConversation = conversation
      
      // 标记对话为已读
      mockDataService.markConversationAsRead(conversation.id, this.currentUserId)
      
      // 加载该对话的消息
      this.loadConversationMessages(conversation)
      
      // 更新未读计数
      this.updateUnreadCount()
      
      // 滚动到底部
      this.$nextTick(() => {
        this.scrollToBottom()
      })
    },

    // 加载对话消息
    loadConversationMessages(conversation) {
      const userId = this.getCurrentUserId()
      this.activeConversationMessages = mockDataService.getUserMessages(userId).filter(msg => {
        return (
          (msg.sender_id === conversation.user1_id && msg.receiver_id === conversation.user2_id) ||
          (msg.sender_id === conversation.user2_id && msg.receiver_id === conversation.user1_id)
        )
      }).sort((a, b) => new Date(a.created_time) - new Date(b.created_time))
    },

    // 发送消息
    sendMessage() {
      if (!this.newMessage.trim() || !this.activeConversation) return

      const userId = this.getCurrentUserId()
      const userInfo = this.getCurrentUserInfo()
      
      // 确定收件人
      const receiverId = this.activeConversation.user1_id === userId ? 
        this.activeConversation.user2_id : this.activeConversation.user1_id
      const receiverName = this.activeConversation.user1_id === userId ? 
        this.activeConversation.user2_name : this.activeConversation.user1_name

      // 发送消息
      const message = mockDataService.sendMessage(
        userId,
        userInfo.name || userInfo.username || '用户',
        receiverId,
        receiverName,
        this.activeConversation.product_id,
        this.newMessage.trim()
      )

      if (message) {
        // 重新加载对话消息
        this.loadConversationMessages(this.activeConversation)
        // 重新加载对话列表以更新最后消息
        this.loadConversations()
        
        ElMessage.success('消息发送成功')
        this.newMessage = ''
        this.scrollToBottom()
      } else {
        ElMessage.error('发送失败')
      }
    },

    scrollToBottom() {
      this.$nextTick(() => {
        const container = this.$refs.messagesList
        if (container) {
          container.scrollTop = container.scrollHeight
        }
      })
    },

    showUserInfo(conversation) {
      const otherUserId = conversation.user1_id === this.currentUserId ? 
        conversation.user2_id : conversation.user1_id
      const otherUserName = conversation.user1_id === this.currentUserId ? 
        conversation.user2_name : conversation.user1_name
      
      ElMessage.info(`用户: ${otherUserName} (ID: ${otherUserId})`)
    },

    // 清除对话记录
    clearConversation(conversationId) {
      ElMessageBox.confirm('确定要清除聊天记录吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        const success = mockDataService.clearConversation(conversationId)
        if (success) {
          this.loadConversations()
          this.activeConversation = null
          this.activeConversationMessages = []
          ElMessage.success('聊天记录已清除')
        } else {
          ElMessage.error('清除失败')
        }
      })
    },

    // 创建新对话
    createNewConversation() {
      if (!this.newMessageForm.recipientId || !this.newMessageForm.content.trim()) {
        ElMessage.warning('请填写收件人和消息内容')
        return
      }

      const userId = this.getCurrentUserId()
      const userInfo = this.getCurrentUserInfo()
      const recipient = this.potentialRecipients.find(u => u.id === this.newMessageForm.recipientId)
      
      if (!recipient) {
        ElMessage.error('收件人不存在')
        return
      }

      // 发送消息
      const message = mockDataService.sendMessage(
        userId,
        userInfo.name || userInfo.username || '用户',
        this.newMessageForm.recipientId,
        recipient.name,
        this.newMessageForm.productId,
        this.newMessageForm.content.trim()
      )

      if (message) {
        // 重新加载对话列表
        this.loadConversations()
        
        // 选择新创建的对话
        const newConversation = this.conversations.find(conv => 
          (conv.user1_id === userId && conv.user2_id === this.newMessageForm.recipientId) ||
          (conv.user1_id === this.newMessageForm.recipientId && conv.user2_id === userId)
        )
        
        if (newConversation) {
          this.selectConversation(newConversation)
        }
        
        this.showNewMessageDialog = false
        this.newMessageForm = {
          recipientId: '',
          productId: '',
          content: ''
        }
        ElMessage.success('消息发送成功')
      } else {
        ElMessage.error('发送失败')
      }
    },

    // 标记单条消息为已读
    async markAsRead(messageId) {
      try {
        const success = mockDataService.markMessageAsRead(messageId)
        if (success) {
          ElMessage.success('标记为已读')
          await this.loadMessages() // 重新加载消息列表
        } else {
          ElMessage.error('操作失败')
        }
      } catch (error) {
        console.error('标记已读失败:', error)
        ElMessage.error('操作失败')
      }
    },

    // 标记所有消息为已读
    async markAllAsRead() {
      this.markAllLoading = true
      try {
        const userId = this.getCurrentUserId()
        const success = mockDataService.markAllMessagesAsRead(userId)
        if (success) {
          ElMessage.success('所有消息已标记为已读')
          await this.loadMessages() // 重新加载消息列表
        } else {
          ElMessage.info('没有未读消息')
        }
      } catch (error) {
        console.error('标记全部已读失败:', error)
        ElMessage.error('操作失败')
      } finally {
        this.markAllLoading = false
      }
    },

    goToProductDetail(productId) {
      if (productId) {
        this.$router.push(`/product/${productId}`)
      }
    },

    getProductTitle(productId) {
      const product = mockDataService.getProductById(productId)
      return product ? product.title : '商品已删除'
    },

    // 获取对话对方的名称
    getConversationName(conversation) {
      const userId = this.getCurrentUserId()
      return conversation.user1_id === userId ? conversation.user2_name : conversation.user1_name
    },

    formatTime(timeString) {
      if (!timeString) return ''
      try {
        const date = new Date(timeString)
        return date.toLocaleString('zh-CN')
      } catch (error) {
        return ''
      }
    },

    formatMessageTime(timeString) {
      return new Date(timeString).toLocaleTimeString('zh-CN', {
        hour: '2-digit',
        minute: '2-digit'
      })
    },

    getCurrentUserId() {
      const userInfoStr = localStorage.getItem('userInfo')
      if (userInfoStr) {
        try {
          const userInfo = JSON.parse(userInfoStr)
          return userInfo.student_id || userInfo.id || 'mock-user-1'
        } catch (e) {
          console.error('解析用户信息失败:', e)
        }
      }
      return 'mock-user-1'
    },

    getCurrentUserInfo() {
      const userInfoStr = localStorage.getItem('userInfo')
      if (userInfoStr) {
        try {
          return JSON.parse(userInfoStr)
        } catch (e) {
          console.error('解析用户信息失败:', e)
        }
      }
      return {
        name: '用户',
        username: 'user'
      }
    },

    toggleViewMode() {
      this.viewMode = this.viewMode === 'conversations' ? 'list' : 'conversations'
      if (this.viewMode === 'list') {
        this.loadMessages()
      } else {
        this.loadConversations()
      }
    },

    updateUnreadCount() {
      const userId = this.getCurrentUserId()
      this.unreadCount = mockDataService.getUnreadMessageCount(userId)
    }
  },
  mounted() {
    this.loadConversations()
    // 加载潜在收件人
    this.potentialRecipients = mockDataService.getPotentialRecipients()
    this.userProducts = mockDataService.getUserProducts(this.getCurrentUserId())
    this.updateUnreadCount()
  }
}
</script>

<style scoped>
.messages-page-wrapper {
  min-height: 100vh;
  background-color: #f5f7fa;
  overflow-y: auto;
  padding: 0;
}

.page-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
  min-height: calc(100vh - 140px);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-actions {
  display: flex;
  gap: 10px;
  align-items: center;
}

.unread-badge {
  margin-left: 10px;
}

.messages-content {
  display: flex;
  height: 600px;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
}

.conversations-list {
  width: 300px;
  border-right: 1px solid #e4e7ed;
  overflow-y: auto;
}

.conversation-item {
  padding: 15px;
  border-bottom: 1px solid #f0f0f0;
  cursor: pointer;
  transition: background-color 0.3s;
  display: flex;
  gap: 12px;
  position: relative;
}

.conversation-item:hover {
  background-color: #f5f7fa;
}

.conversation-item.active {
  background-color: #ecf5ff;
  border-right: 3px solid #409eff;
}

.conversation-item.unread {
  background-color: #f0f9ff;
}

.conversation-avatar {
  position: relative;
  flex-shrink: 0;
}

.conversation-badge {
  position: absolute;
  top: -5px;
  right: -5px;
}

.conversation-info {
  flex: 1;
  min-width: 0;
}

.conversation-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 5px;
}

.conversation-name {
  font-weight: 500;
  color: #303133;
  font-size: 14px;
}

.conversation-time {
  font-size: 12px;
  color: #909399;
}

.conversation-preview {
  font-size: 14px;
  color: #606266;
  margin-bottom: 5px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.conversation-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.product-info {
  font-size: 12px;
  color: #909399;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 70%;
}

.empty-conversations {
  padding: 40px 20px;
  text-align: center;
}

.message-dialog {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.dialog-header {
  padding: 15px 20px;
  border-bottom: 1px solid #e4e7ed;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.dialog-header h3 {
  margin: 0;
  font-size: 16px;
}

.header-actions {
  display: flex;
  gap: 10px;
}

.messages-list {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
  background-color: #fafafa;
}

.message-item {
  margin-bottom: 15px;
  display: flex;
}

.message-item.own-message {
  justify-content: flex-end;
}

.message-content {
  max-width: 70%;
  padding: 10px 15px;
  border-radius: 8px;
  background-color: white;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.own-message .message-content {
  background-color: #409eff;
  color: white;
}

.message-text {
  margin-bottom: 5px;
  word-break: break-word;
}

.message-time {
  font-size: 12px;
  color: #909399;
  text-align: right;
}

.own-message .message-time {
  color: rgba(255, 255, 255, 0.8);
}

.message-input {
  padding: 15px 20px;
  border-top: 1px solid #e4e7ed;
}

.input-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 10px;
}

.empty-state {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 消息列表视图样式 */
.messages-list-view {
  min-height: 500px;
}

.messages-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.message-item {
  transition: all 0.3s;
  border-left: 4px solid transparent;
}

.message-item.unread {
  border-left-color: #409eff;
  background-color: #f0f9ff;
}

.message-item:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.message-content {
  padding: 8px 0;
}

.message-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 12px;
}

.message-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.message-type {
  margin-bottom: 4px;
}

.message-party {
  font-size: 14px;
  color: #606266;
}

.message-time {
  font-size: 12px;
  color: #909399;
}

.message-status {
  flex-shrink: 0;
}

.message-body {
  margin-bottom: 12px;
}

.message-text {
  line-height: 1.5;
  color: #303133;
  margin-bottom: 8px;
}

.message-product {
  font-size: 14px;
}

.message-actions {
  display: flex;
  justify-content: flex-end;
}

.loading-state {
  padding: 40px 0;
}

.empty-state {
  padding: 60px 0;
}

/* 新消息对话框样式 */
.new-message-dialog .dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 20px;
}

@media (max-width: 768px) {
  .messages-page-wrapper {
    padding: 0;
  }
  
  .page-container {
    padding: 10px;
    min-height: calc(100vh - 120px);
  }
  
  .messages-content {
    flex-direction: column;
    height: auto;
  }
  
  .conversations-list {
    width: 100%;
    height: 200px;
    border-right: none;
    border-bottom: 1px solid #e4e7ed;
  }
  
  .message-dialog {
    height: 400px;
  }
  
  .message-header {
    flex-direction: column;
    gap: 8px;
  }
  
  .message-status {
    align-self: flex-start;
  }
  
  .header-actions {
    flex-direction: column;
    gap: 10px;
    align-items: flex-start;
  }
}
</style>