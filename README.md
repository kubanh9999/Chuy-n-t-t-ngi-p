# EduSpace

## Frontend chạy trên máy, API dùng chung

Khi nhóm đã có API online, vào thư mục `eduspace-frontend` và tạo tệp `.env.local` với một dòng `EDUSPACE_API_URL=https://ten-mien-cua-nhom`. Thay tên miền bằng địa chỉ HTTPS thật, bỏ phần `/api/`. Chỉ đặt URL công khai trong frontend. Xóa biến này để trở về backend local.

```sh
npm ci
npm run dev
```

Mở [trang đăng nhập](http://localhost:5173/login). Đăng nhập bằng tài khoản online được nhóm cấp. Không cần cài Python, chạy database hay tạo lại tài khoản mẫu. Xem [hướng dẫn triển khai cho người quản lý](DEPLOY.md).

Ứng dụng React và Django REST Framework. Giao diện gọi /api/ qua Vite. Dùng manage.py để chạy backend. Hai file main.py FastAPI cũ chỉ có đường dẫn kiểm tra trạng thái.

## Cài demo sau khi clone

Để đăng nhập bằng tài khoản mẫu dù máy đã có database cũ, dừng backend cũ trên cổng 8000 rồi chạy từ thư mục gốc trong PowerShell:

1. Terminal 1 chạy `.\start-demo.cmd` để chuẩn bị và chạy Django với database riêng `demo.sqlite3`. Lần đầu cần Python 3.12, Node.js 24 và npm.
2. Terminal 2 chạy `npm.cmd --prefix eduspace-frontend run dev` và mở trang đăng nhập ở địa chỉ Vite hiển thị.
3. Dùng `admin@eduspace.edu.vn` với mật khẩu `EduSpace@2026`. Các tài khoản khác có trong bảng bên dưới.

Luôn dùng `.\start-demo.cmd` nếu muốn tiếp tục làm việc trên database demo riêng. Các hướng dẫn sau sử dụng `local.sqlite3` thay cho database demo riêng.

Trên Windows, cài Python 3.12 và Node.js 24 kèm npm. Mở PowerShell ở thư mục gốc dự án và chạy một lần

```powershell
.\setup-demo.cmd
```

Lệnh cài thư viện và tạo SQLite cục bộ. Khi bảng người dùng còn trống, hệ thống thêm 6 tài khoản mẫu, lớp học, bài tập và học liệu cho 12 khối. Nếu đã có tài khoản, lệnh giữ nguyên dữ liệu và mật khẩu. Mỗi máy có dữ liệu riêng. Chỉ dùng các tài khoản này khi chạy thử trên máy cá nhân.

## Chạy EduSpace

Mở hai terminal PowerShell ở thư mục gốc dự án.

Terminal 1

```powershell
$env:USE_SQLITE="1"
.\.runtime\env\Scripts\python.exe eduspace-backend/manage.py runserver 127.0.0.1:8000
```

Terminal 2

```powershell
Set-Location eduspace-frontend
npm.cmd run dev
```

Mở [trang đăng nhập](http://localhost:5173/login). Khi thử từng vai trò, đăng xuất trước khi đổi tài khoản hoặc dùng các hồ sơ trình duyệt riêng.

| Vai trò | Email mẫu |
| --- | --- |
| Quản trị | admin@eduspace.edu.vn |
| Giáo viên | gv.minh@eduspace.edu.vn |
| Học sinh đã có bài nộp | hs.an@eduspace.edu.vn |
| Học sinh chưa nộp | hs.binh@eduspace.edu.vn |
| Học sinh trải nghiệm 12 khối | hs.demo@eduspace.edu.vn |
| Phụ huynh của An | ph.an@eduspace.edu.vn |

Mật khẩu demo là `EduSpace@2026`. Chỉ dùng seed_eduspace ở máy phát triển với dữ liệu giả. Tài liệu mẫu chỉ có nội dung trích đoạn.

## Cài thủ công thay cho setup-demo.cmd

Dùng Python 3.12, Node 24 và npm. Bỏ qua .venv cũ nằm trong backend. Từ thư mục gốc, chạy các lệnh dưới đây trên Windows.

```powershell
python -m venv .runtime/env
$python = ".\.runtime\env\Scripts\python.exe"
& $python -m pip install -r eduspace-backend/requirements.txt
$env:USE_SQLITE="1"
& $python eduspace-backend/manage.py setup_demo
npm.cmd --prefix eduspace-frontend ci
```

Sau đó dùng hai terminal như trên. Nếu dùng PostgreSQL, tạo eduspace-backend/.env theo .env.example, đặt USE_SQLITE=0 và cấu hình POSTGRES_*. Biến môi trường PowerShell ưu tiên hơn .env. Chạy migrate trên DB đã chọn. Bản nâng cấp có migration 0002. Sao lưu dữ liệu trước khi nâng cấp.

Với DB mới dùng dữ liệu thật, bỏ qua seed và chạy `python manage.py create_eduspace_admin email@example.com` trong backend với môi trường đã kích hoạt. Tài khoản này đăng nhập giao diện React. /admin/ dùng tài khoản Django riêng.

## Quy trình thử

1. Giáo viên tạo lớp có lịch, sao chép mã và tải PDF có văn bản hoặc TXT UTF-8. Giới hạn 5 MB, 100 trang PDF và 500.000 ký tự.
2. An tham gia bằng mã. Giáo viên giao bài trắc nghiệm có thời hạn và bốn lựa chọn mỗi câu.
3. An làm và nộp một lần. Máy chủ chấm đều theo số câu trên thang 10. Giáo viên có thể điều chỉnh điểm và nhận xét. Phụ huynh mở Tiến độ và Thông báo.
4. Dùng nút tải lại dashboard để xem thay đổi từ tài khoản khác. Nguy cơ cao khi điểm trung bình dưới 5 hoặc có bài quá hạn chưa nộp. Đây là quy tắc cố định. Để cập nhật khi thời gian trôi qua mà không có thao tác, lên lịch chạy `python manage.py refresh_progress` định kỳ trên máy chủ.
5. Học sinh chọn Gia sư để tra cứu theo lớp. Khi chưa cấu hình AI, hệ thống trích đoạn theo từ khóa.

## Dịch vụ tùy chọn và triển khai

- AI_CHAT_URL là URL đầy đủ của endpoint tương thích Chat Completions, AI_MODEL là tên mô hình, AI_KEY là khóa nếu cần. AI_EMBED_URL, AI_EMBED_MODEL và AI_EMBED_KEY cấu hình endpoint embeddings. Khi bật, nội dung học liệu, câu hỏi, đoạn hội thoại hoặc bài làm liên quan có thể được gửi tới dịch vụ. Chỉ sử dụng nhà cung cấp đã được phép xử lý dữ liệu này.
- Vector của tài liệu mới được chuẩn hóa và lưu JSON trong bảng DocumentChunk. Truy xuất kết hợp độ tương đồng cosine và từ khóa trong phạm vi lớp. Tải lại học liệu khi thay mô hình embedding. Chưa có chỉ mục vector riêng. Đề AI được giao ngay sau khi kiểm tra cấu trúc. Nhận xét AI được lưu khi giáo viên xác nhận. Điểm chính thức dùng đáp án và điều chỉnh của giáo viên.
- Quên mật khẩu gửi liên kết dùng một lần, hạn 15 phút. Khi DEBUG=1 mặc định đọc thư tại terminal Django. Để gửi thật, cấu hình EMAIL_BACKEND, EMAIL_HOST, EMAIL_HOST_USER, EMAIL_HOST_PASSWORD, DEFAULT_FROM_EMAIL và FRONTEND_URL.
- Khi triển khai dùng DEBUG=0, SECRET_KEY riêng, ALLOWED_HOSTS và FRONTEND_URL đúng miền HTTPS, phục vụ /api/ cùng miền với frontend. Tệp uploads chỉ được tải qua endpoint có xác thực. Không đưa DB demo, .env hay .local-key lên Git.
- Phiên được lưu phía máy chủ, cookie HttpOnly. GET /api/me/ trả user và csrf. Gửi X-CSRFToken khi POST. API danh sách cũ chỉ đọc và lọc theo quyền. Ghi qua /api/action/<operation>/, xác thực qua /api/login/, /api/logout/ và /api/reset/. /api/summary/ tổng hợp dữ liệu cho từng tài khoản, hiện chưa phân trang.

## Kiểm thử

```powershell
$env:USE_SQLITE="1"
.\.runtime\env\Scripts\python.exe eduspace-backend/manage.py test core.tests
npm.cmd --prefix eduspace-frontend run build
npm.cmd --prefix eduspace-frontend run lint
```

## Gia sư hội thoại cục bộ

Trên máy demo đã có llama.cpp b13721 và Qwen3-0.6B-Q4_K_M trong .runtime. Sau khi khởi động lại máy, chạy ` .\start-tutor.ps1 ` tại thư mục gốc trước khi mở trang Chat với AI. Chỉ chạy một lần mỗi phiên máy. Dịch vụ lắng nghe tại 127.0.0.1:18081. Không đưa cổng này ra mạng.

Trên máy khác, giải nén bản CPU Windows của llama.cpp vào .runtime/llama và lưu mô hình GGUF thành .runtime/tutor.gguf. Các tệp này không nằm trong Git. Thêm vào eduspace-backend/.env và khởi động lại Django.

```dotenv
AI_CHAT_URL=http://127.0.0.1:18081/v1/chat/completions
AI_MODEL=eduspace-tutor
AI_LOCAL_QWEN=1
```

Hội thoại sử dụng tối đa 10 tin nhắn gần nhất trong 2.600 ký tự theo tài khoản và lớp. Mô hình nhỏ có thể trả lời sai. Khi đổi sang nhà cung cấp khác, bỏ AI_LOCAL_QWEN và cân nhắc quyền riêng tư trước khi gửi dữ liệu ra ngoài.

## Dữ liệu mẫu theo khối

Sau khi migrate và chạy seed_eduspace trong môi trường demo, chạy thêm `python manage.py seed_school` trong thư mục backend. Đăng nhập bằng hs.demo@eduspace.edu.vn với mật khẩu demo để xem 12 lớp. Chọn Chi tiết lớp học → Vào môn học → Bài tập hoặc Học liệu. Mỗi môn có một bài tự luận hạn 30 ngày tính từ lần tạo đầu tiên và một phiếu học tập TXT. Tài liệu nằm trong uploads/materials. Các bài do giáo viên tạo mới cần chọn lớp và môn. Dữ liệu là ví dụ tự soạn để thử ứng dụng.
