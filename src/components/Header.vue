<template>
  <el-header class="app-header">
    <div class="header-content">
      <div class="logo">
        <h1>校园二手交易平台</h1>
        <p class="logo-subtitle">广东药科大学</p>
      </div>
      <el-menu 
        mode="horizontal" 
        :default-active="activeIndex"
        class="navigation-menu"
        router
      >
        <el-menu-item index="/">首页</el-menu-item>
        <el-menu-item index="/my-products">我的商品</el-menu-item>
        <el-menu-item index="/publish">发布商品</el-menu-item>
        
        <!-- 用户未登录时显示登录注册 -->
        <el-menu-item v-if="!userInfo" index="/login">登录</el-menu-item>
        <el-menu-item v-if="!userInfo" index="/register">注册</el-menu-item>
        
        <!-- 用户已登录时显示用户信息和退出 -->
        <el-sub-menu v-if="userInfo" index="user-menu">
          <template #title>
            <div class="user-menu-title">
              <el-icon><User /></el-icon>
              <span class="user-name">{{ userInfo.name }}</span>
              <div class="custom-badge" v-if="unreadCount > 0">
                {{ unreadCount > 99 ? '99+' : unreadCount }}
              </div>
            </div>
          </template>
          <el-menu-item index="/profile">
            <div class="menu-item-content">
              <el-icon><User /></el-icon>
              <span>个人中心</span>
            </div>
          </el-menu-item>
          <el-menu-item index="/favorites">
            <div class="menu-item-content">
              <el-icon><Star /></el-icon>
              <span>我的收藏</span>
            </div>
          </el-menu-item>
          <el-menu-item index="/messages" class="message-menu-item">
            <div class="menu-item-content">
              <el-icon><ChatDotRound /></el-icon>
              <span>我的消息</span>
              <div class="custom-badge menu-badge" v-if="unreadCount > 0">
                {{ unreadCount > 99 ? '99+' : unreadCount }}
              </div>
            </div>
          </el-menu-item>
          <el-menu-item @click="handleLogout" index="logout">
            <div class="menu-item-content">
              <el-icon><SwitchButton /></el-icon>
              <span>退出登录</span>
            </div>
          </el-menu-item>
        </el-sub-menu>
      </el-menu>
    </div>
  </el-header>
</template>

<script>
import { User, Star, SwitchButton, ChatDotRound } from '@element-plus/icons-vue'
import mockDataService from '@/services/mockDataService'

