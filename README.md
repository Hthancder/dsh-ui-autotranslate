# DSH UI AutoTranslate — Dịch mọi ngôn ngữ → Việt

Plugin DSH tự động nhận diện và dịch **mọi ngôn ngữ không phải tiếng Việt** — tiếng Trung, Anh, Nhật, Hàn, Nga, Ả Rập, Thái, Pháp, Đức, Tây Ban Nha… — trong toàn bộ giao diện Web và câu trả lời của trợ lý sang **tiếng Việt**. Đây là phiên bản mở rộng từ `dsh-all-over-chinese-to-english` 1.1.0. Repository lấy tên ngắn gọn **dsh-ui-autotranslate**; mã gói `dsh-all-over-chinese-to-vietnamese` và API được giữ nguyên để tương thích cấu hình cũ.

## Tính năng mới

- **Bảng cài đặt ngay trên trang:** nút tròn **VI** ở góc dưới bên phải. Bảng này cho phép bật/tắt dịch, chọn phạm vi, chọn dịch vụ, đổi ngôn ngữ đích, các thông số hiệu năng, thuật ngữ và bộ nhớ đệm. Cấu hình được lưu vào profile qua `configEditor` nên không mất khi tải lại.
- **Nhiều dịch vụ dịch, tự động dự phòng:** thử lần lượt **Bing → Google → mô hình AI mặc định → MyMemory**; có thể bật thêm **LibreTranslate** sau khi nhập endpoint tự lưu trữ. Nếu một dịch vụ lỗi, văn bản chưa dịch được chuyển sang dịch vụ kế tiếp. Có thể bỏ chọn dịch vụ tốn phí (mô hình AI).
- **Dùng provider/model hiện tại của DSH:** trong mục **Provider hiện tại của DSH**, chọn một provider mà DSH đang đăng ký (hoặc để trống dùng mặc định hiện tại), nhập/chọn ID model, bấm **Lấy model** để tải danh sách từ `llm.listModels()` và chỉnh `temperature`, `maxTokens`. Gọi đi qua `ctx.llm.stream`, không cần nhập lại khóa hay base URL.
- **Custom provider OpenAI-compatible:** nhập Base URL (ví dụ `https://api.openai.com/v1` hoặc `http://localhost:11434/v1`), API key, ID model; bấm **Lấy model** để gọi `GET /models` (có thể nhập ID thủ công nếu endpoint không hỗ trợ), chỉnh `temperature`, `max_tokens`, timeout. Plugin gọi `POST /chat/completions` trực tiếp bằng `fetch`, với header `Authorization: Bearer …` khi có khóa. API key chỉ lưu trong kho bí mật DSH qua `ctx.credentials` theo khóa `all-over-chinese-to-vietnamese/custom-provider`, không bao giờ trả lại trình duyệt hay ghi vào `cordis.patch.yml`.
- **Prompt dịch AI tùy chỉnh:** mục **Prompt dịch cho AI (LLM & custom provider)** cho phép đổi giọng văn, cách xưng hô, thuật ngữ và quy tắc dịch cho cả Provider hiện tại (DSH) lẫn Custom provider. Dùng được biến `{{targetLanguage}}` và `{{sourceLanguage}}`; để trống để dùng prompt mặc định. Plugin luôn tự nối quy tắc trả về mảng JSON để bản dịch theo lô luôn phân tích được. Nút **Dùng prompt mặc định** xóa prompt tùy chỉnh. Mỗi prompt tùy chỉnh có namespace bộ nhớ đệm riêng, nên đổi prompt sẽ không dùng lại bản dịch cũ.
- **Kiểm soát nội dung gốc (v2.4.0, bộ chọn v2.5.0, tối ưu v2.5.1–2.5.2):** bôi đen chữ đã dịch để hiện nút **↩ Hoàn nguyên gốc**, hoặc dùng **Chọn phần tử trên trang** để hoàn nguyên cả khối văn bản và thuộc tính rồi thêm vào danh sách loại trừ. Bộ chọn v2.5.0 chọn được nhiều phần tử trong một lượt, tự nhận các phần tử lặp lại thành một nhóm (chọn cả nhóm hoặc Alt/đổi chế độ để chọn riêng), bỏ chọn lần cuối và hiện khung các phần tử cùng nhóm trước khi bấm. Có thể sửa danh sách văn bản / selector CSS bằng tay. Tắt dịch tự động cũng hoàn nguyên ngay văn bản gốc trên trang, không cần tải lại. Xem mục **Kiểm soát nội dung gốc** bên dưới.
- **Bộ nhớ đệm hai tầng:** bộ nhớ đệm LRU trong trình duyệt (`localStorage`) và bộ nhớ đệm bền vững trên máy chủ tại `~/.dsh/all-over-chinese-to-vietnamese-cache.json`. Có TTL, giới hạn số cụm và nút xóa cả hai. Chỉ lưu cụm chữ cái, không lưu ngữ cảnh hay đầu vào của người dùng.
- **Dịch phần thay đổi:** câu được chia theo dấu câu/xuống dòng; mỗi mảnh được dịch và ghi nhớ riêng nên khi giao diện chỉ đổi một phần, chỉ phần chưa có trong bộ nhớ mới được gửi đi. Bản dịch cũ được dùng lại khi React render lại hoặc sau khi tải lại trang.
- **Thuật ngữ tùy chỉnh:** mỗi dòng `nguồn = bản dịch` trong bảng cài đặt. Mặc định có sẵn ~60 nhãn giao diện tiếng Việt (ví dụ `插件设置` → `Cài đặt plugin`, `工作区` → `Không gian làm việc`).
- **Tự thử lại:** lỗi mạng/dịch vụ tạm thời được thử lại theo exponential backoff (tối đa 30 giây) thay vì bỏ mất văn bản.
- **Tùy chọn phạm vi:** dịch câu trả lời của trợ lý, thuộc tính giao diện (`placeholder`, `title`, `aria-label`, `alt`, `label`), và iframe cùng nguồn.
- **Tự nhận diện ngôn ngữ nguồn:** dùng `sourceLanguage: auto` cho Bing/Google/LLM; nhận diện chữ Hán, Kana, Hangul, chữ Kirin, Ả Rập, Devanagari, Thái… và văn bản Latin có dấu ngoài tiếng Việt. Tên sản phẩm, URL, đường dẫn, mã định danh, phím tắt và nhãn tiếng Việt đã có dấu được giữ nguyên. Câu trộn tiếng Việt với từ tiếng Anh thông dụng vẫn được gửi dịch.

