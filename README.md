# luyentiengtrung-phonthe

App hỗ trợ học viên luyện đọc tiếng Trung bằng các link học.

Trang chạy thật: https://hoctiengtrung.tuanfernel.com

## Cách app chạy
- Người quản lý bấm nút + trên app, nhập mật khẩu quản lý, dán link (OneDrive, Google Drive, Google Doc, file .docx) hoặc chọn file Word, kèm ngày, tiêu đề, ghi chú. App tự đọc bài, điền chú âm Đài Loan, thu 4 giọng, cho xem lại chữ còn nghi rồi lưu lên máy chủ.
- Ở chế độ quản lý, danh sách buổi học có nút ✏️ ở mỗi buổi: sửa ngày, tiêu đề, ghi chú; ẩn với học viên (bật lại lúc nào cũng được); nạp lại từ file gốc khi file vừa sửa chữ; xoá hẳn (có hỏi lại, xoá cả tiếng đọc đã thu). Bài mẫu có sẵn trong app cũng sửa, ẩn, xoá được.
- Nút + nhận một hay cả ba nguồn cùng lúc (link, nhiều file, chữ dán): đọc riêng từng nguồn rồi gộp vào một buổi theo thứ tự link, file, chữ dán; từ vựng trùng chỉ giữ một. Bài gộp lưu thêm `nguon_ds` để bấm ✏️ nạp lại (file trên máy phải chọn lại).
- Loại file nhận theo ruột file, không nhìn tên (file tên "28.10" vẫn nhận ra là PDF). Word đời cũ (.doc) thì báo lưu lại thành .docx.
- Ảnh chụp bài (JPG, PNG, WEBP, HEIC nếu trình duyệt mở được): app thu nhỏ rồi gửi `POST /api/doc-anh`, hai mô hình AI của Cloudflare cùng đọc; chữ đổ vào ô Dán chữ để người quản lý so với ảnh, chỗ hai máy đọc khác nhau có nút chọn. Ảnh không lưu lại.
- Bài viết bằng chữ giản thể thì máy đổi sang phồn thể (bảng OpenCC), màn xem lại liệt kê câu đã đổi (nhãn "máy đổi"), chữ chưa chắc thì hỏi.
- Bính âm trong file ghi nhầm hẳn sang âm khác (忙 ghi "lèi") thì máy sửa theo chữ Hán, báo một dòng, màn xem lại cho chọn về như file. Cách đọc Trung Quốc (垃圾 lājī) thì giữ nguyên.
- File PDF có kẻ bảng thì đọc thẳng theo ô của bảng (pdf.js lấy chữ và nét kẻ), không qua AI. File PDF khác ("file lạ", trình bày không theo mẫu) đi đường AI: app chia chữ thành từng phần, nhờ AI của Cloudflare xếp lại thành thẻ mục (từ, giải nghĩa, ví dụ), rồi đếm lại chữ Hán từng thẻ so với file gốc. Thẻ thiếu hay thừa chữ bị tô vàng để người quản lý xem, có màn "Sửa tay" (cột file gốc bên trái, ô sửa bên phải, nút dán dòng bị rơi). Thẻ vàng vẫn lưu được. Nếu AI không chạy được (chưa bật, hết lượt miễn phí, lỗi) thì app tự đọc PDF theo cách thường và báo rõ. File Word và Google Doc giữ nguyên cách đọc chuẩn, không qua AI.
- File Word, Google Doc có bảng kiểu từ điển (từ, bính âm, nghĩa, câu giải nghĩa, có thể thêm câu ví dụ): mỗi hàng thành một thẻ trong Bài đọc, dòng "第二部分..." thành tên phần, các từ vẫn nằm ở mục Từ vựng. Cột số thứ tự và hàng tên cột được bỏ qua. Không qua AI. Bảng thường (chỉ từ, bính âm, nghĩa) vẫn chỉ là từ vựng; nhưng nếu từ một phần năm số hàng trở lên là câu thì cả bảng vào Bài đọc theo đúng thứ tự, từ ngắn trong bảng có thêm ở Từ vựng.
- Thẻ "Dán chữ" (nút +): dán thẳng chữ soạn trong Zalo, Messenger, Word, Google Doc. Mặc định đọc theo cách thường; bật công tắc "Nhờ AI xếp" thì đi đường AI như PDF. Chữ đã dán lưu kèm bài (trường `chu_dan`, bật AI thì có `dan_ai: true`), nên bấm ✏️ là thấy lại chữ đó, sửa rồi "Nạp lại từ chữ đã dán".
- Học viên chỉ mở link lớp để nghe, không cần mật khẩu, không thấy nút ✏️ và không thấy buổi đang ẩn.
- App hiện từng câu: chữ Hán phồn thể, chú âm dọc bên phải mỗi chữ, bính âm dưới chữ, tiếng Việt dòng riêng. Có nút bật tắt chú âm, bính âm và tiếng Việt (nhớ riêng trên từng máy).
- Máy dịch: lúc nạp bài (mọi cách nạp), câu hay từ nào chưa có tiếng Việt thì app gửi lên đường `POST /api/dich` (cần mật khẩu quản lý, dùng Workers AI tên `AI`, mô hình Llama 3.3 70B) để dịch, gắn `vi_may: true` và học viên thấy nhãn "máy dịch". Câu trùng chỉ dịch một lần, mỗi lô tối đa 25 câu hoặc khoảng 500 chữ Hán. Câu AI để sót chữ Hán thì máy chủ dịch lại riêng, vẫn sót thì bỏ trống. Hết lượt AI miễn phí trong ngày thì câu đó để trống, bài vẫn lưu được; nạp lại sau thì dịch tiếp. Bài cũ đã lưu muốn có bản dịch thì bấm ✏️ rồi nạp lại.
- Chạm (ngón tay hay chuột) vào chữ nào thì đọc từ chữ đó rồi đọc liền tới hết bài; chạm chỗ trống trong thẻ thì đọc riêng câu đó (đang nghe liền thì đọc tiếp). Bấm nút phát để nghe liền cả bài.
- Lớp học và ghi âm: mỗi người có một "thẻ tên" (không cần email), gồm link riêng và mã 6 số. Người quản lý tạo thẻ ở nút "Thẻ tên của lớp" trên thanh quản lý màu xanh, chép link gửi riêng cho từng người. Mở link hay nhập mã một lần là máy nhớ tên. Học viên bấm "Ghi âm" đọc cả bài, nghe lại rồi nộp, ghi lại, hoặc bấm "Không nộp, bỏ bài này" (có hỏi lại; đang tạm dừng cũng bỏ được); bản mới thay bản cũ; tự xoá được bài của mình. Cả lớp, thầy và người quản lý nghe được ở cột "Bài đọc của lớp" (nút hình hai người). Ai chỉ có link lớp thì học như thường, không ghi và không nghe được bài của lớp.
- Thầy góp ý: máy có thẻ thầy thì dưới mỗi bài đã nộp có ô góp ý, gõ chữ (tối đa 2.000 chữ), ghi âm (tối đa 5 phút) hoặc cả hai; thầy xoá được góp ý của mình. Cả lớp cùng xem, cùng nghe. Nút hình hai người ghi số góp ý chưa xem (học viên) hoặc số bài chờ góp ý (thầy), chỉ tính buổi đang mở. Học viên nộp bài mới thì góp ý cũ gom vào mục "góp ý cho bài đọc trước". Thẻ thầy không nộp bài đọc.
- "Đổi link mới" làm link cũ, mã cũ và mọi máy đã nhận thẻ hết dùng được. Xoá thẻ thì xoá luôn bài ghi của người đó; xoá buổi học thì xoá luôn bài ghi của buổi đó.
- Chữ đang đọc được tô vàng. Chọn giọng Đài Loan hoặc Bắc Kinh, nam hoặc nữ, 3 tốc độ (Chậm, Vừa, Thường): gom trong một nút thả xuống ở bên phải hàng cài đặt (nút ghi sẵn giọng đang dùng), để màn điện thoại dành chỗ cho bài đọc.
- Giọng đọc: Đài Loan nữ (Hiểu Trân, còn ở dạng Preview), Bắc Kinh nữ (Hiểu Duyệt), Bắc Kinh nam (Vân Phàm) là giọng Azure đời mới (HD); Đài Loan nam giữ giọng Vân Triết vì chưa có giọng nam đời mới. Mỗi giọng thu hai bản: "Vừa" (đọc chậm hơn thường một chút) và "Chậm" (người đọc chậm từng chữ, nghỉ lâu hơn giữa các câu). Cả hai phát đúng tốc độ gốc, không kéo giãn nên không méo tiếng. "Thường" là bản Vừa phát nhanh 1,18 lần. Đổi giữa Chậm và Vừa thì đọc tiếp từ đúng chữ đang đọc.
- Nghỉ theo cụm từ: câu dài không có dấu phẩy vẫn được chia thành cụm 2 tới 6 chữ (hàm `chiaCum` trong `app/xu-ly.js`, dùng bộ tách từ của trình duyệt, bảng từ hay dính nhau và từ vựng của bài). Bản Vừa và Chậm đều nghỉ: giữa cụm 0,5 tới 0,85 giây, dấu phẩy khoảng 0,95 giây, hết câu khoảng 1,1 giây (Chậm khoảng 1,4 giây). Chữ trên màn hình không đổi. Trình duyệt quá cũ không có bộ tách từ thì chỉ nghỉ ở dấu câu.
- Bài thu từ trước vẫn nghe được bằng giọng cũ. Ở chế độ quản lý, danh sách buổi có nút "Thu lại N buổi bằng giọng mới" (thu lần lượt, dừng rồi làm tiếp được, chữ trong bài giữ nguyên), và màn ✏️ của từng buổi có nút "Thu lại giọng đọc". Tiếng cũ còn nằm trên kho tới khi xoá buổi.

