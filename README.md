# Sample NestJS Structure

Tài liệu này mô tả cấu trúc và cách chạy project dành cho người mới làm quen với NestJS.

## 0. Cài đặt NestJS CLI

Cài Nest CLI:

```bash
npm install -g @nestjs/cli
```

## 1. Cấu trúc project

```text
src/
├── configs/       # Cấu hình database, JWT, Redis...
├── core/          # Guard, strategy, decorator, interface và logic dùng chung
├── routes/        # Các module và endpoint của ứng dụng
├── utils/         # Hàm tiện ích như mã hóa mật khẩu...
├── app.module.ts  # Module gốc của ứng dụng
└── main.ts        # Nơi khởi tạo và chạy server
```

- `configs`: chứa các cấu hình của dự án nếu có.
- `core`: chứa các thành phần dùng chung hoặc logic riêng, thường gồm guard, strategy, decorator, interface... NestJS cũng có middleware nhưng project hiện chưa dùng middleware riêng.
- `routes`: chứa code endpoint, chia theo chức năng như `auth`, `user`, `upload`, `admin`.
- `utils`: chứa các hàm tiện ích khác, ví dụ mã hóa và kiểm tra mật khẩu.
- `app.module.ts`: nơi khai báo các module và thành phần dùng cho toàn dự án. Khi tạo module mới, thông thường cần import module đó tại đây.
- `main.ts`: nơi tạo server, cấu hình validation, CORS, cookie và port.

## 2. Redis

Project dùng Redis để lưu refresh token, blacklist access token và dữ liệu rate limit.

Cài Docker Desktop rồi chạy lệnh sau **một lần** trong CMD hoặc terminal:

```bash
docker run -d --name redis -p 6379:6379 redis:latest
```

Ở những lần sau, mở Docker Desktop và khởi động lại container `redis`, hoặc chạy:

```bash
docker start redis
```

Có thể dùng cách cài Redis khác miễn là Redis chạy được và URL kết nối đúng. Có thể cài thêm **Redis Insight** để xem và quản lý dữ liệu bằng giao diện.

## 3. Module, Controller và Service

NestJS có ba thành phần chính khi viết API:

- **Module**: gom các thành phần liên quan thành một chức năng.
- **Controller**: nhận request, khai báo endpoint và trả response.
- **Service**: chứa phần lớn business logic và thao tác dữ liệu.

Trong decorator `@Module()` thường có:

- `imports`: import module khác hoặc module cấu hình như database/schema.
- `controllers`: khai báo controller thuộc module.
- `providers`: khai báo service hoặc provider thuộc module.
- `exports`: export provider/module để module khác có thể sử dụng.

Example: ![alt text](image.png)

## 4. Constructor trong Controller và Service

Constructor được dùng để NestJS dependency injection các thành phần cần thiết:

```ts
constructor(private readonly userService: UserService) {}
```

- Trong controller: thường inject service để xử lý nghiệp vụ.
- Trong service: thường inject model, service khác, Redis, `ConfigService`...
- Vẫn có thể inject model trực tiếp trong controller, nhưng nên để thao tác dữ liệu và business logic trong service để code dễ quản lý.

## 5. DTO

DTO (Data Transfer Object) dùng để định nghĩa và kiểm tra cấu trúc dữ liệu client gửi lên controller. Project đã bật `ValidationPipe`, vì vậy DTO có thể giúp loại bỏ field không được khai báo, validate và chuyển đổi dữ liệu đầu vào.

```ts
export class LoginDto {
  email: string;
  password: string;
}
```

## 6. Config và biến môi trường

Thư mục `src/configs` dùng để gom cấu hình của project. Có thể ánh xạ các biến trong `.env` thành tên dễ gọi qua `ConfigService`; việc này không bắt buộc nhưng giúp quản lý cấu hình rõ ràng hơn.

Example:

![alt text](image-2.png)

## 7. Guard

Guard có nét giống middleware nhưng được thiết kế để quyết định request có được phép đi tiếp hay không. Guard có thể áp dụng cho một endpoint, một controller hoặc toàn bộ ứng dụng.

