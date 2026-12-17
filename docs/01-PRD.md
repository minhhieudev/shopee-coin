# 01 — Tài liệu Yêu cầu Sản phẩm (PRD)

## 1. Tổng quan & Mục tiêu

Khi quản lý nhiều **điện thoại** và các **tài khoản Shopee (gắn Gmail)** được lưu trên từng điện thoại để theo dõi **số xu Chưa rút (`Unwithdrawn`) và Đã rút (`Withdrawn`)**, kết hợp quản lý kho **Voucher**, việc dùng bảng tính rời rạc gặp nhiều bất cập:
- Khó kiểm soát **mỗi điện thoại đang lưu những tài khoản Shopee & Gmail nào**, bao nhiêu xu chưa rút và bao nhiêu xu đã rút.
- Dễ bỏ sót các tài khoản có **xu sắp hết hạn (`< 7 ngày`)** hoặc **voucher sắp hết hạn (`< 48 giờ`)**.
- Không nhớ **mã khuyến mãi** (giảm %, giảm thẳng, freeship) đang nằm ở tài khoản/máy nào, và cần tìm nhanh tài khoản nào kết hợp `Voucher + Xu` lợi nhất cho một đơn hàng.
- Cần thao tác trực tiếp ngay trên bảng dữ liệu gọn gàng, không bị cuộn trang lộn xộn trên màn hình desktop.

**Mục tiêu của Shopee Coin Manager:**
Xây dựng một webapp quản lý **Điện thoại → Tài khoản Shopee (Gmail)** với giao diện **tiếng Anh chuẩn production**, bảng dữ liệu cố định khung nhìn (chỉ cuộn nội dung bảng), theo dõi rõ **Xu chưa rút / Xu đã rút**, quản lý voucher thông minh và hỗ trợ đồng bộ qua Supabase hoặc chế độ Local Admin.

---

## 2. Phạm vi, Bảo mật & Nguyên tắc An toàn

- **Quản lý thủ công tốc độ cao (Personal Portfolio Tracker):** Không tự động đăng nhập Shopee, không đọc cookie/token để tránh kích hoạt chống bot, CAPTCHA hoặc bị khóa/hạn chế tài khoản.
- **Không lưu mật khẩu Shopee:** Chỉ lưu tên gợi nhớ, username, 4 số cuối SĐT, thiết bị/profile đang đăng nhập, số dư xu và ghi chú.
- **Xác thực & Quyền riêng tư:**
  - Hỗ trợ đăng nhập **Local Admin** (`admin` / `1234567`, lưu cục bộ trong `localStorage`) để dùng thử hoặc vận hành nhanh trên 1 máy.
  - Hỗ trợ đăng nhập **Email + Mật khẩu** qua **Supabase Auth** với **Row Level Security (RLS)** trên toàn bộ bảng dữ liệu.
  - Hỗ trợ **Privacy Mode (Nút con mắt)** để ẩn nhanh thông tin SĐT / tên đăng nhập khi sử dụng ở nơi công cộng.

---

## 3. Tính năng cốt lõi

### 3.1. Quản lý Điện thoại & Tài khoản (`Phones` & `Accounts`)
- **Quản lý Điện thoại (`Phones & Accounts`):**
  - Lưu danh sách **điện thoại vật lý** (`PhoneDevice`: tên máy VD `iPhone 15 Pro`, `Samsung S23`, `Xiaomi 13`, `Redmi Note 12`, model/HĐH, thông tin SIM, trạng thái, ghi chú).
  - Giao diện Master–Detail 2 cột: chọn 1 điện thoại bên trái để xem/quản lý toàn bộ tài khoản Shopee và địa chỉ **Gmail** đang đăng nhập trên máy đó bên phải; thêm tài khoản trực tiếp tự gán sẵn điện thoại và copy Gmail chỉ với 1 chạm.
- **Thông tin tài khoản Shopee:**
  - Tên gợi nhớ (`Main Acc 01`, `S23 Shop 01`), **Gmail liên kết (`gmail`)**, Username Shopee, 4 số cuối SĐT.
  - **Điện thoại lưu trữ (`Phone` / `deviceName`):** liên kết trực tiếp với danh sách Điện thoại.
  - **Nhóm / Thẻ (`Tags`):** VD `Main`, `Deal Hunter`, `Daily Rewards`, `Priority`.
  - **Trạng thái:** `Active` (`active`), `Limited` (`limited`), `Paused` (`paused`), `Banned` (`banned`).
  - **Số dư xu (quy đổi `1 coin = 1 ₫`):**
    - `Unwithdrawn Coins` (`coinBalance`): số xu hiện chưa rút trong tài khoản.
    - `Withdrawn Coins` (`withdrawnCoins`) & **Ngày hết hạn xu đã rút (`withdrawnExpiringDate`)**: chỉ theo dõi và cập nhật ngày hết hạn cho riêng số **xu đã rút**.
