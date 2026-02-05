import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import { ToastService } from './services/ToastService'

/**
 * 创建 Vue 应用实例
 * 配置全局错误处理器和自定义指令
 * 验证需求：10.1, 10.2 - 错误处理与用户体验
 */
const app = createApp(App)

/**
 * 自定义指令：点击外部关闭
 * 用于下拉菜单等组件
 */
app.directive('click-outside', {
  mounted(el, binding) {
    el.clickOutsideEvent = (event: Event) => {
      // 检查点击是否在元素外部
      if (!(el === event.target || el.contains(event.target as Node))) {
        // 调用绑定的方法
        binding.value(event)
      }
    }
    document.addEventListener('click', el.clickOutsideEvent)
  },
  unmounted(el) {
    document.removeEventListener('click', el.clickOutsideEvent)
  }
})

/**
 * 全局错误处理器
 * 捕获所有未处理的错误并显示友好提示
 * 验证需求：10.2 - 显示友好的错误提示而不是白屏或崩溃
 */
app.config.errorHandler = (err, instance, info) => {
  console.error('全局错误:', err, info)
  
  // 显示友好的错误提示
  const errorMessage = err instanceof Error ? err.message : '发生未知错误'
  ToastService.error(`应用错误: ${errorMessage}`)
  
  // 可选：上报错误到监控服务
  // reportErrorToMonitoring(err, info)
}

/**
 * 全局警告处理器（开发环境）
 */
if (import.meta.env.DEV) {
  app.config.warnHandler = (msg, instance, trace) => {
    console.warn('Vue 警告:', msg, trace)
  }
}

/**
 * 全局未捕获的 Promise 错误处理
 * 验证需求：10.2 - 错误处理
 */
window.addEventListener('unhandledrejection', (event) => {
  console.error('未处理的 Promise 错误:', event.reason)
  
  const errorMessage = event.reason instanceof Error 
    ? event.reason.message 
    : '发生异步操作错误'
  
  ToastService.error(`异步错误: ${errorMessage}`)
  
  // 阻止默认的错误处理（避免在控制台显示）
  event.preventDefault()
})

/**
 * 全局错误事件处理
 * 捕获资源加载错误等
 */
window.addEventListener('error', (event) => {
  // 忽略资源加载错误（如图片、脚本等）
  if (event.target !== window) {
    console.error('资源加载错误:', event)
    return
  }
  
  console.error('全局错误事件:', event.error)
  
  const errorMessage = event.error instanceof Error 
    ? event.error.message 
    : '发生未知错误'
  
  ToastService.error(`错误: ${errorMessage}`)
})

// 挂载应用
app.mount('#app')
