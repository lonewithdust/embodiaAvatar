// 数字人Chrome扩展 - Widget脚本

let LiteSDK = null
let isInitialized = false
let isChatting = false
let abortController = null
let isVoiceChatting = false
let autoStartVoiceChat = false
let voiceChatLoopEnabled = false
let currentSelectedText = ''
let config = null

const GATEWAY_SERVER = 'https://nebula-agent.xingyun3d.com/user/v1/ttsa/session'

const LLM_PROVIDERS = {
  volcengine_response: {
    name: '火山方舟',
    baseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
    apiType: 'response',
    thinkingParam: { type: 'disabled' }
  },
  kimi: {
    name: 'Kimi（月之暗面）',
    baseUrl: 'https://api.moonshot.cn/v1',
    apiType: 'chat',
    thinkingParam: { type: 'disabled' }
  },
  glm: {
    name: 'GLM（智谱AI）',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    apiType: 'chat',
    thinkingParam: { type: 'disabled' }
  },
  volcengine_chat: {
    name: '火山方舟',
    baseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
    apiType: 'chat',
    thinkingParam: { type: 'disabled' }
  }
}

const elements = {
  statusBar: document.getElementById('statusBar'),
  placeholderText: document.getElementById('placeholderText'),
  chatInput: document.getElementById('chatInput'),
  chatBtn: document.getElementById('chatBtn'),
  voiceChatBtn: document.getElementById('voiceChatBtn'),
  stopVoiceBtn: document.getElementById('stopVoiceBtn'),
  voiceIndicator: document.getElementById('voiceIndicator'),
  recognitionResult: document.getElementById('recognitionResult'),
  continuousChat: document.getElementById('continuousChat'),
  closeBtn: document.getElementById('closeBtn'),
  selectedContentIndicator: document.getElementById('selectedContentIndicator')
}

class LLMManager {
  constructor() {
    this.provider = 'volcengine_response'
    this.apiKey = ''
    this.modelId = ''
    this.baseUrl = ''
    this.currentResponseId = null
    this.messages = []
    this.systemPrompt = '你是一个友好的数字人助手，请用简洁、自然的语言回答用户的问题。回答时要像在对话一样自然。'
  }
  
  setConfig(provider, apiKey, modelId, baseUrl) {
    this.provider = provider
    this.apiKey = apiKey
    this.modelId = modelId
    this.baseUrl = baseUrl
  }
  
  getProviderConfig() {
    return LLM_PROVIDERS[this.provider] || null
  }
  
  async streamChat(userMessage, onChunk, signal, contextText = '') {
    const config = this.getProviderConfig()
    
    let finalMessage = userMessage
    if (contextText) {
      finalMessage = `基于以下网页内容：\n${contextText}\n\n用户问题：${userMessage}`
    }
    
    if (config.apiType === 'response') {
      return await this.streamResponseAPI(finalMessage, onChunk, signal)
    } else {
      return await this.streamChatAPI(finalMessage, onChunk, signal)
    }
  }
  
