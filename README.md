# NEXUS — AI Chat Platform

NEXUS là ứng dụng chat AI chạy bằng React + Vite ở frontend và FastAPI ở backend.

## Cấu trúc

- `frontend/`: giao diện chat, lịch sử, dự án, thư viện, hồ sơ, bộ nhớ cục bộ, tùy chỉnh giao diện và Theme Store.
- `backend/`: API chat và adapter cho MOCK, Gemini, Ollama, OpenAI-compatible.

## Yêu cầu

- Node.js 18+ (khuyến nghị Node.js 20 LTS hoặc 22).
- Python 3.10+.

## Chạy trên Android/Termux

Mở hai phiên Termux.

### 1. Backend

```bash
cd ~/projects/ai-platform-starter/backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

Nếu đã có `backend/.env`, giữ nguyên tệp đó. Nếu chưa có, sao chép `.env.example` thành `.env` rồi chỉnh `AI_PROVIDER` và khóa API phù hợp.

```bash
uvicorn app.main:app --host 0.0.0.0 --port 8001
```

Kiểm tra:

```bash
curl http://127.0.0.1:8001/api/health
```

### 2. Frontend

```bash
cd ~/projects/ai-platform-starter/frontend
npm install
```

Nếu chưa có `frontend/.env`, tạo từ mẫu:

```bash
cp .env.example .env
```

Chạy giao diện:

```bash
npm run dev -- --host 0.0.0.0
```

Mở `http://127.0.0.1:5173` trên cùng thiết bị.

## Nhà cung cấp AI

Trong `backend/.env`:

- `AI_PROVIDER=mock`: kiểm tra giao diện và API, không gọi mô hình AI thật.
- `AI_PROVIDER=gemini`: cần `GEMINI_API_KEY`.
- `AI_PROVIDER=ollama`: cần Ollama đang chạy và có model tương ứng.
- `AI_PROVIDER=openai_compatible`: cần `OPENAI_BASE_URL`, `OPENAI_API_KEY`, `OPENAI_MODEL`.

Sau khi sửa `.env`, khởi động lại backend.

## Ghi chú dữ liệu và giới hạn hiện tại

- Lịch sử chat, theme, hồ sơ, ghi chú bộ nhớ, danh sách dự án và danh sách tệp được lưu trong `localStorage` của trình duyệt hiện tại; chưa đồng bộ tài khoản/cloud.
- Thư viện hiện chỉ lưu metadata (tên, loại, dung lượng) của tệp; chưa tải nội dung tệp lên backend hoặc gửi tệp vào mô hình AI.
- Bộ nhớ hiện là ghi chú do người dùng tự quản lý; chưa được tự động chèn vào prompt.
- Các dự án hiện là mục tổ chức cục bộ; chưa liên kết hội thoại vào dự án.
