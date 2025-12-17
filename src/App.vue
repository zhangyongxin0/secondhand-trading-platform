<template>
  <div id="app">
    <!-- 使用头部组件 -->
    <Header 
      :userInfo="userInfo" 
      @logout="handleLogout" 
    />

    <main class="app-main">
      <!-- 使用 router-view 显示当前路由对应的页面 -->
      <router-view 
        :userInfo="userInfo"
        @login-success="handleLoginSuccess"
        @register-success="handleRegisterSuccess"
      />
    </main>

    <el-footer class="app-footer">
      <div class="footer-content">
        <p>广东药科大学 - 校园二手交易平台</p>
        <p>后端API地址: http://localhost:5000</p>
      </div>
    </el-footer>
  </div>
</template>

<script>
import Header from './components/Header.vue'

export default {
  name: 'App',
  components: {
    Header
  },
  data() {
    return {
      userInfo: null
    }
  },
  methods: {
    handleLogout() {
      this.userInfo = null
      localStorage.removeItem('userInfo')
      localStorage.removeItem('token')
      this.$message.success('已退出登录')
      // 退出后跳转到首页
      this.$router.push('/')
    },
    handleRegisterSuccess() {
      this.$message.success('注册成功，请登录')
      // 注册成功后跳转到登录页
      this.$router.push('/login')
    },
    handleLoginSuccess(userData) {
      // 确保用户信息包含所有必要字段
      this.userInfo = {
        student_id: userData.student_id,
        name: userData.name,
        college: userData.college || '未设置',
        major: userData.major || '未设置',
        email: userData.email || '未设置',
        phone: userData.phone || '未设置',
        token: userData.token
      }
      this.$message.success('登录成功')
      // 登录成功后跳转到首页
      this.$router.push('/')
    }
  },
  mounted() {
    // 检查本地存储的登录状态
    const savedUserInfo = localStorage.getItem('userInfo')
    if (savedUserInfo) {
      try {
        this.userInfo = JSON.parse(savedUserInfo)
      } catch (e) {
        console.error('解析用户信息失败:', e)
        localStorage.removeItem('userInfo')
      }
    }
  },
  watch: {
    userInfo: {
      handler(newUserInfo) {
        if (newUserInfo) {
          localStorage.setItem('userInfo', JSON.stringify(newUserInfo))
        } else {
          localStorage.removeItem('userInfo')
        }
      },
      deep: true
    }
  }
}
</script>

<style>
/* 全局重置样式 */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

/* 修复HTML和Body的滚动问题 */
html {
  height: 100%;
  overflow: auto;
}

body {
  height: 100%;
  margin: 0;
  padding: 0;
  font-family: 'Helvetica Neue', Arial, 'PingFang SC', 'Microsoft YaHei', sans-serif;
  background-color: #f5f7fa;
  line-height: 1.6;
  overflow: auto;
  position: relative;
}

/* 修复App根容器 */
#app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  position: relative;
  overflow: visible;
}

/* 修复主内容区域 */
.app-main {
  flex: 1 0 auto;
  width: 100%;
  min-height: calc(100vh - 140px);
  position: relative;
  overflow: visible;
  padding: 0;
  margin: 0;
}

/* 修复页脚 */
.app-footer {
  background: #303133;
  color: white;
  text-align: center;
  padding: 20px;
  flex-shrink: 0;
  width: 100%;
  position: relative;
  z-index: 1;
}

.footer-content p {
  margin: 5px 0;
  color: rgba(255, 255, 255, 0.8);
}

/* 修复页面容器 */
.page-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
  min-height: 100%;
  overflow: visible;
  position: relative;
}

/* 修复卡片头部 */
.card-header {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
}

/* 修复路由视图容器 */
.router-view-container {
  min-height: 100%;
  display: block;
  position: relative;
  overflow: visible;
}

/* 修复Element Plus组件样式 */
.el-main {
  padding: 0 !important;
  overflow: visible !important;
  position: relative;
}

.el-card {
  margin-bottom: 20px;
  overflow: visible;
}

.el-card__body {
  overflow: visible;
}

