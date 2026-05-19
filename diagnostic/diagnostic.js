// 配置诊断工具脚本

const statusEl = document.getElementById('status')
const displayEl = document.getElementById('config-display')
const checkBtn = document.getElementById('checkBtn')
const clearBtn = document.getElementById('clearBtn')
const closeBtn = document.getElementById('closeBtn')

async function checkConfig() {
  statusEl.textContent = '正在读取配置...'
  statusEl.className = 'status'
  
  try {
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
    
    console.log('读取到的配置:', result)
    
    const configItems = [
      { key: 'avatarAppId', label: '数字人 App ID', required: true },
      { key: 'avatarAppSecret', label: '数字人 App Secret', required: true },
      { key: 'llmProvider', label: '大模型提供商', required: true },
      { key: 'llmApiKey', label: '大模型 API Key', required: true },
      { key: 'llmModelId', label: '大模型模型ID', required: true },
      { key: 'llmBaseUrl', label: '大模型请求地址', required: false },
      { key: 'asrAppId', label: '语音识别 App ID', required: false },
      { key: 'asrSecretId', label: '语音识别 Secret ID', required: false },
      { key: 'asrSecretKey', label: '语音识别 Secret Key', required: false },
      { key: 'vadTimeout', label: 'VAD 超时时间', required: false },
      { key: 'continuousChat', label: '连续对话', required: false }
    ]
    
    let html = ''
    let missingRequired = []
    
    configItems.forEach(item => {
      const value = result[item.key]
      const isEmpty = !value && value !== false
      const displayValue = value ? (item.key.includes('Secret') || item.key.includes('Key') ? '***已设置***' : value) : '(未设置)'
      
      html += `
        <div class="config-item">
          <label>${item.label} ${item.required ? '<span class="required">*</span>' : ''}</label>
          <div class="value ${isEmpty ? 'empty' : ''}">${displayValue}</div>
        </div>
      `
      
      if (item.required && isEmpty) {
        missingRequired.push(item.label)
      }
    })
    
    displayEl.innerHTML = html
    
    if (missingRequired.length > 0) {
      statusEl.className = 'status error'
      statusEl.textContent = `❌ 配置不完整！缺少必填项：${missingRequired.join('、')}`
    } else {
      statusEl.className = 'status success'
      statusEl.textContent = '✅ 配置完整！请重新加载扩展后使用。'
    }
    
  } catch (error) {
    statusEl.className = 'status error'
    statusEl.textContent = '❌ 读取配置失败: ' + error.message
    console.error('读取配置失败:', error)
  }
}

async function clearConfig() {
  if (confirm('确定要清除所有配置吗？')) {
    try {
      await chrome.storage.sync.clear()
      statusEl.className = 'status success'
      statusEl.textContent = '✅ 配置已清除！请重新配置。'
      displayEl.innerHTML = ''
    } catch (error) {
      statusEl.className = 'status error'
      statusEl.textContent = '❌ 清除配置失败: ' + error.message
    }
  }
}

function closeWindow() {
  window.close()
}

checkBtn.addEventListener('click', checkConfig)
clearBtn.addEventListener('click', clearConfig)
closeBtn.addEventListener('click', closeWindow)

// 页面加载时自动检查配置
checkConfig()
