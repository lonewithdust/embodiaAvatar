// 数字人Chrome扩展 - 内容脚本

// 数字人窗口状态
let isWidgetVisible = false
let widgetContainer = null
let currentSelectedText = ''

// 初始化
function init() {
  // 创建数字人窗口容器
  createWidgetContainer()
  
  // 监听来自background的消息
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    switch (request.action) {
      case 'toggleWidget':
        toggleWidget()
        sendResponse({ success: true })
        break
      
      case 'getSelectedText':
        sendResponse({ 
          success: true, 
          selectedText: currentSelectedText 
        })
        break
      
      case 'pageLoaded':
        // 页面加载完成
        break
    }
  })
  
  // 监听文本选择事件
  document.addEventListener('mouseup', handleTextSelection)
  
  // 监听键盘快捷键
  document.addEventListener('keydown', (e) => {
    // Ctrl+Shift+A 打开/关闭数字人窗口
    if (e.ctrlKey && e.shiftKey && e.key === 'A') {
      e.preventDefault()
      toggleWidget()
    }
  })
}

// 创建数字人窗口容器
function createWidgetContainer() {
  widgetContainer = document.createElement('div')
  widgetContainer.id = 'digital-avatar-widget-container'
  widgetContainer.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    width: 400px;
    height: 600px;
    z-index: 999999;
    display: none;
    box-shadow: 0 4px 20px rgba(0,0,0,0.3);
    border-radius: 12px;
    overflow: hidden;
    background: white;
  `
  
  document.body.appendChild(widgetContainer)
  
  // 使用iframe加载数字人窗口
  const iframe = document.createElement('iframe')
  iframe.id = 'digital-avatar-iframe'
  iframe.src = chrome.runtime.getURL('injected/avatar-widget.html')
  iframe.allow = 'microphone; camera; autoplay; fullscreen'
  iframe.style.cssText = `
    width: 100%;
    height: 100%;
    border: none;
  `
  
  widgetContainer.appendChild(iframe)
  
  // 监听来自iframe的消息
  window.addEventListener('message', (event) => {
    // 只接受来自我们iframe的消息
    if (event.source === iframe.contentWindow) {
      handleWidgetMessage(event.data)
    }
  })
}

// 处理文本选择
function handleTextSelection() {
  const selection = window.getSelection()
  const selectedText = selection.toString().trim()
  
  if (selectedText.length > 0) {
    currentSelectedText = selectedText
    
    // 通知iframe有新的选中内容
    if (widgetContainer) {
      const iframe = document.getElementById('digital-avatar-iframe')
      if (iframe && iframe.contentWindow) {
        iframe.contentWindow.postMessage({
          type: 'SELECTED_TEXT_UPDATE',
          selectedText: selectedText
        }, '*')
      }
    }
  }
}

// 处理来自widget的消息
function handleWidgetMessage(data) {
  switch (data.type) {
    case 'GET_SELECTED_TEXT':
      // widget请求获取选中内容
      const iframe = document.getElementById('digital-avatar-iframe')
      if (iframe && iframe.contentWindow) {
        iframe.contentWindow.postMessage({
          type: 'SELECTED_TEXT_RESPONSE',
          selectedText: currentSelectedText
        }, '*')
      }
      break
    
    case 'CLOSE_WIDGET':
      // 关闭窗口
      toggleWidget()
      break
  }
}

// 切换窗口显示
function toggleWidget() {
  isWidgetVisible = !isWidgetVisible
  widgetContainer.style.display = isWidgetVisible ? 'block' : 'none'
  
  // 如果打开窗口，立即发送当前的选中内容
  if (isWidgetVisible && currentSelectedText) {
    setTimeout(() => {
      const iframe = document.getElementById('digital-avatar-iframe')
      if (iframe && iframe.contentWindow) {
        iframe.contentWindow.postMessage({
          type: 'SELECTED_TEXT_UPDATE',
          selectedText: currentSelectedText
        }, '*')
      }
    }, 100)
  }
}

// 页面加载完成后初始化
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init)
} else {
  init()
}
