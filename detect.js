// Heuristic language gate shared by the host route (the browser bundle keeps an
// identical copy because the Web module loader cannot import this file).
//
// Goal: send every non-Vietnamese string to translation, while leaving already
// Vietnamese labels alone. Vietnamese has distinctive letters and tone marks;
// short diacritic-light Vietnamese words are covered by the stop-word set.
// Technical tokens, URLs and product names are preserved instead of being
// mangled by machine translation.

const LETTER = /\p{L}/u
const NON_ASCII = /[^\x00-\x7F]/

// Letters that are diagnostic for Vietnamese rather than French/Spanish/Portuguese.
// Plain â/ê/ô/à/á/é/ó/ú are intentionally absent: other Latin languages use them.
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

// Names, protocols and technical labels that should remain untouched even when
// they are the only content of a text node or attribute.
const TECH_ALLOW = new Set(`
dsh deepseek harness openai bing google mymemory libretranslate api url uri http https json yaml
xml html css sql llm tts stt ssh mcp cli ui ux ide web desktop github gitlab git npm pnpm node nodejs
javascript typescript react vue svelte python rust golang java ruby php docker kubernetes linux windows
macos android ios iosos plugin token tokens ctrl alt shift esc enter tab ok vs id ids uuid utf
` .trim().split(/\s+/))

// Common English (and a few French/Spanish) UI words. Used both to recognise a
// foreign string and to notice a foreign word embedded in a Vietnamese phrase.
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
behind beyond around above below bonjour merci paramètres paramètres erreur fichier fichiers langue
configuración ajustes archivo archivos idioma error guardar cancelar eliminar buscar cerrar abrir
einstellungen datei dateien sprache fehler speichern abbrechen löschen suchen schließen öffnen
` .trim().split(/\s+/))

function tokensOf(text) {
  const lower = text.toLowerCase()
  return lower.match(/\p{L}+/gu) || []
}

function containsForeignHint(tokens) {
  for (const token of tokens) {
    if (token.length >= 3 && FOREIGN_HINT.has(token)) return true
  }
  return false
}

/**
 * Whether this text is in a language other than Vietnamese and is worth sending
 * to a translation backend. Works for every Unicode script, not only Chinese.
 */
export function shouldTranslate(text) {
  const value = String(text ?? '').trim()
  if (value.length < 2 || !LETTER.test(value)) return false
  const tokens = tokensOf(value)
  if (tokens.length === 0) return false
  if (tokens.every((token) => TECH_ALLOW.has(token))) return false
  if (tokens.every((token) => VI_WORDS.has(token))) return false
  if (!/\s/.test(value) && /[._/\\@:+]/.test(value)) return false

  const foreignHint = containsForeignHint(tokens)
  const vietnamese = VI_SPECIFIC.test(value) || tokens.some((token) => VI_WORDS.has(token))

  // Mixed Vietnamese + ordinary foreign words (e.g. "1 subagent đang chạy")
  // still go to translation. Code-like tokens and product names are ignored.
  if (vietnamese && foreignHint) return true
  if (vietnamese) return false
  if (foreignHint) return true

  // Any other script (Han, Kana, Hangul, Cyrillic, Arabic, Thai, Devanagari…)
  // or a foreign Latin diacritic (français, español, Deutsch, português).
  if (NON_ASCII.test(value)) return true

  // ASCII-only text with no Vietnamese evidence: keep paths, identifiers,
  // keyboard chords, versions and short all-caps labels; translate real prose.
  if (tokens.length === 1) {
    const word = tokens[0]
    if (/^[A-Z]{2,}$/.test(value)) return false
    if (/[a-z][A-Z]/.test(value)) return false
    if (!/\s/.test(value) && /[\w.@:/\\+-]/.test(value) && /[._/\\@:+-]/.test(value)) return false
    if (/\d/.test(value) && word.length <= 3) return false
    if (word.length < 2) return false
  }
  return true
}

// Names used by the browser detection copy and diagnostics.
export const LANGUAGE_GATE_VERSION = 2
