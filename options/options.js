// 数字人Chrome扩展 - 配置页面脚本

// DOM元素
const avatarAppIdInput = document.getElementById('avatarAppId')
const avatarAppSecretInput = document.getElementById('avatarAppSecret')
const llmProviderSelect = document.getElementById('llmProvider')
const llmApiKeyInput = document.getElementById('llmApiKey')
const llmModelIdInput = document.getElementById('llmModelId')
const llmBaseUrlInput = document.getElementById('llmBaseUrl')
const asrAppIdInput = document.getElementById('asrAppId')
const asrSecretIdInput = document.getElementById('asrSecretId')
const asrSecretKeyInput = document.getElementById('asrSecretKey')
const vadTimeoutInput = document.getElementById('vadTimeout')
const continuousChatCheckbox = document.getElementById('continuousChat')
const saveBtn = document.getElementById('saveBtn')
const resetBtn = document.getElementById('resetBtn')
const messageEl = document.getElementById('message')

// 大模型提供商配置
const LLM_PROVIDERS = {
  volcengine_response: {
    name: '火山方舟',
    baseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
    modelPlaceholder: 'ep-xxxx-xxxx'
  },
  kimi: {
    name: 'Kimi（月之暗面）',
    baseUrl: 'https://api.moonshot.cn/v1',
    modelPlaceholder: 'kimi-k2.5'
  },
  glm: {
    name: 'GLM（智谱AI）',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    modelPlaceholder: 'glm-4.6'
  },
  volcengine_chat: {
    name: '火山方舟',
    baseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
    modelPlaceholder: 'ep-xxxx-xxxx'
  }
}

// 初始化
async function init() {
  // 加载已保存的配置
  await loadConfig()
  
  // 绑定事件
  saveBtn.addEventListener('click', saveConfig)
  resetBtn.addEventListener('click', resetConfig)
  llmProviderSelect.addEventListener('change', updateLLMPlaceholder)
  
  // 初始化占位符
  updateLLMPlaceholder()
}

// 加载配置
async function loadConfig() {
  const config = await getConfig()
  
  if (config.avatarAppId) avatarAppIdInput.value = config.avatarAppId
  if (config.avatarAppSecret) avatarAppSecretInput.value = config.avatarAppSecret
  if (config.llmProvider) llmProviderSelect.value = config.llmProvider
  if (config.llmApiKey) llmApiKeyInput.value = config.llmApiKey
  if (config.llmModelId) llmModelIdInput.value = config.llmModelId
  if (config.llmBaseUrl) llmBaseUrlInput.value = config.llmBaseUrl
  if (config.asrAppId) asrAppIdInput.value = config.asrAppId
  if (config.asrSecretId) asrSecretIdInput.value = config.asrSecretId
  if (config.asrSecretKey) asrSecretKeyInput.value = config.asrSecretKey
  if (config.vadTimeout) vadTimeoutInput.value = config.vadTimeout
  if (config.continuousChat !== undefined) continuousChatCheckbox.checked = config.continuousChat
  
  updateLLMPlaceholder()
}

// 获取配置
async function getConfig() {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ action: 'getConfig' }, (response) => {
      resolve(response.config || {})
    })
  })
}

// 保存配置
async function saveConfig() {
  // 验证必填字段
  if (!avatarAppIdInput.value.trim()) {
    showMessage('请填写数字人 App ID', 'error')
    return
  }
  
  if (!avatarAppSecretInput.value.trim()) {
    showMessage('请填写数字人 App Secret', 'error')
    return
  }
  
  if (!llmApiKeyInput.value.trim()) {
    showMessage('请填写大模型 API Key', 'error')
    return
  }
  
  if (!llmModelIdInput.value.trim()) {
    showMessage('请填写大模型模型ID', 'error')
    return
  }
  
  const config = {
    avatarAppId: avatarAppIdInput.value.trim(),
    avatarAppSecret: avatarAppSecretInput.value.trim(),
    llmProvider: llmProviderSelect.value,
    llmApiKey: llmApiKeyInput.value.trim(),
    llmModelId: llmModelIdInput.value.trim(),
    llmBaseUrl: llmBaseUrlInput.value.trim(),
    asrAppId: asrAppIdInput.value.trim(),
    asrSecretId: asrSecretIdInput.value.trim(),
    asrSecretKey: asrSecretKeyInput.value.trim(),
    vadTimeout: parseInt(vadTimeoutInput.value) || 400,
    continuousChat: continuousChatCheckbox.checked
  }
  
  // 保存到chrome.storage
  await chrome.runtime.sendMessage({ action: 'saveConfig', config })
  
  showMessage('配置保存成功！', 'success')
}

// 重置配置
async function resetConfig() {
  if (confirm('确定要重置所有配置吗？')) {
    avatarAppIdInput.value = ''
    avatarAppSecretInput.value = ''
    llmProviderSelect.value = 'volcengine_response'
    llmApiKeyInput.value = ''
    llmModelIdInput.value = ''
    llmBaseUrlInput.value = ''
    asrAppIdInput.value = ''
    asrSecretIdInput.value = ''
    asrSecretKeyInput.value = ''
    vadTimeoutInput.value = 400
    continuousChatCheckbox.checked = true
    
    updateLLMPlaceholder()
    showMessage('配置已重置', 'info')
  }
}

// 更新大模型占位符
function updateLLMPlaceholder() {
  const provider = llmProviderSelect.value
  const config = LLM_PROVIDERS[provider]
  
  llmModelIdInput.placeholder = config.modelPlaceholder
  llmBaseUrlInput.value = config.baseUrl
}

// 显示消息
function showMessage(text, type) {
  messageEl.textContent = text
  messageEl.className = `message ${type}`
  messageEl.style.display = 'block'
  
  // 3秒后自动隐藏
  setTimeout(() => {
    messageEl.style.display = 'none'
  }, 3000)
}

// 初始化
init()