## Được dịch

- Trang plugin, cài đặt, menu thả xuống, tab, sidebar, thanh trên cùng và bảng iframe cùng nguồn.
- Bất kỳ văn bản nào không phải tiếng Việt: `Settings`, `Loading plugins…`, `保存`, `こんにちは`, `안녕하세요`, `Привет`, `Bonjour`, `Einstellungen`…
- Câu trả lời và tiêu đề suy nghĩ của trợ lý (ví dụ `⏵ 验证图片是否已对齐` hoặc một câu tiếng Anh).
- Văn bản ngắn (mặc định ≤ 800 ký tự, có thể tăng tới 4000).

## Được giữ nguyên

- Tin nhắn người dùng gửi, tin nhắn steering, tiến trình gửi, kết quả công cụ, ô soạn tin và mọi thứ đang gõ dở.
- Nhãn đã là tiếng Việt; tên thương hiệu/sản phẩm, protocol, URL, đường dẫn, mã định danh, phím tắt và chuỗi toàn chữ in hoa ngắn.
- Chế độ xem Trajectory/Context đang hiển thị dữ liệu gốc; `script`, `style`, `code`, `pre`, `svg`, `canvas`, `math`, `video`, `audio`, ô nhập liệu, `contenteditable`, `translate="no"` và `data-atz-ignore`.
- Chuỗi JSON/markup, giá trị biểu mẫu và chuỗi quá dài.

## Kiểm soát nội dung gốc (không dịch nhầm)

