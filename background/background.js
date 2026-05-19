// 数字人Chrome扩展 - 后台脚本

// 扩展安装时初始化
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    // 首次安装，打开配置页面
    chrome.tabs.create({
      url: 'options/options.html'
    })
  }
})

// 监听来自content script或popup的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  switch (request.action) {
    case 'getConfig':
      // 获取配置
      getConfig().then(config => {
        sendResponse({ success: true, config })
      })
      return true // 异步响应
    
    case 'saveConfig':
      // 保存配置
      saveConfig(request.config).then(() => {
        sendResponse({ success: true })
      })
      return true
    
    case 'toggleWidget':
      // 切换数字人窗口显示
      toggleWidget(sender.tab.id)
      sendResponse({ success: true })
      break
    
    case 'getSelectedText':
      // 获取选中内容
      chrome.tabs.sendMessage(sender.tab.id, {
        action: 'getSelectedText'
      }, (response) => {
        sendResponse(response)
      })
      return true
    
    default:
      sendResponse({ success: false, error: 'Unknown action' })
  }
})

// 获取配置
async function getConfig() {
  const result = await chrome.storage.sync.get([
    'avatarAppId',
    'avatarAppSecret',
    'llmProvider',
    'llmApiKey',
    'llmModelId',
    'llmBaseUrl',
    'asrAppId',
    'asrSecretId',
    'asrSecretKey',
    'vadTimeout',
    'continuousChat'
  ])
  
  return result
}

// 保存配置
async function saveConfig(config) {
  await chrome.storage.sync.set(config)
}

// 切换数字人窗口
function toggleWidget(tabId) {
  chrome.tabs.sendMessage(tabId, {
    action: 'toggleWidget'
  })
}

// 监听快捷键命令
chrome.commands.onCommand.addListener((command) => {
  if (command === 'toggle-widget') {
    // 获取当前活动标签页
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        toggleWidget(tabs[0].id)
      }
    })
  }
})

// 监听标签页更新
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete') {
    // 页面加载完成，可以注入脚本
    chrome.tabs.sendMessage(tabId, {
      action: 'pageLoaded'
    })
  }
})
