# Tài khoản demo EduSpace

Sau khi clone source, chạy backend và nạp dữ liệu mẫu:

```powershell
cd eduspace-backend
python manage.py migrate
python manage.py seed_eduspace
```

Mật khẩu chung: `EduSpace@2026`

| Vai trò | Email |
|---|---|
| Admin chính | admin@edu.space.vn |
| Giáo viên | gv.minh@eduspace.edu.vn |
| Học sinh | hs.an@eduspace.edu.vn |
| Học sinh | hs.binh@eduspace.edu.vn |
| Phụ huynh | ph.an@eduspace.edu.vn |
| Phòng đào tạo | pdt@eduspace.edu.vn |
| Tuyển sinh | tuyensinh@eduspace.edu.vn |

`seed_eduspace` có thể chạy nhiều lần; tài khoản đã tồn tại sẽ không bị tạo trùng.
