# Sample NestJS API

Backend mẫu viết bằng NestJS, sử dụng MongoDB, Redis, JWT trong HTTP-only cookie, đăng nhập Google, phân quyền theo role và upload ảnh lên Cloudinary.

## Công nghệ chính

- NestJS 11
- MongoDB + Mongoose
- Redis + ioredis
- Passport JWT
- Google ID Token
- Cloudinary + Sharp
- Class Validator
- NestJS Throttler

## Cấu trúc project

```text
src/
├── configs/                  # Cấu hình MongoDB, Redis và JWT
├── core/
│   ├── cloudinary/          # Provider và service Cloudinary
│   ├── decorator/           # @Public() và @Roles()
│   ├── enum/                # Role, auth provider
│   ├── guards/              # Access token, refresh token, role
│   ├── interfaces/          # Kiểu request và JWT payload
│   └── strategies/          # Passport JWT strategies
├── routes/
│   ├── auth/                # Google login, refresh, logout
│   ├── upload/              # Upload và xóa ảnh
│   └── user/                # User schema và service
├── utils/
│   └── encryption.ts        # AES-256-GCM và blind index HMAC
├── app.module.ts            # Root module
└── main.ts                  # Bootstrap, validation, CORS, cookie
```

Trong mỗi feature:

- `*.module.ts`: khai báo dependency của feature.
- `*.controller.ts`: khai báo endpoint, đọc request và trả response.
- `*.service.ts`: xử lý nghiệp vụ và truy cập dữ liệu.
- `dto/`: validate dữ liệu client gửi lên.
- `schema/`: định nghĩa MongoDB document.

## Cài đặt

Yêu cầu:

- Node.js phù hợp với NestJS 11
- MongoDB
- Redis
- Tài khoản Cloudinary nếu sử dụng API ảnh
- Google OAuth Android Client ID

```bash
npm install
```

Không bắt buộc cài Nest CLI toàn cục vì các script đã dùng CLI trong `node_modules`.

### Chạy MongoDB

Có thể dùng MongoDB local hoặc MongoDB Atlas. Ví dụ URI local:

```text
mongodb://localhost:27017/sample_nestjs
```

### Chạy Redis bằng Docker

Tạo container lần đầu:

```bash
docker run -d --name sample-redis -p 6379:6379 redis:latest
```

Các lần sau:

```bash
docker start sample-redis
```

Project cũng hỗ trợ Redis cloud dùng URL có password và TLS.

## Biến môi trường

Tạo file `.env` tại thư mục gốc:

```env
PORT=3000

MONGO_URI=mongodb://localhost:27017/sample_nestjs
REDIS_URL=redis://localhost:6379

JWT_SECRET=replace_with_a_long_random_secret
JWT_ACCESS_SECRET=replace_with_a_different_access_secret
JWT_REFRESH_SECRET=replace_with_a_different_refresh_secret

GOOGLE_ANDROID_CLIENT_ID=your_android_client_id.apps.googleusercontent.com

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

USER_ENCRYPTION_KEY=replace_with_a_base64_encoded_32_byte_key
USER_INDEX_KEY=replace_with_a_long_random_secret
```

Ý nghĩa:

| Biến                       | Mục đích                                                  |
| -------------------------- | --------------------------------------------------------- |
| `PORT`                     | Cổng HTTP, mặc định là `3000`.                            |
| `MONGO_URI`                | MongoDB connection string.                                |
| `REDIS_URL`                | Redis URL dùng cho token và rate limit.                   |
| `JWT_SECRET`               | Secret mặc định của `JwtModule`.                          |
| `JWT_ACCESS_SECRET`        | Ký và xác thực access token.                              |
| `JWT_REFRESH_SECRET`       | Ký và xác thực refresh token.                             |
| `GOOGLE_ANDROID_CLIENT_ID` | Audience dùng để xác minh Google ID token từ Android.     |
| `CLOUDINARY_*`             | Credential dùng để upload/xóa ảnh.                        |
| `USER_ENCRYPTION_KEY`      | Khóa AES-256-GCM, phải giải mã base64 thành đúng 32 byte. |
| `USER_INDEX_KEY`           | Khóa HMAC-SHA-256 dùng tạo blind index cho Google ID.     |