  async streamResponseAPI(userMessage, onChunk, signal) {
    const config = this.getProviderConfig()
    const url = this.baseUrl || config.baseUrl
    
    const requestBody = {
      model: this.modelId,
      input: userMessage,
      stream: true
    }
    
    if (this.currentResponseId) {
      requestBody.previous_response_id = this.currentResponseId
    }
    
    if (config.thinkingParam) {
      requestBody.thinking = config.thinkingParam
    }
    
    const response = await fetch(`${url}/responses`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestBody),
      signal: signal
    })
    
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error?.message || '请求失败')
    }
    
    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    let fullText = ''
    
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop()
      
      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6)
          if (data === '[DONE]') continue
          
          try {
            const parsed = JSON.parse(data)
            
            if (parsed.type === 'response.output_text.delta' && parsed.delta) {
              fullText += parsed.delta
              onChunk(parsed.delta)
            }
            
            if (parsed.type === 'response.created' && parsed.response?.id) {
              this.currentResponseId = parsed.response.id
            }
          } catch (e) {
            console.error('解析错误:', e)
          }
        }
      }
    }
    
    return fullText
  }
  
  async streamChatAPI(userMessage, onChunk, signal) {
    const config = this.getProviderConfig()
    const url = this.baseUrl || config.baseUrl
    
    this.messages.push({
      role: 'user',
      content: userMessage
    })
    
    const requestBody = {
      model: this.modelId,
      messages: this.messages,
      stream: true
    }
    
    if (config.thinkingParam) {
      requestBody.thinking = config.thinkingParam
    }
    
    const response = await fetch(`${url}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestBody),
      signal: signal
    })
    
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error?.message || '请求失败')
    }
    
    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    let fullText = ''
    
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop()
      
      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6)
          if (data === '[DONE]') continue
          
          try {
            const parsed = JSON.parse(data)
            const content = parsed.choices[0]?.delta?.content
            if (content) {
              fullText += content
              onChunk(content)
            }
          } catch (e) {
            console.error('解析错误:', e)
          }
        }
      }
    }
    
    this.messages.push({
      role: 'assistant',
      content: fullText
    })
    
    return fullText
  }
  
  reset() {
    this.currentResponseId = null
    this.messages = []
  }
}

class AudioCapture {
  constructor() {
    this.audioContext = null
    this.mediaStream = null
    this.scriptProcessor = null
    this.source = null
    this.isRecording = false
    this.isInitialized = false
    this.currentCallback = null
  }
  
  async init() {
    if (this.isInitialized) {
      return
    }
    
    this.audioContext = new (window.AudioContext || window.webkitAudioContext)({
      sampleRate: 16000
    })
    
    this.mediaStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        sampleRate: 16000,
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true
      }
    })
    
    this.source = this.audioContext.createMediaStreamSource(this.mediaStream)
    this.scriptProcessor = this.audioContext.createScriptProcessor(4096, 1, 1)
    
    this.scriptProcessor.onaudioprocess = (event) => {
      if (!this.isRecording || !this.currentCallback) return
      
      const inputData = event.inputBuffer.getChannelData(0)
      const pcmData = this.float32ToPCM16(inputData)
      this.currentCallback(pcmData)
    }
    
    this.source.connect(this.scriptProcessor)
    this.scriptProcessor.connect(this.audioContext.destination)
    
    this.isInitialized = true
  }
  
  start(onAudioData) {
    if (!this.isInitialized) {
      return
    }
    
    this.currentCallback = onAudioData
    this.isRecording = true
  }
  
  pause() {
    this.isRecording = false
    this.currentCallback = null
  }
  
  float32ToPCM16(float32Array) {
    const buffer = new ArrayBuffer(float32Array.length * 2)
    const view = new DataView(buffer)
    for (let i = 0; i < float32Array.length; i++) {
      let s = Math.max(-1, Math.min(1, float32Array[i]))
      view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7FFF, true)
    }
    return buffer
  }
  
  stop() {
    this.isRecording = false
    this.currentCallback = null
    
    if (this.scriptProcessor) {
      this.scriptProcessor.disconnect()
      this.scriptProcessor = null
    }
    
    if (this.source) {
      this.source.disconnect()
      this.source = null
    }
    
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(track => track.stop())
      this.mediaStream = null
    }
    
    if (this.audioContext) {
      this.audioContext.close()
      this.audioContext = null
    }
    
    this.isInitialized = false
  }
}

class ASRClient {
  constructor(config) {
    this.appId = config.appId
    this.secretId = config.secretId
    this.secretKey = config.secretKey
    this.ws = null
    this.isConnected = false
    this.voiceId = null
  }
  
  generateUrl() {
    const timestamp = Math.floor(Date.now() / 1000)
    const expired = timestamp + 3600
    const nonce = Math.floor(Math.random() * 1000000000)
    
    if (!this.voiceId) {
      this.voiceId = 'voice_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9)
    }
    
    const params = {
      secretid: this.secretId,
      timestamp: timestamp,
      expired: expired,
      nonce: nonce,
      voice_id: this.voiceId,
      engine_model_type: '16k_zh_large',
      voice_format: 1,
      needvad: 1,
      vad_silence_time: 1500
    }
    
    const sortedParams = Object.keys(params)
      .sort()
      .map(key => `${key}=${params[key]}`)
      .join('&')
    
    const signatureStr = `asr.cloud.tencent.com/asr/v2/${this.appId}?${sortedParams}`
    
    const signature = CryptoJS.HmacSHA1(signatureStr, this.secretKey)
    const signatureBase64 = signature.toString(CryptoJS.enc.Base64)
    
    params.signature = signatureBase64
    
    const finalQueryString = Object.keys(params)
      .map(key => `${key}=${encodeURIComponent(params[key])}`)
      .join('&')
    
    return `wss://asr.cloud.tencent.com/asr/v2/${this.appId}?${finalQueryString}`
  }
  
  connect(onMessage, onError, onClose) {
    const url = this.generateUrl()
    
    this.ws = new WebSocket(url)
    
    this.ws.onopen = () => {
      this.isConnected = true
    }
    
    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        
        if (data.code !== 0) {
          onError(new Error(data.message))
          return
        }
        
        if (data.voice_id) {
          this.voiceId = data.voice_id
        }
        
        if (data.result) {
          onMessage(data)
        }
      } catch (e) {
        console.error('解析ASR消息失败:', e)
      }
    }
    
    this.ws.onerror = (error) => {
      console.error('ASR WebSocket 错误:', error)
      onError(error)
    }
    
    this.ws.onclose = () => {
      this.isConnected = false
      if (onClose) onClose()
    }
  }
  
  sendAudio(audioData) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(audioData)
    }
  }
  
  sendEnd() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'end' }))
    }
  }
  
  close() {
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
    this.isConnected = false
  }
}

