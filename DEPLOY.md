# API dùng chung của EduSpace

Chỉ người quản lý hệ thống cần làm các bước bên dưới. Không đưa thông tin đăng nhập, bản sao database hoặc khóa dịch vụ lên Git. Giữ nguyên database cục bộ cho tới khi kiểm tra xong.

## Máy chủ

1. Dùng một dự án Supabase riêng, trống. Chạy SQL sau với chính tài khoản PostgreSQL dùng để chạy Django. Không đưa schema này vào danh sách schema công khai của Data API.

   ```sql
   CREATE SCHEMA IF NOT EXISTS eduspace;
   REVOKE ALL ON SCHEMA eduspace FROM PUBLIC, anon, authenticated;
   ```

2. Tạo bucket riêng tư và khóa S3 cho server. Không bật quyền đọc công khai. Lấy thông tin kết nối PostgreSQL trực tiếp hoặc session pooler, cổng 5432.
3. Trên Railway, dùng nhánh chứa Dockerfile tại thư mục gốc và tạo tên miền HTTPS cho dịch vụ. Thiết lập các biến sau trong phần quản lý secret của máy chủ và trong môi trường chuyển dữ liệu riêng ở máy nguồn. Không thêm vào frontend.

| Biến | Giá trị |
| --- | --- |
| DEBUG, USE_SQLITE, EDUSPACE_HOSTED | Lần lượt là 0, 0, 1 |
| SECRET_KEY | Chuỗi ngẫu nhiên riêng dài tối thiểu 50 ký tự |
| RAILWAY_PUBLIC_DOMAIN | Tên miền không kèm giao thức, Railway cấp khi tạo domain |
| POSTGRES_HOST, POSTGRES_PORT, POSTGRES_DB, POSTGRES_USER, POSTGRES_PASSWORD | Thông tin kết nối PostgreSQL |
| S3_ENDPOINT, S3_REGION, S3_BUCKET, S3_ACCESS_KEY, S3_SECRET_KEY | Endpoint HTTPS, khu vực, bucket và khóa S3 của Supabase |

4. Khi triển khai, container chạy migration rồi khởi động Gunicorn. Kiểm tra `/api/me/` trả JSON qua HTTPS. Nếu cơ sở dữ liệu đích đã có bản ghi EduSpace, dừng trước bước nhập dữ liệu.

## Chuyển một lần từ máy nguồn

Trong thư mục `eduspace-backend`, dùng môi trường Python riêng và cài `python -m pip install -r requirements-hosted.txt`. Ngừng ghi trên máy nguồn trong lúc sao chép. Chỉ trên máy nguồn, đặt `EDUSPACE_IMPORT_LOCAL=1` và các mật khẩu mới cho tài khoản còn dùng mật khẩu demo. Mỗi mật khẩu cần đủ 16 ký tự trở lên, khác nhau và lưu riêng. Các biến tương ứng là `TEAM_PASSWORD_ADMIN`, `TEAM_PASSWORD_GV_MINH`, `TEAM_PASSWORD_HS_AN`, `TEAM_PASSWORD_HS_BINH`, `TEAM_PASSWORD_PH_AN`, `TEAM_PASSWORD_HS_DEMO`.

Chạy `python manage.py import_team`. Lệnh đọc `local.sqlite3` và các tệp được tham chiếu trong `uploads`, giữ nguyên mã bản ghi, kiểm tra số lượng và nội dung tệp. Phiên đăng nhập không được chuyển. Nếu có lỗi, giao dịch database được hoàn tác, các tệp đã tải lên có thể còn trong bucket. Lệnh chỉ dùng đích trống và không ghi đè tệp khác nội dung.

Kiểm tra tài khoản từng vai trò, quyền đọc tệp và việc gửi bài từ một máy rồi xem trên máy khác. Sau khi chuyển, thành viên dùng chung API theo README. Các thay đổi mới trên SQLite không tự đồng bộ lên cloud.