- **Bôi đen để hoàn nguyên:** bôi đen một phần chữ trong đoạn đã dịch trên trang → nút **↩ Hoàn nguyên gốc** nổi lên trên vùng chọn. Bấm vào: đoạn đó về nguyên bản, cả đoạn gốc của ô văn bản được thêm vào danh sách loại trừ để lần sau không dịch lại. Chỉ cần bôi đen một phần chữ trong đoạn là hoàn nguyên cả đoạn.
- **Chọn phần tử để hoàn nguyên:** mở bảng **VI** → mục **Kiểm soát nội dung gốc** → **Chọn phần tử trên trang**. Di chuột để thấy khung viền và mô tả phần tử; bấm để hoàn nguyên mọi văn bản và thuộc tính (`title`, `placeholder`, `aria-label`, `alt`, `label`) mà plugin đã dịch bên trong, đồng thời thêm CSS selector của phần tử vào danh sách loại trừ. Cách này chỉ loại trừ phần tử (và các đoạn mới xuất hiện bên trong nó), không loại trừ câu chữ ở nơi khác. Muốn chặn theo câu chữ, hãy bôi đen; có thể kết hợp cả hai.

  **Bộ chọn nhiều phần tử và phần tử lặp lại (v2.5.0):**
  - Bảng chọn **không tự đóng sau một lần bấm** — bạn có thể bấm tiếp nhiều phần tử khác nhau trong cùng lượt; **Enter**, **Esc** hoặc nút **Xong** kết thúc và lưu các thay đổi. Khi chưa chọn gì, **Esc**/nút **Huỷ** chỉ đóng chế độ chọn.
  - Khi phần tử đang trỏ có nhiều bản cùng dạng, banner hiện **Cả nhóm (N)** và vẽ khung nét đứt quanh toàn bộ nhóm. Mặc định bấm vào sẽ loại trừ **cả nhóm**; nút **Cả nhóm** hoặc giữ **Alt** khi bấm để chuyển sang chỉ loại trừ đúng phần tử đó (bấm nút lần nữa để bật lại nhóm).
  - **Bỏ chọn cuối** (hoặc **Backspace**) hoàn tác lần chọn gần nhất và trả lại bản dịch cho phần tử đó; có thể hoàn tác nhiều lần liên tiếp trong cùng lượt.
  - Selector riêng của một phần tử vẫn được tạo theo `#id` hoặc đường dẫn `tag:nth-of-type(...)` duy nhất tại thời điểm chọn. Selector nhóm dùng tag + lớp ổn định của phần tử, giữ `#id` của tổ tiên làm mốc và chọn tổ tiên chung rộng nhất mà mọi kết quả vẫn trùng dấu hiệu tag + lớp; nhờ vậy nó gom được các thẻ lặp trong nhiều khung nhưng không lẫn phần tử khác kiểu. Nếu DOM đổi cấu trúc, hãy chọn lại hoặc thêm văn bản gốc/selector vào danh sách.
  - **Tối ưu v2.5.1–2.5.2:** mỗi phần tử mới chỉ tốn một truy vấn cấu trúc để tìm nhóm (các bản cùng nhóm dùng chung cache); phần tử không có tổ tiên lặp dạng nào bỏ qua truy vấn nhóm hoàn toàn; preview được gom vào một `requestAnimationFrame` thay vì chạy theo từng sự kiện chuột; kết quả nhóm được giữ lại sau lần chọn (chỉ đổi chữ/thuộc tính, không đổi cấu trúc) để không phải dò lại. Khi chọn chỉ quét đúng cây con khớp selector mới thay vì duyệt toàn bộ text node + element; bộ nhớ kiểm tra CSS selector được cache nên mỗi lần chọn không phải chạy lại `querySelector` cho tất cả selector cũ; selector riêng không cần truy vấn kiểm tra tính duy nhất cuối cùng vì đường dẫn đã duy nhất theo cấu trúc.