/* 修复各个页面的滚动 */
.home-page,
.products-page,
.product-detail-page,
.search-page,
.publish-page,
.my-products-page,
.login-page,
.register-page {
  min-height: 100%;
  overflow: visible;
  position: relative;
}

/* 修复滚动容器 */
.scroll-container {
  overflow-y: auto;
  height: 100%;
  position: relative;
}

/* 修复页面包装器 */
.page-wrapper {
  min-height: 100vh;
  background-color: #f5f7fa;
  overflow-y: auto;
  position: relative;
  padding: 0;
  margin: 0;
}

/* 修复发布页面特定样式 */
.publish-page-wrapper {
  min-height: 100vh;
  background-color: #f5f7fa;
  padding: 20px;
  position: relative;
  overflow: visible;
}

/* 修复我的商品页面特定样式 */
.my-products-wrapper {
  min-height: 100vh;
  background-color: #f5f7fa;
  padding: 20px;
  position: relative;
  overflow: visible;
}

/* 修复首页特定样式 */
.home-wrapper {
  min-height: 100vh;
  background-color: #f5f7fa;
  position: relative;
  overflow: visible;
}

/* 修复商品详情页面特定样式 */
.product-detail-wrapper {
  min-height: 100vh;
  background-color: #f5f7fa;
  position: relative;
  overflow: visible;
}

/* 修复搜索页面特定样式 */
.search-page-wrapper {
  min-height: 100vh;
  background-color: #f5f7fa;
  position: relative;
  overflow: visible;
}

/* 修复登录注册页面特定样式 */
.login-wrapper,
.register-wrapper {
  min-height: 100vh;
  background-color: #f5f7fa;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: auto;
}

/* 修复表格滚动 */
.el-table__body-wrapper {
  overflow-x: auto;
}

/* 修复上传组件 */
.el-upload {
  overflow: visible;
}

.el-upload-list {
  overflow: visible;
}

/* 修复对话框滚动 */
.el-dialog__body {
  max-height: 70vh;
  overflow-y: auto;
}

/* 修复表单滚动 */
.el-form {
  overflow: visible;
}

.el-form-item {
  overflow: visible;
}

/* 修复图片预览 */
.el-image {
  overflow: visible;
}

/* 修复消息框 */
.el-message {
  z-index: 9999 !important;
}

/* 修复加载状态 */
.el-loading-mask {
  z-index: 2000 !important;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .app-main {
    min-height: calc(100vh - 120px);
    padding: 0;
  }
  
  .app-footer {
    padding: 15px;
  }
  
  .page-container {
    padding: 10px;
  }
  
  .publish-page-wrapper,
  .my-products-wrapper {
    padding: 10px;
  }
}

@media (max-width: 480px) {
  .app-main {
    min-height: calc(100vh - 100px);
  }
  
  .app-footer {
    padding: 10px;
  }
  
  .page-container {
    padding: 8px;
  }
  
  .publish-page-wrapper,
  .my-products-wrapper {
    padding: 8px;
  }
}

/* 修复导航栏相关样式 */
.app-header {
  position: sticky;
  top: 0;
  z-index: 1000;
  width: 100%;
}

/* 确保所有页面内容都能正常显示 */
.page-content {
  min-height: calc(100vh - 140px);
  position: relative;
  overflow: visible;
}

/* 修复Flex布局问题 */
.flex-container {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.flex-content {
  flex: 1;
  overflow: visible;
}

/* 修复可能被隐藏的内容 */
:deep(.el-container) {
  overflow: visible !important;
}

:deep(.el-header) {
  overflow: visible !important;
}

:deep(.el-footer) {
  overflow: visible !important;
}

/* 修复可能影响滚动的其他样式 */
.no-scroll {
  overflow: visible !important;
}

.allow-scroll {
  overflow-y: auto !important;
}

/* 修复固定高度问题 */
.auto-height {
  height: auto !important;
  min-height: auto !important;
}

/* 修复可能被截断的内容 */
.overflow-visible {
  overflow: visible !important;
}

/* 修复z-index层级问题 */
.z-index-normal {
  z-index: 1;
}

.z-index-high {
  z-index: 1000;
}

.z-index-max {
  z-index: 9999;
}
</style>