class VoiceChatManager {
  constructor(config, audioCapture) {
    this.config = config
    this.audioCapture = audioCapture
    this.asrClient = null
    this.isVoiceChatting = false
    this.vadTimeout = null
    this.vadTimeoutDuration = config.vadTimeout || 400
    this.recognizedText = ''
  }
  
  async start(onResult, onError) {
    if (this.isVoiceChatting) {
      return
    }
    
    this.recognizedText = ''
    this.isVoiceChatting = true
    
    if (!this.audioCapture.isInitialized) {
      await this.audioCapture.init()
    }
    
    this.asrClient = new ASRClient(this.config)
    
    this.asrClient.connect(
      (data) => {
        if (data.result) {
          const result = data.result
          
          if (result.slice_type === 0) {
            if (this.vadTimeout) {
              clearTimeout(this.vadTimeout)
              this.vadTimeout = null
            }
          } else if (result.slice_type === 1) {
            if (this.vadTimeout) {
              clearTimeout(this.vadTimeout)
              this.vadTimeout = null
            }
          } else if (result.slice_type === 2) {
            this.recognizedText = result.voice_text_str
            
            if (data.final === 1) {
              this.stop()
              if (this.recognizedText.trim()) {
                onResult(this.recognizedText.trim())
              }
            } else {
              if (this.vadTimeout) {
                clearTimeout(this.vadTimeout)
              }
              
              this.vadTimeout = setTimeout(() => {
                this.stop()
                if (this.recognizedText.trim()) {
                  onResult(this.recognizedText.trim())
                }
              }, this.vadTimeoutDuration)
            }
          }
        }
      },
      (error) => {
        onError(error)
        this.stop()
      },
      () => {
        if (this.isVoiceChatting) {
          this.stop()
          if (this.recognizedText.trim()) {
            onResult(this.recognizedText.trim())
          }
        }
      }
    )
    
    this.audioCapture.start((audioData) => {
      if (this.asrClient && this.asrClient.isConnected) {
        this.asrClient.sendAudio(audioData)
      }
    })
  }
  
  stop() {
    this.isVoiceChatting = false
    
    if (this.vadTimeout) {
      clearTimeout(this.vadTimeout)
      this.vadTimeout = null
    }
    
    if (this.audioCapture) {
      this.audioCapture.pause()
    }
    
    if (this.asrClient) {
      this.asrClient.sendEnd()
      this.asrClient.close()
      this.asrClient = null
    }
  }
  
  setVadTimeout(duration) {
    this.vadTimeoutDuration = duration
  }
}

let llmManager = new LLMManager()
let globalAudioCapture = new AudioCapture()
let voiceChatManager = null

function updateStatus(text, status) {
  elements.statusBar.textContent = `状态：${text}`
  elements.statusBar.className = `status-bar status-${status}`
}

function setButtonsState(initialized) {
  elements.chatBtn.disabled = !initialized
  elements.voiceChatBtn.disabled = !initialized
  elements.stopVoiceBtn.disabled = !initialized
  isInitialized = initialized
}

function updateSelectedContentIndicator(hasContent) {
  if (hasContent) {
    elements.selectedContentIndicator.classList.add('visible')
  } else {
    elements.selectedContentIndicator.classList.remove('visible')
  }
}

async function loadConfig() {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ action: 'getConfig' }, (response) => {
      console.log('配置读取结果:', response)
      if (chrome.runtime.lastError) {
        console.error('读取配置错误:', chrome.runtime.lastError)
        resolve({})
      } else {
        resolve(response?.config || {})
      }
    })
  })
}

