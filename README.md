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

Cần: python-docx, pypinyin, edge-tts, ffmpeg.

Giọng đọc hiện là bản thử (dịch vụ đọc của Edge). Giọng nam Đài Loan đôi khi không đọc được một số câu do lỗi phía máy chủ giọng.
