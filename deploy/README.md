# POSE CRM — Chạy bằng Docker Compose (local/demo)

Cấu hình trong `deploy/` (theo [DEC-46](../docs/meetings/decision-log.md#dec-46--docker-compose-cho-môi-trường-localdemo)) giúp mở toàn bộ POSE CRM (PostgreSQL 18, Backend Spring Boot, Frontend Next.js) bằng một lệnh. Cách này **bổ sung**, không thay thế `scripts/dev.ps1`, `scripts/e2e-env.ps1` hay `backend/scripts/test-postgres-v2.ps1`.

## Yêu cầu

- Docker Desktop (hoặc Docker Engine + Docker Compose v2).
- Gói dữ liệu V2 đã giải nén ngoài repo (ví dụ `D:/POSE-data/POSE_CRM_DATA_V2_FINAL`) nếu muốn nạp dữ liệu demo.

## Cổng sử dụng (chỉ bind `127.0.0.1`)

| Dịch vụ | Cổng host | Cổng container | Ghi chú |
|---|---:|---:|---|
| `db` (PostgreSQL 18.3) | `127.0.0.1:54331` | `5432` | Tránh trùng `5432`, `54329` (E2E/test) và `54330` (`dev.ps1`) |
| `backend` (Spring Boot) | `127.0.0.1:18080` | `8080` | Healthcheck `/actuator/health` (nhận 200/401 do backend chưa cài Actuator và bảo vệ mặc định), tránh trùng `8080` (`dev.ps1`) |
| `frontend` (Next.js) | `127.0.0.1:13000` | `3000` | Tránh trùng `3000` (`dev.ps1`), gọi backend qua `http://backend:8080` |

## 1. Chuẩn bị `deploy/.env`

Sao chép `deploy/.env.example` thành `deploy/.env` (file này đã nằm trong `.gitignore`, **không commit**):

```powershell
Copy-Item deploy/.env.example deploy/.env
```

Điền tối thiểu các biến sau trong `deploy/.env`:

- `POSE_DB_PASSWORD`: mật khẩu PostgreSQL cục bộ trong Docker.
- `POSE_JWT_SECRET_BASE64`: Base64 của ít nhất 32 byte ngẫu nhiên. Sinh nhanh bằng PowerShell:
  ```powershell
  $b = New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)
  ```
- `POSE_DATA_PACKAGE_DIR`: đường dẫn thư mục gói V2 đã giải nén (ví dụ `D:/POSE-data/POSE_CRM_DATA_V2_FINAL`).

## 2. Lệnh vận hành

Chạy từ thư mục gốc repo (`D:\POSE`):

```powershell
# 1. Build và khởi chạy db + backend + frontend
docker compose -f deploy/docker-compose.yml --env-file deploy/.env up -d --build

# 2. (Chạy một lần khi DB chưa có dữ liệu) Nạp gói V2 (tự kiểm SHA-256 + verify) rồi khởi động lại backend để Flyway lên V18
docker compose -f deploy/docker-compose.yml --env-file deploy/.env --profile seed run --rm seed
docker compose -f deploy/docker-compose.yml --env-file deploy/.env restart backend
```

Mở trình duyệt tại `http://localhost:13000/dang-nhap`. Dịch vụ `seed` từ chối ghi đè nếu bảng `organizations` đã có dữ liệu.

```powershell
# Tắt container (giữ lại volume dữ liệu PostgreSQL)
docker compose -f deploy/docker-compose.yml --env-file deploy/.env down

# Tắt và XÓA SẠCH volume dữ liệu (để nạp lại từ đầu)
docker compose -f deploy/docker-compose.yml --env-file deploy/.env down -v
```

## 3. Bật AI thật (tùy chọn)

Mặc định `POSE_AI_ENABLED=false`, `POSE_AI_PROVIDER=mock` (không gọi mạng, không cần khóa). Để bật AI thật trong môi trường local/demo, sửa `deploy/.env` (không commit):

- **Claude:** đặt `POSE_AI_ENABLED=true`, `POSE_AI_PROVIDER=claude` và điền `POSE_AI_API_KEY=<khóa Claude>`.
- **Gemini:** đặt `POSE_AI_ENABLED=true`, `POSE_AI_PROVIDER=gemini` và điền `POSE_AI_GEMINI_API_KEY=<khóa Gemini>`.

Sau đó áp cấu hình mới:

```powershell
docker compose -f deploy/docker-compose.yml --env-file deploy/.env up -d backend
```

## Giới hạn

- Gói backup V2 (`POSE_CRM_DB_v2_FINAL.backup`) chứa dữ liệu nền tảng 6 tổ chức và 36 tài khoản demo; **dữ liệu hội thoại demo AI-05 (`database/data/seed/w13_ai05`) chưa nằm trong gói V2**. Nếu cần hội thoại mẫu, nạp riêng theo hướng dẫn trong [docs/huong-dan-chay-local.md](../docs/huong-dan-chay-local.md).
- Chỉ phục vụ môi trường local/demo; chưa cấu hình TLS/Nginx hay triển khai production.
