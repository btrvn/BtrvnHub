# BtrvnHub

Tất cả trang web của Trân, ở cùng một chỗ. Danh sách tự cập nhật từ GitHub.

## Thêm một trang vào hub

1. Trong repo, vào **About → Website** và điền link trang web.
2. Gắn sao cho repo và thêm vào list **Study**.

Trang sẽ lên hub sau khoảng 5 phút, không cần deploy lại. Bỏ khỏi list Study thì trang tự biến mất. Repo không có link Website không hiện.

- **Tên:** lấy từ `<title>` của trang web.
- **Mô tả:** lấy từ Description trên GitHub, không có thì lấy `<meta name="description">` của trang.
- **Ảnh:** GitHub Actions chụp trang mới mỗi giờ và chụp lại tất cả mỗi tuần. Trong lúc chờ ảnh, hub hiện tên trang.

## Chạy trên máy

```sh
npm install
npm run dev                 # http://localhost:3100
npm test
npm run snapshot            # chụp trang chưa có ảnh (cần Google Chrome)
npm run snapshot -- --all   # chụp lại tất cả
```

## Deploy

Import repo vào Vercel và giữ nguyên cấu hình mặc định. Có thể thêm biến môi trường `GITHUB_TOKEN` (token không cần quyền gì) để tránh giới hạn 60 lượt gọi mỗi giờ của GitHub. Khi GitHub lỗi, hub dùng bản dự phòng `public/sites.json`.
