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
    const MAX_EXCLUDED_TEXTS = 500
    const MAX_EXCLUDED_SELECTORS = 200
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
        excludedTexts: [],
        excludedTextSet: new Set(),
        excludedSelectors: [],
        excludedSelectorQuery: '',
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
      // Original and translated values of everything this instance changed.
      // They make manual restore possible and let an exclusion revert an
      // already-translated DOM without touching unrelated text.
      const translatedText = new WeakMap()
      const translatedAttributes = new WeakMap()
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
      let flushGeneration = 0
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

      function normalizeExclusionText(value) {
        return String(value ?? '').replace(/\s+/g, ' ').trim()
      }

      function normalizeExclusionLists(texts, selectors) {
        const nextTexts = []
        const nextSelectors = []
        const seenTexts = new Set()
        const seenSelectors = new Set()
        for (const raw of Array.isArray(texts) ? texts : []) {
          if (typeof raw !== 'string') continue
          const text = normalizeExclusionText(raw).slice(0, 4000)
          if (!text || seenTexts.has(text)) continue
          seenTexts.add(text)
          nextTexts.push(text)
          if (nextTexts.length >= MAX_EXCLUDED_TEXTS) break
        }
        for (const raw of Array.isArray(selectors) ? selectors : []) {
          if (typeof raw !== 'string') continue
          const selector = raw.replace(/[\r\n]+/g, ' ').trim().slice(0, 1000)
          if (!selector || seenSelectors.has(selector)) continue
          seenSelectors.add(selector)
          nextSelectors.push(selector)
          if (nextSelectors.length >= MAX_EXCLUDED_SELECTORS) break
        }
        return { texts: nextTexts, selectors: nextSelectors }
      }

      // CSS syntax validity is independent of the current DOM; remember it so
      // every pick does not re-run querySelector for every existing selector.
      const selectorValidityCache = new Map()

      function isValidSelector(selector) {
        if (typeof selector !== 'string' || !selector.trim()) return false
        const cached = selectorValidityCache.get(selector)
        if (cached !== undefined) return cached
        let valid = false
        try {
          document.querySelector(selector)
          valid = true
        } catch {
          valid = false
        }
        selectorValidityCache.set(selector, valid)
        return valid
      }

      function setExclusionsState(texts, selectors) {
        const next = normalizeExclusionLists(texts, selectors)
        state.excludedTexts = next.texts
        state.excludedTextSet = new Set(next.texts)
        state.excludedSelectors = next.selectors
        state.excludedSelectorQuery = next.selectors.filter(isValidSelector).join(', ')
      }

      function isExcludedCore(core) {
        return Boolean(core) && state.excludedTextSet.has(normalizeExclusionText(core))
      }

      function isExcludedElement(element) {
        if (!element || element.nodeType !== 1) return false
        const query = state.excludedSelectorQuery
        if (!query) return false
        try {
          return element.closest(query) !== null
        } catch {
          for (const selector of state.excludedSelectors) {
            try {
              if (element.closest(selector) !== null) return true
            } catch {
              // A malformed selector is kept in the editable list but ignored.
            }
          }
          return false
        }
      }

      function sameExclusionList(left, right) {
        if (left.length !== right.length) return false
        const lookup = new Set(left)
        return right.every((value) => lookup.has(value))
      }

      function forEachWatchedDocument(visit) {
        const visited = new Set()
        for (const doc of [document, ...frameObservers.keys()]) {
          if (!doc || visited.has(doc) || !doc.documentElement) continue
          visited.add(doc)
          visit(doc)
        }
      }

      function revertTextNode(node) {
        const meta = translatedText.get(node)
        if (!meta || !node.isConnected || node.nodeValue !== meta.written) return false
        const pendingTimer = timers.get(node)
        if (pendingTimer) {
          clearTimeout(pendingTimer)
          timers.delete(node)
        }
        node.nodeValue = meta.original
        textApplied.delete(node)
        translatedText.delete(node)
        return true
      }

      function revertAttribute(element, name) {
        const list = translatedAttributes.get(element)
        const meta = list && list[name]
        if (!meta || !element.isConnected || element.getAttribute(name) !== meta.written) return false
        element.setAttribute(name, meta.original)
        const applied = attrApplied.get(element)
        if (applied) delete applied[name]
        delete list[name]
        return true
      }

      function revertTranslatedByExclusions() {
        let count = 0
        forEachWatchedDocument((doc) => {
          const walker = doc.createTreeWalker(doc.documentElement, 4)
          let node = walker.nextNode()
          while (node) {
            const meta = translatedText.get(node)
            if (
              meta &&
              node.nodeValue === meta.written &&
              (isExcludedCore(meta.core) || isExcludedElement(node.parentElement))
            ) {
              if (revertTextNode(node)) count += 1
            }
            node = walker.nextNode()
          }
          for (const element of doc.querySelectorAll('*')) {
            const list = translatedAttributes.get(element)
            if (!list) continue
            for (const name of Object.keys(list)) {
              const meta = list[name]
              if (!meta || element.getAttribute(name) !== meta.written) continue
              if (isExcludedCore(meta.core) || isExcludedElement(element)) {
                if (revertAttribute(element, name)) count += 1
              }
            }
          }
        })
        return count
      }

      // Fast path for a picker selection: a newly added selector already
      // identifies every affected root, so only revert translations inside
      // those subtrees instead of walking every text node and element in the
      // whole app. The full scan stays for text exclusions and removals.
      function revertTranslatedBySelectors(selectors) {
        let count = 0
        const seenRoots = new Set()
        forEachWatchedDocument((doc) => {
          for (const selector of selectors) {
            let roots
            try {
              roots = doc.querySelectorAll(selector)
            } catch {
              continue
            }
            for (const root of roots) {
              if (seenRoots.has(root)) continue
              seenRoots.add(root)
              const walker = doc.createTreeWalker(root, 4)
              let node = walker.nextNode()
              while (node) {
                const meta = translatedText.get(node)
                if (meta && node.nodeValue === meta.written && revertTextNode(node)) count += 1
                node = walker.nextNode()
              }
              const elements = [root, ...root.querySelectorAll('*')]
              for (const element of elements) {
                const list = translatedAttributes.get(element)
                if (!list) continue
                for (const name of Object.keys(list)) {
                  const meta = list[name]
                  if (!meta || element.getAttribute(name) !== meta.written) continue
                  if (revertAttribute(element, name)) count += 1
                }
              }
            }
          }
        })
        return count
      }

      function revertAllTranslated() {
        let count = 0
        forEachWatchedDocument((doc) => {
          const walker = doc.createTreeWalker(doc.documentElement, 4)
          let node = walker.nextNode()
          while (node) {
            const meta = translatedText.get(node)
            if (meta) {
              if (node.nodeValue === meta.written) {
                if (revertTextNode(node)) count += 1
              } else {
                textApplied.delete(node)
                translatedText.delete(node)
              }
            }
            node = walker.nextNode()
          }
          for (const element of doc.querySelectorAll('*')) {
            const list = translatedAttributes.get(element)
            if (!list) continue
            for (const name of Object.keys(list)) {
              const meta = list[name]
              if (!meta) continue
              if (element.getAttribute(name) === meta.written) {
                if (revertAttribute(element, name)) count += 1
              } else {
                const applied = attrApplied.get(element)
                if (applied) delete applied[name]
                delete list[name]
              }
            }
          }
        })
        queue.clear()
        pending.length = 0
        if (deferTimer) {
          clearTimeout(deferTimer)
          deferTimer = null
        }
        retryDelay = 120
        flushGeneration += 1
        return count
      }

      function pruneQueuedTranslations() {
        if (queue.size === 0) return
        for (const [core, item] of [...queue]) {
          if (isExcludedCore(core)) {
            queue.delete(core)
            continue
          }
          item.entries = item.entries.filter((entry) => {
            if (entry.kind === 'text') {
              return (
                entry.node.isConnected &&
                entry.node.nodeValue === entry.original &&
                !isExcludedElement(entry.node.parentElement)
              )
            }
            return (
              entry.element.isConnected &&
              entry.element.getAttribute(entry.name) === entry.original &&
              !isExcludedElement(entry.element)
            )
          })
          if (item.entries.length === 0) queue.delete(core)
        }
      }

      function commitExclusions(texts, selectors) {
        const previousTexts = state.excludedTexts.slice()
        const previousSelectors = state.excludedSelectors.slice()
        setExclusionsState(texts, selectors)
        const previousTextSet = new Set(previousTexts)
        const previousSelectorSet = new Set(previousSelectors)
        const nextSelectorSet = new Set(state.excludedSelectors)
        const removedTexts = previousTexts.some((text) => !state.excludedTextSet.has(text))
        const removedSelectors = previousSelectors.some((selector) => !nextSelectorSet.has(selector))
        const addedSelectors = state.excludedSelectors.filter((selector) => !previousSelectorSet.has(selector))
        const addedTexts = state.excludedTexts.some((text) => !previousTextSet.has(text))
        pruneQueuedTranslations()
        // Removing an exclusion only needs the rescan below; it never needs a
        // whole-document revert pass. New selectors take the subtree fast path,
        // while a new text exclusion still uses the full core-matching scan.
        const reverted = addedTexts
          ? revertTranslatedByExclusions()
          : (addedSelectors.length > 0 ? revertTranslatedBySelectors(addedSelectors) : 0)
        if (state.enabled && (removedTexts || removedSelectors)) scanEverything()
        return reverted
      }

      function adoptServerExclusions(data) {
        if (!data || !Array.isArray(data.texts) || !Array.isArray(data.selectors)) return
        const next = normalizeExclusionLists(data.texts, data.selectors)
        if (
          sameExclusionList(state.excludedTexts, next.texts) &&
          sameExclusionList(state.excludedSelectors, next.selectors)
        ) {
          return
        }
        commitExclusions(next.texts, next.selectors)
        if (ui && typeof ui.refreshExclusions === 'function') ui.refreshExclusions()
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
        if (oldEnabled && !state.enabled) revertAllTranslated()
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
        if (isExcludedElement(element)) return true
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
        if (isExcludedElement(element)) return true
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
        if (isExcludedCore(core)) return ''
        return core
      }

      function applyText(node, original, translated) {
        const next = restoreMarker(original, translated)
        textApplied.set(node, next)
        translatedText.set(node, {
          original,
          core: wordsOf(original),
          translated,
          written: next,
        })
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
        let translations = translatedAttributes.get(element)
        if (!translations) {
          translations = Object.create(null)
          translatedAttributes.set(element, translations)
        }
        translations[name] = {
          original,
          core: wordsOf(original),
          translated,
          written: next,
        }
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
        if (state.disposed || !state.enabled || isExcludedCore(entry.core)) return
        if (entry.kind === 'text') {
          const node = entry.node
          if (!node.isConnected || node.nodeValue !== entry.original) return
          if (isIgnored(node.parentElement)) return
          applyText(node, entry.original, translated)
          return
        }
        const element = entry.element
        if (!element.isConnected || element.getAttribute(entry.name) !== entry.original) return
        if (isAttributeIgnored(element)) return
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
            if (isIgnored(node.parentElement)) return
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
          if (isExcludedCore(core)) continue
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
        const generation = flushGeneration
        const batch = []
        for (const [core, item] of queue) {
          batch.push({ core, entries: item.entries })
          queue.delete(core)
          if (batch.length >= state.settings.maxBatch) break
        }
        try {
          const data = await call({ action: 'translate', texts: batch.map((item) => item.core) })
          if (generation !== flushGeneration || state.disposed || !state.enabled) return
          const translations = data && data.translations ? data.translations : {}
          for (const item of batch) {
            const translated = translations[item.core]
            if (!translated) continue
            if (isExcludedCore(item.core)) continue
            cacheSet(item.core, translated)
            for (const entry of item.entries) runEntry(entry, translated)
          }
          retryDelay = 120
        } catch (error) {
          console.warn('[dsh-all-over-chinese-to-vietnamese]', error)
          if (generation !== flushGeneration || state.disposed || !state.enabled) return
          // Put the batch back so a transient network/provider error is retried
          // with exponential backoff instead of leaving Chinese text stuck.
          for (const item of batch) {
            if (isExcludedCore(item.core)) continue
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
          '.dsh-c2v-controls{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0 2px}',
          '.dsh-c2v-field textarea.dsh-c2v-exclusions{min-height:76px;font-size:11px}',
          '.dsh-c2v-exclusion-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0 2px}',
          '.dsh-c2v-selection-bubble{position:fixed;z-index:2147483005;padding:7px 11px;border:none;border-radius:8px;background:#2563eb;color:#fff;font:650 12px/1.2 ui-sans-serif,system-ui,sans-serif;box-shadow:0 5px 18px rgba(0,0,0,.28);cursor:pointer;white-space:nowrap}',
          '.dsh-c2v-selection-bubble:hover{background:#1d4ed8}',
          '.dsh-c2v-toast{position:fixed;left:50%;bottom:26px;z-index:2147483006;max-width:min(560px,calc(100vw - 32px));transform:translate(-50%,8px);padding:10px 15px;border-radius:10px;background:rgba(17,24,39,.95);color:#fff;font:500 12px/1.45 ui-sans-serif,system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.32);opacity:0;pointer-events:none;transition:opacity .16s,transform .16s}',
          '.dsh-c2v-toast.show{opacity:1;transform:translate(-50%,0)}',
          '.dsh-c2v-pick-highlight{position:fixed;z-index:2147483002;pointer-events:none;box-sizing:border-box;border:2px solid #2563eb;background:rgba(37,99,235,.14);border-radius:3px;box-shadow:0 0 0 1px rgba(255,255,255,.65) inset}',
          '.dsh-c2v-pick-similar{position:fixed;z-index:2147483001;pointer-events:none;box-sizing:border-box;border:1.5px dashed #60a5fa;background:rgba(96,165,250,.09);border-radius:3px}',
          '.dsh-c2v-pick-banner{position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:2147483006;max-width:min(680px,calc(100vw - 30px));padding:10px 15px;border-radius:10px;background:#111827;color:#fff;font:500 12px/1.45 ui-sans-serif,system-ui,sans-serif;box-shadow:0 8px 28px rgba(0,0,0,.35);pointer-events:auto}',
          '.dsh-c2v-pick-banner b{display:block;font-size:13px;margin-bottom:2px}',
          '.dsh-c2v-pick-banner .dsh-c2v-pick-label{opacity:.85;display:block}',
          '.dsh-c2v-pick-actions{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px}',
          '.dsh-c2v-pick-btn{appearance:none;border:1px solid rgba(255,255,255,.28);background:rgba(255,255,255,.08);color:#fff;border-radius:6px;padding:3px 9px;font:600 11px/1.4 ui-sans-serif,system-ui,sans-serif;cursor:pointer}',
          '.dsh-c2v-pick-btn:hover:not(:disabled){background:rgba(255,255,255,.16)}',
          '.dsh-c2v-pick-btn:disabled{opacity:.45;cursor:default}',
          '.dsh-c2v-pick-btn.is-active{background:#2563eb;border-color:#2563eb}',
          '.dsh-c2v-pick-hint{margin-left:auto;opacity:.65;font-size:11px}',
          '.dsh-c2v-picking,.dsh-c2v-picking *{cursor:crosshair !important}',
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

        let selectionBubble = null
        let selectionBubbleTargets = []
        let selectionCheckTimer = null
        let pickerState = null
        let toastNode = null
        let toastTimer = null
        let exclusionPersistChain = Promise.resolve()

        function notify(text, duration = 4200) {
          if (state.disposed) return
          if (!toastNode) {
            toastNode = document.createElement('div')
            toastNode.className = 'dsh-c2v-toast'
            toastNode.setAttribute('data-atz-ignore', '')
            toastNode.setAttribute('role', 'status')
            document.body.appendChild(toastNode)
          }
          toastNode.textContent = text
          toastNode.classList.add('show')
          if (toastTimer) clearTimeout(toastTimer)
          toastTimer = setTimeout(() => {
            toastTimer = null
            if (toastNode) toastNode.classList.remove('show')
          }, duration)
        }

        function updateExclusionSummary() {
          const node = byId('exclusions-summary')
          if (!node) return
          const textCount = state.excludedTexts.length
          const selectorCount = state.excludedSelectors.length
          node.textContent = textCount || selectorCount
            ? `Đang loại trừ ${textCount} đoạn văn bản và ${selectorCount} phần tử (selector).`
            : 'Chưa có nội dung nào bị loại trừ.'
        }

        function fillExclusions() {
          const texts = byId('excluded-texts')
          if (texts) texts.value = state.excludedTexts.join('\n')
          const selectors = byId('excluded-selectors')
          if (selectors) selectors.value = state.excludedSelectors.join('\n')
          updateExclusionSummary()
        }

        function sameStringArrays(left, right) {
          return left.length === right.length && left.every((value, index) => value === right[index])
        }

        function persistExclusions() {
          exclusionPersistChain = exclusionPersistChain.catch(() => {}).then(async () => {
            const texts = state.excludedTexts.slice()
            const selectors = state.excludedSelectors.slice()
            const data = await call({ action: 'save-exclusions', texts, selectors })
            if (state.disposed) return
            if (data && Array.isArray(data.texts) && Array.isArray(data.selectors)) {
              // Only reconcile when the lists were not changed again meanwhile.
              if (sameStringArrays(texts, state.excludedTexts) && sameStringArrays(selectors, state.excludedSelectors)) {
                const next = normalizeExclusionLists(data.texts, data.selectors)
                setExclusionsState(next.texts, next.selectors)
                fillExclusions()
              }
            }
          }).catch((error) => {
            if (state.disposed) return
            const message = `Không lưu được loại trừ: ${error instanceof Error ? error.message : String(error)}`
            notify(message, 6000)
            if (overlay && overlay.style.display !== 'none') setStatus(message, true)
          })
          return exclusionPersistChain
        }

        function isTranslatedTextNode(node) {
          const meta = translatedText.get(node)
          return Boolean(meta && node.isConnected && node.nodeValue === meta.written)
        }

        function rangePicksNode(range, node) {
          if (!range.intersectsNode(node)) return false
          let start = 0
          let end = node.nodeValue.length
          if (range.startContainer === node) start = Math.max(start, range.startOffset)
          if (range.endContainer === node) end = Math.min(end, range.endOffset)
          if (start >= end) return false
          return node.nodeValue.slice(start, end).trim().length > 0
        }

        function selectedTranslatedNodes() {
          const selection = document.getSelection()
          if (!selection || selection.isCollapsed || selection.rangeCount === 0) return []
          const seen = new Set()
          const nodes = []
          for (let index = 0; index < selection.rangeCount; index += 1) {
            const range = selection.getRangeAt(index)
            const root = range.commonAncestorContainer
            if (root.nodeType === 3) {
              if (!seen.has(root) && isTranslatedTextNode(root) && rangePicksNode(range, root)) {
                seen.add(root)
                nodes.push(root)
              }
              continue
            }
            if (!root || root.nodeType !== 1) continue
            const walker = document.createTreeWalker(root, 4)
            let node = walker.nextNode()
            while (node) {
              if (!seen.has(node) && isTranslatedTextNode(node) && rangePicksNode(range, node)) {
                seen.add(node)
                nodes.push(node)
              }
              node = walker.nextNode()
            }
          }
          return nodes
        }

        function hideSelectionBubble() {
          if (selectionBubble) selectionBubble.style.display = 'none'
          selectionBubbleTargets = []
        }

        function ensureSelectionBubble() {
          if (selectionBubble) return selectionBubble
          const element = document.createElement('button')
          element.type = 'button'
          element.className = 'dsh-c2v-selection-bubble'
          element.textContent = '↩ Hoàn nguyên gốc'
          element.title = 'Hoàn nguyên văn bản gốc của đoạn đang chọn và không dịch lại'
          element.setAttribute('aria-label', 'Hoàn nguyên văn bản gốc cho đoạn đã chọn')
          element.setAttribute('data-atz-ignore', '')
          element.style.display = 'none'
          element.addEventListener('mousedown', (event) => event.preventDefault())
          element.addEventListener('click', (event) => {
            event.preventDefault()
            event.stopPropagation()
            revertFromSelectionBubble()
          })
          document.body.appendChild(element)
          selectionBubble = element
          return element
        }

        function updateSelectionBubble() {
          if (state.disposed || !state.enabled || pickerState) {
            hideSelectionBubble()
            return
          }
          if (overlay && overlay.style.display !== 'none') {
            hideSelectionBubble()
            return
          }
          const nodes = selectedTranslatedNodes()
          if (!nodes.length) {
            hideSelectionBubble()
            return
          }
          const selection = document.getSelection()
          let rect = null
          try {
            const range = selection.getRangeAt(selection.rangeCount - 1)
            const rects = range.getClientRects()
            rect = rects.length ? rects[rects.length - 1] : range.getBoundingClientRect()
          } catch {
            rect = null
          }
          if (!rect || (rect.width === 0 && rect.height === 0)) {
            hideSelectionBubble()
            return
          }
          selectionBubbleTargets = nodes
          const bubble = ensureSelectionBubble()
          bubble.style.display = 'block'
          const width = bubble.offsetWidth || 140
          const left = Math.max(8, Math.min(window.innerWidth - width - 8, rect.right - width))
          let top = rect.top - 40
          if (top < 8) top = Math.min(window.innerHeight - 40, rect.bottom + 8)
          bubble.style.left = `${Math.round(left)}px`
          bubble.style.top = `${Math.round(top)}px`
        }

        function scheduleSelectionCheck() {
          if (selectionCheckTimer) return
          selectionCheckTimer = setTimeout(() => {
            selectionCheckTimer = null
            updateSelectionBubble()
          }, 100)
        }

        function onSelectionScroll() {
          if (selectionBubble && selectionBubble.style.display !== 'none') hideSelectionBubble()
        }

        function revertSelectionNodes(nodes) {
          const additions = []
          for (const node of nodes) {
            if (!isTranslatedTextNode(node)) continue
            const meta = translatedText.get(node)
            if (!meta) continue
            const text = normalizeExclusionText(meta.core)
            if (text) additions.push(text)
          }
          if (!additions.length) return 0
          const unique = [...new Set(additions)]
          const reverted = commitExclusions([...state.excludedTexts, ...unique], [...state.excludedSelectors])
          persistExclusions()
          fillExclusions()
          return reverted
        }

        function revertFromSelectionBubble() {
          const targets = selectionBubbleTargets.slice()
          hideSelectionBubble()
          const reverted = revertSelectionNodes(targets)
          try {
            window.getSelection()?.removeAllRanges()
          } catch {
            // Selection APIs can be unavailable in a detached frame.
          }
          if (!reverted) {
            notify('Đoạn đã chọn không còn là bản dịch hiện tại.')
            return
          }
          setStatus(`Đã hoàn nguyên ${reverted} đoạn về văn bản gốc và thêm vào loại trừ.`)
          notify(`Đã hoàn nguyên ${reverted} đoạn về văn bản gốc và thêm vào loại trừ. Lần sau sẽ không dịch lại.`)
        }

        function revertFromPanelSelection() {
          const nodes = selectedTranslatedNodes()
          if (!nodes.length) {
            setStatus('Hãy bôi đen một đoạn văn bản đã được dịch trong trang trước.', true)
            return
          }
          const reverted = revertSelectionNodes(nodes)
          try {
            window.getSelection()?.removeAllRanges()
          } catch {}
          setStatus(
            reverted
              ? `Đã hoàn nguyên ${reverted} đoạn về văn bản gốc và thêm vào danh sách loại trừ.`
              : 'Không còn đoạn dịch nào trong vùng chọn.',
            !reverted,
          )
        }

        function cssEscape(value) {
          if (window.CSS && typeof window.CSS.escape === 'function') return window.CSS.escape(value)
          return String(value).replace(/[^a-zA-Z0-9_-]/g, (ch) => `\\${ch}`)
        }

        function isUniqueSelector(doc, selector, element) {
          try {
            const matches = doc.querySelectorAll(selector)
            return matches.length === 1 && matches[0] === element
          } catch {
            return false
          }
        }

        function uniqueIdSelector(doc, element) {
          const id = element.id
          if (!id) return null
          try {
            if (typeof doc.getElementById === 'function') {
              return doc.getElementById(id) === element ? `#${cssEscape(id)}` : null
            }
            return isUniqueSelector(doc, `#${cssEscape(id)}`, element) ? `#${cssEscape(id)}` : null
          } catch {
            return null
          }
        }

        function buildSelector(element) {
          const doc = element.ownerDocument || document
          const ownId = uniqueIdSelector(doc, element)
          if (ownId) return ownId
          const parts = []
          let node = element
          while (node && node.nodeType === 1 && node !== doc.documentElement) {
            const nodeId = uniqueIdSelector(doc, node)
            if (nodeId) {
              parts.unshift(nodeId)
              break
            }
            let part = node.localName || '*'
            const parent = node.parentElement
            if (parent) {
              const siblings = Array.from(parent.children).filter((child) => child.localName === node.localName)
              if (siblings.length > 1) part += `:nth-of-type(${siblings.indexOf(node) + 1})`
            }
            parts.unshift(part)
            if (node === doc.body) break
            node = parent
          }
          // Every ancestor step has an nth-of-type when siblings share the
          // same tag, or a unique id when available — the path is unique by
          // construction, so no final whole-document uniqueness query is needed.
          return parts.length > 0 ? parts.join(' > ') : (element.localName || 'body')
        }

        function shortSelector(selector) {
          return selector.length > 86 ? `${selector.slice(0, 84)}…` : selector
        }

        function classNamesOf(element) {
          return String(element.getAttribute('class') || '').split(/\s+/).filter(Boolean)
        }

        function classKeyOf(element) {
          return classNamesOf(element).sort().join(' ')
        }

        function sameElementSignature(left, right) {
          return left.localName === right.localName && classKeyOf(left) === classKeyOf(right)
        }

        function groupPartFor(element) {
          const id = element.id ? `#${cssEscape(element.id)}` : ''
          const classes = classNamesOf(element).slice(0, 4).map((name) => `.${cssEscape(name)}`).join('')
          return `${element.localName || '*'}${id}${classes}`
        }

        function refineSameSignature(selector, matches, element, doc) {
          const targetClasses = new Set(classNamesOf(element))
          const extra = new Set()
          for (const match of matches) {
            if (sameElementSignature(match, element)) continue
            for (const name of classNamesOf(match)) if (!targetClasses.has(name)) extra.add(name)
          }
          if (extra.size === 0) return null
          const parts = selector.split(' > ')
          const denied = [...extra].slice(0, 6).map((name) => `:not(.${cssEscape(name)})`).join('')
          parts[parts.length - 1] += denied
          const refined = parts.join(' > ')
          if (refined.length > 900) return null
          let next
          try {
            next = Array.from(doc.querySelectorAll(refined))
          } catch {
            return null
          }
          if (next.length <= 1 || !next.includes(element) || next.some((match) => !sameElementSignature(match, element))) return null
          return { selector: refined, matches: next }
        }

        // A class-aware selector that matches every repeated copy of the same
        // shape. Start with the nearest repeated ancestor: it is the narrowest
        // set that still groups duplicates. Example: repeated rows in one list
        // stay inside that list; repeated cards across sibling parents climb
        // until the shared ancestor, but never fall back to a bare tag.
        let similarGroupCache = new WeakMap()

        function similarGroupFor(element) {
          const doc = element.ownerDocument || document
          const cached = similarGroupCache.get(element)
          if (cached && cached.doc === doc) return cached.value
          const path = []
          for (let node = element; node && node.nodeType === 1 && node !== doc.documentElement; node = node.parentElement) path.unshift(node)
          let value = { selector: null, matches: [] }
          let hasRepeatedShape = false
          for (let index = path.length - 1; index >= 1; index -= 1) {
            const node = path[index]
            const parent = node.parentElement
            if (!parent || parent.children.length <= 1) continue
            const tag = node.localName
            const cls = classKeyOf(node)
            if (Array.from(parent.children).some((child) => child !== node && child.localName === tag && classKeyOf(child) === cls)) {
              hasRepeatedShape = true
              break
            }
          }
          if (!hasRepeatedShape) {
            similarGroupCache.set(element, { doc, value })
            return value
          }
          if (path.length >= 2) {
            // One structural query per hovered element instead of probing every
            // ancestor. The nearest ancestor with a stable id is the natural
            // scope boundary: #list groups its repeated rows, while repeated
            // cards without ids use body. Cards with unrelated ids stay apart.
            let anchorIndex = path.indexOf(doc.body)
            if (anchorIndex < 0) anchorIndex = 0
            for (let index = path.length - 2; index >= 0; index -= 1) {
              if (path[index].id) {
                anchorIndex = index
                break
              }
            }
            const anchor = path[anchorIndex]
            let prefix
            try {
              prefix = anchor === doc.body ? 'body' : buildSelector(anchor)
            } catch {
              prefix = 'body'
              anchorIndex = path.indexOf(doc.body)
              if (anchorIndex < 0) anchorIndex = 0
            }
            const descendantParts = path.slice(anchorIndex + 1).map(groupPartFor)
            let selector = [prefix, ...descendantParts].join(' > ')
            if (selector.length > 900) {
              similarGroupCache.set(element, { doc, value })
              return value
            }
            let matches
            try {
              matches = Array.from(doc.querySelectorAll(selector))
            } catch {
              matches = []
            }
            if (matches.length > 1 && matches.includes(element)) {
              // Never pull a differently styled element into the "same" group,
              // even when the ancestor path alone would also match it. Such a
              // state class (active, selected, …) is excluded with :not(...).
              if (matches.some((match) => !sameElementSignature(match, element))) {
                const refined = refineSameSignature(selector, matches, element, doc)
                if (refined !== null) {
                  selector = refined.selector
                  matches = refined.matches
                } else {
                  matches = []
                }
              }
            } else {
              matches = []
            }
            if (matches.length > 1) {
              // Keep the widest same-signature group: repeated cards, rows or
              // replies in different wrappers still belong to one group.
              value = { selector, matches }
            }
          }
          similarGroupCache.set(element, { doc, value })
          if (value.matches.length > 1) {
            // Every member shares the same answer; hovering the next copy of
            // the group becomes a WeakMap hit instead of another DOM query.
            for (const match of value.matches) {
              if (match !== element) similarGroupCache.set(match, { doc, value })
            }
          }
          return value
        }

        function describePickTarget(element) {
          const id = element.id ? `#${element.id}` : ''
          let sample = ''
          try {
            sample = (element.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 70)
          } catch {
            sample = ''
          }
          return sample ? `<${element.localName}${id}> “${sample}”` : `<${element.localName}${id}>`
        }

        function isOwnUiNode(target) {
          if (!target || typeof target.closest !== 'function') return false
          return target.closest('.dsh-c2v-fab,.dsh-c2v-overlay,.dsh-c2v-selection-bubble,.dsh-c2v-toast,.dsh-c2v-pick-banner,.dsh-c2v-pick-highlight,.dsh-c2v-pick-similar') !== null
        }

        function similarGroupEnabled() {
          return Boolean(pickerState && (pickerState.groupMode !== pickerState.altHeld))
        }

        function pickerGroup(picker) {
          const target = picker && picker.hover
          if (!target) return { selector: null, matches: [] }
          try {
            return similarGroupFor(target)
          } catch {
            return { selector: null, matches: [] }
          }
        }

        function hideSimilarHighlights(picker) {
          if (!picker || !picker.similarHighlights) return
          for (const node of picker.similarHighlights) node.remove()
          picker.similarHighlights = []
        }

        function showSimilarHighlights(picker, group) {
          hideSimilarHighlights(picker)
          if (!similarGroupEnabled() || !picker.hover || group.matches.length <= 1) return
          const limit = Math.min(group.matches.length, 60)
          for (let index = 0; index < limit; index += 1) {
            const element = group.matches[index]
            if (element === picker.hover) continue
            const rect = element.getBoundingClientRect()
            if (!(rect.width > 0 || rect.height > 0)) continue
            const box = document.createElement('div')
            box.className = 'dsh-c2v-pick-similar'
            box.setAttribute('data-atz-ignore', '')
            box.style.left = `${rect.left}px`
            box.style.top = `${rect.top}px`
            box.style.width = `${Math.max(0, rect.width)}px`
            box.style.height = `${Math.max(0, rect.height)}px`
            document.body.appendChild(box)
            picker.similarHighlights.push(box)
          }
        }

        function updatePickerBanner(picker) {
          if (!picker) return
          const target = picker.hover
          const group = target ? pickerGroup(picker) : { selector: null, matches: [] }
          const repeated = group.matches.length > 1
          const groupActive = repeated && similarGroupEnabled()
          let text
          if (target) {
            text = describePickTarget(target)
            if (repeated) {
              text += ` · ${group.matches.length} phần tử giống nhau`
              text += groupActive
                ? ' · đang chọn cả nhóm (Alt/nút để chọn 1)'
                : ' · chỉ chọn 1 phần tử (Alt/nút để chọn cả nhóm)'
            } else {
              text += ' · bấm để loại trừ'
            }
          } else if (picker.pickedCount > 0) {
            text = `Đã chọn ${picker.pickedCount} phần tử · bấm tiếp để chọn nữa · Enter/Esc để xong · Backspace bỏ chọn cuối`
          } else {
            text = 'Rê chuột lên phần tử cần giữ nguyên · Esc để huỷ'
          }
          if (picker.flash && target) text += ` · ${picker.flash}`
          picker.label.textContent = text
          picker.flash = ''
          if (picker.groupButton) {
            picker.groupButton.disabled = !repeated || target === null
            picker.groupButton.textContent = repeated ? `Cả nhóm (${group.matches.length})` : 'Cả nhóm'
            picker.groupButton.classList.toggle('is-active', groupActive)
            picker.groupButton.setAttribute('aria-pressed', String(groupActive))
          }
          if (picker.undoButton) picker.undoButton.disabled = picker.history.length === 0
          if (picker.doneButton) picker.doneButton.textContent = picker.pickedCount > 0 ? `Xong (${picker.pickedCount})` : 'Huỷ'
          picker.banner.setAttribute('data-picked', String(picker.pickedCount))
          showSimilarHighlights(picker, group)
        }

        function paintPickerTarget(picker, target) {
          const highlight = picker.highlight
          if (!target) {
            highlight.style.display = 'none'
            return
          }
          const rect = target.getBoundingClientRect()
          const visible = rect.width > 0 || rect.height > 0
          highlight.style.display = visible ? 'block' : 'none'
          highlight.style.left = `${rect.left}px`
          highlight.style.top = `${rect.top}px`
          highlight.style.width = `${Math.max(0, rect.width)}px`
          highlight.style.height = `${Math.max(0, rect.height)}px`
        }

        function refreshPickerPreview(picker) {
          if (!picker) return
          paintPickerTarget(picker, picker.hover)
          updatePickerBanner(picker)
        }

        function schedulePickerPreview(picker) {
          if (!picker || picker.frame) return
          const request = window.requestAnimationFrame
          if (typeof request === 'function') {
            picker.frame = request(() => {
              picker.frame = 0
              if (pickerState === picker) refreshPickerPreview(picker)
            })
          } else {
            picker.frame = setTimeout(() => {
              picker.frame = 0
              if (pickerState === picker) refreshPickerPreview(picker)
            }, 16)
          }
        }

        function pickerMove(event) {
          if (!pickerState) return
          const target = event.target instanceof Element ? event.target : null
          pickerState.altHeld = Boolean(event.altKey)
          // Keep the last page target while the pointer is over the banner so
          // its "Cả nhóm" button applies to the element just hovered.
          if (target && target.closest('.dsh-c2v-pick-banner')) return
          if (!target || isOwnUiNode(target)) {
            if (pickerState.hover !== null || pickerState.similarHighlights.length > 0) {
              pickerState.hover = null
              schedulePickerPreview(pickerState)
            }
            return
          }
          if (target === pickerState.hover) return
          pickerState.hover = target
          pickerState.flash = ''
          schedulePickerPreview(pickerState)
        }

        function pickerClick(event) {
          if (!pickerState) return
          const target = event.target instanceof Element ? event.target : null
          // Banner controls are part of the picker UI: let their own click
          // handlers run instead of swallowing the event in the capture phase.
          if (target && target.closest('.dsh-c2v-pick-banner')) return
          event.preventDefault()
          event.stopImmediatePropagation()
          if (isOwnUiNode(target)) {
            if (target.closest('.dsh-c2v-fab')) finishPicker()
            return
          }
          if (!target || !target.isConnected) return
          pickerState.altHeld = Boolean(event.altKey)
          pickerState.hover = target
          pickTarget(target)
        }

        function pickerPointerDown(event) {
          if (!pickerState) return
          const target = event.target instanceof Element ? event.target : null
          if (target && target.closest('.dsh-c2v-pick-banner')) return
          event.preventDefault()
          event.stopImmediatePropagation()
        }

        function pickerKey(event) {
          if (!pickerState) return
          if (event.key === 'Escape' || event.key === 'Enter') {
            event.preventDefault()
            event.stopImmediatePropagation()
            finishPicker()
            return
          }
          if (event.key === 'Backspace' && pickerState.history.length > 0) {
            event.preventDefault()
            event.stopImmediatePropagation()
            undoLastPick()
            return
          }
          if (event.key === 'Alt') {
            pickerState.altHeld = true
            schedulePickerPreview(pickerState)
          }
        }

        function pickerKeyUp(event) {
          if (!pickerState || event.key !== 'Alt') return
          pickerState.altHeld = false
          schedulePickerPreview(pickerState)
        }

        function stopPicker() {
          if (!pickerState) return
          document.removeEventListener('mousemove', pickerMove, true)
          document.removeEventListener('click', pickerClick, true)
          document.removeEventListener('mousedown', pickerPointerDown, true)
          window.removeEventListener('keydown', pickerKey, true)
          window.removeEventListener('keyup', pickerKeyUp, true)
          document.documentElement.classList.remove('dsh-c2v-picking')
          hideSimilarHighlights(pickerState)
          pickerState.highlight.remove()
          pickerState.banner.remove()
          pickerState = null
        }

        function finishPicker() {
          if (!pickerState) return
          const pickedCount = pickerState.pickedCount
          const reverted = pickerState.reverted
          stopPicker()
          if (pickedCount === 0) {
            notify('Đã huỷ chế độ chọn phần tử.')
            return
          }
          const summary = `Đã loại trừ ${pickedCount} phần tử${reverted > 0 ? ` và hoàn nguyên ${reverted} đoạn` : ''}. Lần sau sẽ không dịch lại các phần tử này.`
          setStatus(summary)
          notify(summary, 5200)
        }

        function undoLastPick() {
          if (!pickerState || pickerState.history.length === 0) return
          const last = pickerState.history.pop()
          pickerState.pickedCount = Math.max(0, pickerState.pickedCount - 1)
          pickerState.reverted = Math.max(0, pickerState.reverted - last.reverted)
          commitExclusions(last.textsBefore, last.selectorsBefore)
          persistExclusions()
          fillExclusions()
          setStatus('Đã bỏ chọn phần tử cuối cùng.')
          refreshPickerPreview(pickerState)
        }

        function pickTarget(target) {
          if (!pickerState) return
          let group = { selector: null, matches: [] }
          try {
            group = similarGroupFor(target)
          } catch {}
          const useGroup = pickerState.groupMode !== pickerState.altHeld
            && group.selector !== null && group.matches.length > 1
          const selector = useGroup ? group.selector : buildSelector(target)
          if (state.excludedSelectors.includes(selector)) {
            pickerState.flash = 'phần tử này đã được loại trừ'
            refreshPickerPreview(pickerState)
            return
          }
          const textsBefore = state.excludedTexts.slice()
          const selectorsBefore = state.excludedSelectors.slice()
          const reverted = commitExclusions(textsBefore, [...selectorsBefore, selector])
          pickerState.history.push({ textsBefore, selectorsBefore, reverted })
          pickerState.pickedCount += 1
          pickerState.reverted += reverted
          pickerState.flash = useGroup
            ? `đã chọn cả nhóm ${group.matches.length} phần tử`
            : 'đã loại trừ 1 phần tử'
          // Picking only changes text/attributes, not element structure, so the
          // group cache stays valid; the preview repaint reuses it with zero
          // extra selector queries.
          persistExclusions()
          fillExclusions()
          setStatus(
            useGroup
              ? `Đã chọn cả nhóm ${group.matches.length} phần tử giống nhau${reverted > 0 ? ` (hoàn nguyên ${reverted} đoạn)` : ''}.`
              : `Đã loại trừ 1 phần tử${reverted > 0 ? ` (hoàn nguyên ${reverted} đoạn)` : ''}.`,
          )
          // The target's translated text may have just been reverted; keep the
          // preview aligned with the current DOM and wait for the next pick.
          if (pickerState.hover && !pickerState.hover.isConnected) pickerState.hover = null
          refreshPickerPreview(pickerState)
        }

        function startPicker() {
          if (state.disposed || pickerState) return
          hideSelectionBubble()
          try {
            window.getSelection()?.removeAllRanges()
          } catch {}
          similarGroupCache = new WeakMap()
          const highlight = document.createElement('div')
          highlight.className = 'dsh-c2v-pick-highlight'
          highlight.setAttribute('data-atz-ignore', '')
          highlight.style.display = 'none'
          document.body.appendChild(highlight)
          const banner = document.createElement('div')
          banner.className = 'dsh-c2v-pick-banner'
          banner.setAttribute('data-atz-ignore', '')
          const title = document.createElement('b')
          title.textContent = 'Chọn phần tử cần giữ nguyên'
          const label = document.createElement('span')
          label.className = 'dsh-c2v-pick-label'
          label.textContent = 'Rê chuột lên phần tử cần giữ nguyên · Esc để huỷ'
          const actions = document.createElement('div')
          actions.className = 'dsh-c2v-pick-actions'
          const groupButton = document.createElement('button')
          groupButton.type = 'button'
          groupButton.className = 'dsh-c2v-pick-btn'
          groupButton.textContent = 'Cả nhóm'
          groupButton.disabled = true
          groupButton.title = 'Bật/tắt chọn tất cả phần tử cùng dạng (Alt để đảo khi bấm)'
          const undoButton = document.createElement('button')
          undoButton.type = 'button'
          undoButton.className = 'dsh-c2v-pick-btn'
          undoButton.textContent = 'Bỏ chọn cuối'
          undoButton.disabled = true
          const doneButton = document.createElement('button')
          doneButton.type = 'button'
          doneButton.className = 'dsh-c2v-pick-btn is-active'
          doneButton.textContent = 'Huỷ'
          const hint = document.createElement('span')
          hint.className = 'dsh-c2v-pick-hint'
          hint.textContent = 'Enter/Esc xong · Backspace bỏ chọn cuối'
          actions.append(groupButton, undoButton, doneButton, hint)
          banner.append(title, label, actions)
          document.body.appendChild(banner)
          pickerState = {
            hover: null, highlight, banner, label, groupButton, undoButton, doneButton,
            similarHighlights: [], history: [], pickedCount: 0, reverted: 0,
            groupMode: true, altHeld: false, flash: '', frame: 0,
          }
          groupButton.addEventListener('click', (event) => {
            event.preventDefault()
            event.stopPropagation()
            if (!pickerState) return
            const group = pickerState.hover ? pickerGroup(pickerState) : { matches: [] }
            if (group.matches.length <= 1) return
            pickerState.groupMode = !pickerState.groupMode
            refreshPickerPreview(pickerState)
          })
          undoButton.addEventListener('click', (event) => {
            event.preventDefault()
            event.stopPropagation()
            undoLastPick()
          })
          doneButton.addEventListener('click', (event) => {
            event.preventDefault()
            event.stopPropagation()
            finishPicker()
          })
          document.documentElement.classList.add('dsh-c2v-picking')
          document.addEventListener('mousemove', pickerMove, true)
          document.addEventListener('click', pickerClick, true)
          document.addEventListener('mousedown', pickerPointerDown, true)
          window.addEventListener('keydown', pickerKey, true)
          window.addEventListener('keyup', pickerKeyUp, true)
          refreshPickerPreview(pickerState)
        }

        function applyManualExclusions() {
          const textLines = byId('excluded-texts').value.split(/\r?\n/)
          const selectorLines = byId('excluded-selectors').value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
          for (const selector of selectorLines) {
            if (!isValidSelector(selector)) {
              setStatus(`Selector CSS không hợp lệ: ${selector.slice(0, 120)}`, true)
              return
            }
          }
          const reverted = commitExclusions(textLines, selectorLines)
          persistExclusions()
          fillExclusions()
          setStatus(
            `Đã áp dụng loại trừ: ${state.excludedTexts.length} đoạn văn bản, ${state.excludedSelectors.length} selector.${reverted ? ` Đã hoàn nguyên ${reverted} đoạn đang dịch.` : ''}`,
          )
        }

        function clearAllExclusions() {
          if (state.excludedTexts.length === 0 && state.excludedSelectors.length === 0) {
            setStatus('Danh sách loại trừ đang trống.')
            return
          }
          commitExclusions([], [])
          persistExclusions()
          fillExclusions()
          setStatus(state.enabled
            ? 'Đã xóa toàn bộ loại trừ. Các đoạn sẽ được dịch lại (nếu còn trong bộ nhớ đệm thì hiện ngay).'
            : 'Đã xóa toàn bộ loại trừ. Bật dịch tự động để áp dụng.')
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
          for (const input of overlay.querySelectorAll('input,select,textarea:not([data-exclusions]),button[data-save],button[data-clear],button[data-fetch],button[data-reset-prompt]')) input.disabled = !editable
          setStats()
          updateExclusionSummary()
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
                adoptServerExclusions(latest.exclusions)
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
              '      <label class="dsh-c2v-row"><input type="checkbox" id="dsh-c2v-enabled"><span><b>Bật dịch tự động</b><small>Áp dụng ngay. Tắt để hoàn nguyên văn bản gốc trên trang; bật lại để dịch lại (trừ nội dung đã loại trừ).</small></span></label>',
              '      <label class="dsh-c2v-row"><input type="checkbox" id="dsh-c2v-assistant"><span><b>Dịch câu trả lời của trợ lý</b><small>Không dịch tin nhắn bạn gửi, đầu vào hay kết quả công cụ.</small></span></label>',
              '      <label class="dsh-c2v-row"><input type="checkbox" id="dsh-c2v-attributes"><span><b>Dịch thuộc tính giao diện</b><small>placeholder, title, aria-label, alt, label.</small></span></label>',
              '      <label class="dsh-c2v-row"><input type="checkbox" id="dsh-c2v-iframes"><span><b>Dịch iframe cùng nguồn</b><small>Các bảng plugin nhúng trong trang.</small></span></label>',
              '      <label class="dsh-c2v-field">Ngôn ngữ đích<select id="dsh-c2v-target"><option value="vi">Tiếng Việt</option></select></label>',
              '    </section>',
              '    <section class="dsh-c2v-section"><h3>Kiểm soát nội dung gốc</h3>',
              '      <p class="dsh-c2v-help">Bôi đen chữ đã dịch trên trang để hiện nút <strong>Hoàn nguyên gốc</strong>, hoặc chọn cả phần tử để hoàn nguyên và không dịch lại lần sau.</p>',
              '      <div class="dsh-c2v-controls"><button type="button" class="dsh-c2v-btn" data-pick>Chọn phần tử trên trang</button><button type="button" class="dsh-c2v-btn" data-revert-selection>Hoàn nguyên đoạn đang chọn</button></div>',
              '      <div class="dsh-c2v-stats" id="dsh-c2v-exclusions-summary"></div>',
              '      <details class="dsh-c2v-details"><summary>Danh sách loại trừ</summary>',
              '        <p class="dsh-c2v-help">Những đoạn văn bản gốc và phần tử dưới đây sẽ không được dịch. Có thể sửa danh sách rồi bấm Áp dụng.</p>',
              '        <label class="dsh-c2v-field">Văn bản gốc không dịch (mỗi dòng một đoạn)<textarea id="dsh-c2v-excluded-texts" class="dsh-c2v-exclusions" data-exclusions spellcheck="false"></textarea></label>',
              '        <label class="dsh-c2v-field">Selector phần tử không dịch (CSS, mỗi dòng một selector)<textarea id="dsh-c2v-excluded-selectors" class="dsh-c2v-exclusions" data-exclusions spellcheck="false" placeholder=".class-name&#10;#id"></textarea></label>',
              '        <div class="dsh-c2v-exclusion-actions"><button type="button" class="dsh-c2v-btn dsh-c2v-mini" data-apply-exclusions>Áp dụng loại trừ</button><button type="button" class="dsh-c2v-btn dsh-c2v-mini" data-clear-exclusions>Xóa tất cả loại trừ</button></div>',
              '      </details>',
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
            overlay.querySelector('[data-pick]').addEventListener('click', () => {
              close()
              startPicker()
            })
            overlay.querySelector('[data-revert-selection]').addEventListener('click', revertFromPanelSelection)
            overlay.querySelector('[data-apply-exclusions]').addEventListener('click', applyManualExclusions)
            overlay.querySelector('[data-clear-exclusions]').addEventListener('click', clearAllExclusions)
            overlay.addEventListener('mousedown', (event) => {
              if (event.target === overlay) close()
            })
            onKey = (event) => {
              if (event.key === 'Escape') close()
            }
            // Populate, then show a status only if the settings route is gone.
            fill()
            fillExclusions()
            if (statusText) setStatus(statusText, statusError)
          }
          overlay.style.display = 'flex'
          button.setAttribute('aria-expanded', 'true')
          window.addEventListener('keydown', onKey, true)
          fill()
          fillExclusions()
          hideSelectionBubble()
          call({ action: 'config' }).then((data) => {
            if (state.disposed) return
            lastConfig = data
            adoptServerExclusions(data.exclusions)
            applySettings(data.settings || data)
            if (overlay && overlay.style.display !== 'none') fill()
          }).catch(() => {})
          const first = overlay.querySelector('[data-close]')
          if (first) first.focus()
        }

        document.addEventListener('selectionchange', scheduleSelectionCheck)
        document.addEventListener('scroll', onSelectionScroll, true)
        window.addEventListener('resize', onSelectionScroll)
        button.addEventListener('click', open)
        ui = {
          refresh(data) {
            lastConfig = data
            if (data && data.exclusions) adoptServerExclusions(data.exclusions)
            if (overlay && overlay.style.display !== 'none') fill()
          },
          refreshExclusions() {
            fillExclusions()
          },
          destroy() {
            window.removeEventListener('keydown', onKey, true)
            onKey = null
            document.removeEventListener('selectionchange', scheduleSelectionCheck)
            document.removeEventListener('scroll', onSelectionScroll, true)
            window.removeEventListener('resize', onSelectionScroll)
            if (selectionCheckTimer) clearTimeout(selectionCheckTimer)
            selectionCheckTimer = null
            stopPicker()
            hideSelectionBubble()
            if (selectionBubble) selectionBubble.remove()
            selectionBubble = null
            if (toastTimer) clearTimeout(toastTimer)
            toastTimer = null
            if (toastNode) toastNode.remove()
            toastNode = null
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
          lastConfig = data
          adoptServerExclusions(data.exclusions)
          applySettings(data.settings || data, true)
          if (ui && typeof ui.refresh === 'function') ui.refresh(data)
        })
        .catch(() => {
          if (state.disposed) return
          call({ action: 'exclusions' })
            .then((data) => {
              if (!state.disposed) adoptServerExclusions(data)
            })
            .catch(() => {})
            .then(() => {
              if (!state.disposed) applySettings({ ...SETTINGS_DEFAULTS, enabled: true }, true)
            })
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