- **Hoàn nguyên đoạn đang chọn:** bôi đen chữ rồi mở bảng **VI** và bấm **Hoàn nguyên đoạn đang chọn** trong mục **Kiểm soát nội dung gốc**. Nếu chưa bôi đen, bảng sẽ nhắc chọn văn bản trước.
- **Danh sách loại trừ:** mở **Danh sách loại trừ** trong cùng mục:
  - **Văn bản gốc không dịch** — mỗi dòng một đoạn; so khớp theo văn bản gốc sau khi gom khoảng trắng.
  - **Selector phần tử không dịch** — mỗi dòng một CSS selector (ví dụ `.technical-term`, `[data-section="raw-json"]`, `#log-output`). Selector sai cú pháp sẽ báo lỗi và không áp dụng. Có thể tự thêm selector rất rộng hoặc hẹp tuỳ ý.
  - Bấm **Áp dụng loại trừ** sau khi sửa; **Xóa tất cả loại trừ** để cho phép dịch lại. Loại trừ theo selector cũng chặn các đoạn mới xuất hiện bên trong phần tử đó. Bỏ loại trừ → các đoạn được dịch lại nếu đang bật dịch.
- **Tắt để hoàn nguyên ngay:** bỏ chọn **Bật dịch tự động** rồi bấm **Lưu thay đổi** → mọi bản dịch hiện có trên trang (kể cả thuộc tính) trở về nguyên bản ngay, không cần tải lại. Bật lại → dịch lại, vẫn bỏ qua nội dung đã loại trừ.
- **Lưu trữ:** danh sách loại trừ nằm ở `~/.dsh/all-over-chinese-to-vietnamese-exclusions.json`, dùng chung giữa các tab/trình duyệt kết nối cùng Host và sống qua tải lại trang. Host cũng bỏ qua những văn bản gốc đã loại trừ khi nhận yêu cầu dịch. API điều khiển nội bộ: `exclusions`, `save-exclusions` (POST cùng API `/api/all-over-chinese-to-vietnamese`).

## Cấu hình

Mở nút **VI** để cấu hình trực quan. Các khóa tương ứng trong `cordis.patch.yml`:

| Khóa | Mặc định | Ý nghĩa |
|---|---|---|
| `enabled` | `true` | Bật dịch tự động; tắt để hoàn nguyên ngay văn bản gốc trên trang |
| `targetLanguage` | `vi` | Ngôn ngữ đích |
| `sourceLanguage` | `auto` | Tự nhận diện ngôn ngữ nguồn (có thể đặt mã như `zh`, `en`) |
| `providers` | `bing,google,llm,mymemory` | Thứ tự ưu tiên dịch vụ |
| `maxBatch` | `60` | Số cụm tối đa gửi trong một yêu cầu |
| `maxChars` | `800` | Độ dài tối đa một chuỗi được dịch |
| `concurrency` | `4` | Số yêu cầu dịch vụ đồng thời |
| `debounceMs` | `180` | Chờ DOM ổn định trước khi quét |
| `batchDelayMs` | `70` | Gom các thay đổi thành lô |
| `cacheEnabled` | `true` | Bật bộ nhớ đệm |
| `cacheMaxEntries` | `5000` | Số cụm tối đa trong bộ nhớ đệm |
| `cacheTtlHours` | `720` | Thời hạn bộ nhớ đệm |
| `translateAssistant` | `true` | Dịch câu trả lời trợ lý |
| `translateAttributes` | `true` | Dịch thuộc tính hiển thị |
| `translateIframes` | `true` | Dịch iframe cùng nguồn |
| `httpTimeoutMs` | `10000` | Thời gian chờ mạng cho mỗi yêu cầu |
| `libreEndpoint` | rỗng | Endpoint LibreTranslate tự lưu trữ (bật `libre` trong `providers` sau khi nhập) |
| `glossaryExtra` | rỗng | Thuật ngữ tùy chỉnh, mỗi dòng `nguồn = bản dịch` |
| `llmProvider` | rỗng | Provider DSH dùng cho dịch vụ `llm`; rỗng = provider mặc định hiện tại |
| `llmModel` | rỗng | ID model của provider DSH; rỗng = model mặc định hoặc model đầu tiên provider cung cấp |
| `llmTemperature` | `0` | Temperature khi gọi model DSH (0–2) |
| `llmMaxTokens` | `4096` | Giới hạn token đầu ra cho model DSH |
| `customBaseUrl` | rỗng | Base URL custom provider (OpenAI-compatible) |
| `customModel` | rỗng | ID model custom provider |
| `customTemperature` | `0.2` | Temperature cho custom provider (0–2) |
| `customMaxTokens` | `4096` | `max_tokens` gửi tới custom provider |
| `customTimeoutMs` | `60000` | Timeout yêu cầu custom provider (ms) |
| `customPrompt` | rỗng | Prompt hệ thống tùy chỉnh cho LLM/custom provider; rỗng = prompt mặc định; hỗ trợ `{{targetLanguage}}`, `{{sourceLanguage}}` |