Trong project này:

- `JwtAuthGuard`: kiểm tra access token.
- `RefreshAuthGuard`: kiểm tra refresh token.
- `RolesGuard`: kiểm tra quyền theo role.
- `ThrottlerGuard`: giới hạn số lượng request và được áp dụng toàn cục.

```ts
@UseGuards(RefreshAuthGuard)
@Post('refresh')
refresh() {}
```

## 8. Upload file với `UseInterceptors`

`UseInterceptors` kết hợp với interceptor upload để nhận và xử lý file media. Bên dưới NestJS vẫn sử dụng Multer:

```ts
@UseInterceptors(FileInterceptor('file'))
```

Project còn dùng Cloudinary và Sharp để lưu trữ hoặc xử lý ảnh.

## 9. Public API

Nếu một API cho phép mọi người truy cập mà không cần authentication, dùng decorator:

```ts
@Public()
@Get()
findAll() {}
```

`@Public()` chỉ có tác dụng khi authentication guard đọc metadata `isPublic`. Project đã có phần xử lý này trong `JwtAuthGuard`.

## 10. Tìm hiểu thêm

Các phần còn lại có thể đọc trong [tài liệu NestJS](https://docs.nestjs.com/), tìm kiếm thêm hoặc hỏi AI.

## 11. Cài đặt và chạy project

```bash
# Cài package
npm install

# Chạy development và tự reload khi code thay đổi
npm run start:dev
```

Các lệnh khác:

```bash
npm start          # Chạy NestJS bình thường, không watch
npm run build      # Build source vào thư mục dist
npm run start:prod # Chạy bản đã build ở chế độ production
```

Hiện tại khi phát triển chỉ cần dùng `npm run start:dev`.

## 12. Cấu hình file `.env`

Tạo file `.env` ở thư mục gốc và điền:

```env
# Port server
PORT=3000

# MongoDB local
MONGO_URI=mongodb://localhost:27017/sample_nestjs

# Hoặc dùng connection string MongoDB Atlas
# MONGO_URI=mongodb+srv://<username>:<password>@<cluster>/<database>

# Khóa bí mật dài và ngẫu nhiên dùng để ký JWT
JWT_SECRET=replace_with_a_long_random_secret

# Đã được khai báo để mở rộng; logic hiện tại vẫn dùng JWT_SECRET
JWT_ACCESS_SECRET=replace_with_an_access_token_secret
JWT_REFRESH_SECRET=replace_with_a_refresh_token_secret

# Lấy từ Cloudinary Console
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Redis local bằng Docker
REDIS_URL=redis://localhost:6379

# OAuth 2.0 Web Client ID từ Google Cloud Console
GOOGLE_CLIENT_ID=your_google_web_client_id.apps.googleusercontent.com

# Khóa AES-256-GCM: đúng 32 byte được mã hóa base64
USER_ENCRYPTION_KEY=replace_with_a_base64_32_byte_key

# Khóa bí mật dùng tạo blind index HMAC-SHA-256
USER_INDEX_KEY=replace_with_a_random_secret
```

- `PORT`: cổng server; mặc định là `3000`.
- `MONGO_URI`: địa chỉ kết nối MongoDB local hoặc MongoDB Atlas.
- `JWT_SECRET`: khóa project đang dùng để ký và xác thực access/refresh token.
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`: đã có trong config nhưng logic token hiện chưa dùng riêng.
- `CLOUDINARY_*`: thông tin tài khoản Cloudinary cho chức năng upload.
- `REDIS_URL`: URL Redis. Nếu dùng dịch vụ cloud như Upstash, thay bằng URL do dịch vụ cung cấp.
- `GOOGLE_CLIENT_ID`: OAuth 2.0 Client ID loại **Web application** trong Google Cloud Console. Giá trị này phải khớp với `audience` của Google ID token client gửi tới `POST /auth/google`.
- `USER_ENCRYPTION_KEY`: khóa AES-256-GCM dùng mã hóa dữ liệu user. Chuỗi base64 phải giải mã thành đúng 32 byte.
- `USER_INDEX_KEY`: khóa bí mật dùng tạo blind index để truy vấn user mà không lưu dữ liệu gốc dạng plaintext.

Tạo riêng hai khóa ngẫu nhiên bằng Node.js:

```bash
# Dùng output đầu tiên cho USER_ENCRYPTION_KEY
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"

# Chạy lại và dùng output thứ hai cho USER_INDEX_KEY
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Không dùng chung một giá trị cho hai khóa. Không đổi hoặc làm mất `USER_ENCRYPTION_KEY` sau khi đã lưu user vì dữ liệu cũ sẽ không thể giải mã. Nếu đổi `USER_INDEX_KEY`, toàn bộ blind index hiện có phải được tạo lại.

Không commit file `.env` chứa thông tin thật lên Git. Sau khi MongoDB và Redis đã chạy, dùng `npm run start:dev` để khởi động project.

---

# English Version

This document explains the project structure and how to run it for developers who are new to NestJS.

## 0. Install the NestJS CLI

Install the NestJS CLI globally:

```bash
npm install -g @nestjs/cli
```

## 1. Project structure

```text
src/
├── configs/       # Database, JWT, Redis, and other configurations
├── core/          # Guards, strategies, decorators, interfaces, and shared logic
├── routes/        # Application modules and API endpoints
├── utils/         # Utility functions such as password hashing
├── app.module.ts  # Root module of the application
└── main.ts        # Application bootstrap and server setup
```

- `configs`: contains the project's configuration files.
- `core`: contains shared components and project-specific logic, usually guards, strategies, decorators, and interfaces. NestJS also supports middleware, but this project currently has no custom middleware.
- `routes`: contains endpoint code grouped by feature, such as `auth`, `user`, `upload`, and `admin`.
- `utils`: contains utility functions, such as password hashing and comparison.
- `app.module.ts`: declares the modules and components used throughout the application. New modules normally need to be imported here.
- `main.ts`: creates the server and configures validation, CORS, cookies, and the application port.

## 2. Redis

This project uses Redis to store refresh tokens, blacklisted access tokens, and rate-limit data.

Install Docker Desktop, then run the following command **once** in CMD or a terminal:

```bash
docker run -d --name redis -p 6379:6379 redis:latest
```

For future use, open Docker Desktop and start the `redis` container again, or run:

```bash
docker start redis
```

You may use another Redis installation method as long as Redis is running and the connection URL is correct. You can also install **Redis Insight** to view and manage the data through a GUI.

## 3. Module, Controller, and Service

A NestJS API commonly consists of three main components:

- **Module**: groups related components into one feature.
- **Controller**: receives requests, declares endpoints, and returns responses.
- **Service**: contains most of the business logic and data operations.

The `@Module()` decorator commonly contains:

- `imports`: imports other modules or configuration modules such as a database or schema.
- `controllers`: declares the controllers that belong to the module.
- `providers`: declares the services or providers that belong to the module.
- `exports`: exports providers or modules so that other modules can use them.

Example: 

![alt text](readme-res/image.png)

## 4. Constructors in Controllers and Services

Constructors are used by NestJS to inject the required dependencies:

```ts
constructor(private readonly userService: UserService) {}
```

- In a controller: usually injects services that handle business logic.
- In a service: usually injects models, other services, Redis, `ConfigService`, and similar dependencies.
- A model can be injected directly into a controller, but data operations and business logic should normally stay in a service to keep the code maintainable.

## 5. DTOs

A DTO (Data Transfer Object) defines and validates the structure of data sent by a client to a controller. This project enables `ValidationPipe`, so DTOs can remove undeclared fields, validate input, and transform values.

```ts
export class LoginDto {
  email: string;
  password: string;
}
```

## 6. Configuration and environment variables

The `src/configs` directory groups the project's configuration. Environment variables from `.env` can be mapped to convenient names and accessed through `ConfigService`. This is optional, but it makes configuration easier to manage.

Example:

![alt text](readme-res/image-2.png)

## 7. Guards

A guard is similar to middleware, but it is specifically designed to decide whether a request is allowed to continue. A guard can be applied to one endpoint, one controller, or the entire application.

This project includes:

- `JwtAuthGuard`: validates access tokens.
- `RefreshAuthGuard`: validates refresh tokens.
- `RolesGuard`: checks user roles and permissions.
- `ThrottlerGuard`: limits request frequency and is applied globally.

```ts
@UseGuards(RefreshAuthGuard)
@Post('refresh')
refresh() {}
```

## 8. File uploads with `UseInterceptors`

`UseInterceptors` works with an upload interceptor to receive and process media files. NestJS still uses Multer underneath:

```ts
@UseInterceptors(FileInterceptor('file'))
```

The project also uses Cloudinary and Sharp to store or process images.

## 9. Public APIs

Use the following decorator when an API should be accessible without authentication:

```ts
@Public()
@Get()
findAll() {}
```

`@Public()` only works when the authentication guard reads the `isPublic` metadata. This logic is already included in the project's `JwtAuthGuard`.

## 10. Learn more

For anything else, read the [NestJS documentation](https://docs.nestjs.com/), search for additional resources, or ask an AI assistant.

## 11. Install and run the project

```bash
# Install packages
npm install

# Run in development mode and reload when the code changes
npm run start:dev
```

Other available commands:

```bash
npm start          # Run NestJS normally without watch mode
npm run build      # Build the source into the dist directory
npm run start:prod # Run the built production version
```

During development, you normally only need `npm run start:dev`.

## 12. Configure the `.env` file

Create a `.env` file in the project root and add:

```env
# Server port
PORT=3000

# Local MongoDB
MONGO_URI=mongodb://localhost:27017/sample_nestjs

# Alternatively, use a MongoDB Atlas connection string
# MONGO_URI=mongodb+srv://<username>:<password>@<cluster>/<database>

# A long and random secret used to sign JWTs
JWT_SECRET=replace_with_a_long_random_secret

# Declared for future extension; the current logic still uses JWT_SECRET
JWT_ACCESS_SECRET=replace_with_an_access_token_secret
JWT_REFRESH_SECRET=replace_with_a_refresh_token_secret

# Get these values from the Cloudinary Console
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Local Redis running with Docker
REDIS_URL=redis://localhost:6379

# OAuth 2.0 Web Client ID from Google Cloud Console
GOOGLE_CLIENT_ID=your_google_web_client_id.apps.googleusercontent.com

# AES-256-GCM key: exactly 32 bytes encoded as base64
USER_ENCRYPTION_KEY=replace_with_a_base64_32_byte_key

# Secret used to create HMAC-SHA-256 blind indexes
USER_INDEX_KEY=replace_with_a_random_secret
```

- `PORT`: the server port; the default is `3000`.
- `MONGO_URI`: the connection URL for local MongoDB or MongoDB Atlas.
- `JWT_SECRET`: the secret currently used by the project to sign and validate access and refresh tokens.
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`: available in the configuration but not yet used separately by the current token logic.
- `CLOUDINARY_*`: Cloudinary account details required by the upload feature.
- `REDIS_URL`: the Redis connection URL. When using a cloud service such as Upstash, replace it with the URL supplied by that service.
- `GOOGLE_CLIENT_ID`: an OAuth 2.0 **Web application** Client ID from Google Cloud Console. It must match the `audience` of the Google ID token sent by the client to `POST /auth/google`.
- `USER_ENCRYPTION_KEY`: the AES-256-GCM key used to encrypt user data. The base64 text must decode to exactly 32 bytes.
- `USER_INDEX_KEY`: a secret used to create searchable blind indexes without storing original values as plaintext.

Generate two separate random keys with Node.js:

```bash
# Use the first output as USER_ENCRYPTION_KEY
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"

# Run again and use the second output as USER_INDEX_KEY
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Do not reuse one value for both keys. Do not change or lose `USER_ENCRYPTION_KEY` after user data has been stored, because existing data would no longer be decryptable. Changing `USER_INDEX_KEY` requires rebuilding every existing blind index.

Do not commit a `.env` file containing real credentials to Git. Once MongoDB and Redis are running, start the project with `npm run start:dev`.
