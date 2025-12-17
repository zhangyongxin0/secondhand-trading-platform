import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import axios from 'axios'
import App from './App.vue'
import router from './router'

const app = createApp(App)

// 第一步：先使用路由
app.use(router)

// 第二步：再使用Element Plus
app.use(ElementPlus)

// 注册所有Element Plus图标
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}

// 配置axios - 动态设置基础URL
const getBaseURL = () => {
  const currentHostname = window.location.hostname
  const currentOrigin = window.location.origin
  
  console.log('🌐 环境检测:', {
    当前域名: currentHostname,
    完整地址: currentOrigin,
    环境模式: import.meta.env.MODE
  })
  
  // 如果在 ngrok 环境中，使用相对路径
  if (currentHostname.includes('ngrok-free.dev') || 
      currentHostname.includes('ngrok.io') ||
      currentHostname.includes('ngrok-free.app')) {
    console.log('✅ 检测到 NGROK 环境，使用相对路径 /api')
    return '/api'
  }
  
  // 本地开发环境
  console.log('💻 本地开发环境，使用 http://localhost:5000')
  return 'http://localhost:5000'
}

// 设置axios配置
axios.defaults.baseURL = getBaseURL()
axios.defaults.timeout = 15000  // 增加超时时间
axios.defaults.withCredentials = false

// 请求拦截器
axios.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    
    if (!config.headers['Content-Type']) {
      config.headers['Content-Type'] = 'application/json'
    }
    
    console.log('🚀 发起API请求:')
    console.log('   方法:', config.method?.toUpperCase())
    console.log('   地址:', config.url)
    console.log('   基础URL:', config.baseURL)
    console.log('   完整URL:', (config.baseURL || '') + (config.url || ''))
    console.log('   数据:', config.data)
    
    return config
  },
  (error) => {
    console.error('❌ 请求配置错误:', error)
    return Promise.reject(error)
  }
)

// 响应拦截器
axios.interceptors.response.use(
  (response) => {
    console.log(`✅ 请求成功 [${response.status}]: ${response.config.url}`)
    return response.data
  },
  (error) => {
    console.error('❌ 请求失败详情:')
    
    if (error.response) {
      // 服务器返回了错误状态码
      console.error('   状态码:', error.response.status)
      console.error('   错误数据:', error.response.data)
      console.error('   请求URL:', error.response.config?.url)
    } else if (error.request) {
      // 请求发送了但没有收到响应
      console.error('   无响应 received - 可能原因:')
      console.error('   - 后端服务未启动')
      console.error('   - 网络连接问题')
      console.error('   - CORS 阻止了请求')
      console.error('   请求实例:', error.request)
    } else {
      // 请求配置出错
      console.error('   请求配置错误:', error.message)
    }
    
    console.error('   完整错误对象:', error)
    
    // 延迟显示消息，确保Element Plus已初始化
    setTimeout(() => {
      if (error.response) {
        const { status, data } = error.response
        
        switch (status) {
          case 400:
            showMessage(data?.message || '请求参数错误', 'error')
            break
          case 401:
            localStorage.removeItem('token')
            localStorage.removeItem('userInfo')
            showMessage('登录已过期，请重新登录', 'error')
            if (router.currentRoute.value.path !== '/login') {
              router.push('/login')
            }
            break
          case 403:
            showMessage('没有权限执行此操作', 'error')
            break
          case 404:
            showMessage('请求的资源不存在', 'error')
            break
          case 500:
            showMessage('服务器内部错误，请稍后重试', 'error')
            break
          default:
            showMessage(data?.message || `请求失败 (${status})`, 'error')
        }
      } else if (error.request) {
        showMessage('网络连接失败，请检查：1.后端服务是否运行 2.网络连接', 'error')
      } else {
        showMessage('请求配置错误: ' + error.message, 'error')
      }
    }, 100)
    
    return Promise.reject(error)
  }
)

// 安全的消息提示函数
function showMessage(message, type = 'error') {
  // 确保Element Plus已加载
  if (typeof ElementPlus !== 'undefined') {
    // 使用Element Plus的ElMessage
    const { ElMessage } = ElementPlus
    if (ElMessage) {
      ElMessage({
        message,
        type,
        duration: 5000,
        showClose: true
      })
    }
  } else {
    // 降级处理
    console[type === 'error' ? 'error' : 'log'](message)
    // 备用提示
    if (type === 'error') {
      alert('错误: ' + message)
    }
  }
}

// 将axios挂载到全局
app.config.globalProperties.$http = axios
window.axios = axios

// 全局配置
app.config.globalProperties.$ELEMENT = {
  size: 'default',
  zIndex: 2000
}

// 全局错误处理
app.config.errorHandler = (err, instance, info) => {
  console.error('Vue应用错误:', err)
  console.error('错误组件:', instance)
  console.error('错误信息:', info)
}

// 全局属性 - 环境变量
app.config.globalProperties.$env = {
  isDevelopment: import.meta.env.MODE === 'development',
  isProduction: import.meta.env.MODE === 'production',
  apiBaseUrl: axios.defaults.baseURL
}

// 启动前的环境信息
console.log('=== 🚀 应用启动配置 ===')
console.log('当前域名:', window.location.hostname)
console.log('完整地址:', window.location.origin)
console.log('API基础地址:', axios.defaults.baseURL)
console.log('环境模式:', import.meta.env.MODE)
console.log('VITE_API_BASE_URL:', import.meta.env.VITE_API_BASE_URL)
console.log('========================')

app.mount('#app')

export default app