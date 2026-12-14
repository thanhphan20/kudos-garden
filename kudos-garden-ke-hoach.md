# Kudos Garden — Kế hoạch phát triển

> Ứng dụng ghi nhận và cảm ơn đồng nghiệp: mỗi lời cảm ơn mọc thành một bông hoa trong "luống" của người nhận, trên một hòn đảo nổi vẽ kiểu gouache.
> Phạm vi: **không** tích hợp Slack, **không** dùng WordPress. Mọi lời cảm ơn được tạo trực tiếp trong app.

## Mục lục

- [0. Bản mẫu tham chiếu (đọc trước)](#0-bản-mẫu-tham-chiếu-đọc-trước)
- [1. Mục tiêu sản phẩm](#1-mục-tiêu-sản-phẩm)
- [2. Tech stack](#2-tech-stack)
- [3. Data model](#3-data-model)
- [4. Kiến trúc](#4-kiến-trúc)
- [5. Các phase](#5-các-phase)
  - [Phase 0 — Chuẩn bị](#phase-0--chuẩn-bị-35-ngày)
  - [Phase 1 — MVP chức năng](#phase-1--mvp-chức-năng-23-tuần)
  - [Phase 2 — Khu vườn 3D](#phase-2--khu-vườn-3d-34-tuần)
  - [Phase 3 — AI chọn hoa](#phase-3--ai-chọn-hoa-1-tuần)
  - [Phase 4 — Realtime và team](#phase-4--realtime-và-team-2-tuần)
  - [Phase 5 — Quản trị và hoàn thiện](#phase-5--quản-trị-và-hoàn-thiện-12-tuần)
  - [Phase 6 — Ra mắt và vận hành](#phase-6--ra-mắt-và-vận-hành-1-tuần-sau-đó-liên-tục)
- [6. Tổng thời gian ước tính](#6-tổng-thời-gian-ước-tính)
- [7. Rủi ro và cách giảm](#7-rủi-ro-và-cách-giảm)
- [8. Cấu trúc thư mục gợi ý](#8-cấu-trúc-thư-mục-gợi-ý)
- [9. Việc cần làm ngay tuần này](#9-việc-cần-làm-ngay-tuần-này)

---

## 0. Bản mẫu tham chiếu (đọc trước)

**Kudos Garden mẫu** là nguồn sự thật (source of truth) cho giao diện, cảm giác và hành vi của app:

- Link: <https://claude.ai/code/artifact/27d0d7b7-5756-489e-b0c3-f1657d8ac0f4>
- Link chia sẻ: <https://claude.ai/artifact/5vAXHHQpCBGpmB4mhWAeqh>

> ⚠️ **Lưu ý cho agent:** bản mẫu hiện đang **riêng tư** (chỉ chủ sở hữu mở được). Nếu không truy cập được link, hãy dựa vào phần mô tả bên dưới, hoặc yêu cầu người dùng cung cấp file `index.html` của bản mẫu (nên lưu vào repo tại `docs/reference/kudos-garden.html`).
>
> Bản mẫu **có** tích hợp Slack ("From Slack", "Thanks from Slack", lọc kênh, reaction 🙏). Toàn bộ phần này **nằm ngoài phạm vi**, bỏ qua khi đối chiếu.

### Bản mẫu được làm như thế nào

- Một file HTML duy nhất: HTML + CSS + JS module, ~10.600 dòng.
- Vẽ bằng **Three.js 0.180** (WebGL) trên một `<canvas id="sheet">` phủ kín màn hình. Các panel UI là HTML nổi phía trên canvas.
- Có thumbnail riêng (`thumb.jpg`).

### Phong cách hình ảnh cần giữ

- Nền giấy trắng, khu vườn vẽ kiểu **gouache** trên một **đảo nổi**, cây cối in kiểu **chấm riso**.
- **Không bo góc** ở bất kỳ đâu (`border-radius: 0`).
- Font: **Bricolage Grotesque** (tiêu đề) và **Instrument Sans** (nội dung).
- Màu chính: mực `#2b2a27`, mực phụ `#5d5a54`, đất sét `#d9623b`, gỉ sắt `#a8411f`, rêu `#4f6a33`, đỏ cảnh báo `#a3261b`.
- Icon SVG nét mảnh, có filter `#hand` (feTurbulence + feDisplacementMap) để trông như vẽ tay.
- Panel trắng hơi trong suốt, có `backdrop-filter: blur`, bóng mềm.

### Bản đồ tính năng: bản mẫu → kế hoạch

| Thành phần trong bản mẫu (id HTML) | Chức năng | Phase |
|---|---|---|
| `#sheet` (canvas) | Khu vườn 3D: đảo, luống, hoa, kéo/zoom | 2 |
| `#tags` / `.tag` | Bảng tên đứng trước mỗi luống, kèm số hoa | 2 |
| `#tip` | Tooltip khi hover hoa: ai gửi, ghi chú | 2 |
| `#zoom` (`#b-in`, `#b-out`, `#b-motion`) | Phóng to/thu nhỏ, dừng chuyển động | 2 |
| `#dock` | Thanh công cụ dưới đáy màn hình | 1 |
| `#thank-panel` / `#thank-form` | Form "Thank someone": chọn người, loại (Thanks/Kudos/Shout-out), ghi chú ≤ 80 ký tự | 1 |
| `#thank-working` | Trạng thái "Claude is choosing a flower" | 3 |
| `#plot` | Panel luống: avatar, số liệu, bảng màu, lưới hoa, lọc theo người gửi (`#plot-givers`) | 1 (bản 2D), 2 (chân dung hoa động) |
| `#people-panel` | Danh sách mọi người, tìm kiếm | 1 |
| `#add` | Dialog thêm người (tìm hoặc gõ tên) | 1 |
| `#title` / `#isl` | Tiêu đề + chọn đảo (team) | 4 |
| `#team-panel` | Panel team: số liệu, thành viên, đổi tên/màu đảo | 4 |
| `#join` | Dialog "Which island is yours?" | 4 |
| `#here` | Avatar những người đang xem cùng lúc | 4 |
| `#news` | Thẻ "What's new" khi quay lại | 4 |
| `#toast` / `#banner` | Thông báo ngắn | 4 |
| `#rules-panel` | Giới hạn theo ngày, ẩn luống của mình (bỏ phần kênh Slack) | 5 |
| `#export` | Tải toàn bộ lời cảm ơn dạng CSV | 5 |
| `#trash` | "Recently removed": khôi phục đảo, người, hoa | 5 |
| `#tour` | Tour hướng dẫn nhiều bước | 5 |
| `#ask` | Dialog hỏi/xác nhận dùng chung | 1 |
| `#nogl` | Thông báo khi trình duyệt tắt WebGL | 2 |
| `#slack-panel`, `#b-slack`, phần kênh trong `#rules-panel` | Tích hợp Slack | ❌ Ngoài phạm vi |

### Luật nghiệp vụ lấy từ bản mẫu

- 3 loại lời cảm ơn: **Thanks**, **Kudos** ("for something worth a cheer"), **Shout-out** (mọc hoa hướng dương hoặc cây đậu thần, tối đa **2 lần/tuần**).
- Hoa nở ngay khi trồng; Claude chọn bông hoa hợp với luống của người nhận.
- Ghi chú là tuỳ chọn, tối đa 80 ký tự, ai trong vườn cũng đọc được.
- Giới hạn theo ngày: số hoa một người được nhận (1–10) và số lời cảm ơn một người được gửi (1–20). Lời cảm ơn vượt giới hạn sẽ không mọc.
- Người được thêm sẽ có luống ngay, sẵn sàng nhận bông hoa đầu tiên.
- Ẩn luống của mình thì luống trở lại thành bãi cỏ.
- Hỗ trợ `prefers-reduced-motion`, safe area trên iOS, panel trượt từ dưới lên khi màn hình ≤ 560px.

---

## 1. Mục tiêu sản phẩm

- Ai trong team cũng có thể cảm ơn đồng nghiệp trong vài giây.
- Lời cảm ơn hiện ra ngay thành một bông hoa đẹp, ai đang xem cũng thấy nó mọc theo thời gian thực.
- Mỗi người có một luống riêng để xem lại toàn bộ hoa (lời cảm ơn) mình đã nhận.
- Có thể chia nhiều team (mỗi team một hòn đảo).
- Có luật chống spam nhưng không gây phiền.

## 2. Tech stack

| Lớp | Công nghệ | Lý do |
|---|---|---|
| Framework | **Next.js (App Router) + TypeScript** | Một repo cho cả UI và API, deploy dễ |
| 3D | **Three.js + React Three Fiber + drei** | Ghép tốt với React, có sẵn camera, controls, instancing |
| Shader | **GLSL tự viết** (texture giấy, noise, chấm halftone riso) | Quyết định chất "gouache" của app |
| UI | **Tailwind CSS + Radix UI** | Dialog, combobox, menu có sẵn accessibility |
| State | **Zustand** (state 3D/UI) + **TanStack Query** (dữ liệu server) | Nhẹ, tách rõ hai loại state |
| Database | **Supabase Postgres** + **Drizzle ORM** | Có SQL thật, migration rõ ràng |
| Auth | **Supabase Auth**: magic link email + Google OAuth | Không cần Slack, có sẵn |
| Realtime | **Supabase Realtime** (Presence + Postgres Changes) | "Ai đang xem" và hoa mới mọc ngay |
| Phân quyền | **Row Level Security** của Postgres | Bảo mật ngay ở tầng dữ liệu |
| AI | **Claude API** (`claude-sonnet-5-5`, có thể thêm `claude-haiku-5-5`) | Chọn và sinh tham số hoa theo JSON schema |
| Validate | **Zod** | Dùng chung schema cho form, API và output AI |
| Test | **Vitest** (logic) + **Playwright** (E2E) | |
| Deploy | **Vercel** + **Supabase Cloud** | |
| Giám sát | **Sentry** + Vercel Analytics | |

## 3. Data model

```sql
workspaces (id, name, slug, rules jsonb, created_at)
  -- rules: { maxReceivePerDay, maxGivePerDay, shoutsPerWeek }

members    (id, workspace_id, user_id null, display_name, email null,
            role [owner|admin|member], island_id, palette jsonb,
            hidden bool, deleted_at, created_at)
  -- user_id null = người được thêm bằng tên, chưa đăng nhập

islands    (id, workspace_id, name, colour, position jsonb,
            deleted_at, created_at)

kudos      (id, workspace_id, to_member, from_member,
            kind [thanks|kudos|shout], note varchar(80),
            flower jsonb, deleted_at, created_at)

seen_marks (member_id, last_seen_at)   -- phục vụ thẻ "What's new"
```

**Ràng buộc chính** (kiểm tra ở server, trong cùng transaction lúc tạo kudos):

- Không tự cảm ơn chính mình.
- Mỗi người chỉ nhận tối đa N kudos/ngày và gửi tối đa M kudos/ngày.
- Shout-out tối đa 2 lần/tuần cho mỗi người gửi.
- Xoá mềm (`deleted_at`) để có thùng rác và khôi phục.

## 4. Kiến trúc

```
Browser (Next.js + R3F)
  ├─ đọc/ghi qua Server Actions / Route Handlers
  ├─ nghe Supabase Realtime (kudos mới, presence)
  └─ render vườn 3D từ dữ liệu: islands → plots → flowers

Server
  ├─ createKudos(): validate → check limits → gọi Claude sinh flower → insert
  ├─ Supabase Postgres (RLS)
  └─ Claude API (có timeout + fallback sinh hoa ngẫu nhiên nếu AI lỗi)
```

**Hoa là dữ liệu, không phải ảnh.** Mỗi bông là một JSON tham số:

```json
{
  "species": "daisy",
  "petals": 12,
  "petalShape": "round",
  "colors": ["#f2c14e", "#d9623b"],
  "height": 0.8,
  "center": "dotted",
  "seed": 48213
}
```

Client đọc JSON này để dựng mesh. Nhờ vậy dữ liệu nhẹ, hoa luôn vẽ lại được, và AI chỉ cần trả về JSON hợp lệ theo schema.

---

## 5. Các phase

### Phase 0 — Chuẩn bị (3–5 ngày)

**Mục tiêu:** dựng nền móng và kiểm tra trước phần rủi ro nhất là đồ hoạ.

- [ ] Tạo repo Next.js + TypeScript, ESLint, Prettier, Husky
- [ ] Tạo project Supabase (dev + prod), cấu hình biến môi trường
- [ ] Thiết lập Drizzle và migration đầu tiên
- [ ] CI cơ bản (lint, typecheck, test) trên GitHub Actions
- [ ] **Spike shader:** một hòn đảo + 1 bông hoa với hiệu ứng gouache/riso, chạy thử trên điện thoại
- [ ] Chốt design system: màu, font (Bricolage Grotesque, Instrument Sans), icon, quy tắc không bo góc

**Hoàn thành khi:** deploy được trang trống lên Vercel; bản spike shader chạy ≥ 50 fps trên điện thoại tầm trung.

---

### Phase 1 — MVP chức năng (2–3 tuần)

**Mục tiêu:** dùng được thật, chưa cần đẹp. Vườn hiển thị 2D đơn giản.

- [ ] Auth: magic link + Google, trang onboarding
- [ ] Tạo workspace, mời thành viên bằng link mời
- [ ] Thêm người bằng tên hoặc email (luống được tạo ngay)
- [ ] Form **Thank someone**: chọn người (combobox có tìm kiếm), chọn loại, ghi chú tối đa 80 ký tự
- [ ] Logic giới hạn theo ngày/tuần + báo lỗi dễ hiểu
- [ ] Sinh hoa **ngẫu nhiên có seed** (chưa dùng AI)
- [ ] Vườn dạng lưới 2D (SVG/Canvas): mỗi luống là một ô, hoa là icon
- [ ] Panel **Plot**: avatar, số liệu, lưới hoa mới nhất trước, lọc theo người gửi
- [ ] Panel **People**: tìm kiếm, bấm vào là mở luống
- [ ] RLS: chỉ thành viên workspace mới đọc/ghi được

**Hoàn thành khi:** một team thật dùng được 1 tuần mà không cần hỗ trợ.

---

### Phase 2 — Khu vườn 3D (3–4 tuần)

**Mục tiêu:** đưa trải nghiệm hình ảnh lên đúng tinh thần bản gốc.

- [ ] Scene R3F: đảo nổi, bãi cỏ, luống đất đặt theo layout tự động
- [ ] Thuật toán xếp luống: thêm người thì đảo tự nới rộng
- [ ] Dựng hoa procedural từ `flower` JSON (thân, lá, cánh, nhụy)
- [ ] **InstancedMesh** cho hoa và cỏ; LOD khi zoom xa
- [ ] Shader gouache: texture giấy, viền rung tay, chấm riso
- [ ] Gió làm hoa đung đưa (vertex shader), nút Pause motion
- [ ] Camera: kéo, zoom, pinch trên mobile, bay tới luống khi chọn
- [ ] Tag tên đứng trước mỗi luống (HTML overlay theo vị trí 3D)
- [ ] Tooltip khi hover hoa: ai gửi, lúc nào, ghi chú
- [ ] Animation hoa mọc khi vừa trồng
- [ ] Fallback khi không có WebGL; tôn trọng `prefers-reduced-motion`
- [ ] Ảnh chân dung hoa trong thẻ của panel Plot (một canvas dùng chung)

**Hoàn thành khi:** khoảng 500 bông hoa chạy mượt trên điện thoại tầm trung; điểm Lighthouse performance ≥ 80.

---

### Phase 3 — AI chọn hoa (1 tuần)

**Mục tiêu:** mỗi bông hoa hợp với luống và ý nghĩa lời cảm ơn.

- [ ] Viết prompt: đầu vào gồm loại kudos, ghi chú, bảng màu luống, các hoa đã có; đầu ra là `flower` JSON
- [ ] Dùng tool use / structured output + validate bằng Zod
- [ ] Quy tắc: Shout-out thì ra hoa hướng dương hoặc cây đậu thần, Kudos thì ra hoa nổi bật hơn
- [ ] Timeout ~5 giây, quá thời gian thì dùng hoa ngẫu nhiên (không bao giờ chặn người dùng)
- [ ] UI trạng thái "Claude đang chọn hoa…"
- [ ] Rate limit theo user, log chi phí token
- [ ] Gợi ý bảng màu cho luống khi một người nhận bông hoa đầu tiên

**Hoàn thành khi:** 100% lời cảm ơn đều ra hoa hợp lệ (bằng AI hoặc fallback); thời gian trung bình < 3 giây.

---

### Phase 4 — Realtime và team (2 tuần)

**Mục tiêu:** cảm giác đang dùng chung một khu vườn.

- [ ] Presence: avatar những người đang xem ở góc phải
- [ ] Hoa mới mọc realtime trên màn hình của người khác
- [ ] Toast "X vừa cảm ơn Y" kèm nút xem
- [ ] Thẻ **What's new** khi quay lại: hoa mới kể từ lần xem trước
- [ ] **Nhiều đảo / team:** tạo, đổi tên, chọn màu, chuyển giữa các đảo
- [ ] Dialog "Đảo nào là của bạn?" khi đăng nhập lần đầu
- [ ] Panel Team: số liệu (tổng hoa, người được cảm ơn nhiều, tuần này), danh sách thành viên
- [ ] Nút "Go to your plot"

**Hoàn thành khi:** hai trình duyệt mở cùng lúc thấy hoa của nhau trong < 1 giây.

---

### Phase 5 — Quản trị và hoàn thiện (1–2 tuần)

**Mục tiêu:** sẵn sàng cho người dùng thật ngoài team phát triển.

- [ ] Panel **What counts / Rules** cho admin: sửa giới hạn theo ngày/tuần
- [ ] Tuỳ chọn cá nhân: ẩn luống của mình (luống trở lại thành bãi cỏ)
- [ ] Menu ⋯ trên hoa, người, đảo: xoá, chuyển đảo
- [ ] **Thùng rác:** khôi phục đảo, người, hoa đã xoá
- [ ] **Xuất CSV** toàn bộ lời cảm ơn
- [ ] **Tour** hướng dẫn 4–5 bước cho người mới
- [ ] Rà soát accessibility: điều hướng bằng bàn phím, ARIA, độ tương phản, screen reader cho canvas
- [ ] Responsive: panel trượt từ dưới lên trên mobile, safe area cho iOS
- [ ] Trang trống, trạng thái lỗi, trạng thái đang tải
- [ ] Đa ngôn ngữ (vi/en) với `next-intl` (tuỳ chọn)

**Hoàn thành khi:** qua checklist accessibility và test E2E toàn bộ luồng chính.

---

### Phase 6 — Ra mắt và vận hành (1 tuần, sau đó liên tục)

- [ ] Test E2E bằng Playwright cho: đăng nhập → cảm ơn → xem hoa → xoá/khôi phục
- [ ] Load test realtime (ví dụ 50 người cùng xem một đảo)
- [ ] Sentry, cảnh báo lỗi, dashboard chi phí Claude
- [ ] Backup database, chính sách giữ dữ liệu
- [ ] Trang Privacy: lưu những gì, ai xem được
- [ ] Beta với 1–2 team, thu feedback, sửa lỗi
- [ ] Release chính thức

---

## 6. Tổng thời gian ước tính

| Phase | Thời gian |
|---|---|
| 0. Chuẩn bị | 3–5 ngày |
| 1. MVP chức năng | 2–3 tuần |
| 2. Khu vườn 3D | 3–4 tuần |
| 3. AI chọn hoa | 1 tuần |
| 4. Realtime và team | 2 tuần |
| 5. Quản trị và hoàn thiện | 1–2 tuần |
| 6. Ra mắt | 1 tuần |
| **Tổng** | **khoảng 10–14 tuần** cho 1–2 developer |

Phase 2 và 3 có thể làm song song nếu có 2 người: một người lo 3D, một người lo backend + AI.

## 7. Rủi ro và cách giảm

| Rủi ro | Cách giảm |
|---|---|
| Shader không đạt "chất" gouache | Làm spike ở Phase 0; tham khảo shader NPR (non-photorealistic rendering); chấp nhận có bản đơn giản trước |
| Lag trên mobile | InstancedMesh, LOD, giới hạn `devicePixelRatio ≤ 2`, chỉ render khi có thay đổi (`frameloop="demand"` lúc đứng yên) |
| AI chậm, lỗi hoặc tốn tiền | Timeout + fallback ngẫu nhiên, cache theo loại, rate limit, dùng model nhỏ khi phù hợp |
| Người dùng "cày" kudos | Giới hạn theo ngày/tuần ở server, không tự cảm ơn mình, admin xoá được |
| Lộ dữ liệu giữa các workspace | RLS bắt buộc trên mọi bảng + test RLS tự động |

## 8. Cấu trúc thư mục gợi ý

```
src/
  app/                  # routes Next.js
    (auth)/
    [workspace]/        # trang khu vườn
    api/
  features/
    garden/             # scene R3F, shaders, layout, flower builder
    kudos/              # form, server actions, limits
    plots/              # panel plot, people
    islands/            # team/đảo
    realtime/           # presence, subscriptions
    admin/              # rules, trash, export
  lib/
    db/                 # drizzle schema, queries
    ai/                 # prompt + schema hoa
    supabase/
  shaders/              # .glsl
  components/ui/        # button, dialog, combobox...
```

## 9. Việc cần làm ngay tuần này

1. Khởi tạo repo + Supabase + deploy trang trống lên Vercel.
2. Viết schema DB và migration đầu tiên.
3. Spike shader: 1 đảo + 1 bông hoa, test trên điện thoại thật.
4. Chốt layout UI từ bản artifact hiện tại làm thiết kế tham chiếu.