export default {
  name: 'Header',
  components: {
    User,
    Star,
    SwitchButton,
    ChatDotRound
  },
  props: {
    userInfo: {
      type: Object,
      default: null
    }
  },
  data() {
    return {
      activeIndex: '/',
      unreadCount: 0,
      updateInterval: null
    }
  },
  watch: {
    '$route.path': {
      handler(newPath) {
        this.activeIndex = newPath
      },
      immediate: true
    },
    // 监听用户信息变化，当用户登录时加载未读消息数
    userInfo: {
      handler(newUserInfo) {
        if (newUserInfo) {
          console.log('👤 用户已登录，开始加载未读消息数')
          this.loadUnreadCount()
          this.startAutoUpdate()
        } else {
          console.log('👤 用户已退出，清除未读消息数')
          this.unreadCount = 0
          this.stopAutoUpdate()
        }
      },
      immediate: true
    }
  },
  methods: {
    handleLogout() {
      this.$emit('logout')
    },
    
    // 加载未读消息数量 - 连接到真实的 MockDataService
    loadUnreadCount() {
      try {
        const userId = this.getCurrentUserId()
        if (!userId) {
          console.log('❌ 无法获取用户ID')
          this.unreadCount = 0
          return
        }

        console.log('🔄 加载未读消息数，用户ID:', userId)
        this.unreadCount = mockDataService.getUnreadMessageCount(userId)
        console.log('📊 当前未读消息数:', this.unreadCount)
      } catch (error) {
        console.error('❌ 获取未读消息数失败:', error)
        this.unreadCount = 0
      }
    },
    
    // 获取当前用户ID
    getCurrentUserId() {
      if (this.userInfo) {
        const userId = this.userInfo.student_id || this.userInfo.id || 'mock-user-1'
        console.log('🔍 从用户信息获取用户ID:', userId)
        return userId
      }
      
      // 备用方案：从 localStorage 获取
      const userInfoStr = localStorage.getItem('userInfo')
      if (userInfoStr) {
        try {
          const userInfo = JSON.parse(userInfoStr)
          const userId = userInfo.student_id || userInfo.id || 'mock-user-1'
          console.log('🔍 从localStorage获取用户ID:', userId)
          return userId
        } catch (e) {
          console.error('解析用户信息失败:', e)
        }
      }
      
      console.log('❌ 无法获取用户ID')
      return null
    },
    
    // 开始自动更新未读消息数
    startAutoUpdate() {
      // 停止之前的定时器
      this.stopAutoUpdate()
      
      // 每10秒更新一次未读消息数
      this.updateInterval = setInterval(() => {
        this.loadUnreadCount()
      }, 10000)
      
      console.log('🔄 开始自动更新未读消息数')
    },
    
    // 停止自动更新
    stopAutoUpdate() {
      if (this.updateInterval) {
        clearInterval(this.updateInterval)
        this.updateInterval = null
        console.log('🛑 停止自动更新未读消息数')
      }
    },
    
    // 监听页面可见性变化，当页面重新激活时更新未读消息数
    handleVisibilityChange() {
      if (!document.hidden) {
        console.log('📱 页面变为可见，更新未读消息数')
        this.loadUnreadCount()
      }
    },
    
    // 监听路由变化，当进入消息页面时更新未读消息数
    handleRouteChange() {
      console.log('🛣️ 路由变化，更新未读消息数')
      this.loadUnreadCount()
    },
    
    // 监听自定义事件来更新未读消息数
    handleUnreadCountUpdate(event) {
      if (event && event.detail) {
        console.log('🎯 收到未读消息数更新事件:', event.detail)
        this.unreadCount = event.detail.unreadCount || 0
      }
    }
  },
  mounted() {
    console.log('🚀 Header组件已挂载')
    
    // 监听页面可见性变化
    document.addEventListener('visibilitychange', this.handleVisibilityChange)
    
    // 监听路由变化
    this.$watch('$route', this.handleRouteChange)
    
    // 监听自定义事件（从其他组件触发）
    window.addEventListener('updateUnreadCount', this.handleUnreadCountUpdate)
    
    // 如果用户已经登录，立即加载未读消息数
    if (this.userInfo) {
      this.loadUnreadCount()
      this.startAutoUpdate()
    }
  },
  beforeUnmount() {
    console.log('🧹 Header组件即将卸载，清理资源')
    
    // 清理所有监听器和定时器
    this.stopAutoUpdate()
    document.removeEventListener('visibilitychange', this.handleVisibilityChange)
    window.removeEventListener('updateUnreadCount', this.handleUnreadCountUpdate)
  }
}
</script>

<style scoped>
.app-header {
  background: #fff;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
  padding: 0 20px;
  height: 80px;
  display: flex;
  align-items: center;
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
}