async function initSDK() {
  config = await loadConfig()
  
  console.log('加载的配置:', config)
  
  if (!config.avatarAppId || !config.avatarAppSecret) {
    updateStatus('请先配置数字人信息', 'error')
    elements.placeholderText.textContent = '请先在扩展选项中配置数字人信息'
    console.error('配置缺失: avatarAppId 或 avatarAppSecret')
    return
  }
  
  if (!config.llmApiKey || !config.llmModelId) {
    updateStatus('请先配置大模型信息', 'error')
    elements.placeholderText.textContent = '请先在扩展选项中配置大模型信息'
    console.error('配置缺失: llmApiKey 或 llmModelId')
    return
  }
  
  llmManager.setConfig(
    config.llmProvider,
    config.llmApiKey,
    config.llmModelId,
    config.llmBaseUrl
  )
  
  updateStatus('正在初始化...', 'initializing')
  
  const container = document.querySelector('.avatar-container')
  const containerWidth = container.offsetWidth
  const containerHeight = container.offsetHeight
  const AVATAR_HEIGHT = 1920
  const scale = containerHeight / AVATAR_HEIGHT
  
  console.log('容器尺寸:', { width: containerWidth, height: containerHeight, scale: scale })
  
  if (containerWidth === 0 || containerHeight === 0) {
    updateStatus('容器尺寸错误', 'error')
    elements.placeholderText.textContent = '容器尺寸为0，请刷新页面重试'
    console.error('容器尺寸错误:', { width: containerWidth, height: containerHeight })
    return
  }
  
  try {
    LiteSDK = new XmovAvatar({
      containerId: '#sdk',
      appId: config.avatarAppId,
      appSecret: config.avatarAppSecret,
      gatewayServer: GATEWAY_SERVER,
      config: {
        layout: {
          container: {
            size: [containerWidth, containerHeight]
          },
          avatar: {
            v_align: "center",
            h_align: "middle",
            scale: scale,
            offset_x: 0,
            offset_y: 0
          }
        }
      },
      onMessage: (message) => {
        console.log('SDK消息:', message)
        if (message.code) {
          console.error('SDK错误:', message)
        }
      },
      onStateChange: (state) => {
        console.log('状态变化:', state)
      },
      onSpeakStateChange: (state) => {
        console.log('播报状态:', state)
      },
      onVoiceStateChange: (state) => {
        console.log('语音状态:', state)
        
        if (state === 'end' && autoStartVoiceChat && voiceChatLoopEnabled) {
          setTimeout(() => {
            if (voiceChatLoopEnabled && !isVoiceChatting && !isChatting) {
              startVoiceChat()
            }
          }, 500)
        }
      },
      onRenderChange: (state) => {
        console.log('渲染状态:', state)
      }
    })
    
    await LiteSDK.init({
      initModel: 'normal',
      onDownloadProgress: (progress) => {
        console.log('下载进度:', progress)
      }
    })
    
    updateStatus('已就绪', 'ready')
    setButtonsState(true)
    elements.placeholderText.classList.add('hidden')
    
  } catch (error) {
    updateStatus('初始化失败', 'error')
    elements.placeholderText.textContent = '初始化失败: ' + (error.message || error)
    console.error('SDK初始化失败:', error)
  }
}

async function startChat() {
  const userMessage = elements.chatInput.value.trim()
  if (!userMessage) {
    return
  }
  
  if (!LiteSDK || !isInitialized) {
    return
  }
  
  if (isChatting) {
    return
  }
  
  isChatting = true
  updateStatus('正在对话...', 'chatting')
  
  abortController = new AbortController()
  
  try {
    let isFirstChunk = true
    
    await llmManager.streamChat(
      userMessage,
      async (chunk) => {
        if (isFirstChunk) {
          await LiteSDK.speak(chunk, true, false)
          isFirstChunk = false
        } else {
          await LiteSDK.speak(chunk, false, false)
        }
      },
      abortController.signal,
      currentSelectedText
    )
    
    await LiteSDK.speak('', false, true)
    
    updateStatus('已就绪', 'ready')
    elements.chatInput.value = ''
    
  } catch (error) {
    if (error.name === 'AbortError') {
      console.log('对话已取消')
    } else {
      updateStatus('对话失败', 'error')
      console.error('对话失败:', error)
    }
    updateStatus('已就绪', 'ready')
  } finally {
    isChatting = false
    abortController = null
  }
}

