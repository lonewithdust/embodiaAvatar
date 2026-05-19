// 数字人Chrome扩展 - Popup脚本

// DOM元素
const toggleWidgetBtn = document.getElementById('toggleWidget')
const openOptionsBtn = document.getElementById('openOptions')
const openDiagnosticBtn = document.getElementById('openDiagnostic')
const statusEl = document.getElementById('status')

// 初始化
async function init() {
  // 检查配置状态
  const config = await getConfig()
  updateStatus(config)
  
  // 绑定事件
  toggleWidgetBtn.addEventListener('click', toggleWidget)
  openOptionsBtn.addEventListener('click', openOptions)
  openDiagnosticBtn.addEventListener('click', openDiagnostic)
}

// 获取配置
async function getConfig() {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ action: 'getConfig' }, (response) => {
      resolve(response.config || {})
    })
  })
}

// 更新状态显示
function updateStatus(config) {
  const statusDot = statusEl.querySelector('.status-dot')
  const statusText = statusEl.querySelector('.status-text')
  
  if (config.avatarAppId && config.llmApiKey) {
    statusDot.classList.add('configured')
    statusText.textContent = '已配置'
  } else {
    statusDot.classList.remove('configured')
    statusText.textContent = '未配置'
  }
}

// 切换数字人窗口
async function toggleWidget() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  
  chrome.tabs.sendMessage(tab.id, { action: 'toggleWidget' })
  
  // 关闭popup
  window.close()
}

// 打开配置页面
function openOptions() {
  chrome.runtime.openOptionsPage()
  window.close()
}

// 打开诊断页面
function openDiagnostic() {
  chrome.tabs.create({
    url: 'diagnostic/diagnostic.html'
  })
  window.close()
}

// 初始化
init()
