# luyentiengtrung-phonthe

App hỗ trợ học viên luyện đọc tiếng Trung bằng các link học.

Trang chạy thật: https://hoctiengtrung.tuanfernel.com

## Cách app chạy
- Người quản lý bấm nút + trên app, nhập mật khẩu quản lý, dán link (OneDrive, Google Drive, Google Doc, file .docx) hoặc chọn file Word, kèm ngày, tiêu đề, ghi chú. App tự đọc bài, điền chú âm Đài Loan, thu 4 giọng, cho xem lại chữ còn nghi rồi lưu lên máy chủ.
- Ở chế độ quản lý, danh sách buổi học có nút ✏️ ở mỗi buổi: sửa ngày, tiêu đề, ghi chú; ẩn với học viên (bật lại lúc nào cũng được); nạp lại từ file gốc khi file vừa sửa chữ; xoá hẳn (có hỏi lại, xoá cả tiếng đọc đã thu). Bài mẫu có sẵn trong app cũng sửa, ẩn, xoá được.
- Học viên chỉ mở link lớp để nghe, không cần mật khẩu, không thấy nút ✏️ và không thấy buổi đang ẩn.
- App hiện từng câu: chữ Hán phồn thể, chú âm dọc bên phải mỗi chữ, bính âm dưới chữ, tiếng Việt dòng riêng. Có nút bật tắt chú âm và bính âm.
- Chạm (ngón tay hay chuột) vào chữ nào thì đọc từ chữ đó rồi đọc liền tới hết bài; chạm chỗ trống trong thẻ thì đọc riêng câu đó (đang nghe liền thì đọc tiếp). Bấm nút phát để nghe liền cả bài.
- Chữ đang đọc được tô vàng. Chọn giọng Đài Loan hoặc Bắc Kinh, nam hoặc nữ, 3 tốc độ: gom trong một nút thả xuống ở bên phải hàng cài đặt (nút ghi sẵn giọng đang dùng), để màn điện thoại dành chỗ cho bài đọc.

## Thư mục
- `app/`: trang web tĩnh (index.html, data/, audio/). Cloudflare Pages lấy đúng thư mục này.
- `cong-cu/nap-buoi.py`: công cụ nạp một buổi mới, tạo dữ liệu và file giọng đọc.
- `app/quan-ly.js`: các màn của nút + (mật khẩu, nạp bài, thu giọng Azure trên trình duyệt bằng vé ngắn hạn, xem lại, lưu) và của nút ✏️ (sửa, ẩn, nạp lại, xoá). Chỉ tải khi bấm + hay ✏️.
- `functions/api/[[duong]].js`: máy chủ nhỏ chạy trên Cloudflare Pages Functions: mật khẩu quản lý, tải file từ link, cấp vé giọng đọc, lưu, sửa, xoá bài và tiếng đọc.
- `cong-cu/thu-xu-ly.mjs`: bài kiểm tra bộ xử lý (`node cong-cu/thu-xu-ly.mjs`).
- `app/xu-ly.js`: bộ xử lý bài của app (chạy được trong trình duyệt và bằng node). Đọc file Word, tách chữ Hán, bính âm, tiếng Việt; điền chú âm theo cách đọc chuẩn Đài Loan (thanh gốc như sách, 一 là ㄧ, 不 là ㄅㄨˋ); bính âm trong file giữ nguyên, thiếu thì suy từ chú âm.
- `app/tu-dien/tw.txt`: bảng cách đọc Đài Loan, dựng bằng `cong-cu/dung-tu-dien.py`.
- `cong-cu/xu-ly-file.mjs`: chạy bộ xử lý trên một file, ra JSON cho `nap-buoi.py --json`.
- `cong-cu/them-chu-am.mjs`: điền chú âm Đài Loan vào một bài đã nạp từ trước (không đổi tiếng đọc).

```
python3 cong-cu/nap-buoi.py --nguon <link Google Doc hoặc .docx> --ngay YYYY-MM-DD --ghichu "..." --ma b2

# hoặc qua bộ xử lý mới (có chú âm Đài Loan):
node cong-cu/xu-ly-file.mjs bai.docx /tmp/bai.json
python3 cong-cu/nap-buoi.py --json /tmp/bai.json --nguon <link> --ngay YYYY-MM-DD --ghichu "..." --ma b3
```

Cần: python-docx, pypinyin, edge-tts, azure-cognitiveservices-speech, ffmpeg.

Giọng đọc: nếu máy nạp có khoá Azure Speech ở `~/.config/tapdoc/azure.env` (dòng `AZURE_SPEECH_KEY=...` và `AZURE_SPEECH_REGION=...`) thì dùng Azure chính thức; không có thì dùng dịch vụ đọc của Edge. Khoá chỉ nằm trên máy nạp, không bao giờ đưa vào repo này.

## Cài đặt trên Cloudflare (dự án Pages "hoctiengtrung")
- Kho KV gắn tên `KHO`: lưu mật khẩu quản lý (đã băm), danh sách buổi, bài và file tiếng đọc. Gói miễn phí 1 GB, mỗi buổi khoảng 8 MB, chứa được khoảng 120 buổi.
- Biến `AZURE_SPEECH_REGION` và biến bí mật `AZURE_SPEECH_KEY`. Khoá Azure chỉ nằm ở mục bí mật của Cloudflare, không bao giờ vào repo hay trang học viên.
- Không dùng wrangler.toml (sẽ đè lên cài đặt trên trang Cloudflare).
- Lần đầu bấm + trên app thật, người bấm đầu tiên được đặt mật khẩu quản lý.
- Chạy thử trên máy: `npx wrangler@3 pages dev app --kv KHO` với file `.dev.vars` chứa hai biến Azure (file này không đưa vào repo).

## Nguồn dữ liệu chú âm
Cách đọc chú âm lấy từ 《重編國語辭典修訂本》 (Từ điển Quốc ngữ bản sửa đổi) của Bộ Giáo dục Đài Loan (教育部), qua bản dữ liệu mở của dự án moedict (g0v, https://github.com/g0v/moedict-data). Giấy phép CC BY-ND 3.0 Đài Loan. File `app/tu-dien/tw.txt` chỉ trích cách đọc, không sửa nội dung từ điển.
