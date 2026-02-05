# 🎓 AI Study Buddy
> **Trợ lý học tập thông minh sử dụng Google Gemini AI**

Project **AI Study Buddy** là một ứng dụng web giúp sinh viên tự động hóa việc ôn tập. Bạn chỉ cần tải tài liệu lên (PDF, Docx), AI sẽ đọc hiểu, tóm tắt ý chính và tạo ra các bài trắc nghiệm (Quiz) để kiểm tra kiến thức ngay lập tức.

![Demo](https://via.placeholder.com/800x400?text=AI+Study+Buddy+Interface)

---

## ✨ Tính năng nổi bật

- 📥 **Hỗ trợ đa định dạng**: Đọc tốt file PDF và Word (.docx).
- 📝 **Tóm tắt thông minh**: Rút trích các định nghĩa, khái niệm quan trọng dưới dạng Markdown dễ đọc.
- 🧩 **Tạo Quiz tự động**: Sinh ra bộ câu hỏi trắc nghiệm khách quan từ nội dung tài liệu.
- ⚡ **Tốc độ cao**: Sử dụng mô hình `gemini-flash` cho phản hồi cực nhanh.
- 🎨 **Giao diện hiện đại**: Thiết kế Glassmorphism, Responsive và thân thiện người dùng.

---

## 🛠️ Cài đặt & Chạy (Localhost)

### 1. Yêu cầu hệ thống
- **Python**: Phiên bản 3.9 trở lên.
- **Git** (Tùy chọn).
- **Google API Key**: [Lấy tại Google AI Studio](https://aistudio.google.com/app/apikey).

### 2. Các bước cài đặt

**Bước 1: Clone hoặc tải project về**
```bash
git clone https://github.com/your-username/ai-study-buddy.git
cd ai-study-buddy
```

**Bước 2: Cài đặt thư viện phụ thuộc**
```bash
pip install -r requirements.txt
```

**Bước 3: Cấu hình API Key**
- Mở file `.env` (hoặc tạo mới nếu chưa có).
- Dán Key của bạn vào:
```ini
GEMINI_API_KEY=AIzaSyDxxxxxxxxxxxxxxxxxxxxxxxx
```

**Bước 4: Chạy Server**
```bash
python main.py
```
> Server sẽ khởi chạy tại: `http://127.0.0.1:8000`

---

## 📂 Cấu trúc dự án

```plaintext
ai-study-buddy/
├── core/
│   ├── ai_logic.py      # Logic gọi Google Gemini API & Prompt Engineering
│   └── file_handler.py  # Xử lý đọc text từ file PDF/Docx
├── uploads/             # Thư mục chứa file tạm (được tạo tự động)
├── static/              # Chứa file giao diện (HTML/CSS/JS)
├── main.py              # Backend Server (FastAPI)
├── requirements.txt     # Danh sách thư viện Python
├── .env                 # Bảo mật API Key
└── README.md            # Tài liệu hướng dẫn
```

---

## 💡 Hướng dẫn sử dụng
1. Truy cập `http://127.0.0.1:8000/static/index.html`.
2. Kéo thả file bài giảng vào ô "Upload".
3. Chờ vài giây để AI xử lý.
4. Xem **Tóm tắt** ở cột trái và làm **Trắc nghiệm** ở cột phải.
5. Nhấn nút "Tải lại" nếu muốn ôn tập bài khác.

---

## 🐛 Khắc phục lỗi thường gặp

**Lỗi: `Quota exceeded (429)`**
- Nguyên nhân: Bạn đang dùng gói miễn phí và gửi quá nhiều yêu cầu hoặc file quá dài.
- Khắc phục: Chờ 60 giây và thử lại. Hệ thống đã được tối ưu để cắt ngắn file xuống 6000 ký tự giúp giảm lỗi này.

**Lỗi: `File not found / Unsupported format`**
- Chỉ hỗ trợ file `.pdf` và `.docx`. Các file ảnh scan chưa được hỗ trợ OCR.

---

Made with ❤️ by [Your Name] & Antigravity
