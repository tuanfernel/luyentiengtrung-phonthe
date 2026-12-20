# luyentiengtrung-phonthe

App hỗ trợ học viên luyện đọc tiếng Trung bằng các link học.

Trang chạy thật: https://hoctiengtrung.tuanfernel.com

## Cách app chạy
- Thầy gắn link Google Doc (hoặc file .docx) của mỗi buổi học, kèm ngày và ghi chú.
- App hiện từng câu: chữ Hán phồn thể, bính âm trên từng chữ, nghĩa tiếng Việt.
- Bấm vào một câu để nghe câu đó, hoặc bấm nút phát để nghe liền cả bài.
- Chữ đang đọc được tô vàng. Chọn giọng Đài Loan hoặc Bắc Kinh, nam hoặc nữ, 3 tốc độ.

## Thư mục
- `app/`: trang web tĩnh (index.html, data/, audio/). Cloudflare Pages lấy đúng thư mục này.
- `cong-cu/nap-buoi.py`: công cụ nạp một buổi mới, tạo dữ liệu và file giọng đọc.

```
python3 cong-cu/nap-buoi.py --nguon <link Google Doc hoặc .docx> --ngay YYYY-MM-DD --ghichu "..." --ma b2
```

Cần: python-docx, pypinyin, edge-tts, azure-cognitiveservices-speech, ffmpeg.

Giọng đọc: nếu máy nạp có khoá Azure Speech ở `~/.config/tapdoc/azure.env` (dòng `AZURE_SPEECH_KEY=...` và `AZURE_SPEECH_REGION=...`) thì dùng Azure chính thức; không có thì dùng dịch vụ đọc của Edge. Khoá chỉ nằm trên máy nạp, không bao giờ đưa vào repo này.