- **Tối ưu thao tác bảng:**
  - **Nhập hàng loạt (`Paste Excel / CSV`):** Dán danh sách nhiều tài khoản từ Excel / Google Sheets / CSV (`Name · Gmail · Username · Phone Last 4 · Phone · Coins · Tags · Status · Notes`).
  - **Xuất dữ liệu (`Export CSV`):** Xuất đầy đủ cột bao gồm `Gmail`, `Phone`, `Unwithdrawn Coins` và `Withdrawn Coins`.
  - **Lọc đa tầng & Thao tác hàng loạt (`Bulk Actions`):** Tìm kiếm tức thì (`Ctrl+K`) theo tên/Gmail/SĐT/máy, lọc theo Phone, Tag, Trạng thái, hoặc chọn nhiều dòng để đổi trạng thái / gán tag / gán voucher hàng loạt.
  - **Cập nhật số dư tại chỗ (`Inline Edit`):** Bấm trực tiếp vào số xu chưa rút hoặc đã rút để cập nhật nhanh ngay trên dòng.

### 3.2. Theo dõi Số xu theo Tài khoản (`Coin Tracker` — Chưa rút & Đã rút)
Thay thế hoàn toàn mô hình chấm công ngày rời rạc bằng bảng quản lý **Xu Chưa rút & Đã rút** tập trung:
- **Các cột dữ liệu cốt lõi trên mỗi dòng tài khoản:**
  1. **Account:** Tên gợi nhớ, monogram viết tắt sạch sẽ, SĐT che 4 số cuối, trạng thái (`Limited` nếu có).
  2. **Unwithdrawn (`coinBalance`):** Số xu chưa rút — bấm để sửa trực tiếp tại dòng (Inline Edit), tự tính chênh lệch và ghi lịch sử giao dịch.
  3. **Withdrawn (`withdrawnCoins` & `withdrawnExpiringDate`):** Số xu đã rút — bấm để sửa số xu hoặc cập nhật **ngày hết hạn của xu đã rút** trực tiếp tại dòng (chỉ hiển thị ngày hết hạn cho xu đã rút).
  4. **Total:** Tổng xu quản lý của tài khoản (`Unwithdrawn + Withdrawn`).
  5. **Action (`Withdraw All →`):** Bấm 1 chạm để chuyển toàn bộ số xu `Unwithdrawn` sang `Withdrawn`, đặt `coinBalance = 0` và ghi log biến động (`spend` / `Withdraw All`).
- **Bộ lọc & Gom nhóm:**
  - Tab lọc nhanh: `With Unwithdrawn` (acc còn xu chưa rút), `All`, `All Withdrawn` (acc đã rút hết xu chưa rút).
  - Bật/tắt **`Group by device`** để quản lý và thu gọn theo từng thiết bị / cụm giả lập.
  - Sắp xếp theo tên tài khoản, số xu `Unwithdrawn` hoặc `Withdrawn`.

### 3.3. Đánh dấu Trạng thái Voucher theo Tài khoản (`Vouchers` — Voucher Tracker)
Thay thế hoàn toàn việc nhập từng mã voucher phức tạp bằng bảng theo dõi trực quan cho từng tài khoản:
- **Trạng thái trên mỗi tài khoản (`voucherUsed`):** `Used` (đã dùng) hoặc `Not Used` (chưa dùng).
- **Thời gian cách lần đánh dấu gần nhất (`Since Last Mark`):**
  - Dựa trên `lastVoucherUsedAt`, tự động tính và cập nhật theo thời gian thực dạng `Just now`, `18m ago`, `2h 30m ago`, `2d 4h ago` hoặc `Never` kèm ngày giờ chi tiết.
- **Thao tác 1 chạm:**
  - Khi `Not Used`: bấm **`Mark Used`** để đánh dấu đã dùng và ghi nhận mốc thời gian hiện tại.
  - Khi `Used`: bấm **`Mark Again`** (cập nhật lại mốc thời gian vừa dùng mới nhất) hoặc **`Unmark`** (đặt về `Not Used` nhưng vẫn giữ lịch sử lần đánh dấu trước đó).
  - Hỗ trợ lọc `All / Not Used / Used`, tìm kiếm theo tên/Gmail, gom nhóm theo điện thoại và bấm toggle nhanh ngay trong `Phones`, `Accounts`, `Overview Action Center` hoặc Drawer chi tiết.