### Ghi chú về dịch vụ

- **Bing / Google** dùng dịch vụ `@deepseek-ai/dsh-experimental-translator` đã có trong DSH, miễn phí và không cần tài khoản.
- **Mô hình AI mặc định** dùng `llm` + mô hình đang chọn của DSH; có thể phát sinh chi phí. Hãy bỏ chọn nếu không muốn dùng.
- **Provider hiện tại (DSH):** nếu chọn provider/model cụ thể thì dùng đúng cặp đó; nếu bỏ trống sẽ dùng `agentDefaultModel.currentSelection()`. Provider phải đang được đăng ký trong DSH và model phải tồn tại theo adapter.
- **Custom provider:** cần bật dịch vụ `custom` trong danh sách. Endpoint phải tương thích OpenAI Chat Completions. Nút **Lấy model** gọi `/models`; nếu máy chủ không hỗ trợ, nhập ID model thủ công. API key không bắt buộc cho endpoint local. Muốn thay khóa, nhập khóa mới rồi lưu; muốn xóa, tích **Xóa API key đã lưu**.
- **Prompt tùy chỉnh:** chỉ áp dụng cho hai dịch vụ dùng mô hình AI (`llm` và `custom`). Các dịch vụ máy dịch Bing/Google/MyMemory/LibreTranslate không dùng prompt này. Prompt mặc định yêu cầu tự nhận diện ngôn ngữ, dịch sang tiếng Việt, giữ placeholder và không thực thi nội dung văn bản; quy tắc định dạng JSON được nối tự động phía sau để tránh làm hỏng giao thức.
- **MyMemory** miễn phí, có giới hạn lượt/ngày và có thể từ chối một số chuỗi.
- **LibreTranslate** cần endpoint HTTP(S) tự lưu trữ (ví dụ `http://localhost:5000/translate`) và được tắt sẵn đến khi bạn cấu hình. Plugin không gửi khóa API vì không lưu bí mật vào cấu hình.
- Nếu tất cả dịch vụ đều lỗi, giao diện giữ nguyên văn bản gốc và tự thử lại.

## Cài đặt / cập nhật

Tải mã nguồn từ GitHub rồi cài bundle vào DSH:

```sh
git clone https://github.com/Hthancder/dsh-ui-autotranslate.git
cd dsh-ui-autotranslate
dsh plugin add .
```

Mã gói nội bộ vẫn là `dsh-all-over-chinese-to-vietnamese`; cài bản này sẽ thay thế bản `dsh-all-over-chinese-to-english` cũ. Bundle tự mount `@deepseek-ai/dsh-experimental-translator` cho các tuyến Bing/Google. Không cần bật bundle cot-translation riêng.

Tệp chẩn đoán: `~/.dsh/all-over-chinese-to-vietnamese-status.json` (trạng thái, dịch vụ, bộ nhớ đệm, thống kê). Nhật ký hoạt động `~/.dsh/all-over-chinese-to-vietnamese-client.log` chỉ ghi số lượng yêu cầu, không ghi nội dung dịch. Bộ nhớ đệm: `~/.dsh/all-over-chinese-to-vietnamese-cache.json`. API key custom provider nằm trong `~/.dsh/.credentials.yaml` dưới dạng record, không nằm trong cấu hình hay bộ nhớ đệm.

## Giấy phép

MIT. Dựa trên plugin gốc của Abdelrhman Bishr.