Tạo khóa mã hóa:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Tạo một secret khác cho `USER_INDEX_KEY`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Không commit `.env`. Không thay hoặc làm mất `USER_ENCRYPTION_KEY` khi database đã có dữ liệu mã hóa. Nếu đổi `USER_INDEX_KEY`, các `googleIdHash` cũ phải được tạo lại.

## Chạy project

```bash
# Development, tự reload
npm run start:dev

# Build TypeScript
npm run build

# Chạy source đã build
npm run start:prod

# Unit test
npm test

# E2E test
npm run test:e2e

# Lint
npm run lint
```

Server mặc định chạy tại `http://localhost:3000`. Project hiện không đặt global prefix, vì vậy endpoint bắt đầu trực tiếp bằng `/auth`, `/images`,...

## Validation, CORS và rate limit

`main.ts` bật `ValidationPipe` toàn cục:

```ts
new ValidationPipe({
  whitelist: true,
  transform: true,
});
```

- Field không có trong DTO sẽ bị loại bỏ.
- Decorator trong `class-validator` kiểm tra dữ liệu đầu vào.
- `transform: true` cho phép chuyển dữ liệu sang type của DTO khi có thể.

CORS hiện dùng:

```ts
{
  origin: true,
  credentials: true,
}
```

Khi deploy production nên giới hạn `origin` về domain frontend cụ thể.

Rate limit được áp dụng toàn cục qua `ThrottlerGuard`:

- Tối đa 3 request mỗi giây.
- Tối đa 100 request mỗi phút.
- Counter được lưu trong Redis.

## Luồng xác thực

### 1. Google login

Client Android lấy Google ID token rồi gọi:

```http
POST /auth/google
Content-Type: application/json

{
  "idToken": "<google-id-token>"
}
```

Backend:

1. Xác minh token bằng `GOOGLE_ANDROID_CLIENT_ID`.
2. Tìm user qua blind index của Google ID.
3. Tạo user nếu chưa tồn tại.
4. Tạo access token và refresh token.
5. Ghi hai token vào HTTP-only cookie.

Response:

```json
{
  "success": true
}
```

Cookie hiện có cấu hình:

| Cookie         | Thời hạn | Thuộc tính                             |
| -------------- | -------- | -------------------------------------- |
| `accessToken`  | 5 phút   | `httpOnly`, `secure`, `sameSite: none` |
| `refreshToken` | 1 giờ    | `httpOnly`, `secure`, `sameSite: none` |

Client phải gửi request với credentials, ví dụ:

```ts
await fetch('https://api.example.com/images', {
  credentials: 'include',
});
```

Do cookie đang có `secure: true`, trình duyệt chỉ gửi cookie qua HTTPS. Khi phát triển web qua HTTP local cần điều chỉnh cấu hình cookie theo môi trường.

### 2. Access token

Access token chứa:

```ts
{
  sub: string; // MongoDB user ID
  email: string;
  role: string;
}
```

`JwtStrategy` chỉ đọc access token từ cookie `accessToken`; hiện không đọc header `Authorization: Bearer`.

Khi token hợp lệ, Passport gắn payload vào `request.user`. Strategy cũng kiểm tra Redis; access token đã bị blacklist sẽ nhận `401 Unauthorized`.

### 3. Refresh token

Khi access token hết hạn:

```http
POST /auth/refresh
Cookie: refreshToken=<token>
```

`RefreshTokenGuard`:

- Đọc cookie `refreshToken`.
- Xác minh bằng `JWT_REFRESH_SECRET`.
- Gắn payload vào `request.user`.
- Xóa cookie auth nếu token không hợp lệ.