async function startVoiceChat() {
  if (!LiteSDK || !isInitialized) {
    return
  }
  
  if (isVoiceChatting) {
    return
  }
  
  if (!config.asrAppId || !config.asrSecretId || !config.asrSecretKey) {
    updateStatus('请先配置语音识别', 'error')
    return
  }
  
  voiceChatLoopEnabled = elements.continuousChat.checked
  autoStartVoiceChat = voiceChatLoopEnabled
  
  voiceChatManager = new VoiceChatManager({
    appId: config.asrAppId,
    secretId: config.asrSecretId,
    secretKey: config.asrSecretKey,
    vadTimeout: config.vadTimeout || 400
  }, globalAudioCapture)
  
  updateStatus('正在聆听...', 'listening')
  elements.voiceIndicator.classList.remove('hidden')
  elements.recognitionResult.classList.remove('hidden')
  elements.recognitionResult.textContent = '正在聆听...'
  
  try {
    await voiceChatManager.start(
      async (recognizedText) => {
        isVoiceChatting = false
        elements.voiceIndicator.classList.add('hidden')
        elements.recognitionResult.textContent = `识别结果: ${recognizedText}`
        
        if (recognizedText.trim()) {
          await processVoiceInput(recognizedText)
        } else {
          updateStatus('已就绪', 'ready')
        }
      },
      (error) => {
        isVoiceChatting = false
        elements.voiceIndicator.classList.add('hidden')
        elements.recognitionResult.textContent = `识别错误: ${error.message}`
        updateStatus('已就绪', 'ready')
      }
    )
  } catch (error) {
    isVoiceChatting = false
    elements.voiceIndicator.classList.add('hidden')
    updateStatus('已就绪', 'ready')
    console.error('启动语音识别失败:', error)
  }
}

async function processVoiceInput(userMessage) {
  if (isChatting) {
    return
  }
  
  isChatting = true
  updateStatus('正在对话...', 'chatting')
  
  abortController = new AbortController()
  
  try {
    let isFirstChunk = true
    
    await llmManager.streamChat(
      userMessage,
      async (chunk) => {
        if (isFirstChunk) {
          await LiteSDK.speak(chunk, true, false)
          isFirstChunk = false
        } else {
          await LiteSDK.speak(chunk, false, false)
        }
      },
      abortController.signal,
      currentSelectedText
    )
    
    await LiteSDK.speak('', false, true)
    
    if (!voiceChatLoopEnabled) {
      updateStatus('已就绪', 'ready')
    }
  } catch (error) {
    if (error.name !== 'AbortError') {
      console.error('对话失败:', error)
    }
    updateStatus('已就绪', 'ready')
  } finally {
    isChatting = false
    abortController = null
  }
}

function stopVoiceChat() {
  voiceChatLoopEnabled = false
  autoStartVoiceChat = false
  
  if (voiceChatManager) {
    voiceChatManager.stop()
    voiceChatManager = null
  }
  
  if (globalAudioCapture) {
    globalAudioCapture.stop()
  }
  
  if (abortController) {
    abortController.abort()
    abortController = null
  }
  
  isVoiceChatting = false
  isChatting = false
  
  elements.voiceIndicator.classList.add('hidden')
  updateStatus('已就绪', 'ready')
}

function closeWidget() {
  window.parent.postMessage({
    type: 'CLOSE_WIDGET'
  }, '*')
}

// 监听来自content script的消息
window.addEventListener('message', (event) => {
  if (event.data.type === 'SELECTED_TEXT_UPDATE') {
    currentSelectedText = event.data.selectedText
    updateSelectedContentIndicator(!!currentSelectedText)
  }
  
  if (event.data.type === 'SELECTED_TEXT_RESPONSE') {
    currentSelectedText = event.data.selectedText
    updateSelectedContentIndicator(!!currentSelectedText)
  }
})

// 绑定事件
elements.chatBtn.addEventListener('click', startChat)
elements.voiceChatBtn.addEventListener('click', startVoiceChat)
elements.stopVoiceBtn.addEventListener('click', stopVoiceChat)
elements.closeBtn.addEventListener('click', closeWidget)

elements.chatInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    startChat()
  }
})

// 等待容器渲染完成
function waitForContainer() {
  return new Promise((resolve) => {
    const checkContainer = () => {
      const container = document.querySelector('.avatar-container')
      if (container && container.offsetWidth > 0 && container.offsetHeight > 0) {
        resolve(container)
      } else {
        requestAnimationFrame(checkContainer)
      }
    }
    
    // 最多等待3秒
    setTimeout(() => {
      const container = document.querySelector('.avatar-container')
      resolve(container)
    }, 3000)
    
    checkContainer()
  })
}

// 初始化
async function init() {
  console.log('开始初始化...')
  
  // 等待容器渲染
  const container = await waitForContainer()
  console.log('容器已就绪:', container ? '是' : '否')
  
  // 初始化SDK
  await initSDK()
  
  // 请求当前选中内容
  window.parent.postMessage({
    type: 'GET_SELECTED_TEXT'
  }, '*')
}

// 页面加载完成后初始化
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init)
} else {
  // 延迟一点确保DOM完全渲染
  setTimeout(init, 100)
}