## Thư mục
- `app/`: trang web tĩnh (index.html, data/, audio/). Cloudflare Pages lấy đúng thư mục này.
- `cong-cu/nap-buoi.py`: công cụ nạp một buổi mới, tạo dữ liệu và file giọng đọc.
- `app/quan-ly.js`: các màn của nút + (mật khẩu, nạp bài, thu giọng Azure trên trình duyệt bằng vé ngắn hạn, xem lại, lưu) và của nút ✏️ (sửa, ẩn, nạp lại, xoá). Chỉ tải khi bấm + hay ✏️.
- `app/ghi-am.js`: thẻ tên trên máy học viên, ghi âm, nghe lại, nộp, cột bài đọc của lớp, góp ý của thầy. `app/ghi-mp3.js` đổi bài ghi thành MP3 (24 kHz, 48 kbps, khoảng 0,36 MB mỗi phút) ngay trên máy người ghi; đổi không được thì nộp file gốc. Mỗi bài tối đa 15 phút.
- `app/thu-vien/lame.min.js`: bộ đổi MP3 LAME (https://lame.sourceforge.net) bản JavaScript lamejs 1.2.1 (https://github.com/zhuker/lamejs), giấy phép LGPL, giữ nguyên bản không sửa; xem `lame-LICENSE.txt`.
- `functions/api/[[duong]].js`: máy chủ nhỏ chạy trên Cloudflare Pages Functions: mật khẩu quản lý, tải file từ link, cấp vé giọng đọc, lưu, sửa, xoá bài và tiếng đọc.
- `cong-cu/mau-ai/`: chữ thô của 3 mục trong file PDF mẫu (`vao-10-12.txt`) và câu trả lời thật của AI cho đoạn đó (`ra-10-12.json`, thẻ 私心 bị AI làm rơi 20 chữ), dùng cho bài kiểm tra.
- `cong-cu/thu-xu-ly.mjs`: bài kiểm tra bộ xử lý (`node cong-cu/thu-xu-ly.mjs`).
- `cong-cu/thu-dich.mjs`: bài kiểm tra đường máy dịch của máy chủ với kho và AI giả lập (`node cong-cu/thu-dich.mjs`).
- `cong-cu/thu-ghi-am.mjs`: bài kiểm tra thẻ tên, quyền nghe, nộp, thay, xoá bài ghi, góp ý với kho giả lập (`node cong-cu/thu-ghi-am.mjs`).
- `cong-cu/thu-giong.mjs`: bài kiểm tra kịch bản đọc, giọng, mốc tô chữ và file tiếng của b1, b2 (`node cong-cu/thu-giong.mjs`).
- `cong-cu/kich-ban.mjs`: đưa cho `nap-buoi.py` đúng kịch bản đọc (chỗ nghỉ, tốc độ) mà app dùng, để hai nơi thu giống nhau.
- `app/xu-ly.js`: bộ xử lý bài của app (chạy được trong trình duyệt và bằng node). Đọc file Word, tách chữ Hán, bính âm, tiếng Việt; điền chú âm theo cách đọc chuẩn Đài Loan (thanh gốc như sách, 一 là ㄧ, 不 là ㄅㄨˋ); bính âm trong file giữ nguyên, thiếu thì suy từ chú âm.
- `app/tu-dien/gian-phon.txt`: bảng đổi chữ giản thể sang phồn thể, dựng bằng `python3 cong-cu/dung-gian-phon.py <thư mục dữ liệu OpenCC> app/tu-dien/gian-phon.txt`.
- `app/tu-dien/tw.txt`: bảng cách đọc Đài Loan, dựng bằng `cong-cu/dung-tu-dien.py`.
- `cong-cu/xu-ly-file.mjs`: chạy bộ xử lý trên một file, ra JSON cho `nap-buoi.py --json`.
- `cong-cu/them-chu-am.mjs`: điền chú âm Đài Loan vào một bài đã nạp từ trước (không đổi tiếng đọc).

```
python3 cong-cu/nap-buoi.py --nguon <link Google Doc hoặc .docx> --ngay YYYY-MM-DD --ghichu "..." --ma b2

# hoặc qua bộ xử lý mới (có chú âm Đài Loan):
node cong-cu/xu-ly-file.mjs bai.docx /tmp/bai.json
python3 cong-cu/nap-buoi.py --json /tmp/bai.json --nguon <link> --ngay YYYY-MM-DD --ghichu "..." --ma b3

# chỉ thu lại tiếng cho bài mẫu có sẵn, không đổi chữ:
python3 cong-cu/nap-buoi.py --thu-lai b1 b2
```

Sửa `app/quan-ly.js`, `app/xu-ly.js`, `app/ghi-am.js`, `app/ghi-mp3.js`, bảng chú âm hay `cong-cu/mau-index.html` thì phải chạy `python3 cong-cu/nap-buoi.py --chi-index` để dựng lại `app/index.html` với dấu phiên bản mới; không thì iPad, điện thoại còn dùng bản cũ trong bộ nhớ đệm tới 4 tiếng. Bài kiểm tra `thu-xu-ly.mjs` báo sai nếu quên. App cũng tự tải lại `xu-ly.js` khi thấy bản đang giữ thiếu phần mới.

Cần: node, python-docx, pypinyin, azure-cognitiveservices-speech, ffmpeg.

Giọng đọc: máy nạp cần khoá Azure Speech ở `~/.config/tapdoc/azure.env` (dòng `AZURE_SPEECH_KEY=...` và `AZURE_SPEECH_REGION=...`). Khoá chỉ nằm trên máy nạp, không bao giờ đưa vào repo này.

## Cài đặt trên Cloudflare (dự án Pages "hoctiengtrung")
- Kho KV gắn tên `KHO`: lưu mật khẩu quản lý (đã băm), danh sách buổi, bài và file tiếng đọc. Gói miễn phí 1 GB, mỗi buổi khoảng 11 MB tiếng mẫu (4 giọng, hai bản Vừa và Chậm; ước tính), cộng khoảng 5,5 MB nếu cả 5 học viên nộp bài 3 phút, nên chứa được khoảng 60 buổi có đủ bài ghi. Kho cập nhật tới máy ở nơi khác có khi trễ tới một phút. Gói miễn phí cho liệt kê kho 1.000 lần mỗi ngày; mỗi lần tải cột lớp tốn 2 lần. Máy có thẻ tên tải một lần khi mở buổi (để hiện số trên nút) và tải lại khi mở cột, không tự tải liên tục.
- Biến `AZURE_SPEECH_REGION` và biến bí mật `AZURE_SPEECH_KEY`. Khoá Azure chỉ nằm ở mục bí mật của Cloudflare, không bao giờ vào repo hay trang học viên.
- Gắn Workers AI với tên `AI` (mục Settings, Bindings của dự án Pages) để nạp được file PDF qua AI. Mô hình `@cf/meta/llama-3.3-70b-instruct-fp8-fast`. Gói miễn phí 10.000 neuron mỗi ngày; file PDF mẫu 50 mục tốn khoảng 3.800 neuron (chừng 38% lượt một ngày). Chưa gắn thì PDF vẫn nạp được theo cách thường.
- Không dùng wrangler.toml (sẽ đè lên cài đặt trên trang Cloudflare).
- Lần đầu bấm + trên app thật, người bấm đầu tiên được đặt mật khẩu quản lý.
- Chạy thử trên máy: `npx wrangler@3 pages dev app --kv KHO` với file `.dev.vars` chứa hai biến Azure (file này không đưa vào repo).

## Nguồn dữ liệu chú âm
Cách đọc chú âm lấy từ 《重編國語辭典修訂本》 (Từ điển Quốc ngữ bản sửa đổi) của Bộ Giáo dục Đài Loan (教育部), qua bản dữ liệu mở của dự án moedict (g0v, https://github.com/g0v/moedict-data). Giấy phép CC BY-ND 3.0 Đài Loan. File `app/tu-dien/tw.txt` chỉ trích cách đọc, không sửa nội dung từ điển.

Bảng đổi chữ giản thể sang phồn thể dựng từ dữ liệu của OpenCC (https://github.com/BYVoid/OpenCC), giấy phép Apache 2.0, bản giấy phép ở `app/tu-dien/opencc-LICENSE.txt`.

Danh sách cách đọc chỉ Trung Quốc có (`DOC_TQ` trong `app/xu-ly.js`) rút từ dữ liệu Unihan của Unicode (https://www.unicode.org/charts/unihan.html), © Unicode, Inc., giấy phép Unicode License v3. Dùng để biết bính âm trong file là viết nhầm hay là cách đọc của Trung Quốc.