### 3.4. Executive Overview Dashboard (`Overview`)
Thiết kế theo phong cách **Warm Fintech Rewards** để nhìn toàn cảnh danh mục trong một khung nhìn gọn gàng:
- **4 thẻ KPI gradient (`.kpi-card-gradient`):**
  1. `Total Portfolio`: Tổng xu toàn danh mục (`Unwithdrawn + Withdrawn`) kèm quy đổi VNĐ và số tài khoản.
  2. `Unwithdrawn Coins`: Tổng xu chưa rút hiện tại + số tài khoản còn xu chưa rút.
  3. `Withdrawn Coins`: Tổng xu đã rút + tỷ lệ phần trăm đã rút trên tổng danh mục.
  4. `Voucher Status`: Tỷ lệ tài khoản đã đánh dấu dùng voucher (`X / Y used`) và số acc `not used`.
- **Analytics Row (2 khối ngang cao bằng nhau):**
  - **Trái (7/12 cột) — `Coin Distribution by Phone`:** Biểu đồ cột nhóm (`Grouped Bar Chart`) so sánh **Unwithdrawn** và **Withdrawn** theo từng **điện thoại**, kèm nút chuyển sang chế độ **`Activity (7d / 30d)`**.
  - **Phải (5/12 cột) — `Action Center`:** Hộp 3 tab gọn nhẹ (`Vouchers` [acc chưa đánh dấu], `Expiring` [xu sắp hết hạn], `Withdraw` [còn xu chưa rút]) cho phép xử lý 1 chạm ngay tại Dashboard.
- **Bottom Summary Row:**
  - **`Phone Breakdown`:** Bảng tổng hợp theo từng điện thoại (`Unwithdrawn`, `Withdrawn`, tỷ lệ rút `%`).
  - **`Top 5 Accounts by Coins`:** Bảng xếp hạng 5 tài khoản có tổng xu cao nhất.

### 3.5. Lưu Sản phẩm & QR theo Nhóm Khách hàng (`Products` — Saved Products)
- **Quản lý Nhóm Khách hàng (`CustomerGroup`):** Tạo các nhóm đặt tên riêng cho từng khách (VD: `Hiếu Minh`, `Hiếu Tino`, `Ngọc Anh`), kèm SĐT liên hệ và ghi chú đặt đơn.
- **Lưu Sản phẩm (`SavedProduct`):**
  - Lưu **Link sản phẩm Shopee (`productUrl`)** và/hoặc **ảnh mã QR (`qrImageUrl`)** (hỗ trợ upload ảnh, dán link ảnh hoặc `Ctrl+V` dán trực tiếp ảnh chụp màn hình).
  - **Tự động sinh mã QR quét nhanh:** Bất kỳ link Shopee nào đã lưu đều có thể bấm nút **`QR`** để mở modal mã QR quét trực tiếp trên điện thoại hoặc tải về PNG.
  - Theo dõi giá tham khảo, số lượng, ghi chú phân loại và chuyển nhanh trạng thái `Pending` / `Ordered`.

---

## 4. Sao lưu & Cài đặt (`Settings & Backup`)
- Quản lý bảng `Daily Coin Sources`, bảng `Voucher Presets` và `Export / Import JSON` để sao lưu hoặc khôi phục toàn bộ dữ liệu.

---

## 5. Luồng thao tác chính (User Flow)

```mermaid
flowchart TD
    A["Sign In (Điền sẵn admin/1234567 hoặc Supabase Email/Password)"] --> B["Overview Dashboard (KPIs, Phone Chart, Action Center)"]
    B --> C{"Thao tác cần làm"}
    C -->|"Quản lý Điện thoại & Gmail"| D["Phones: Chọn máy -> Xem/Copy Gmail & Sửa xu"]
    C -->|"Quản lý xu Chưa rút / Đã rút"| E["Coin Tracker: Lọc theo Phone & Inline Edit / Withdraw All"]
    C -->|"Đánh dấu đã dùng Voucher"| H["Voucher Tracker: Mark Used / Mark Again / Unmark & xem thời gian trôi qua"]
    C -->|"Lưu Link / QR sản phẩm"| P["Products: Chọn Khách hàng -> Thêm Link/QR & quét đặt đơn"]
    C -->|"Nhập hàng loạt"| I["Accounts -> Paste Excel / CSV (Name, Gmail, Phone...)"]
```