Service còn kiểm tra refresh token có tồn tại trong Redis hay không. Nếu hợp lệ, server phát access token mới và cập nhật cookie `accessToken`.

### 4. Logout

```http
POST /auth/logout
Cookie: accessToken=<token>; refreshToken=<token>
```

Logout:

- Thêm access token vào blacklist Redis cho tới khi token hết hạn.
- Xóa refresh token khỏi Redis.
- Xóa hai cookie trên response.

## Cách dùng guard

### `JwtAuthGuard`

Dùng để bảo vệ endpoint bằng access token:

```ts
@UseGuards(JwtAuthGuard)
@Get('profile')
getProfile(@Req() req: Request) {
  return req.user;
}
```

Bảo vệ toàn controller:

```ts
@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrderController {}
```

Lưu ý: `JwtAuthGuard` hiện không phải global guard. Route không gắn guard sẽ không yêu cầu đăng nhập.

### `@Public()`

`@Public()` cho phép bỏ qua `JwtAuthGuard` khi guard được gắn ở controller:

```ts
@Controller('articles')
@UseGuards(JwtAuthGuard)
export class ArticleController {
  @Public()
  @Get()
  findAll() {
    return [];
  }

  @Post()
  create() {
    // Endpoint này vẫn cần access token.
  }
}
```

Nếu controller/route không dùng `JwtAuthGuard`, `@Public()` không tạo thêm tác dụng vì endpoint vốn đã public.

### `RefreshTokenGuard`

Guard này chỉ dùng cho endpoint cấp lại access token:

```ts
@Post('refresh')
@UseGuards(RefreshTokenGuard)
refresh(@Req() req: Request) {
  return req.user;
}
```

Không dùng refresh token để bảo vệ API nghiệp vụ.

## Role và phân quyền

Role được định nghĩa tại `src/core/enum/roles.enum.ts`:

```ts
export enum Role {
  User = 'USER',
  Admin = 'ADMIN',
}
```

User tạo qua Google hiện được gán role `user`. Role được giải mã trước khi ghi vào JWT. `RolesGuard` chuẩn hóa role thành chữ hoa nên `user` khớp với `Role.User`.

Để giới hạn endpoint theo role, phải dùng đồng thời:

1. `JwtAuthGuard` để xác thực và tạo `request.user`.
2. `RolesGuard` để kiểm tra role trong payload.
3. `@Roles(...)` để khai báo role được phép.

Ví dụ chỉ admin:

```ts
import { Controller, Delete, Param, UseGuards } from '@nestjs/common';
import { Roles } from 'src/core/decorator/roles.decorator';
import { Role } from 'src/core/enum/roles.enum';
import { JwtAuthGuard } from 'src/core/guards/jwt-auth.guard';
import { RolesGuard } from 'src/core/guards/roles.guard';

@Controller('admin/users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AdminUserController {
  @Delete(':id')
  @Roles(Role.Admin)
  remove(@Param('id') id: string) {
    return { id };
  }
}
```

Cho phép nhiều role:

```ts
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.Admin, Role.User)
@Get()
findAll() {}
```

`RolesGuard` dùng điều kiện OR: user chỉ cần có một role nằm trong `@Roles(...)`.

Các lỗi cấu hình thường gặp:

- Chỉ dùng `@Roles()` nhưng quên `RolesGuard`: metadata role không được kiểm tra.
- Dùng `RolesGuard` nhưng quên `JwtAuthGuard`: `request.user` không tồn tại và request bị từ chối.
- Dùng string tùy ý thay vì enum `Role`: dễ sai chữ hoa/chữ thường hoặc sai tên role.

Muốn thêm role:

```ts
export enum Role {
  User = 'USER',
  Admin = 'ADMIN',
  Manager = 'MANAGER',
}
```

Sau đó dùng `@Roles(Role.Manager)`. Đồng thời phải đảm bảo role tương ứng được gán cho user và đưa vào JWT.

## API hiện có

