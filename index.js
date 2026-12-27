import { appendFile, mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { shouldTranslate, LANGUAGE_GATE_VERSION } from './detect.js'

export const name = 'all-over-chinese-to-vietnamese'
export const inject = ['connection']

const API_PATH = '/api/all-over-chinese-to-vietnamese'
const PLUGIN_ID = 'dsh-all-over-chinese-to-vietnamese'
const CREDENTIAL_KEY = 'all-over-chinese-to-vietnamese/custom-provider'
const ALLOWED_PROVIDERS = ['bing', 'google', 'llm', 'custom', 'mymemory', 'libre']
const MAX_EXCLUDED_TEXTS = 500
const MAX_EXCLUDED_SELECTORS = 200
const DEFAULTS = Object.freeze({
  enabled: true,
  targetLanguage: 'vi',
  sourceLanguage: 'auto',
  providers: ['bing', 'google', 'llm', 'mymemory'],
  maxBatch: 60,
  maxChars: 800,
  concurrency: 4,
  debounceMs: 180,
  batchDelayMs: 70,
  cacheEnabled: true,
  cacheMaxEntries: 5000,
  cacheTtlHours: 720,
  translateAssistant: true,
  translateAttributes: true,
  translateIframes: true,
  httpTimeoutMs: 10000,
  libreEndpoint: '',
  glossaryExtra: '',
  llmProvider: '',
  llmModel: '',
  llmTemperature: 0,
  llmMaxTokens: 4096,
  customBaseUrl: '',
  customModel: '',
  customTemperature: 0.2,
  customMaxTokens: 4096,
  customTimeoutMs: 60000,
  customPrompt: '',
})

// UI labels are short, imperative and repetitive. Whole-segment matches stay
// stable across machine-translation backends; longer prose is left to them.
const GLOSSARY = new Map([
  ['实时状态', 'Trạng thái trực tiếp'],
  ['状态栏', 'Thanh trạng thái'],
  ['状态', 'Trạng thái'],
  ['插件设置', 'Cài đặt plugin'],
  ['设置', 'Cài đặt'],
  ['插件', 'Plugin'],
  ['对话', 'Hội thoại'],
  ['会话', 'Phiên'],
  ['模型', 'Mô hình'],
  ['工具', 'Công cụ'],
  ['权限', 'Quyền'],
  ['工作区', 'Không gian làm việc'],
  ['翻译', 'Dịch'],
  ['已启用', 'Đã bật'],
  ['已禁用', 'Đã tắt'],
  ['启用', 'Bật'],
  ['禁用', 'Tắt'],
  ['保存', 'Lưu'],
  ['取消', 'Hủy'],
  ['确认', 'Xác nhận'],
  ['删除', 'Xóa'],
  ['复制', 'Sao chép'],
  ['重试', 'Thử lại'],
  ['刷新', 'Làm mới'],
  ['关闭', 'Đóng'],
  ['打开', 'Mở'],
  ['完成', 'Hoàn tất'],
  ['失败', 'Thất bại'],
  ['成功', 'Thành công'],
  ['加载中', 'Đang tải'],
  ['正在加载', 'Đang tải'],
  ['暂停', 'Tạm dừng'],
  ['继续', 'Tiếp tục'],
  ['重命名', 'Đổi tên'],
  ['验证', 'Xác minh'],
  ['应用', 'Áp dụng'],
  ['定位', 'Định vị'],
  ['排查', 'Kiểm tra'],
  ['复测', 'Đo lại'],
  ['量化', 'Định lượng'],
  ['确认中', 'Đang xác nhận'],
  ['检查', 'Kiểm tra'],
  ['修复', 'Sửa'],
  ['调整', 'Điều chỉnh'],
  ['重建', 'Tạo lại'],
  ['生成', 'Tạo'],
  ['下载', 'Tải xuống'],
  ['上传', 'Tải lên'],
  ['导入', 'Nhập'],
  ['导出', 'Xuất'],
  ['安装', 'Cài đặt'],
  ['卸载', 'Gỡ cài đặt'],
  ['更新', 'Cập nhật'],
  ['编辑', 'Chỉnh sửa'],
  ['搜索', 'Tìm kiếm'],
  ['过滤', 'Lọc'],
  ['排序', 'Sắp xếp'],
  ['归档', 'Lưu trữ'],
  ['回收站', 'Thùng rác'],
  ['历史记录', 'Lịch sử'],
  ['主理鱼', 'Người phụ trách'],
])

// Machine-readable fragments (JSON, markup, quotes, operators, replacement
// characters) must not be sent to a translator as interface prose.
const NON_TEXT = /["'`{}\[\]<>\\|=\uFFFC\uFFFD]/
const SEPARATOR = /([，。；！？,;:：、\n]|\.\.\.|…)/

function isSeparator(part) {
  return SEPARATOR.test(part)
}

function splitSegments(text) {
  return text.split(SEPARATOR).filter((part) => part !== '')
}

function clampInt(value, fallback, min, max) {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.max(min, Math.min(max, Math.round(n)))
}

function clampFloat(value, fallback, min, max) {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.max(min, Math.min(max, n))
}

function cleanText(value, fallback = '', maxLength = 200) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : fallback
}

function normalizeHttpUrl(value) {
  if (typeof value !== 'string') return ''
  let text = value.trim()
  if (!text) return ''
  try {
    const url = new URL(text)
    if (!/^https?:$/.test(url.protocol)) return ''
    text = text.replace(/\/+$/, '')
    return text
  } catch {
    return ''
  }
}

function bool(value, fallback) {
  return typeof value === 'boolean' ? value : fallback
}

function parseProviders(value, fallback) {
  let list = Array.isArray(value) ? value : typeof value === 'string' ? value.split(',') : fallback
  list = [...new Set(list.map((item) => String(item).trim()).filter((item) => ALLOWED_PROVIDERS.includes(item)))]
  return list.length ? list : [...fallback]
}

export function sanitizeSettings(input = {}, base = DEFAULTS) {
  const s = input && typeof input === 'object' ? input : {}
  const targetLanguage = typeof s.targetLanguage === 'string' && /^[a-z]{2}(?:-[A-Za-z]{2,8})?$/.test(s.targetLanguage)
    ? s.targetLanguage
    : base.targetLanguage || 'vi'
  let libreEndpoint = typeof s.libreEndpoint === 'string' ? s.libreEndpoint.trim() : (base.libreEndpoint || '')
  try {
    if (libreEndpoint) {
      const url = new URL(libreEndpoint)
      if (!/^https?:$/.test(url.protocol)) throw new Error('protocol')
      libreEndpoint = url.toString()
    }
  } catch {
    libreEndpoint = ''
  }
  const customBaseUrl = normalizeHttpUrl(typeof s.customBaseUrl === 'string' ? s.customBaseUrl : base.customBaseUrl || '')
  return {
    enabled: bool(s.enabled, base.enabled !== false),
    targetLanguage,
    sourceLanguage: typeof s.sourceLanguage === 'string' && (s.sourceLanguage === 'auto' || /^[a-z]{2,3}(?:-[A-Za-z]{2,8})?$/.test(s.sourceLanguage)) ? s.sourceLanguage : 'auto',
    providers: parseProviders(s.providers, base.providers || DEFAULTS.providers),
    maxBatch: clampInt(s.maxBatch, base.maxBatch, 1, 80),
    maxChars: clampInt(s.maxChars, base.maxChars, 1, 4000),
    concurrency: clampInt(s.concurrency, base.concurrency, 1, 12),
    debounceMs: clampInt(s.debounceMs, base.debounceMs, 0, 3000),
    batchDelayMs: clampInt(s.batchDelayMs, base.batchDelayMs, 0, 2000),
    cacheEnabled: bool(s.cacheEnabled, base.cacheEnabled !== false),
    cacheMaxEntries: clampInt(s.cacheMaxEntries, base.cacheMaxEntries, 50, 50000),
    cacheTtlHours: clampInt(s.cacheTtlHours, base.cacheTtlHours, 1, 24 * 3650),
    translateAssistant: bool(s.translateAssistant, base.translateAssistant !== false),
    translateAttributes: bool(s.translateAttributes, base.translateAttributes !== false),
    translateIframes: bool(s.translateIframes, base.translateIframes !== false),
    httpTimeoutMs: clampInt(s.httpTimeoutMs, base.httpTimeoutMs, 1000, 60000),
    libreEndpoint,
    glossaryExtra: typeof s.glossaryExtra === 'string' ? s.glossaryExtra.slice(0, 20000) : base.glossaryExtra || '',
    llmProvider: cleanText(s.llmProvider, base.llmProvider || '', 80),
    llmModel: cleanText(s.llmModel, base.llmModel || '', 200),
    llmTemperature: clampFloat(s.llmTemperature, base.llmTemperature ?? 0, 0, 2),
    llmMaxTokens: clampInt(s.llmMaxTokens, base.llmMaxTokens ?? 4096, 32, 32768),
    customBaseUrl,
    customModel: cleanText(s.customModel, base.customModel || '', 200),
    customTemperature: clampFloat(s.customTemperature, base.customTemperature ?? 0.2, 0, 2),
    customMaxTokens: clampInt(s.customMaxTokens, base.customMaxTokens ?? 4096, 32, 32768),
    customTimeoutMs: clampInt(s.customTimeoutMs, base.customTimeoutMs ?? 60000, 5000, 300000),
    customPrompt: typeof s.customPrompt === 'string' ? s.customPrompt.slice(0, 12000) : base.customPrompt || '',
  }
}

function parseGlossary(extra) {
  const map = new Map(GLOSSARY)
  for (const line of String(extra || '').split(/\r?\n/)) {
    const at = line.indexOf('=')
    if (at <= 0) continue
    const from = line.slice(0, at).trim()
    const to = line.slice(at + 1).trim()
    if (from && to) map.set(from, to)
  }
  return map
}

function normalizeExcludedText(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim()
}

export function sanitizeExclusions(input = {}) {
  const source = input && typeof input === 'object' ? input : {}
  const texts = []
  const selectors = []
  const seenTexts = new Set()
  const seenSelectors = new Set()
  for (const value of Array.isArray(source.texts) ? source.texts : []) {
    if (typeof value !== 'string') continue
    const text = normalizeExcludedText(value).slice(0, 4000)
    if (!text || seenTexts.has(text)) continue
    seenTexts.add(text)
    texts.push(text)
    if (texts.length >= MAX_EXCLUDED_TEXTS) break
  }
  for (const value of Array.isArray(source.selectors) ? source.selectors : []) {
    if (typeof value !== 'string') continue
    const selector = value.replace(/[\r\n]+/g, ' ').trim().slice(0, 1000)
    if (!selector || seenSelectors.has(selector)) continue
    seenSelectors.add(selector)
    selectors.push(selector)
    if (selectors.length >= MAX_EXCLUDED_SELECTORS) break
  }
  return { texts, selectors }
}

function applyGlossary(text, glossary) {
  if (!text) return text
  let changed = false
  const mapped = splitSegments(text).map((part) => {
    if (isSeparator(part)) return part
    const trimmed = part.trim()
    if (!trimmed) return part
    const fixed = glossary.get(trimmed)
    if (fixed === undefined) return part
    changed = true
    return part.replace(trimmed, fixed)
  })
  return changed ? mapped.join('') : text
}

function normalizeTranslation(text, translated, glossary) {
  if (glossary.has(text)) return glossary.get(text)
  const fixed = applyGlossary(text, glossary)
  if (fixed !== text) return fixed
  return typeof translated === 'string' ? translated.trim() : ''
}

async function mapLimit(items, limit, task) {
  const results = new Array(items.length)
  let cursor = 0
  async function worker() {
    while (cursor < items.length) {
      const index = cursor
      cursor += 1
      results[index] = await task(items[index], index)
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
  return results
}

function parseArray(raw, originals) {
  if (typeof raw !== 'string' || !raw.trim()) throw new Error('empty model response')
  const start = raw.indexOf('[')
  const end = raw.lastIndexOf(']')
  if (start < 0 || end <= start) throw new Error('model response was not a JSON array')
  let parsed
  try {
    parsed = JSON.parse(raw.slice(start, end + 1))
  } catch {
    throw new Error('model response was not valid JSON')
  }
  if (!Array.isArray(parsed)) throw new Error('model response was not an array')
  return originals.map((original, index) => {
    const value = parsed[index]
    return typeof value === 'string' && value.trim() ? value : original
  })
}

function dshHome() {
  return process.env.DSH_HOME || join(homedir(), '.dsh')
}

function cachePath() {
  return join(dshHome(), 'all-over-chinese-to-vietnamese-cache.json')
}

function statusPath() {
  return join(dshHome(), 'all-over-chinese-to-vietnamese-status.json')
}

function activityPath() {
  return join(dshHome(), 'all-over-chinese-to-vietnamese-client.log')
}

function exclusionsPath() {
  return join(dshHome(), 'all-over-chinese-to-vietnamese-exclusions.json')
}

let exclusionStore = { texts: [], selectors: [] }
let exclusionLoadPromise = null
let exclusionWriteChain = Promise.resolve()

async function ensureExclusionsLoaded() {
  if (!exclusionLoadPromise) {
    exclusionLoadPromise = (async () => {
      try {
        const raw = JSON.parse(await readFile(exclusionsPath(), 'utf8'))
        exclusionStore = sanitizeExclusions(raw)
      } catch {
        // No exclusions yet or a malformed file: start with an empty list.
        exclusionStore = sanitizeExclusions({})
      }
      return exclusionStore
    })()
  }
  return exclusionLoadPromise
}

function persistExclusions(next) {
  exclusionWriteChain = exclusionWriteChain.catch(() => {}).then(async () => {
    try {
      await mkdir(dirname(exclusionsPath()), { recursive: true })
      await writeFile(exclusionsPath(), `${JSON.stringify({ version: 1, ...next }, null, 2)}\n`, 'utf8')
    } catch (error) {
      throw error
    }
  })
  return exclusionWriteChain
}

async function logActivity(line) {
  try {
    const info = await stat(activityPath())
    if (info.size > 256 * 1024) return
  } catch {
    // First write.
  }
  appendFile(activityPath(), `${new Date().toISOString()} ${line}\n`, 'utf8').catch(() => {})
}

// Persistent LRU cache shared by every browser connected to this Host. Only
// interface strings are stored; the activity log never contains translated text.
let diskCache = new Map()
let diskCacheLoaded = false
let persistTimer = null
let persistPromise = Promise.resolve()

async function ensureCacheLoaded() {
  diskCacheLoaded = true
  try {
    const raw = JSON.parse(await readFile(cachePath(), 'utf8'))
    const entries = raw && raw.entries && typeof raw.entries === 'object' ? raw.entries : {}
    for (const [text, entry] of Object.entries(entries)) {
      if (entry && typeof entry.v === 'string' && entry.v && Number.isFinite(entry.at)) diskCache.set(text, { v: entry.v, at: entry.at })
    }
  } catch {
    // No cache yet or a malformed file: start clean.
  }
}

function getDiskCache(text, settings) {
  const entry = diskCache.get(text)
  if (!entry) return undefined
  if (Date.now() - entry.at > settings.cacheTtlHours * 3600 * 1000) {
    diskCache.delete(text)
    return undefined
  }
  // Refresh LRU order.
  diskCache.delete(text)
  diskCache.set(text, entry)
  return entry.v
}

function putDiskCache(text, value, settings) {
  if (!value) return
  if (diskCache.has(text)) diskCache.delete(text)
  diskCache.set(text, { v: value, at: Date.now() })
  while (diskCache.size > settings.cacheMaxEntries) {
    const oldest = diskCache.keys().next().value
    if (oldest === undefined) break
    diskCache.delete(oldest)
  }
  schedulePersist()
}

function schedulePersist() {
  if (persistTimer) return
  persistTimer = setTimeout(() => {
    persistTimer = null
    persistPromise = persistPromise.then(async () => {
      try {
        await mkdir(dirname(cachePath()), { recursive: true })
        const entries = Object.fromEntries(diskCache)
        await writeFile(cachePath(), `${JSON.stringify({ version: 1, entries })}\n`, 'utf8')
      } catch {
        // A cache write failure must never break translation.
      }
    })
  }, 500)
  if (typeof persistTimer.unref === 'function') persistTimer.unref()
}

async function clearDiskCache() {
  diskCache.clear()
  if (persistTimer) clearTimeout(persistTimer)
  persistTimer = null
  try {
    await writeFile(cachePath(), `${JSON.stringify({ version: 1, entries: {} })}\n`, 'utf8')
  } catch {
    // Cache may not exist yet.
  }
}

function languageName(code) {
  const names = { vi: 'Vietnamese', en: 'English', zh: 'Simplified Chinese', ja: 'Japanese', ko: 'Korean', fr: 'French', de: 'German', es: 'Spanish' }
  return names[code] || code
}

function timeoutSignal(signal, ms) {
  const timeout = AbortSignal.timeout(ms)
  return signal ? AbortSignal.any([signal, timeout]) : timeout
}

function decodeEntities(value) {
  const named = { quot: '"', amp: '&', apos: "'", lt: '<', gt: '>' }
  return value.replace(/&(#x[\da-f]+|#\d+|quot|amp|apos|lt|gt);/gi, (all, code) => {
    if (code[0] === '#') {
      const n = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10)
      try { return String.fromCodePoint(n) } catch { return all }
    }
    return named[code.toLowerCase()] ?? all
  })
}

async function fetchMyMemory(text, settings, signal) {
  const source = settings.sourceLanguage === 'auto' ? 'autodetect' : settings.sourceLanguage === 'zh' ? 'zh-CN' : settings.sourceLanguage
  const url = new URL('https://api.mymemory.translated.net/get')
  url.searchParams.set('q', text)
  url.searchParams.set('langpair', `${source}|${settings.targetLanguage}`)
  const response = await fetch(url, { signal: timeoutSignal(signal, settings.httpTimeoutMs), headers: { accept: 'application/json' } })
  if (!response.ok) throw new Error(`MyMemory HTTP ${response.status}`)
  const data = await response.json()
  const translated = decodeEntities(String(data?.responseData?.translatedText || '')).trim()
  if (!translated || /MYMEMORY WARNING|QUERY LENGTH LIMIT|INVALID LANGUAGE PAIR/i.test(translated)) {
    throw new Error('MyMemory returned no usable translation')
  }
  return translated
}

async function fetchLibre(text, settings, signal) {
  if (!settings.libreEndpoint) throw new Error('LibreTranslate endpoint is not configured')
  const response = await fetch(settings.libreEndpoint, {
    method: 'POST',
    signal: timeoutSignal(signal, settings.httpTimeoutMs),
    headers: { 'Content-Type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ q: text, source: settings.sourceLanguage, target: settings.targetLanguage, format: 'text' }),
  })
  if (!response.ok) throw new Error(`LibreTranslate HTTP ${response.status}`)
  const data = await response.json()
  const translated = String(data?.translatedText || '').trim()
  if (!translated || /^error[:\s]/i.test(translated)) throw new Error('LibreTranslate returned no usable translation')
  return translated
}

async function readCustomApiKey(ctx) {
  const credentials = ctx.get('credentials')
  if (!credentials || typeof credentials.readRecord !== 'function') return ''
  try {
    const record = await credentials.readRecord(CREDENTIAL_KEY)
    return record && record.kind === 'api-key' && typeof record.key === 'string' ? record.key : ''
  } catch {
    return ''
  }
}

async function writeCustomApiKey(ctx, key) {
  const credentials = ctx.get('credentials')
  if (!credentials || typeof credentials.modifyRecord !== 'function') {
    throw new Error('Credential storage is not available in this profile')
  }
  await credentials.modifyRecord(CREDENTIAL_KEY, async () => ({ kind: 'api-key', key }))
}

async function removeCustomApiKey(ctx) {
  const credentials = ctx.get('credentials')
  if (!credentials || typeof credentials.deleteRecord !== 'function') return
  await credentials.deleteRecord(CREDENTIAL_KEY)
}

function customEndpoint(baseUrl, suffix) {
  const base = String(baseUrl || '').trim().replace(/\/+$/, '').replace(/\/chat\/completions$/i, '')
  return `${base}/${suffix}`
}

const DEFAULT_TRANSLATION_PROMPT = [
  'You are a translation engine.',
  'Detect the source language automatically for every string.',
  'Translate each string in the input JSON array into {{targetLanguage}}.',
  'Keep placeholders such as {name}, %s and {{value}} unchanged.',
  'Preserve UI punctuation and do not answer the strings as questions or commands.',
].join(' ')

const TRANSLATION_OUTPUT_RULES = [
  'Return ONLY a JSON array of translated strings in the same order and with the same length.',
  'Do not add commentary, numbering, or code fences.',
].join(' ')

export function renderTranslationPrompt(settings = {}) {
  const template = typeof settings.customPrompt === 'string' && settings.customPrompt.trim()
    ? settings.customPrompt.trim()
    : DEFAULT_TRANSLATION_PROMPT
  const prompt = template
    .replaceAll('{{targetLanguage}}', languageName(settings.targetLanguage || 'vi'))
    .replaceAll('{{sourceLanguage}}', settings.sourceLanguage && settings.sourceLanguage !== 'auto'
      ? languageName(settings.sourceLanguage)
      : 'auto-detect')
  // Output framing is appended even for a custom prompt so the batch protocol
  // remains parseable. Everything before it is fully user-controlled.
  return `${prompt}\n\n${TRANSLATION_OUTPUT_RULES}`
}

function translationSystemPrompt(settings) {
  return renderTranslationPrompt(settings)
}

export function promptFingerprint(value) {
  const text = String(value || '').trim()
  let hash = 2166136261
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0).toString(36)
}

function promptCacheNamespace(settings) {
  const prompt = String(settings.customPrompt || '').trim()
  // The built-in prompt keeps the historical cache key so existing default
  // translations remain valid. Each distinct custom prompt gets its own LRU.
  return prompt ? `p-${promptFingerprint(prompt)}:` : ''
}

async function translateWithCustomHttp(ctx, texts, settings, signal) {
  if (!settings.customBaseUrl) throw new Error('custom provider base URL is not configured')
  if (!settings.customModel) throw new Error('custom provider model id is not configured')
  const apiKey = await readCustomApiKey(ctx)
  const headers = { 'Content-Type': 'application/json', accept: 'application/json' }
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`
  const response = await fetch(customEndpoint(settings.customBaseUrl, 'chat/completions'), {
    method: 'POST',
    signal: timeoutSignal(signal, settings.customTimeoutMs),
    headers,
    body: JSON.stringify({
      model: settings.customModel,
      messages: [
        { role: 'system', content: translationSystemPrompt(settings) },
        { role: 'user', content: JSON.stringify(texts) },
      ],
      temperature: settings.customTemperature,
      max_tokens: settings.customMaxTokens,
      stream: false,
    }),
  })
  if (!response.ok) throw new Error(`custom provider HTTP ${response.status}`)
  const data = await response.json()
  let content = data?.choices?.[0]?.message?.content
  if (Array.isArray(content)) content = content.map((part) => (typeof part === 'string' ? part : part?.text || '')).join('')
  if (!content) content = data?.choices?.[0]?.text
  return parseArray(content, texts)
}

function createRuntime(ctx, settings) {
  const glossary = parseGlossary(settings.glossaryExtra)
  const stats = { hits: 0, misses: 0, translated: 0, failed: 0, providerCalls: 0, providerFailures: 0 }
  const cacheNamespace = promptCacheNamespace(settings)

  async function translateWithLlm(texts, signal) {
    const llm = ctx.get('llm')
    if (!llm || typeof llm.stream !== 'function') throw new Error('no LLM service available')
    const selection = ctx.get('agentDefaultModel')?.currentSelection?.() ?? {}
    const provider = settings.llmProvider || selection.provider
    let model = settings.llmModel || ((!settings.llmProvider || settings.llmProvider === selection.provider) ? selection.model : '')
    if (provider && !model && typeof llm.listModels === 'function') {
      try {
        const models = await llm.listModels(provider)
        model = models?.[0]?.id || ''
      } catch {
        // The streaming call below reports the actionable provider error.
      }
    }
    if (!provider || !model) throw new Error('no model provider/model configured')

    let output = ''
    let finishReason = ''
    const stream = llm.stream({
      provider,
      model,
      system: translationSystemPrompt(settings),
      messages: [{ id: 'all-over-chinese-to-vietnamese', role: 'user', content: [{ type: 'text', text: JSON.stringify(texts) }] }],
      temperature: settings.llmTemperature,
      maxTokens: settings.llmMaxTokens,
      purpose: 'translate',
      signal,
    })
    for await (const chunk of stream) {
      if (!chunk) continue
      if (chunk.type === 'text-delta') output += chunk.text ?? ''
      else if (chunk.type === 'block-end' && chunk.block?.type === 'text' && !output) output = chunk.block.text ?? ''
      else if (chunk.type === 'finish') finishReason = chunk.reason ?? ''
    }
    if (finishReason === 'error' || finishReason === 'aborted') {
      throw new Error(`translation stream finished: ${finishReason}`)
    }
    return parseArray(output, texts)
  }

  async function translateWithLlmBatches(texts, signal) {
    const out = new Array(texts.length)
    let firstError = null
    for (let start = 0; start < texts.length; start += 40) {
      const chunk = texts.slice(start, start + 40)
      try {
        const translated = await translateWithLlm(chunk, signal)
        for (let i = 0; i < chunk.length; i += 1) out[start + i] = translated[i]
      } catch (error) {
        firstError ??= error
      }
    }
    if (firstError && out.every((item) => item === undefined)) throw firstError
    return out
  }

  async function translateWithCustomBatches(texts, signal) {
    const out = new Array(texts.length)
    let firstError = null
    for (let start = 0; start < texts.length; start += 40) {
      const chunk = texts.slice(start, start + 40)
      try {
        stats.providerCalls += 1
        const translated = await translateWithCustomHttp(ctx, chunk, settings, signal)
        for (let i = 0; i < chunk.length; i += 1) out[start + i] = translated[i]
      } catch (error) {
        firstError ??= error
        stats.providerFailures += 1
      }
    }
    if (firstError && out.every((item) => item === undefined)) throw firstError
    return out
  }

  async function translateProvider(provider, texts, signal) {
    if (provider === 'llm') return translateWithLlmBatches(texts, signal)
    if (provider === 'custom') return translateWithCustomBatches(texts, signal)
    if (provider === 'mymemory' || provider === 'libre') {
      const call = provider === 'mymemory' ? fetchMyMemory : fetchLibre
      const settled = await mapLimit(texts, settings.concurrency, async (text) => {
        try {
          stats.providerCalls += 1
          return await call(text, settings, signal)
        } catch (error) {
          stats.providerFailures += 1
          return null
        }
      })
      return settled
    }

    const translator = ctx.get('translator')
    if (!translator || typeof translator.resolve !== 'function' || typeof translator.translate !== 'function') {
      throw new Error('translator service is not available')
    }
    const settled = await mapLimit(texts, settings.concurrency, async (text) => {
      try {
        stats.providerCalls += 1
        const spec = translator.resolve({
          text,
          targetLanguage: settings.targetLanguage,
          sourceLanguage: settings.sourceLanguage,
          provider,
        })
        return String(await translator.translate(spec, signal)).trim()
      } catch {
        stats.providerFailures += 1
        return null
      }
    })
    return settled
  }

  async function translateBatch(rawTexts, signal) {
    const unique = [...new Set(rawTexts)]
    const local = new Map()
    const get = (text) => (settings.cacheEnabled ? getDiskCache(`${cacheNamespace}${text}`, settings) : local.get(text))
    const put = (text, value) => {
      if (!value) return
      if (settings.cacheEnabled) putDiskCache(`${cacheNamespace}${text}`, value, settings)
      else local.set(text, value)
    }

    const pending = []
    for (const text of unique) {
      if (get(text) !== undefined) {
        stats.hits += 1
        continue
      }
      stats.misses += 1
      const fixed = normalizeTranslation(text, '', glossary)
      if (fixed) {
        put(text, fixed)
        continue
      }
      pending.push(text)
    }

    const missingSet = new Set()
    for (const text of pending) {
      let settled = true
      for (const fragment of splitSegments(text)) {
        if (isSeparator(fragment)) continue
        const trimmed = fragment.trim()
        if (!trimmed || glossary.has(trimmed)) continue
        if (get(trimmed) === undefined) {
          settled = false
          missingSet.add(trimmed)
        }
      }
      if (settled) {
        let rebuilt = ''
        for (const part of splitSegments(text)) {
          if (isSeparator(part)) rebuilt += part
          else {
            const trimmed = part.trim()
            if (!trimmed) rebuilt += part
            else if (glossary.has(trimmed)) rebuilt += part.replace(trimmed, glossary.get(trimmed))
            else rebuilt += part.replace(trimmed, get(trimmed) ?? '')
          }
        }
        if (rebuilt && rebuilt !== text) put(text, rebuilt)
      }
    }

    let remaining = [...missingSet].filter((text) => get(text) === undefined)
    const unchanged = new Set()
    const providersUsed = []
    const errors = []
    for (const provider of settings.providers) {
      if (!remaining.length) break
      if (signal?.aborted) throw signal.reason || new Error('translation aborted')
      let values
      try {
        values = await translateProvider(provider, remaining, signal)
      } catch (error) {
        errors.push(`${provider}: ${error instanceof Error ? error.message : String(error)}`)
        continue
      }
      let progressed = false
      const next = []
      for (let index = 0; index < remaining.length; index += 1) {
        const text = remaining[index]
        const value = values[index]
        if (typeof value === 'string' && value.trim()) {
          const translated = value.trim()
          if (translated === text) {
            // A provider can legitimately answer with the source unchanged
            // (product names, technical terms). Remember that answer so this
            // text is not retried forever as a transport failure.
            unchanged.add(text)
            next.push(text)
          } else {
            put(text, translated)
            progressed = true
          }
        } else {
          next.push(text)
        }
      }
      if (progressed) providersUsed.push(provider)
      remaining = next
    }
    if (remaining.length) {
      remaining = remaining.filter((text) => {
        if (!unchanged.has(text)) return true
        put(text, text)
        return false
      })
    }

    let rebuiltCount = 0
    for (const text of pending) {
      if (get(text) !== undefined) continue
      let rebuilt = ''
      for (const part of splitSegments(text)) {
        if (isSeparator(part)) rebuilt += part
        else {
          const trimmed = part.trim()
          if (!trimmed) rebuilt += part
          else if (glossary.has(trimmed)) rebuilt += part.replace(trimmed, glossary.get(trimmed))
          else {
            const translated = get(trimmed)
            rebuilt += translated === undefined ? part : part.replace(trimmed, translated)
          }
        }
      }
      if (rebuilt && rebuilt !== text) {
        put(text, rebuilt)
        if (get(text) !== undefined) rebuiltCount += 1
      }
    }

    const translations = Object.fromEntries(unique.map((text) => [text, get(text) ?? '']))
    const unresolved = unique.filter((text) => !translations[text])
    stats.translated += unique.length - unresolved.length
    stats.failed += unresolved.length

    if (unique.length && unresolved.length === unique.length) {
      throw new Error(`all translation providers failed${errors.length ? `: ${errors.join('; ')}` : ''}`)
    }

    return {
      backend: providersUsed.length ? providersUsed.join(' → ') : 'cache',
      providers: providersUsed,
      translations,
      translated: unique.length - unresolved.length,
      failed: unresolved.length,
    }
  }

  return { translateBatch, stats, glossaryCount: glossary.size }
}

function createHandler(ctx, settings, runtime, getSettings) {
  return async function handle(request) {
    let payload
    try {
      payload = await request.json()
    } catch {
      return Response.json({ error: { message: 'invalid JSON body' } }, { status: 400 })
    }

    if (payload?.action === 'config') {
      logActivity('config')
      const editor = ctx.get('configEditor')
      const current = getSettings()
      const llm = ctx.get('llm')
      let llmProviders = []
      try { llmProviders = typeof llm?.listProviders === 'function' ? llm.listProviders() : [] } catch {}
      let llmSelection = null
      try { llmSelection = ctx.get('agentDefaultModel')?.currentSelection?.() ?? null } catch {}
      return Response.json({
        data: {
          ...current,
          settings: current,
          backend: ctx.get('translator') ? 'translator' : 'llm',
          translatorsAvailable: Boolean(ctx.get('translator')),
          llmAvailable: Boolean(llm),
          llmProviders,
          llmSelection,
          customApiKeyConfigured: Boolean(await readCustomApiKey(ctx)),
          credentialsAvailable: Boolean(ctx.get('credentials')),
          cacheSize: diskCache.size,
          cache: { size: diskCache.size, enabled: current.cacheEnabled },
          stats: runtime.stats,
          editable: Boolean(editor && ctx.fiber?.entry),
          languageGate: LANGUAGE_GATE_VERSION,
          exclusions: { texts: [...exclusionStore.texts], selectors: [...exclusionStore.selectors] },
        },
      }, { headers: { 'Cache-Control': 'no-store' } })
    }

    if (payload?.action === 'llm-models') {
      const llm = ctx.get('llm')
      if (!llm || typeof llm.listModels !== 'function') {
        return Response.json({ error: { message: 'LLM service is not available' } }, { status: 503 })
      }
      let provider = cleanText(payload.provider, '', 80)
      if (!provider) {
        try { provider = ctx.get('agentDefaultModel')?.currentSelection?.()?.provider || '' } catch {}
      }
      if (!provider) return Response.json({ error: { message: 'provider is required' } }, { status: 400 })
      try {
        const models = await llm.listModels(provider)
        return Response.json({
          data: {
            provider,
            models: (Array.isArray(models) ? models : []).slice(0, 500).map((model) => ({
              id: String(model.id),
              name: String(model.name || model.id),
            })),
          },
        }, { headers: { 'Cache-Control': 'no-store' } })
      } catch (error) {
        return Response.json({ error: { message: error instanceof Error ? error.message : String(error) } }, { status: 502 })
      }
    }

    if (payload?.action === 'custom-models') {
      const current = getSettings()
      const baseUrl = normalizeHttpUrl(typeof payload.baseUrl === 'string' ? payload.baseUrl : current.customBaseUrl)
      if (!baseUrl) return Response.json({ error: { message: 'custom provider base URL is invalid' } }, { status: 400 })
      const suppliedKey = typeof payload.apiKey === 'string' ? payload.apiKey.trim() : ''
      const apiKey = suppliedKey || await readCustomApiKey(ctx)
      const headers = { accept: 'application/json' }
      if (apiKey) headers.Authorization = `Bearer ${apiKey}`
      try {
        const response = await fetch(customEndpoint(baseUrl, 'models'), {
          method: 'GET',
          headers,
          signal: timeoutSignal(request.signal, Math.min(current.customTimeoutMs, 30000)),
        })
        if (!response.ok) throw new Error(`custom provider HTTP ${response.status}`)
        const data = await response.json()
        const source = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : []
        const models = source.slice(0, 500).map((model) => {
          if (typeof model === 'string') return { id: model, name: model }
          if (model && typeof model.id === 'string') return { id: model.id, name: typeof model.name === 'string' ? model.name : model.id }
          return null
        }).filter(Boolean)
        return Response.json({ data: { models } }, { headers: { 'Cache-Control': 'no-store' } })
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        return Response.json({ error: { message } }, { status: 502 })
      }
    }

    if (payload?.action === 'save-config') {
      const editor = ctx.get('configEditor')
      const entry = ctx.fiber?.entry
      if (!editor || !entry) {
        return Response.json({ error: { message: 'Configuration editor is not available in this profile' } }, { status: 503 })
      }
      try {
        const incoming = sanitizeSettings(payload.settings || {}, getSettings())
        const suppliedKey = typeof payload.customApiKey === 'string' ? payload.customApiKey.trim() : ''
        if (suppliedKey) await writeCustomApiKey(ctx, suppliedKey)
        else if (payload.clearCustomKey === true) await removeCustomApiKey(ctx)
        await editor.edit(entry, (current) => ({ ...current, ...incoming }))
        logActivity('save-config')
        return Response.json({
          data: {
            ok: true,
            settings: incoming,
            customApiKeyConfigured: Boolean(await readCustomApiKey(ctx)),
          },
        })
      } catch (error) {
        return Response.json({ error: { message: error instanceof Error ? error.message : String(error) } }, { status: 400 })
      }
    }

    if (payload?.action === 'clear-cache') {
      await clearDiskCache()
      runtime.stats.hits = 0
      runtime.stats.misses = 0
      logActivity('clear-cache')
      return Response.json({ data: { ok: true, cacheSize: 0 } }, { headers: { 'Cache-Control': 'no-store' } })
    }

    if (payload?.action === 'exclusions') {
      return Response.json({
        data: { texts: [...exclusionStore.texts], selectors: [...exclusionStore.selectors] },
      }, { headers: { 'Cache-Control': 'no-store' } })
    }

    if (payload?.action === 'save-exclusions') {
      const next = sanitizeExclusions(payload)
      try {
        await persistExclusions(next)
        exclusionStore = next
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        return Response.json({ error: { message: `Could not save exclusions: ${message}` } }, { status: 500 })
      }
      logActivity(`save-exclusions ${next.texts.length}/${next.selectors.length}`)
      return Response.json({
        data: { texts: [...next.texts], selectors: [...next.selectors] },
      }, { headers: { 'Cache-Control': 'no-store' } })
    }

    if (payload?.action !== 'translate') {
      return Response.json({ error: { message: 'unsupported action' } }, { status: 400 })
    }

    const current = getSettings()
    const texts = []
    for (const item of Array.isArray(payload.texts) ? payload.texts : []) {
      if (typeof item !== 'string') continue
      const text = item.trim()
      if (!text || text.length > current.maxChars || !shouldTranslate(text)) continue
      if (NON_TEXT.test(text)) continue
      if (exclusionStore.texts.includes(normalizeExcludedText(text))) continue
      texts.push(text)
      if (texts.length >= current.maxBatch) break
    }

    if (texts.length === 0) {
      return Response.json({ data: { backend: 'none', translations: {} } }, { headers: { 'Cache-Control': 'no-store' } })
    }

    logActivity(`translate ${texts.length}`)
    try {
      const data = await runtime.translateBatch(texts, request.signal)
      return Response.json({ data }, { headers: { 'Cache-Control': 'no-store' } })
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      return Response.json({ error: { message } }, { status: 502 })
    }
  }
}

export async function apply(ctx, config = {}) {
  const initial = sanitizeSettings(config, DEFAULTS)
  // The row keeps a mutable reference because configEditor writes restart this
  // plugin with a fresh config; the route always answers while it reloads.
  let settings = initial
  await ensureCacheLoaded()
  await ensureExclusionsLoaded()
  const runtime = createRuntime(ctx, settings)
  const disposeRoute = ctx.connection.fetch.register({
    path: API_PATH,
    methods: ['POST'],
    requestBody: 'buffered',
    fetch: createHandler(ctx, settings, runtime, () => settings),
  })

  ctx.effect(() => () => {
    if (typeof disposeRoute === 'function') disposeRoute()
  }, 'all-over-chinese-to-vietnamese: route')

  const probeTimer = setTimeout(() => { void writeProbe(ctx, settings, runtime) }, 2000)
  ctx.effect(() => () => clearTimeout(probeTimer), 'all-over-chinese-to-vietnamese: probe')
}

async function writeProbe(ctx, settings, runtime) {
  const probe = {
    plugin: PLUGIN_ID,
    translator: Boolean(ctx.get('translator')),
    llm: Boolean(ctx.get('llm')),
    connection: Boolean(ctx.connection),
    enabled: settings.enabled !== false,
    targetLanguage: settings.targetLanguage,
    sourceLanguage: settings.sourceLanguage,
    providers: settings.providers,
    languageGate: LANGUAGE_GATE_VERSION,
    cache: { persistent: true, size: diskCache.size, maxEntries: settings.cacheMaxEntries, ttlHours: settings.cacheTtlHours },
    exclusions: { texts: exclusionStore.texts.length, selectors: exclusionStore.selectors.length },
    stats: runtime.stats,
    at: new Date().toISOString(),
  }

  const translator = ctx.get('translator')
  if (translator && typeof translator.resolve === 'function' && typeof translator.translate === 'function') {
    try {
      const spec = translator.resolve({ text: 'Hello world', targetLanguage: settings.targetLanguage, sourceLanguage: settings.sourceLanguage, provider: 'bing' })
      probe.translatorTest = await translator.translate(spec)
    } catch (error) {
      probe.translatorTest = `error: ${error instanceof Error ? error.message : String(error)}`
    }
  }

  try {
    await mkdir(dirname(statusPath()), { recursive: true })
    await writeFile(statusPath(), `${JSON.stringify(probe, null, 2)}\n`, 'utf8')
  } catch {
    // Diagnostics only.
  }
}