.header-content {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.logo h1 {
  color: #409eff;
  margin: 0;
  font-size: 24px;
  font-weight: bold;
}

.logo-subtitle {
  color: #666;
  margin: 0;
  font-size: 12px;
}

.navigation-menu {
  border-bottom: none;
  flex: 1;
  justify-content: flex-end;
}

/* 用户菜单标题容器 */
.user-menu-title {
  display: flex;
  align-items: center;
  position: relative;
  padding-right: 8px;
}

.user-name {
  margin: 0 8px;
  max-width: 80px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

:deep(.el-menu--horizontal > .el-menu-item) {
  height: 60px;
  line-height: 60px;
  border-bottom: 2px solid transparent;
}

:deep(.el-menu--horizontal > .el-menu-item.is-active) {
  border-bottom-color: #409eff;
  color: #409eff;
}

:deep(.el-sub-menu__title) {
  height: 60px;
  line-height: 60px;
  position: relative;
}

/* 完全自定义徽章样式 */
.custom-badge {
  position: absolute;
  background: #f56c6c;
  color: white;
  border-radius: 10px;
  min-width: 18px;
  height: 18px;
  line-height: 18px;
  text-align: center;
  font-size: 10px;
  font-weight: bold;
  padding: 0 4px;
  box-shadow: 0 0 0 1.5px white;
  z-index: 10;
  animation: pulse 2s infinite;
}

/* 徽章脉冲动画 */
@keyframes pulse {
  0% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.05);
  }
  100% {
    transform: scale(1);
  }
}

/* 用户菜单标题上的徽章 */
.user-menu-title .custom-badge {
  top: 10px;
  right: 0;
}

/* 统一所有菜单项的内容容器 */
.menu-item-content {
  display: flex;
  align-items: center;
  width: 100%;
  position: relative;
  padding-right: 20px; /* 为徽章预留空间 */
}

.menu-item-content .el-icon {
  margin-right: 8px;
  flex-shrink: 0;
  width: 16px;
  text-align: center;
}

.menu-item-content span {
  flex: 1;
  text-align: left;
}

/* 消息菜单项特殊样式 */
.message-menu-item .menu-item-content {
  padding-right: 40px; /* 为消息徽章预留更多空间 */
}

/* 菜单徽章 */
.menu-badge {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  margin: 0;
}

/* 完全重置 Element Plus 的菜单项样式 */
:deep(.el-sub-menu .el-menu-item) {
  padding: 0 !important;
  height: 40px !important;
  line-height: 40px !important;
}

:deep(.el-sub-menu .el-menu-item .el-menu-item-content) {
  width: 100%;
}

/* 确保所有菜单项高度一致 */
:deep(.el-sub-menu .el-menu-item) {
  display: flex;
  align-items: center;
}

/* 徽章高亮样式 */
.custom-badge.highlight {
  animation: highlight 0.5s ease-in-out;
}

@keyframes highlight {
  0% {
    transform: scale(1);
    background: #f56c6c;
  }
  50% {
    transform: scale(1.2);
    background: #ff0000;
  }
  100% {
    transform: scale(1);
    background: #f56c6c;
  }
}

/* 响应式设计 */
@media (max-width: 768px) {
  .app-header {
    height: auto;
    padding: 10px;
    position: relative;
  }
  
  .header-content {
    flex-direction: column;
    height: auto;
    padding: 0;
  }
  
  .logo {
    text-align: center;
    margin-bottom: 10px;
  }
  
  .logo h1 {
    font-size: 20px;
  }
  
  .navigation-menu {
    width: 100%;
    justify-content: center;
  }
  
  .user-name {
    max-width: 60px;
  }
  
  .user-menu-title .custom-badge {
    top: 8px;
    right: -2px;
  }
  
  :deep(.el-menu--horizontal > .el-menu-item) {
    height: 50px;
    line-height: 50px;
    font-size: 14px;
  }
  
  :deep(.el-sub-menu__title) {
    height: 50px;
    line-height: 50px;
    font-size: 14px;
  }
  
  /* 移动端调整消息菜单项 */
  .message-menu-item .menu-item-content {
    padding-right: 35px;
  }
  
  .menu-badge {
    right: 6px;
  }
}

@media (max-width: 480px) {
  .logo h1 {
    font-size: 18px;
  }
  
  .user-name {
    max-width: 40px;
    font-size: 12px;
  }
  
  .custom-badge {
    min-width: 16px;
    height: 16px;
    line-height: 16px;
    font-size: 9px;
  }
  
  .message-menu-item .menu-item-content {
    padding-right: 30px;
  }
  
  .menu-badge {
    right: 4px;
  }
}
</style>