| Method   | Endpoint               | Auth           | Input                       | Mô tả                           |
| -------- | ---------------------- | -------------- | --------------------------- | ------------------------------- |
| `POST`   | `/auth/google`         | Public         | JSON `{ "idToken": "..." }` | Đăng nhập hoặc tạo user Google. |
| `POST`   | `/auth/refresh`        | Refresh cookie | Cookie `refreshToken`       | Cấp access token mới.           |
| `POST`   | `/auth/logout`         | Access cookie  | Cookie auth                 | Blacklist/xóa token và cookie.  |
| `POST`   | `/images`              | Access cookie  | Multipart field `image`     | Upload một ảnh, tối đa 10 MB.   |
| `DELETE` | `/images?publicId=...` | Access cookie  | Query `publicId`            | Xóa ảnh thuộc user hiện tại.    |

`UserController` hiện được bảo vệ bởi `JwtAuthGuard` nhưng chưa khai báo endpoint.

### Upload ảnh

Ví dụ:

```bash
curl -X POST http://localhost:3000/images \
  --cookie "accessToken=<token>" \
  -F "image=@avatar.jpg"
```

Quy tắc:

- Chỉ nhận MIME type bắt đầu bằng `image/`.
- Tối đa một file, kích thước 10 MB.
- Sharp tự xoay ảnh, giới hạn tối đa 4096 x 4096 và chuyển sang WebP quality 80.
- Ảnh được lưu trong folder riêng được tạo từ hash của user ID.
- User chỉ được xóa ảnh trong folder của chính mình.

## Dữ liệu user và bảo mật

User document hiện gồm:

| Field          | Cách lưu                                          |
| -------------- | ------------------------------------------------- |
| `username`     | Plain text, có index để query.                    |
| `email`        | Plain text, unique để query trực tiếp.            |
| `role`         | Mã hóa AES-256-GCM, mặc định không select.        |
| `authProvider` | Mã hóa AES-256-GCM, mặc định không select.        |
| `avatar`       | Mã hóa AES-256-GCM, mặc định không select.        |
| `googleIdHash` | Blind index HMAC-SHA-256, unique và không select. |

`email` và `username` không còn hash/mã hóa. Không thêm lại `emailHash` hoặc `usernameHash` vào query mới.

Khi cần đọc field có `select: false`:

```ts
const user = await this.userModel.findById(id).select('+role +authProvider');
```

Sau đó mới giải mã field cần thiết bằng `decryptData`.

Nếu database được tạo từ schema cũ, cần migration dữ liệu cũ và xóa index MongoDB của `emailHash`/`usernameHash`; chỉ xóa field khỏi Mongoose schema không tự động xóa index đã tồn tại trong database.

## Thêm một feature mới

Ví dụ tạo feature `orders`:

```bash
npx nest generate module routes/orders
npx nest generate controller routes/orders
npx nest generate service routes/orders
```

Sau đó:

1. Khai báo schema/DTO nếu cần.
2. Đặt nghiệp vụ trong service.
3. Khai báo endpoint trong controller.
4. Gắn `JwtAuthGuard` cho API cần đăng nhập.
5. Gắn thêm `RolesGuard` và `@Roles()` cho API cần phân quyền.
6. Import module vào `AppModule` nếu Nest CLI chưa tự thêm.
7. Thêm test cho behavior mới.

## Lưu ý production

- Giới hạn CORS về đúng frontend origin.
- Dùng HTTPS vì auth cookie có `secure: true`.
- Không log Google token, JWT, cookie hoặc secret.
- Dùng secret riêng, đủ mạnh cho access token và refresh token.
- Thiết lập backup MongoDB và Redis phù hợp.
- Kiểm tra Cloudinary upload preset/quota.
- Thiết lập migration khi thay schema hoặc index.
- Nếu hỗ trợ cả Web và Android Google login, xác minh token với đúng danh sách audience thay vì dùng nhầm một Client ID.
