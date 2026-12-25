// dsh-all-over-chinese-to-vietnamese client bundle
//
// Watches the DSH web UI for text in any language other than Vietnamese
// (plugin cards, settings pages, dialogs, menus, descriptions, plugin views and
// their tab labels) and replaces it with Vietnamese via the plugin's host route.
// The chat transcript is translated only for what the agent itself wrote: an
// assistant row, its thinking titles ("⏵ 验证图片是否已对齐") and its prose. A row
// the user authored (data-chat-flow-kind=user / steering, or a submission echo)
// and tool output are never sent to a translation backend; neither is the
// composer or anything the user types. The Trajectory and Context views show
// raw stored payloads, so they stay untranslated as a whole.
window.__ModuleLoader__.load({
  id: 'dsh-all-over-chinese-to-vietnamese',
  factory(require) {
    const API_PATH = 'api/all-over-chinese-to-vietnamese'
    const STORAGE_PREFIX = 'dsh-all-over-chinese-to-vietnamese:cache:'
    const SETTINGS_DEFAULTS = {
      enabled: true,
      targetLanguage: 'vi',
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
    }
    const PROVIDER_INFO = [
      ['bing', 'Bing', 'Miễn phí · không cần tài khoản'],
      ['google', 'Google', 'Miễn phí · không cần tài khoản'],
      ['llm', 'Provider hiện tại (DSH)', 'Dùng provider/model bên dưới hoặc mặc định hiện tại · có thể tốn phí'],
      ['custom', 'Custom provider (OpenAI-compatible)', 'Base URL + API key + model id của bạn'],
      ['mymemory', 'MyMemory', 'Miễn phí · giới hạn lượt/ngày'],
      ['libre', 'LibreTranslate', 'Tự lưu trữ · nhập endpoint bên dưới'],
    ]
    // Language gate, kept in sync with detect.js on the Host. It recognises
    // every non-Latin script and foreign Latin prose, while leaving Vietnamese
    // labels, product names, identifiers and keyboard chords untouched.
    const LETTER = /\p{L}/u
    const NON_ASCII = /[^\x00-\x7F]/
    const VI_SPECIFIC = /[ăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹũĩ]/iu
    const VI_WORDS = new Set(`
tôi bạn mình chúng ta họ anh em ông bà của và hoặc nhưng mà thì là có không chưa đã đang sẽ xin chào
được bị cho với từ đến trong ngoài trên dưới trước sau khi nếu vì để về tại theo bằng này đó kia ấy
nào gì ai đâu sao thế rất quá lắm hơn nhất chỉ cũng vẫn còn nữa rồi nhé nha vâng ạ cần phải nên
muốn làm xem thêm bớt tìm xóa lưu sửa tạo mở đóng chọn nhập xuất tải bật tắt chạy dừng tiếp tục hủy
xác nhận thử lại chép đổi tên trạng thái cài đặt phiên bản mô hình công cụ quyền trang giao diện
mới cũ nhanh chậm đúng sai thành thất bại lỗi cảnh báo thông tin chi tiết người dùng tác vụ
động hóa nhiệm bảng điều khiển tệp thư mục dữ liệu ngôn ngữ tiếng việt trung nhật hàn pháp đức
tây ban nha nga trợ lý câu câu trả lời nhắn hội thoại đoạn văn khối đích nguồn dịch tự động ghi
nhớ đệm thời hạn giờ phút giây ngày tháng năm tuần hôm nay mai qua tổng số lượng ký tự tối đa
thiểu hiển thị ẩn nhỏ lớn dài ngắn cấp nhật cập chia sẻ liên kết mạng máy chủ khách vụ kiểm tra thử
nghiệm chẩn đoán nhật ký hoạt động yêu cầu phản hồi kết quả nội dung đầu vào lịch sử tìm kiếm lọc
sắp xếp lưu trữ thùng rác danh sách nhóm dự án tài liệu trình duyệt đính kèm lên xuống ảnh âm thanh
biểu tượng nút mục khóa học kỹ năng trung tâm việc bộ
` .trim().split(/\s+/))
    const TECH_ALLOW = new Set(`
dsh deepseek harness openai bing google mymemory libretranslate api url uri http https json yaml
xml html css sql llm tts stt ssh mcp cli ui ux ide web desktop github gitlab git npm pnpm node nodejs
javascript typescript react vue svelte python rust golang java ruby php docker kubernetes linux windows
macos android ios ios plugin token tokens ctrl alt shift esc enter tab ok vs id ids uuid utf
` .trim().split(/\s+/))
    const FOREIGN_HINT = new Set(`
the and for with from this that these those you your are is be to of in on by as it not no yes
settings setting save cancel confirm delete remove copy retry refresh close open loading loaded
enabled disable disabled enable search filter sort history workspace workspaces permission permissions
tool tools session sessions model models chat status dashboard agents agent skill skills center centre calls call creator
insights task tasks board subagent subagents context read write create edit update install uninstall
download upload import export help about account sign language languages translate translation provider
providers cache source target description version required available unavailable success error failed
done start stop running paused unknown configuration config general advanced developer user users
message messages conversation file files folder folders project projects terminal shell command commands
preview view views theme appearance notifications interface window panel page pages list item items
select selection default custom basic details summary submit continue back next previous waiting working
ready connected disconnected online offline busy idle minutes hours days seconds today yesterday tomorrow
quick actions action show hide expand collapse reset clear apply approve reject allow deny always never
auto manual optional email password login logout signup register signin signout new old more less all none
title has have was were will can should would could may might must into over under between after before
during while where when why how what which who than then there here also just only very much many some
any each every other another such same both either neither because through without within against across
behind beyond around above below bonjour merci paramètres erreur fichier fichiers langue
configuración ajustes archivo archivos idioma error guardar cancelar eliminar buscar cerrar abrir
einstellungen datei dateien sprache fehler speichern abbrechen löschen suchen schließen öffnen
` .trim().split(/\s+/))

    function shouldTranslate(text) {
      const value = String(text ?? '').trim()
      if (value.length < 2 || !LETTER.test(value)) return false
      const tokens = value.toLowerCase().match(/\p{L}+/gu) || []
      if (tokens.length === 0) return false
      if (tokens.every((token) => TECH_ALLOW.has(token))) return false
      if (tokens.every((token) => VI_WORDS.has(token))) return false
      if (!/\s/.test(value) && /[._/\\@:+]/.test(value)) return false
      let foreignHint = false
      for (const token of tokens) {
        if (token.length >= 3 && FOREIGN_HINT.has(token)) { foreignHint = true; break }
      }
      const vietnamese = VI_SPECIFIC.test(value) || tokens.some((token) => VI_WORDS.has(token))
      if (vietnamese && foreignHint) return true
      if (vietnamese) return false
      if (foreignHint) return true
      if (NON_ASCII.test(value)) return true
      if (tokens.length === 1) {
        const word = tokens[0]
        if (/^[A-Z]{2,}$/.test(value)) return false
        if (/[a-z][A-Z]/.test(value)) return false
        if (/\d/.test(value) && word.length <= 3) return false
        if (word.length < 2) return false
      }
      return true
    }

    function promptFingerprint(value) {
      const text = String(value || '').trim()
      let hash = 2166136261
      for (let index = 0; index < text.length; index += 1) {
        hash ^= text.charCodeAt(index)
        hash = Math.imul(hash, 16777619)
      }
      return (hash >>> 0).toString(36)
    }

    function cacheStorageKeyFor(settings) {
      const prompt = String(settings.customPrompt || '').trim()
      return `${STORAGE_PREFIX}${settings.targetLanguage}${prompt ? `:p-${promptFingerprint(prompt)}` : ''}`
    }

    // "⏵" and friends decorate a status line. They are not words: they are cut
    // off before a request and pasted back onto the answer.
    const MARKER = /^[\s⏵⏴▶►»→]*/
    const SKIP_SELECTOR =
      'script,style,noscript,code,pre,textarea,input,svg,canvas,iframe,math,video,audio,[contenteditable=""],[contenteditable="true"],[translate="no"],[data-atz-ignore]'
    // Form fields keep their user content, but their display-only attributes
    // (placeholder/title/aria-label) are plugin UI and may be translated.
    const ATTRIBUTE_SKIP_SELECTOR =
      'script,style,noscript,code,pre,svg,canvas,iframe,math,video,audio,[contenteditable=""],[contenteditable="true"],[translate="no"],[data-atz-ignore]'
    const EXCLUDE_SELECTOR = [
      // The composer and its dock: everything here is what the user is writing.
      '[data-slot="conversation.composer"]',
      '[data-slot="conversation.input.dock"]',
    ].join(',')
    // Chat flow rows the user authored, plus tool output, are user data and are
    // never sent to a translation backend. Assistant rows and their process
    // (thinking titles, step prose) are model output, so they are translated.
    const CHAT_FLOW_SELECTOR = '[data-slot="conversation.chat.flow"]'
    const CHAT_ROW_SELECTOR = '[data-chat-flow-key]'
    const CHAT_EXCLUDED_KINDS = new Set(['user', 'steering', 'tool-result'])
    // Conversation Views (Trajectory and the dsh-context dashes) render stored
    // payloads, including what the user typed and tool output. A plugin-provided
    // view (e.g. the session superagent page) shares the same slot but none of
    // these markers, so it can be translated.
    const VIEW_SELECTOR = '[data-slot="conversation.view"]'
    const CONVERSATION_CONTENT = '[data-trajectory-scroll],[data-lc-surface]'
    const FLOW_SELECTOR = '[data-slot="conversation.chat.flow"]'
    const ATTRIBUTES = ['placeholder', 'title', 'aria-label', 'alt', 'label']
    // The status line re-renders constantly: a fresh element every time the
    // status changes or scrolls into view. Its translation is kept with the
    // rest, so a respawn is filled in synchronously, without a flash of Chinese
    // and without a second request.
    // Fallback limits; the live values come from the settings panel.
    const MAX_LENGTH = 800
    const MAX_BATCH = 60
    const MAX_CACHE = 3000
    const BATCH_DELAY = 80
    const DEBOUNCE = 220

    function resolveFetch() {
      const transport = window.__DSH_TRANSPORT__
      if (transport && typeof transport.fetch === 'function') return transport.fetch.bind(transport)
      return globalThis.fetch.bind(globalThis)
    }

    async function call(payload) {
      const response = await resolveFetch()(API_PATH, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      let body = null
      try {
        body = await response.json()
      } catch {
        body = null
      }
      if (!response.ok) {
        const message = body && body.error && body.error.message ? body.error.message : `HTTP ${response.status}`
        throw new Error(message)
      }
      return body && body.data ? body.data : {}
    }

    function splitWhitespace(text) {
      const leading = text.length - text.replace(/^\s+/, '').length
      const trailing = text.replace(/\s+$/, '').length
      return { lead: text.slice(0, leading), trail: text.slice(trailing) }
    }

    // Walks a subtree by hand. The observer of a frame document belongs to the
    // top window, and its NodeFilter is handed to that window's TreeWalker,
    // which refuses to accept an object from another realm.
    function collectTexts(root, out) {
      if (!root) return out
      if (root.nodeType === 3) {
        out.push(root)
        return out
      }
      if (root.nodeType !== 1) return out
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
      let node = walker.nextNode()
      while (node) {
        out.push(node)
        node = walker.nextNode()
      }
      return out
    }

    // "⏵ 应用图片与卡片修复" -> { marker: "⏵ ", lead: " ", trail: "" }.
    // The arrow is decoration, not words, and the whitespace around the words
    // is put back exactly as it was. The words themselves are read separately
    // by wordsOf, which also tells apart text that carries no words at all.
    function stripMarker(value) {
      const marker = MARKER.exec(value)[0]
      const { lead, trail } = splitWhitespace(value.slice(marker.length))
      return { marker, lead, trail }
    }

    // The translation unit of a display string: the words, without the arrow
    // and without the surrounding whitespace. Empty when there are none.
    function wordsOf(value) {
      const marker = MARKER.exec(value)[0]
      const rest = value.slice(marker.length)
      const { lead, trail } = splitWhitespace(rest)
      return rest.slice(lead.length, rest.length - trail.length)
    }

    function restoreMarker(value, translated) {
      const { marker, lead, trail } = stripMarker(value)
      return marker + lead + translated + trail
    }

    // Whether an element is the agent's live status line. It carries no marker
    // of its own, so it is recognised by where it sits: message rows are slotted
    // inside the chat flow, and the status line is the only thing mounted beside
    // that flow inside the transcript column. Slotted elements are plugin or
    // conversation renderers and are never treated as status.
    function isStatusLine(element) {
      if (!element || element.nodeType !== 1) return false
      if (element.hasAttribute('data-slot')) return false
      let next = element.parentElement
      for (let depth = 0; depth < 3 && next; depth += 1) {
        if (next === document.body || next === document.documentElement) return false
        if (next.matches(FLOW_SELECTOR) || next.querySelector(FLOW_SELECTOR) !== null) return true
        // Everything above the row's messages belongs to the conversation view,
        // which is excluded as a whole.
        if (isConversationView(next)) return false
        next = next.parentElement
      }
      return false
    }

    function isConversationView(element) {
      return element.matches(VIEW_SELECTOR) && element.querySelector(CONVERSATION_CONTENT) !== null
    }

    // True when the element only belongs to the agent's status line: the row
    // the conversation renders below its messages (or inside the view, in a
    // frame that mirrors it), outside the scrolling message list.
    function isStatusRow(element) {
      if (!element || element.nodeType !== 1) return false
      if (!isStatusLine(element)) return false
      const list = closestMatch(element, FLOW_SELECTOR)
      if (list !== null) return !list.contains(element)
      return closestMatch(element, VIEW_SELECTOR) !== null
    }

    function closestMatch(element, selector) {
      let node = element
      while (node && node.nodeType === 1) {
        if (node.matches(selector)) return node
        node = node.parentElement
      }
      return null
    }

    function apply(ctx) {
      const previous = window.__DSH_ALL_OVER_C2V__
      if (previous && typeof previous.dispose === 'function') {
        try {
          previous.dispose()
        } catch {
          // Ignore a stale instance that already tore itself down.
        }
      }

      const state = {
        enabled: false,
        disposed: false,
        settings: { ...SETTINGS_DEFAULTS, providers: [...SETTINGS_DEFAULTS.providers] },
      }
      // Plugin panels may render their whole UI inside a same-origin iframe
      // (dsh-mcp-connector does: <iframe src="/mcp-connector/ui/">). Those
      // documents are invisible to the top-document observer, so watch every
      // same-origin frame document as well.
      const frameObservers = new Map()
      const frameListeners = new WeakSet()
      // Markers back up the in-memory bookkeeping: nodes and elements outlive
      // nothing, but a plugin that re-renders can hand back the very same text,
      // and the marker says whether this plugin already wrote it.
      const textApplied = new WeakMap()
      const attrApplied = new WeakMap()
      const timers = new WeakMap()
      // Translations are remembered for the lifetime of the page, per document:
      // a remount or a re-scan walks the whole tree again, and the same words
      // must never be paid for twice.
      const cache = new Map()
      const cacheExpiry = new Map()
      let cacheStorageKey = cacheStorageKeyFor(state.settings)
      const queue = new Map()
      const pending = []
      let deferTimer = null
      let flushTimer = null
      let flushing = false
      let retryDelay = 120
      let persistTimer = null
      let ui = null
      let lastConfig = null

      function trimCache() {
        const limit = state.settings.cacheMaxEntries || MAX_CACHE
        while (cache.size > limit) {
          const oldest = cache.keys().next().value
          if (oldest === undefined) break
          cache.delete(oldest)
          cacheExpiry.delete(oldest)
        }
      }

      function schedulePersist() {
        if (!state.settings.cacheEnabled || persistTimer) return
        persistTimer = setTimeout(() => {
          persistTimer = null
          if (state.disposed || !state.settings.cacheEnabled) return
          try {
            trimCache()
            const entries = [...cache].map(([text, value]) => [text, value, cacheExpiry.get(text) || 0])
            window.localStorage.setItem(cacheStorageKey, JSON.stringify({ v: 1, entries }))
          } catch {
            // Private mode or a full storage quota: the in-memory cache remains.
          }
        }, 400)
      }

      function cacheSet(text, translated) {
        if (!state.settings.cacheEnabled) return
        if (cache.has(text)) cache.delete(text)
        cache.set(text, translated)
        cacheExpiry.set(text, Date.now() + state.settings.cacheTtlHours * 3600 * 1000)
        trimCache()
        schedulePersist()
      }

      function cacheGet(text) {
        if (!state.settings.cacheEnabled) return undefined
        const value = cache.get(text)
        if (value === undefined) return undefined
        if ((cacheExpiry.get(text) || 0) < Date.now()) {
          cache.delete(text)
          cacheExpiry.delete(text)
          return undefined
        }
        cache.delete(text)
        cache.set(text, value)
        return value
      }

      function cacheClear() {
        cache.clear()
        cacheExpiry.clear()
        try { window.localStorage.removeItem(cacheStorageKey) } catch {}
      }

      function loadPersistentCache() {
        cache.clear()
        cacheExpiry.clear()
        cacheStorageKey = cacheStorageKeyFor(state.settings)
        if (!state.settings.cacheEnabled) return
        try {
          const raw = JSON.parse(window.localStorage.getItem(cacheStorageKey) || 'null')
          const entries = raw && Array.isArray(raw.entries) ? raw.entries : []
          for (const item of entries) {
            if (!Array.isArray(item) || typeof item[0] !== 'string' || typeof item[1] !== 'string') continue
            if (!item[2] || item[2] < Date.now()) continue
            cache.set(item[0], item[1])
            cacheExpiry.set(item[0], item[2])
          }
          trimCache()
        } catch {
          // Malformed cache: start with an empty one.
        }
      }

      function applySettings(next, reloadCache = false) {
        if (!next || typeof next !== 'object') return
        const oldTarget = state.settings.targetLanguage
        const oldEnabled = state.settings.enabled
        const oldCacheEnabled = state.settings.cacheEnabled
        const oldPrompt = String(state.settings.customPrompt || '').trim()
        state.settings = {
          ...state.settings,
          ...next,
          providers: Array.isArray(next.providers) ? [...next.providers] : state.settings.providers,
        }
        state.enabled = state.settings.enabled !== false
        if (reloadCache || oldTarget !== state.settings.targetLanguage || oldPrompt !== String(state.settings.customPrompt || '').trim() || (!oldCacheEnabled && state.settings.cacheEnabled)) {
          loadPersistentCache()
        }
        if (state.enabled && !oldEnabled) {
          retryDelay = 120
          if (queue.size && !flushTimer) flushTimer = setTimeout(flush, 0)
          scanEverything()
        }
      }

      function insideConversationView(element) {
        const view = closestMatch(element, VIEW_SELECTOR)
        if (view === null) return false
        return view.querySelector(CONVERSATION_CONTENT) !== null
      }

      // null when the element is not in the chat flow at all; otherwise says
      // whether the row it belongs to must stay untranslated. User rows, steering
      // messages, the optimistic submission echo and tool output are user data.
      function chatRowExcluded(element) {
        if (closestMatch(element, CHAT_FLOW_SELECTOR) === null) return null
        const row = closestMatch(element, CHAT_ROW_SELECTOR)
        if (row === null) return true
        if (!state.settings.translateAssistant) return true
        const kind = row.getAttribute('data-chat-flow-kind') || ''
        if (CHAT_EXCLUDED_KINDS.has(kind)) return true
        if (closestMatch(element, '[data-submission-echo]') !== null) return true
        return false
      }

      function isIgnored(element) {
        if (!element || element.nodeType !== 1) return true
        if (closestMatch(element, SKIP_SELECTOR) !== null) return true
        const chat = chatRowExcluded(element)
        if (chat !== null) return chat
        if (isStatusRow(element)) return false
        if (insideConversationView(element)) return true
        return closestMatch(element, EXCLUDE_SELECTOR) !== null
      }

      function isAttributeIgnored(element) {
        if (!element || element.nodeType !== 1) return true
        if (!state.settings.translateAttributes) return true
        if (closestMatch(element, ATTRIBUTE_SKIP_SELECTOR) !== null) return true
        const chat = chatRowExcluded(element)
        if (chat !== null) return chat
        if (isStatusRow(element)) return false
        if (insideConversationView(element)) return true
        return closestMatch(element, EXCLUDE_SELECTOR) !== null
      }

      function textValue(node) {
        const value = node.nodeValue
        if (textApplied.get(node) === value) return ''
        const core = wordsOf(value)
        if (!core || core.length > state.settings.maxChars || !shouldTranslate(core)) return ''
        return core
      }

      function applyText(node, original, translated) {
        const next = restoreMarker(original, translated)
        textApplied.set(node, next)
        if (node.nodeValue !== next) node.nodeValue = next
      }

      function applyAttribute(element, name, original, translated) {
        const next = restoreMarker(original, translated)
        let applied = attrApplied.get(element)
        if (!applied) {
          applied = Object.create(null)
          attrApplied.set(element, applied)
        }
        applied[name] = next
        if (element.getAttribute(name) !== next) element.setAttribute(name, next)
      }

      function enqueue(entry) {
        let item = queue.get(entry.core)
        if (!item) {
          item = { entries: [] }
          queue.set(entry.core, item)
        }
        item.entries.push(entry)
        if (!flushTimer) flushTimer = setTimeout(flush, state.settings.batchDelayMs)
      }

      function runEntry(entry, translated) {
        if (!translated || translated === entry.core) return
        if (entry.kind === 'text') {
          const node = entry.node
          if (!node.isConnected || node.nodeValue !== entry.original) return
          applyText(node, entry.original, translated)
          return
        }
        const element = entry.element
        if (!element.isConnected || element.getAttribute(entry.name) !== entry.original) return
        applyAttribute(element, entry.name, entry.original, translated)
      }

      function scheduleText(node) {
        if (!state.enabled || state.disposed || !node.isConnected) return
        const core = textValue(node)
        if (!core) return
        if (isIgnored(node.parentElement)) return
        const cached = cacheGet(core)
        if (cached !== undefined) {
          applyText(node, node.nodeValue, cached)
          return
        }
        const previousTimer = timers.get(node)
        if (previousTimer) clearTimeout(previousTimer)
        timers.set(
          node,
          setTimeout(() => {
            timers.delete(node)
            if (!state.enabled || state.disposed) return
            // The status line rewrites its own words while the model streams an
            // update, so the node is read again here rather than trusted to
            // still hold what it held before the debounce.
            if (!node.isConnected || !textValue(node)) return
            const current = wordsOf(node.nodeValue)
            if (cacheGet(current) !== undefined) {
              scheduleText(node)
              return
            }
            enqueue({ kind: 'text', node, original: node.nodeValue, core: current })
          }, state.settings.debounceMs),
        )
      }

      function scanAttributes(element) {
        if (!state.enabled || state.disposed) return
        if (!state.settings.translateAttributes) return
        if (!element || element.nodeType !== 1 || isAttributeIgnored(element)) return
        let applied = attrApplied.get(element)
        for (const name of ATTRIBUTES) {
          const value = element.getAttribute(name)
          if (!value) continue
          if (applied && applied[name] === value) continue
          const core = wordsOf(value)
          if (!core || core.length > state.settings.maxChars || !shouldTranslate(core)) continue
          const cached = cacheGet(core)
          if (cached !== undefined) {
            applyAttribute(element, name, value, cached)
            applied = attrApplied.get(element)
            continue
          }
          enqueue({ kind: 'attribute', element, name, original: value, core })
        }
      }

      function scan(root) {
        if (!state.enabled || state.disposed || !root) return
        if (root.nodeType === 3) {
          scheduleText(root)
          return
        }
        if (root.nodeType !== 1) return
        if (root.nodeName === 'IFRAME') {
          if (state.settings.translateIframes) watchFrame(root)
          return
        }
        if (root.nodeName === 'SCRIPT' || root.nodeName === 'STYLE') return
        if (isIgnored(root)) return

        scanAttributes(root)

        for (const node of collectTexts(root, [])) {
          if (!isIgnored(node.parentElement)) scheduleText(node)
        }

        if (root.querySelectorAll) {
          const descendants = root.querySelectorAll('*')
          const limit = Math.min(descendants.length, 800)
          for (let index = 0; index < limit; index += 1) scanAttributes(descendants[index])
          if (state.settings.translateIframes) {
            const frames = root.querySelectorAll('iframe')
            for (const frame of frames) watchFrame(frame)
          }
        }
      }

      function isAccessibleFrame(frame) {
        try {
          const doc = frame.contentDocument
          return doc && doc.documentElement ? doc : null
        } catch {
          // Cross-origin frame: nothing we may read or translate.
          return null
        }
      }

      // A same-document navigation (the iframe panel routes between pages)
      // replaces the document. The old one is dead, and keeping its entry would
      // make every later mount look already-watched.
      function watchReplacedDocument(frame) {
        try {
          if (!frame.isConnected) return
          const doc = isAccessibleFrame(frame)
          if (!doc) return
          const known = frameObservers.get(doc)
          if (known) return
          for (const [watched, observer] of frameObservers) {
            if (watched === doc) continue
            let same = false
            try {
              same = watched.defaultView === doc.defaultView
            } catch {
              same = false
            }
            if (!same) continue
            observer.disconnect()
            frameObservers.delete(watched)
          }
          watchDocument(doc)
        } catch {
          // Unreadable frame: nothing to watch.
        }
      }

      function watchFrame(frame) {
        if (!frame || frame.nodeName !== 'IFRAME' || state.disposed) return
        if (!state.settings.translateIframes) return
        // Checked on every call, not only when the frame first appears: the
        // document may have been replaced since, by a route change inside it.
        watchReplacedDocument(frame)
        if (frameListeners.has(frame)) return
        frameListeners.add(frame)
        frame.addEventListener('load', () => {
          if (state.disposed) return
          watchReplacedDocument(frame)
        })
      }

      function watchDocument(doc) {
        if (!doc || state.disposed || frameObservers.has(doc)) return
        if (!doc.documentElement) return
        const frameObserver = new MutationObserver(handleRecords)
        frameObservers.set(doc, frameObserver)
        frameObserver.observe(doc.documentElement, {
          childList: true,
          subtree: true,
          characterData: true,
          attributes: true,
          attributeFilter: ATTRIBUTES,
        })
        try {
          if (state.settings.translateIframes) {
            for (const frame of doc.querySelectorAll('iframe')) watchFrame(frame)
          }
        } catch {
          // Unreadable document: skip it.
        }
        scan(doc.body || doc.documentElement)
      }

      async function flush() {
        flushTimer = null
        if (flushing || !state.enabled || state.disposed || queue.size === 0) return
        flushing = true
        const batch = []
        for (const [core, item] of queue) {
          batch.push({ core, entries: item.entries })
          queue.delete(core)
          if (batch.length >= state.settings.maxBatch) break
        }
        try {
          const data = await call({ action: 'translate', texts: batch.map((item) => item.core) })
          const translations = data && data.translations ? data.translations : {}
          for (const item of batch) {
            const translated = translations[item.core]
            if (!translated) continue
            cacheSet(item.core, translated)
            for (const entry of item.entries) runEntry(entry, translated)
          }
          retryDelay = 120
        } catch (error) {
          console.warn('[dsh-all-over-chinese-to-vietnamese]', error)
          // Put the batch back so a transient network/provider error is retried
          // with exponential backoff instead of leaving Chinese text stuck.
          for (const item of batch) {
            let queued = queue.get(item.core)
            if (!queued) {
              queued = { entries: [] }
              queue.set(item.core, queued)
            }
            for (const entry of item.entries) {
              if (entry.kind === 'text' && (!entry.node.isConnected || entry.node.nodeValue !== entry.original)) continue
              if (entry.kind === 'attribute' && (!entry.element.isConnected || entry.element.getAttribute(entry.name) !== entry.original)) continue
              queued.entries.push(entry)
            }
          }
        } finally {
          flushing = false
          if (queue.size && !flushTimer && !state.disposed) {
            const delay = retryDelay
            retryDelay = Math.min(30000, retryDelay * 2)
            flushTimer = setTimeout(flush, delay)
          }
        }
      }

      // One timer for the whole plugin: a burst of mutations is handled once,
      // after the DOM has settled.
      function defer(task) {
        pending.push(task)
        if (deferTimer) return
        deferTimer = setTimeout(() => {
          deferTimer = null
          const tasks = pending.slice()
          pending.length = 0
          for (const item of tasks) item()
        }, 0)
      }

      function handleRecords(records) {
        if (!state.enabled || state.disposed) return
        // Every write lands in the queue first and is acted on once. Walking a
        // subtree or translating one text node makes the DOM change again, and
        // this plugin's own mutations must not send it round a second time:
        // reading what changed is fine, doing it twice is not.
        const touched = []
        for (const record of records) {
          if (record.type === 'characterData') {
            touched.push(record.target)
          } else if (record.type === 'attributes') {
            scanAttributes(record.target)
          } else if (record.type === 'childList') {
            for (const node of record.addedNodes) touched.push(node)
          }
        }
        if (touched.length === 0) return
        defer(() => {
          if (!state.enabled || state.disposed) return
          for (const node of touched) {
            if (!node.isConnected) continue
            if (node.nodeType === 1) scan(node)
            else if (node.nodeType === 3) scheduleText(node)
          }
        })
      }

      function scanEverything() {
        if (!state.enabled || state.disposed) return
        if (document.body) scan(document.body)
        for (const doc of frameObservers.keys()) {
          if (doc !== document && doc.body) scan(doc.body)
        }
      }

      function setupSettingsUi() {
        if (state.disposed || ui) return
        const style = document.createElement('style')
        style.id = 'dsh-c2v-style'
        style.textContent = [
          '.dsh-c2v-fab{position:fixed;right:18px;bottom:150px;z-index:2147483000;width:40px;height:40px;border-radius:999px;border:1px solid rgba(128,128,128,.35);background:Canvas;color:CanvasText;font:700 12px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.03em;box-shadow:0 4px 14px rgba(0,0,0,.18);cursor:pointer;transition:transform .15s,box-shadow .15s}',
          '.dsh-c2v-fab:hover{transform:translateY(-2px);box-shadow:0 7px 20px rgba(0,0,0,.24)}',
          '.dsh-c2v-overlay{position:fixed;inset:0;z-index:2147483001;display:flex;justify-content:flex-end;background:rgba(15,23,42,.34);backdrop-filter:blur(3px);font:13px/1.45 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;color:CanvasText}',
          '.dsh-c2v-card{width:min(450px,100vw);height:100%;display:flex;flex-direction:column;background:Canvas;color:CanvasText;border-left:1px solid rgba(128,128,128,.25);box-shadow:-12px 0 40px rgba(0,0,0,.2)}',
          '.dsh-c2v-head{flex:none;display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding:22px 24px 18px;border-bottom:1px solid rgba(128,128,128,.2)}',
          '.dsh-c2v-eyebrow{font-size:10px;letter-spacing:.13em;text-transform:uppercase;opacity:.58;font-weight:700}',
          '.dsh-c2v-head h2{margin:6px 0 4px;font-size:23px;line-height:1.2;letter-spacing:-.02em;font-weight:750}',
          '.dsh-c2v-head p{margin:0;opacity:.68;font-size:12px}',
          '.dsh-c2v-x{flex:none;width:32px;height:32px;border-radius:9px;border:1px solid rgba(128,128,128,.28);background:transparent;color:inherit;font-size:20px;line-height:1;cursor:pointer}',
          '.dsh-c2v-x:hover{background:rgba(128,128,128,.12)}',
          '.dsh-c2v-body{flex:1;overflow-y:auto;padding:20px 24px 24px}',
          '.dsh-c2v-section{margin:0 0 22px}',
          '.dsh-c2v-section h3{margin:0 0 4px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;opacity:.65}',
          '.dsh-c2v-help{margin:0 0 10px;opacity:.63;font-size:12px}',
          '.dsh-c2v-row{display:flex;align-items:flex-start;gap:10px;padding:9px 0}',
          '.dsh-c2v-row input[type=checkbox]{flex:none;width:16px;height:16px;margin:2px 0 0;accent-color:#2563eb}',
          '.dsh-c2v-row b{display:block;font-weight:600}',
          '.dsh-c2v-row small{display:block;opacity:.62;font-size:11px;margin-top:1px}',
          '.dsh-c2v-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:10px}',
          '.dsh-c2v-field{display:flex;flex-direction:column;gap:5px;font-size:11px;font-weight:600;opacity:.86;margin-top:10px}',
          '.dsh-c2v-field input,.dsh-c2v-field select,.dsh-c2v-field textarea{box-sizing:border-box;width:100%;padding:8px 10px;border-radius:8px;border:1px solid rgba(128,128,128,.34);background:Field;color:FieldText;font:500 12px/1.4 ui-sans-serif,system-ui,sans-serif;opacity:1}',
          '.dsh-c2v-field textarea{min-height:100px;resize:vertical;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;line-height:1.55}',
          '.dsh-c2v-provider{display:flex;align-items:flex-start;gap:10px;padding:8px 10px;border:1px solid rgba(128,128,128,.22);border-radius:9px;margin-bottom:6px}',
          '.dsh-c2v-provider input{margin-top:2px;accent-color:#2563eb}',
          '.dsh-c2v-provider b{font-weight:600}.dsh-c2v-provider small{display:block;opacity:.62;font-size:11px}',
          '.dsh-c2v-details{border-top:1px solid rgba(128,128,128,.2);padding-top:14px;margin-top:4px}',
          '.dsh-c2v-details summary{cursor:pointer;font-weight:650;font-size:12px;opacity:.85;user-select:none}',
          '.dsh-c2v-subcard{border:1px solid rgba(128,128,128,.24);border-radius:10px;padding:12px 12px 6px;margin-top:12px;background:rgba(128,128,128,.045)}',
          '.dsh-c2v-subcard h4{margin:0 0 2px;font-size:12px;font-weight:700}',
          '.dsh-c2v-subcard .dsh-c2v-help{margin-bottom:4px}',
          '.dsh-c2v-inline{display:flex;gap:6px;align-items:stretch}',
          '.dsh-c2v-inline input{flex:1;min-width:0}',
          '.dsh-c2v-mini{white-space:nowrap;padding:7px 9px;font-size:11px}',
          '.dsh-c2v-key-state{font-size:11px;opacity:.64;margin-top:4px}',
          '.dsh-c2v-promptbar{display:flex;align-items:center;gap:8px;margin:2px 0 10px;flex-wrap:wrap}',
          '.dsh-c2v-prompt-state{font-size:11px;opacity:.64}',
          '.dsh-c2v-stats{margin-top:10px;padding:9px 11px;border-radius:8px;background:rgba(128,128,128,.1);font-size:11px;opacity:.78}',
          '.dsh-c2v-foot{flex:none;border-top:1px solid rgba(128,128,128,.2);padding:14px 24px 18px;display:flex;flex-direction:column;gap:9px;background:Canvas}',
          '.dsh-c2v-actions{display:flex;gap:8px;align-items:center}',
          '.dsh-c2v-btn{border:1px solid rgba(128,128,128,.32);border-radius:8px;padding:8px 13px;font:650 12px/1.2 inherit;background:transparent;color:inherit;cursor:pointer}',
          '.dsh-c2v-btn:hover{background:rgba(128,128,128,.12)}',
          '.dsh-c2v-btn.primary{background:#2563eb;border-color:#2563eb;color:white;margin-left:auto}',
          '.dsh-c2v-btn:disabled{opacity:.5;cursor:wait}',
          '.dsh-c2v-status{font-size:11px;min-height:16px;opacity:.74}',
          '.dsh-c2v-status[data-error=true]{color:#dc2626;opacity:1}',
        ].join('\n')
        document.head.appendChild(style)

        const button = document.createElement('button')
        button.type = 'button'
        button.className = 'dsh-c2v-fab'
        button.textContent = 'VI'
        button.title = 'Cài đặt dịch mọi ngôn ngữ → Việt'
        button.setAttribute('aria-label', 'Cài đặt dịch mọi ngôn ngữ → Việt')
        button.setAttribute('aria-expanded', 'false')
        button.setAttribute('data-atz-ignore', '')
        document.body.appendChild(button)

        let overlay = null
        let onKey = null
        let statusText = ''
        let statusError = false

        function byId(id) {
          return overlay ? overlay.querySelector(`#dsh-c2v-${id}`) : null
        }

        function setStatus(text, error = false) {
          statusText = text
          statusError = error
          const node = byId('status')
          if (node) {
            node.textContent = text
            node.dataset.error = error ? 'true' : 'false'
          }
        }

        function setStats() {
          const node = byId('stats')
          if (!node) return
          const server = lastConfig && Number.isFinite(lastConfig.cacheSize) ? lastConfig.cacheSize : 0
          node.textContent = `Bộ nhớ đệm: ${cache.size} cụm trên trình duyệt · ${server} cụm trên máy chủ. Nhập liệu của bạn không bao giờ được gửi đi.`
        }

        function updatePromptState() {
          const input = byId('custom-prompt')
          const state = byId('custom-prompt-state')
          if (!input || !state) return
          const length = input.value.trim().length
          state.textContent = length
            ? `Đang dùng prompt tùy chỉnh · ${length.toLocaleString('vi-VN')} ký tự`
            : 'Đang dùng prompt mặc định'
        }

        function resetPrompt() {
          const input = byId('custom-prompt')
          if (!input) return
          input.value = ''
          updatePromptState()
          setStatus('Đã đặt lại prompt mặc định. Bấm “Lưu thay đổi” để áp dụng.')
        }

        function fill() {
          if (!overlay) return
          const s = state.settings
          for (const [id, value] of [
            ['enabled', s.enabled !== false],
            ['assistant', s.translateAssistant !== false],
            ['attributes', s.translateAttributes !== false],
            ['iframes', s.translateIframes !== false],
            ['cache-enabled', s.cacheEnabled !== false],
          ]) {
            const input = byId(id)
            if (input) input.checked = Boolean(value)
          }
          for (const [id, value] of [
            ['target', s.targetLanguage],
            ['max-chars', s.maxChars],
            ['max-batch', s.maxBatch],
            ['concurrency', s.concurrency],
            ['debounce', s.debounceMs],
            ['batch-delay', s.batchDelayMs],
            ['cache-max', s.cacheMaxEntries],
            ['cache-ttl', s.cacheTtlHours],
            ['timeout', s.httpTimeoutMs],
            ['libre', s.libreEndpoint],
            ['glossary', s.glossaryExtra || ''],
            ['llm-model', s.llmModel || ''],
            ['llm-temperature', s.llmTemperature],
            ['llm-max-tokens', s.llmMaxTokens],
            ['custom-base-url', s.customBaseUrl || ''],
            ['custom-model', s.customModel || ''],
            ['custom-temperature', s.customTemperature],
            ['custom-max-tokens', s.customMaxTokens],
            ['custom-timeout', s.customTimeoutMs],
            ['custom-prompt', s.customPrompt || ''],
          ]) {
            const input = byId(id)
            if (input) input.value = value ?? ''
          }
          updatePromptState()
          const apiKeyInput = byId('custom-api-key')
          if (apiKeyInput) {
            apiKeyInput.value = ''
            apiKeyInput.placeholder = lastConfig && lastConfig.customApiKeyConfigured
              ? 'Đã lưu khóa — nhập khóa mới để thay thế'
              : (lastConfig && lastConfig.credentialsAvailable === false
                ? 'Kho bí mật chưa sẵn sàng'
                : 'Để trống nếu endpoint không cần khóa')
          }
          const clearKey = byId('custom-clear-key')
          if (clearKey) clearKey.checked = false
          const keyState = byId('custom-key-state')
          if (keyState) {
            keyState.textContent = lastConfig && lastConfig.customApiKeyConfigured
              ? 'API key đã được lưu an toàn trong kho bí mật của DSH.'
              : 'Chưa lưu API key. Khóa được lưu trong kho bí mật DSH, không ghi vào cấu hình.'
          }
          const providerSelect = byId('llm-provider')
          if (providerSelect) {
            const savedProvider = s.llmProvider || ''
            providerSelect.textContent = ''
            const defaultOption = document.createElement('option')
            defaultOption.value = ''
            const selection = lastConfig && lastConfig.llmSelection
            defaultOption.textContent = selection && selection.provider && selection.model
              ? `Theo mặc định hiện tại (${selection.provider} / ${selection.model})`
              : 'Theo mặc định hiện tại'
            providerSelect.appendChild(defaultOption)
            const providers = lastConfig && Array.isArray(lastConfig.llmProviders) ? lastConfig.llmProviders : []
            for (const provider of providers) {
              if (!provider || typeof provider.id !== 'string') continue
              const option = document.createElement('option')
              option.value = provider.id
              option.textContent = provider.name && provider.name !== provider.id ? `${provider.name} (${provider.id})` : provider.id
              providerSelect.appendChild(option)
            }
            if (savedProvider && !Array.from(providerSelect.options).some((option) => option.value === savedProvider)) {
              const option = document.createElement('option')
              option.value = savedProvider
              option.textContent = `${savedProvider} (đã lưu)`
              providerSelect.appendChild(option)
            }
            providerSelect.value = savedProvider
          }
          for (const input of overlay.querySelectorAll('input[data-provider]')) {
            input.checked = s.providers.includes(input.dataset.provider)
          }
          const editable = !lastConfig || lastConfig.editable !== false
          for (const input of overlay.querySelectorAll('input,select,textarea,button[data-save],button[data-clear],button[data-fetch],button[data-reset-prompt]')) input.disabled = !editable
          setStats()
        }

        function readForm() {
          const providers = []
          for (const input of overlay.querySelectorAll('input[data-provider]')) {
            if (input.checked) providers.push(input.dataset.provider)
          }
          return {
            enabled: byId('enabled').checked,
            translateAssistant: byId('assistant').checked,
            translateAttributes: byId('attributes').checked,
            translateIframes: byId('iframes').checked,
            targetLanguage: byId('target').value,
            providers,
            maxChars: Number(byId('max-chars').value),
            maxBatch: Number(byId('max-batch').value),
            concurrency: Number(byId('concurrency').value),
            debounceMs: Number(byId('debounce').value),
            batchDelayMs: Number(byId('batch-delay').value),
            cacheEnabled: byId('cache-enabled').checked,
            cacheMaxEntries: Number(byId('cache-max').value),
            cacheTtlHours: Number(byId('cache-ttl').value),
            httpTimeoutMs: Number(byId('timeout').value),
            libreEndpoint: byId('libre').value.trim(),
            glossaryExtra: byId('glossary').value,
            llmProvider: byId('llm-provider').value,
            llmModel: byId('llm-model').value.trim(),
            llmTemperature: Number(byId('llm-temperature').value),
            llmMaxTokens: Number(byId('llm-max-tokens').value),
            customBaseUrl: byId('custom-base-url').value.trim(),
            customModel: byId('custom-model').value.trim(),
            customTemperature: Number(byId('custom-temperature').value),
            customMaxTokens: Number(byId('custom-max-tokens').value),
            customTimeoutMs: Number(byId('custom-timeout').value),
            customPrompt: byId('custom-prompt').value,
          }
        }

        function close() {
          if (!overlay) return
          overlay.style.display = 'none'
          button.setAttribute('aria-expanded', 'false')
          if (onKey) window.removeEventListener('keydown', onKey, true)
          onKey = null
          button.focus()
        }

        async function save() {
          const saveButton = overlay.querySelector('button[data-save]')
          saveButton.disabled = true
          try {
            const next = readForm()
            if (next.providers.length === 0) {
              setStatus('Hãy chọn ít nhất một dịch vụ dịch.', true)
              saveButton.disabled = false
              return
            }
            if (next.providers.includes('libre')) {
              try {
                const endpoint = new URL(next.libreEndpoint)
                if (!/^https?:$/.test(endpoint.protocol)) throw new Error('protocol')
              } catch {
                setStatus('LibreTranslate cần endpoint HTTP(S) hợp lệ. Hãy nhập URL máy chủ tự lưu trữ của bạn.', true)
                saveButton.disabled = false
                return
              }
            }
            if (next.providers.includes('custom')) {
              try {
                const endpoint = new URL(next.customBaseUrl)
                if (!/^https?:$/.test(endpoint.protocol)) throw new Error('protocol')
              } catch {
                setStatus('Custom provider cần Base URL HTTP(S) hợp lệ (ví dụ https://api.openai.com/v1).', true)
                saveButton.disabled = false
                return
              }
              if (!next.customModel) {
                setStatus('Custom provider cần ID model. Có thể bấm “Lấy model” hoặc nhập tay.', true)
                saveButton.disabled = false
                return
              }
            }
            setStatus('Đang lưu cấu hình…')
            const payload = { action: 'save-config', settings: next }
            const suppliedKey = byId('custom-api-key').value.trim()
            if (suppliedKey) payload.customApiKey = suppliedKey
            else if (byId('custom-clear-key').checked) payload.clearCustomKey = true
            const data = await call(payload)
            const saved = data.settings || next
            applySettings(saved)
            setStatus('Đã lưu và áp dụng. Đang tải lại cấu hình…')
            lastConfig = {
              ...(lastConfig || {}),
              ...saved,
              editable: true,
              customApiKeyConfigured: data.customApiKeyConfigured === true,
            }
            fill()
            setStatus('Đã lưu cấu hình.')
            // The host row may restart after a complete config edit; refresh
            // diagnostics shortly afterwards without losing the saved values.
            setTimeout(() => {
              call({ action: 'config' }).then((latest) => {
                if (state.disposed) return
                lastConfig = latest
                applySettings(latest.settings || latest)
                if (overlay && overlay.style.display !== 'none') {
                  setStats()
                }
              }).catch(() => {})
            }, 900)
          } catch (error) {
            setStatus(`Không lưu được: ${error instanceof Error ? error.message : String(error)}`, true)
          } finally {
            if (saveButton) saveButton.disabled = false
          }
        }

        async function clearCache() {
          const clearButton = overlay.querySelector('button[data-clear]')
          clearButton.disabled = true
          setStatus('Đang xóa bộ nhớ đệm…')
          try {
            await call({ action: 'clear-cache' })
            cacheClear()
            try {
              for (let index = window.localStorage.length - 1; index >= 0; index -= 1) {
                const key = window.localStorage.key(index)
                if (key && key.startsWith(STORAGE_PREFIX)) window.localStorage.removeItem(key)
              }
            } catch {}
            if (lastConfig) lastConfig = { ...lastConfig, cacheSize: 0 }
            setStatus('Đã xóa bộ nhớ đệm trên trình duyệt và máy chủ.')
            setStats()
          } catch (error) {
            setStatus(`Không xóa được: ${error instanceof Error ? error.message : String(error)}`, true)
          } finally {
            clearButton.disabled = false
          }
        }

        function fillModelList(id, models) {
          const list = byId(id)
          if (!list) return
          list.textContent = ''
          for (const model of models) {
            if (!model || typeof model.id !== 'string') continue
            const option = document.createElement('option')
            option.value = model.id
            option.label = model.name && model.name !== model.id ? model.name : model.id
            list.appendChild(option)
          }
        }

        async function fetchLlmModels() {
          const fetchButton = overlay.querySelector('button[data-fetch="llm"]')
          fetchButton.disabled = true
          setStatus('Đang lấy danh sách model từ provider hiện tại…')
          try {
            const provider = byId('llm-provider').value
            const data = await call({ action: 'llm-models', provider })
            const models = Array.isArray(data.models) ? data.models : []
            fillModelList('llm-model-list', models)
            setStatus(models.length ? `Đã lấy ${models.length} model. Chọn hoặc nhập ID model ở trên.` : 'Provider không trả về model nào; bạn vẫn có thể nhập ID model thủ công.')
          } catch (error) {
            setStatus(`Không lấy được model: ${error instanceof Error ? error.message : String(error)}`, true)
          } finally {
            fetchButton.disabled = false
          }
        }

        async function fetchCustomModels() {
          const fetchButton = overlay.querySelector('button[data-fetch="custom"]')
          fetchButton.disabled = true
          setStatus('Đang gọi /models của custom provider…')
          try {
            const data = await call({
              action: 'custom-models',
              baseUrl: byId('custom-base-url').value.trim(),
              apiKey: byId('custom-api-key').value.trim(),
            })
            const models = Array.isArray(data.models) ? data.models : []
            fillModelList('custom-model-list', models)
            setStatus(models.length ? `Đã lấy ${models.length} model từ custom provider. Chọn hoặc nhập ID model ở trên.` : 'Endpoint không trả về model nào; hãy nhập ID model thủ công.')
          } catch (error) {
            setStatus(`Không lấy được model: ${error instanceof Error ? error.message : String(error)}`, true)
          } finally {
            fetchButton.disabled = false
          }
        }

        function open() {
          if (state.disposed) return
          if (!overlay) {
            overlay = document.createElement('div')
            overlay.className = 'dsh-c2v-overlay'
            overlay.style.display = 'none'
            overlay.setAttribute('data-atz-ignore', '')
            overlay.innerHTML = [
              '<div class="dsh-c2v-card" role="dialog" aria-modal="true" aria-label="Cài đặt dịch mọi ngôn ngữ sang tiếng Việt">',
              '  <div class="dsh-c2v-head"><div><div class="dsh-c2v-eyebrow">DSH · Dịch tự động</div><h2>Mọi ngôn ngữ → Việt</h2><p>Tự nhận diện ngôn ngữ nguồn. Tùy chỉnh dịch vụ, phạm vi và bộ nhớ đệm.</p></div><button type="button" class="dsh-c2v-x" data-close aria-label="Đóng" title="Đóng">×</button></div>',
              '  <div class="dsh-c2v-body">',
              '    <section class="dsh-c2v-section"><h3>Hoạt động</h3>',
              '      <label class="dsh-c2v-row"><input type="checkbox" id="dsh-c2v-enabled"><span><b>Bật dịch tự động</b><small>Áp dụng ngay; tải lại trang nếu muốn khôi phục văn bản gốc.</small></span></label>',
              '      <label class="dsh-c2v-row"><input type="checkbox" id="dsh-c2v-assistant"><span><b>Dịch câu trả lời của trợ lý</b><small>Không dịch tin nhắn bạn gửi, đầu vào hay kết quả công cụ.</small></span></label>',
              '      <label class="dsh-c2v-row"><input type="checkbox" id="dsh-c2v-attributes"><span><b>Dịch thuộc tính giao diện</b><small>placeholder, title, aria-label, alt, label.</small></span></label>',
              '      <label class="dsh-c2v-row"><input type="checkbox" id="dsh-c2v-iframes"><span><b>Dịch iframe cùng nguồn</b><small>Các bảng plugin nhúng trong trang.</small></span></label>',
              '      <label class="dsh-c2v-field">Ngôn ngữ đích<select id="dsh-c2v-target"><option value="vi">Tiếng Việt</option></select></label>',
              '    </section>',
              '    <section class="dsh-c2v-section"><h3>Dịch vụ dịch</h3><p class="dsh-c2v-help">Thử lần lượt theo thứ tự dưới đây. Tắt dịch vụ bạn không muốn dùng; mặc định giữ lại mô hình AI làm dự phòng.</p>',
              '      <div id="dsh-c2v-providers"></div>',
              '      <div class="dsh-c2v-subcard"><h4>Provider hiện tại của DSH</h4><p class="dsh-c2v-help">Dùng provider/model đang cấu hình trong DSH hoặc chọn model khác của provider đó.</p>',
              '        <label class="dsh-c2v-field">Provider<select id="dsh-c2v-llm-provider"><option value="">Theo mặc định hiện tại</option></select></label>',
              '        <div class="dsh-c2v-field">ID model<div class="dsh-c2v-inline"><input id="dsh-c2v-llm-model" type="text" spellcheck="false" autocomplete="off" list="dsh-c2v-llm-model-list" placeholder="Để trống = model hiện tại"><button type="button" class="dsh-c2v-btn dsh-c2v-mini" data-fetch="llm">Lấy model</button></div></div>',
              '        <datalist id="dsh-c2v-llm-model-list"></datalist>',
              '        <div class="dsh-c2v-grid"><label class="dsh-c2v-field">Temperature<input id="dsh-c2v-llm-temperature" type="number" min="0" max="2" step="0.1"></label><label class="dsh-c2v-field">Max tokens<input id="dsh-c2v-llm-max-tokens" type="number" min="32" max="32768" step="1"></label></div>',
              '      </div>',
              '      <div class="dsh-c2v-subcard"><h4>Custom provider · OpenAI-compatible</h4><p class="dsh-c2v-help">Tích chọn “Custom provider” ở danh sách trên để dùng. Hỗ trợ endpoint chat completions tương thích OpenAI.</p>',
              '        <label class="dsh-c2v-field">Base URL<input id="dsh-c2v-custom-base-url" type="url" spellcheck="false" placeholder="https://api.openai.com/v1"></label>',
              '        <label class="dsh-c2v-field">API key (tùy chọn)<input id="dsh-c2v-custom-api-key" type="password" autocomplete="new-password" spellcheck="false"></label>',
              '        <div class="dsh-c2v-key-state" id="dsh-c2v-custom-key-state"></div>',
              '        <label class="dsh-c2v-row"><input type="checkbox" id="dsh-c2v-custom-clear-key"><span><b>Xóa API key đã lưu</b></span></label>',
              '        <div class="dsh-c2v-field">ID model<div class="dsh-c2v-inline"><input id="dsh-c2v-custom-model" type="text" spellcheck="false" autocomplete="off" list="dsh-c2v-custom-model-list" placeholder="Ví dụ: gpt-4o-mini"><button type="button" class="dsh-c2v-btn dsh-c2v-mini" data-fetch="custom">Lấy model</button></div></div>',
              '        <datalist id="dsh-c2v-custom-model-list"></datalist>',
              '        <div class="dsh-c2v-grid"><label class="dsh-c2v-field">Temperature<input id="dsh-c2v-custom-temperature" type="number" min="0" max="2" step="0.1"></label><label class="dsh-c2v-field">Max tokens<input id="dsh-c2v-custom-max-tokens" type="number" min="32" max="32768" step="1"></label><label class="dsh-c2v-field">Timeout (ms)<input id="dsh-c2v-custom-timeout" type="number" min="5000" max="300000" step="1000"></label></div>',
              '      </div>',
              '      <div class="dsh-c2v-subcard"><h4>Prompt dịch cho AI (LLM &amp; custom provider)</h4><p class="dsh-c2v-help">Tùy chỉnh giọng văn, thuật ngữ và cách xưng hô. Hỗ trợ biến <code>{{targetLanguage}}</code> và <code>{{sourceLanguage}}</code>. Plugin luôn nối thêm quy tắc trả về mảng JSON để ghép bản dịch an toàn. Để trống để dùng prompt mặc định.</p>',
              '        <label class="dsh-c2v-field">Prompt hệ thống<textarea id="dsh-c2v-custom-prompt" spellcheck="false" placeholder="Ví dụ: Bạn là dịch giả phần mềm. Dịch mọi ngôn ngữ sang {{targetLanguage}}, giữ thuật ngữ kỹ thuật, giọng văn ngắn gọn, tự nhiên, xưng “bạn”."></textarea></label>',
              '        <div class="dsh-c2v-promptbar"><button type="button" class="dsh-c2v-btn dsh-c2v-mini" data-reset-prompt>Dùng prompt mặc định</button><span class="dsh-c2v-prompt-state" id="dsh-c2v-custom-prompt-state">Đang dùng prompt mặc định</span></div>',
              '      </div>',
              '      <label class="dsh-c2v-field">Endpoint LibreTranslate (tự lưu trữ)<input id="dsh-c2v-libre" type="url" spellcheck="false" placeholder="http://localhost:5000/translate"></label>',
              '    </section>',
              '    <section class="dsh-c2v-section"><h3>Bộ nhớ đệm</h3>',
              '      <label class="dsh-c2v-row"><input type="checkbox" id="dsh-c2v-cache-enabled"><span><b>Ghi nhớ bản dịch</b><small>Lưu cục bộ trên trình duyệt và máy chủ, dùng lại khi giao diện đổi hoặc tải lại.</small></span></label>',
              '      <label class="dsh-c2v-field">Thời hạn (giờ)<input id="dsh-c2v-cache-ttl" type="number" min="1" max="87600" step="1"></label>',
              '      <label class="dsh-c2v-field">Số cụm tối đa<input id="dsh-c2v-cache-max" type="number" min="50" max="50000" step="50"></label>',
              '      <div class="dsh-c2v-stats" id="dsh-c2v-stats"></div>',
              '    </section>',
              '    <details class="dsh-c2v-details"><summary>Nâng cao · hiệu năng &amp; thuật ngữ</summary>',
              '      <div class="dsh-c2v-grid">',
              '        <label class="dsh-c2v-field">Ký tự tối đa<input id="dsh-c2v-max-chars" type="number" min="1" max="4000"></label>',
              '        <label class="dsh-c2v-field">Số cụm mỗi lô<input id="dsh-c2v-max-batch" type="number" min="1" max="80"></label>',
              '        <label class="dsh-c2v-field">Chờ gõ (ms)<input id="dsh-c2v-debounce" type="number" min="0" max="3000"></label>',
              '        <label class="dsh-c2v-field">Gom lô (ms)<input id="dsh-c2v-batch-delay" type="number" min="0" max="2000"></label>',
              '        <label class="dsh-c2v-field">Song song<input id="dsh-c2v-concurrency" type="number" min="1" max="12"></label>',
              '        <label class="dsh-c2v-field">Timeout HTTP (ms)<input id="dsh-c2v-timeout" type="number" min="1000" max="60000"></label>',
              '      </div>',
              '      <label class="dsh-c2v-field">Thuật ngữ tùy chỉnh — mỗi dòng “nguồn = bản dịch”, sẽ ghi đè thuật ngữ có sẵn<textarea id="dsh-c2v-glossary" spellcheck="false" placeholder="插件设置 = Cài đặt tiện ích"></textarea></label>',
              '    </details>',
              '  </div>',
              '  <div class="dsh-c2v-foot"><div class="dsh-c2v-status" id="dsh-c2v-status" role="status"></div><div class="dsh-c2v-actions"><button type="button" class="dsh-c2v-btn" data-clear>Xóa bộ nhớ đệm</button><button type="button" class="dsh-c2v-btn primary" data-save>Lưu thay đổi</button></div></div>',
              '</div>',
            ].join('\n')
            document.body.appendChild(overlay)
            const providerBox = overlay.querySelector('#dsh-c2v-providers')
            for (const [id, label, note] of PROVIDER_INFO) {
              const row = document.createElement('label')
              row.className = 'dsh-c2v-provider'
              const input = document.createElement('input')
              input.type = 'checkbox'
              input.dataset.provider = id
              const text = document.createElement('span')
              const title = document.createElement('b')
              title.textContent = label
              const small = document.createElement('small')
              small.textContent = note
              text.append(title, small)
              row.append(input, text)
              providerBox.appendChild(row)
            }
            overlay.querySelector('[data-close]').addEventListener('click', close)
            overlay.querySelector('[data-save]').addEventListener('click', save)
            overlay.querySelector('[data-clear]').addEventListener('click', clearCache)
            overlay.querySelector('[data-fetch="llm"]').addEventListener('click', fetchLlmModels)
            overlay.querySelector('[data-fetch="custom"]').addEventListener('click', fetchCustomModels)
            overlay.querySelector('[data-reset-prompt]').addEventListener('click', resetPrompt)
            overlay.querySelector('#dsh-c2v-custom-prompt').addEventListener('input', updatePromptState)
            overlay.addEventListener('mousedown', (event) => {
              if (event.target === overlay) close()
            })
            onKey = (event) => {
              if (event.key === 'Escape') close()
            }
            // Populate, then show a status only if the settings route is gone.
            fill()
            if (statusText) setStatus(statusText, statusError)
          }
          overlay.style.display = 'flex'
          button.setAttribute('aria-expanded', 'true')
          window.addEventListener('keydown', onKey, true)
          fill()
          call({ action: 'config' }).then((data) => {
            if (state.disposed) return
            lastConfig = data
            applySettings(data.settings || data)
            if (overlay && overlay.style.display !== 'none') fill()
          }).catch(() => {})
          const first = overlay.querySelector('[data-close]')
          if (first) first.focus()
        }

        button.addEventListener('click', open)
        ui = {
          refresh(data) {
            lastConfig = data
            if (overlay && overlay.style.display !== 'none') fill()
          },
          destroy() {
            window.removeEventListener('keydown', onKey, true)
            onKey = null
            button.remove()
            if (overlay) overlay.remove()
            overlay = null
            style.remove()
          },
        }
        if (lastConfig) ui.refresh(lastConfig)
      }

      function dispose() {
        if (state.disposed) return
        state.disposed = true
        for (const frameObserver of frameObservers.values()) frameObserver.disconnect()
        frameObservers.clear()
        if (flushTimer) clearTimeout(flushTimer)
        flushTimer = null
        if (deferTimer) clearTimeout(deferTimer)
        deferTimer = null
        if (persistTimer) clearTimeout(persistTimer)
        persistTimer = null
        if (ui && typeof ui.destroy === 'function') ui.destroy()
        ui = null
        queue.clear()
        if (window.__DSH_ALL_OVER_C2V__ === controller) delete window.__DSH_ALL_OVER_C2V__
        if (window.__DSH_ALL_OVER_C2V_TOGGLE__) delete window.__DSH_ALL_OVER_C2V_TOGGLE__
      }

      const controller = { dispose }
      window.__DSH_ALL_OVER_C2V__ = controller
      setupSettingsUi()

      call({ action: 'config' })
        .then((data) => {
          if (state.disposed) return
          applySettings(data.settings || data, true)
          if (ui && typeof ui.refresh === 'function') ui.refresh(data)
        })
        .catch(() => {
          if (!state.disposed) applySettings({ ...SETTINGS_DEFAULTS, enabled: true }, true)
        })

      if (document.documentElement) {
        watchDocument(document)
      } else {
        window.addEventListener('DOMContentLoaded', () => watchDocument(document), { once: true })
      }

      window.__DSH_ALL_OVER_C2V_TOGGLE__ = (value) => {
        applySettings({ enabled: typeof value === 'boolean' ? value : !state.enabled })
      }

      if (ctx && typeof ctx.effect === 'function') {
        ctx.effect(() => () => dispose(), 'all-over-chinese-to-vietnamese: observer')
      }
    }

    return { apply }
  },
})
