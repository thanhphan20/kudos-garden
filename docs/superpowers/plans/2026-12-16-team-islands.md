# Đảo theo team (hướng A) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mỗi team trong workspace có một hòn đảo nổi riêng, mang một chủ đề riêng. Plot của mỗi người nằm trên đảo của team mình. Giữa các đảo có cầu nối, cầu lớn dần theo số lời cảm ơn giữa hai team.

**Architecture:** Database đã có bảng `islands` và cột `members.island_id NOT NULL`, nên team chính là island. Migration 0010 chỉ cần thêm `theme` và hai RPC. Hiện `buildModel` gộp mọi người vào một đảo `"main"`. Hàm này sẽ được sửa để nhóm member theo `island_id`, đặt các đảo thành vòng quanh đảo chính và đếm số cầu nối. Engine (`world.ts`) đã vẽ được nhiều đảo (`garden.islands` là Map theo `tid`) và cả 3 bậc cầu, nên engine gần như không phải sửa. Chủ đề đảo nằm trong một bảng duy nhất là `themes.ts`. Đợt 1 chỉ dùng các feature và vignette có sẵn, nên chưa cần vẽ thêm mesh mới.

**Tech Stack:** Next.js (xem `node_modules/next/dist/docs/` trước khi đụng route), Supabase Postgres + RLS, drizzle schema, three.js engine, vitest.

**Spec:** mockup [`docs/reference/team-islands-mockup-a3.html`](../../reference/team-islands-mockup-a3.html) và phần "Chủ đề đảo" bên dưới.

## Global Constraints

- Tối đa **8 đảo** (chưa xoá) trong mỗi workspace. RPC phải chặn; UI chỉ ẩn nút.
- Tên đảo dùng lại constraint `islands_name_length` đã có. Tên phải qua bộ lọc blocked words giống display name (migration 0009).
- Đảo đầu tiên tạo ra (theo `created_at`, rồi `id`) luôn có `tid = "main"`. Lý do: seed hình, banner (`banner-lawn.ts`) và camera fit (`stage.ts:191`) đều dựa vào `"main"`, giữ vậy thì đảo hiện tại không đổi hình.
- Đảo không có member nào hiện (mọi member đã xoá) thì không vẽ. Riêng `"main"` luôn được vẽ.
- Không có cơ chế khoá mở: mọi chủ đề hiện ngay. Keepsake của plot vẫn mở theo ngưỡng như hiện tại.
- Bậc cầu giữ nguyên như trong `world.ts:229`: 1–4 lời là cầu dây, 5–11 lời là cầu gỗ, từ 12 lời là cầu lễ hội. `n` là tổng số lời cảm ơn hai chiều (chưa xoá) giữa hai đảo, tính từ trước đến nay.
- Worker chạy Playwright: chỉ 1 browser headless, đóng ngay sau khi dùng.

## Chủ đề đảo

Hai mức chi phí:
- **Đợt 1 (ít tốn):** chỉ đổi danh sách feature ở vùng quê, màu và landmark lấy từ đồ có sẵn. Không tốn thêm draw call nào.
- **Đợt 2 (asset mới):** cần builder mesh mới. Mỗi đảo cộng khoảng 6–10 draw call, ước tính theo mockup B.

| id | Tên | Đợt | Nội dung (feature/vignette) | Đồ có sẵn | Cần vẽ mới |
|---|---|---|---|---|---|
| `farm` | 🌾 Nông trại | 1 | paddock, farmyard, hay bales, pumpkins, windmill | toàn bộ (đây là đảo main hiện tại) | — |
| `orchard` | 🍎 Vườn cây ăn trái | 1 | orchard, hives, flowers, picnic | toàn bộ | — |
| `fairy` | 🍄 Rừng tiên | 1 | fairy, woods, gnomes, đom đóm ban đêm | toàn bộ | (đợt 2: nấm khổng lồ, nhà trên cây) |
| `lake` | 🦆 Hồ nước | 1 | pond, rocks, watermill, bench | toàn bộ | — |
| `meadow` | 🌼 Đồng hoa | 1 | flowers, wildflowers, birdbath, picnic | toàn bộ | — |
| `camp` | 🔥 Trại rừng | 1 | woods, log pile, fire pit, shed | toàn bộ | — |
| `zen` | 🌸 Vườn thiền | 2 | pond, rocks, cây anh đào | pond, rocks | cổng torii, đèn đá, cát cào |
| `tropical` | 🏝️ Đảo nhiệt đới | 2 | rocks, pond | rocks | cây cọ, chòi lá, võng, nền cát |
| `lighthouse` | 🗼 Hải đăng | 2 | rocks | rocks | ngọn hải đăng có tia quét, hải âu |
| `greenhouse` | 🪴 Nhà kính | 2 | shed, flowers | shed, flowers | nhà kính phát sáng ban đêm |
| `snow` | ⛄ Đảo tuyết | 2 | woods | woods | thông phủ tuyết, người tuyết, nền trắng |
| `oasis` | 🌴 Ốc đảo | 2 | pond | pond | đồi cát, cây cọ, lạc đà |

**Cập nhật 2026-12-18:** user yêu cầu làm luôn đợt 2. `ThemeId` gồm đủ 12 id ở trên. Mỗi chủ đề đợt 2 do một worker riêng làm theo Task 8.

## Review Focus

1. Workspace chỉ có 1 đảo: hình phải giống hệt hiện tại (giữ nguyên tid `"main"`, `ox = oz = 0`, không có cầu, không hiện bộ chọn team).
2. Member đã xoá hoặc bị ẩn vẫn còn kudos dính vào một đảo khác: cầu vẫn được đếm, kudos tới member đã xoá thì bỏ qua như hiện tại.
3. Đảo thứ 9: RPC trả `ISLAND_LIMIT`, UI không hiện nút "Team mới".
4. Member đổi đảo: plot chuyển sang đảo mới, hoa vẫn còn đủ (hoa gắn theo `pid`, không theo đảo).
5. Hai đảo chênh lệch kích thước (1 người với 30 người): các đảo không được chồng lên nhau.

---

### Task 1: Migration 0010 — chủ đề đảo, tạo đảo, chọn đảo

**Files:**
- Create: `supabase/migrations/0010_team_islands.sql` (sinh qua `pnpm db:generate` cho phần cột, phần RPC viết tay theo mẫu của 0009; nhớ commit journal và snapshot)
- Modify: `src/lib/db/schema.ts` (bảng `islands` thêm `theme`; bảng `members` thêm `islandChosenAt`)
- Test: `src/features/kudos/server/islands.test.ts` (theo mẫu harness của `moderation.test.ts`)

**Interfaces:**
- Produces:
  - `islands.theme text NOT NULL DEFAULT 'farm'` có CHECK `theme IN ('farm','orchard','fairy','lake','meadow','camp')`.
  - `members.island_chosen_at timestamptz NULL`.
  - `public.create_island(p_workspace uuid, p_name text, p_theme text, p_colour text) RETURNS public.islands`: dạng SECURITY DEFINER; người gọi phải là member chưa bị ban; giới hạn 8 đảo; tên qua blocked words; sau khi tạo thì tự chuyển người gọi sang đảo mới.
  - `public.choose_island(p_island uuid) RETURNS void`: đặt `island_id` và `island_chosen_at = now()` cho member của người gọi, trong cùng workspace với đảo.
  - Admin vẫn đổi `island_id` của người khác qua `UPDATE` như hiện nay (trigger đã cho phép nếu đảo cùng workspace).

- [ ] **Step 1: Viết test fail**: `it("creates up to 8 islands and moves the creator")` (đảo thứ 9 bị reject với `ISLAND_LIMIT`); `it("rejects a blocked-word island name")`; `it("choose_island moves only the caller, only within the workspace")` (đảo của workspace khác bị reject với `FORBIDDEN`); `it("a non-admin still cannot UPDATE island_id directly")`.
- [ ] **Step 2: Chạy** `pnpm test src/features/kudos/server/islands.test.ts`. Kỳ vọng: FAIL, vì function chưa tồn tại.
- [ ] **Step 3: Viết migration và cập nhật schema.ts.** Cho `GRANT EXECUTE` hai RPC cho `authenticated`, theo mẫu 0009. Thêm `islands.theme` vào cột select công khai nếu có column grant.
- [ ] **Step 4: Chạy** `pnpm test src/features/kudos/server`. Kỳ vọng: PASS, kể cả `rls.test.ts` và `moderation.test.ts` cũ.
- [ ] **Step 5: Commit** `feat(db): team islands — theme, create_island, choose_island (0010)`

### Task 2: Bảng chủ đề + feature vùng quê theo chủ đề

**Files:**
- Create: `src/features/garden3d/themes.ts`
- Modify: `src/features/garden3d/model.ts:72-84` (`wildFeature`)
- Test: `src/features/garden3d/themes.test.ts`

**Interfaces:**
- Produces:
  - `type ThemeId = "farm" | "orchard" | "fairy" | "lake" | "meadow" | "camp"`.
  - `THEMES: Record<ThemeId, { label: string; emoji: string; colour: string; sides: [string, string][]; landmark: "windmill" | "watermill" | null }>`: `sides` thay cho mảng 4 cặp feature đang hard-code trong `wildFeature`.
  - `wildFeature(a, b, ring, theme: ThemeId)`.
  - `themeOf(x: unknown): ThemeId` trả về `"farm"` nếu giá trị lạ.
- `farm.sides` phải đúng bằng mảng hiện tại `[["hives","flowers"],["shed","well"],["fairy","woods"],["pond","rocks"]]`, để đảo main không đổi hình.
- Mỗi feature trong `sides` phải là feature mà `scenery.ts` đã biết vẽ. Nếu chủ đề cần một vignette có sẵn (vd. `firePit`, `logPile`) mà hiện chưa là wild feature, hãy nối nó qua `src/features/garden3d/vignettes.ts` (map feature → vignette). Không viết mesh mới.

- [ ] **Step 1: Viết test fail**: `farm` cho ra đúng chuỗi feature như code cũ với ring 1–4 (snapshot các feature trước khi sửa); với mỗi theme, `expect(KNOWN_FEATURES).toContain(f)` cho mọi feature xuất hiện; `themeOf("nope") === "farm"`.
- [ ] **Step 2: Chạy** `pnpm test src/features/garden3d/themes.test.ts`. Kỳ vọng: FAIL.
- [ ] **Step 3: Viết `themes.ts`, thêm tham số theme cho `wildFeature`.** Trong `buildModel` tạm truyền `"farm"`.
- [ ] **Step 4: Chạy** `pnpm test src/features/garden3d`. Kỳ vọng: PASS (`placement`, `vignettes` và `river` test không đổi).
- [ ] **Step 5: Commit** `feat(garden3d): island themes table`

### Task 3: Bố trí các đảo trên vòng

**Files:**
- Modify: `src/features/garden3d/layout.ts`
- Test: `src/features/garden3d/layout.test.ts`

**Interfaces:**
- Produces: `layoutIslands(halves: readonly number[]): { ox: number; oz: number }[]`. Phần tử đầu tiên là main, nằm ở `(0, 0)`. Các đảo còn lại xếp đều góc trên một vòng quanh main. Bán kính vòng là số nhỏ nhất sao cho mọi cặp đảo kề nhau có khe hở `≥ GAP` (export `GAP = 12`, tính bằng mét). Khoảng cách xét theo hình vuông `half`, vì `islandAt` dùng hình vuông. Đảo đầu tiên của vòng đặt ở phía sau main (z âm), để không che bãi cỏ phía trước có banner.

- [ ] **Step 1: Viết test fail**: `layoutIslands([h])` cho ra `[{ox:0,oz:0}]`; với các bộ `[30,10]`, `[10,40,10,10]`, `[20×8]`, không cặp nào có hình vuông giao nhau cộng khe `GAP`; cùng input thì cho cùng output.
- [ ] **Step 2: Chạy** `pnpm test src/features/garden3d/layout.test.ts`. Kỳ vọng: FAIL.
- [ ] **Step 3: Viết `layoutIslands`.**
- [ ] **Step 4: Chạy lại test.** Kỳ vọng: PASS.
- [ ] **Step 5: Commit** `feat(garden3d): ring layout for team islands`

### Task 4: `buildModel` nhiều đảo + cầu nối + load dữ liệu

**Files:**
- Modify: `src/features/garden2d/data.ts` (`GardenMember` thêm `island_id: string`; thêm `type GardenIsland = { id: string; name: string; colour: string; theme: string; created_at: string }`)
- Modify: `src/features/garden2d/loadGarden.ts` (đọc thêm `islands` với `deleted_at is null`, sắp theo `created_at, id`; select thêm `island_id, island_chosen_at` của members)
- Modify: `src/features/garden3d/model.ts` (`buildModel`)
- Modify: các chỗ gọi `buildModel`: `Garden3D.tsx:120`, `plots/PlotPanel.tsx:43`, `app/dev/garden3d/Garden3DDemo.tsx`, và test (`critters`, `placement`, `river`, `vignettes`, `model`)
- Test: `src/features/garden3d/model.test.ts`

**Interfaces:**
- Consumes: `THEMES`, `themeOf`, `wildFeature(…, theme)` (Task 2); `layoutIslands`, `GAP` (Task 3).
- Produces: `buildModel(members, kudos, now, islands: readonly GardenIsland[] = [])`. Trả về cùng shape như hiện nay, với:
  - `islands`: mỗi phần tử có thêm `name` (lấy từ DB), `theme: ThemeId`, `colour` (lấy từ DB).
  - `tid`: `"main"` cho đảo đầu tiên, các đảo khác dùng island id.
  - `bridges: { a: string; b: string; n: number }[]`: cặp `a < b` theo tid, chỉ tính kudos có cả người gửi lẫn người nhận còn trong `members`.
  - Plot và flower mang `tid` của đảo chứa chúng.
  - Nếu `islands` rỗng (dev demo, test cũ) thì giữ hành vi một đảo `"main"` như hiện nay.
- `corralLot`, `ringFor`, `lotCells` và `CAPACITY` chạy riêng cho từng đảo, với danh sách member của đảo đó.

- [ ] **Step 1: Viết test fail**:
  - 1 đảo thì kết quả bằng output cũ (deep equal với `buildModel(members, kudos, now)`).
  - 3 đảo, 2 người mỗi đảo: plot nằm đúng `tid`; đảo đầu là `"main"` ở `(0,0)`.
  - 7 kudos chéo giữa A và B, cộng 2 kudos ngược chiều, thì `bridges` là `[{a,b,n:9}]`.
  - Đảo không còn member hiện thì không có trong `islands`, trừ `"main"`.
  - Kudos tới member đã xoá thì không tính vào cầu.
- [ ] **Step 2: Chạy** `pnpm test src/features/garden3d/model.test.ts`. Kỳ vọng: FAIL.
- [ ] **Step 3: Sửa `buildModel`, `loadGarden` và các caller.**
- [ ] **Step 4: Chạy** `pnpm test && pnpm typecheck`. Kỳ vọng: PASS.
- [ ] **Step 5: Kiểm tra bằng mắt.** Mở `/dev/garden3d` với 4 đảo giả (thêm nút hoặc query `?islands=4` trong `Garden3DDemo`). Kiểm tra: đảo nào cũng có chủ đề, cầu nối đúng bậc, zoom ra thấy đủ các đảo. Ghi lại `renderer.info.render.calls` với 1, 4 và 8 đảo vào mô tả commit. (1 browser headless, đóng sau khi chụp.)
- [ ] **Step 6: Commit** `feat(garden3d): one island per team with bridges`

### Task 5: Cổng hiệu năng (chỉ làm nếu Task 4 vượt ngân sách)

Ngân sách: với 8 đảo, mỗi đảo 8 người, số draw call **≤ 2× số đo của 1 đảo**, và khung hình mượt trên laptop tầm trung.

Nếu đo ở Task 4 vượt ngân sách, chỉ làm hai việc sau rồi đo lại:
- Trong `world.ts`, `many` (`model.islands.length > 2`) đã giảm critter. Mở rộng thêm: đảo nào ngoài vùng nhìn (frustum) thì tắt `scenery.motion`, decor và critter.
- Đảo không phải đảo đang được focus thì bỏ `night` lights và chỉ giữ `scenery.main`.

Nếu vẫn vượt, dừng lại và báo user. Đừng tự làm impostor hay LOD.

- [ ] **Step 1:** Đo lại như Step 5 của Task 4. **Step 2:** Áp dụng thay đổi trên. **Step 3:** Đo lại, rồi commit `perf(garden3d): cull far team islands` kèm số đo.

### Task 6: Chọn team khi bấm "Thank someone" lần đầu, tạo team mới

**Files:**
- Create: `src/features/kudos/IslandPicker.tsx`
- Modify: `src/features/kudos/actions.ts` (thêm 2 server action `chooseIsland(islandId)` và `createIsland(name, theme)`, mỗi action gọi một RPC)
- Modify: `src/features/kudos/ThankPanel.tsx` (gate: nếu `me.island_chosen_at == null` và workspace có ≥ 2 đảo thì hiện picker trước form)
- Test: `src/features/kudos/island-picker.test.ts` (logic gate thuần, không render)

**Interfaces:**
- Consumes: RPC của Task 1; `THEMES` của Task 2; `GardenIsland` của Task 4.
- Produces: `needsIslandPick(me: { island_chosen_at: string | null } | null, islands: readonly unknown[]): boolean`.
- Copy theo mockup: tiêu đề "Which island is yours?"; mỗi dòng là `emoji + tên team + ": " + nhãn chủ đề`; dòng cuối là "➕ New team…", mở ra ô tên, 6 ô chọn chủ đề và nút tạo. Ẩn dòng này khi đã có 8 đảo.
- Workspace chỉ có 1 đảo thì không hiện picker. Người mới vào cứ ở đảo main như hiện nay.
- A11y: picker là `radiogroup`, điều khiển được bằng bàn phím, focus vào lựa chọn đầu tiên.

- [ ] **Step 1: Viết test fail** cho `needsIslandPick` với các trường hợp: `null` me thì false; 1 đảo thì false; 2 đảo và chưa chọn thì true; đã chọn thì false.
- [ ] **Step 2: Chạy test.** Kỳ vọng: FAIL. **Step 3: Viết code.** **Step 4:** Chạy `pnpm test && pnpm typecheck && pnpm lint`. Kỳ vọng: PASS.
- [ ] **Step 5: E2E thủ công** (1 browser): tạo team mới, chọn chủ đề "Rừng tiên" rồi thấy đảo mới mọc sau khi reload; gửi cảm ơn sang đảo khác thì có cầu dây.
- [ ] **Step 6: Commit** `feat(kudos): pick or create your team island`

### Task 7: Admin quản lý đảo

**Files:**
- Modify: `src/app/admin/(panel)/members/page.tsx`: thêm cột "Island" dạng select, admin đổi được qua `UPDATE members set island_id`.
- Modify: trang admin (chỗ nào hợp nhất trong `(panel)`): liệt kê các đảo, cho đổi tên, đổi chủ đề, xoá mềm. Xoá mềm chỉ được khi đảo không còn member, và không được xoá đảo main.
- Create: `supabase/migrations/0011_island_admin.sql`: policy `islands_update` chỉ cho `public.is_admin(workspace_id)`; trigger chặn xoá mềm khi đảo còn member chưa xoá, và chặn xoá đảo cũ nhất (main).
- Test: thêm case vào `src/features/kudos/server/islands.test.ts`: admin đổi `theme` và `name` được, non-admin thì không; xoá mềm đảo còn member thì reject.

- [ ] Các bước theo TDD như trên. Commit `feat(admin): manage team islands`.

### Task 8: Landmark cho chủ đề đợt 2 (một worker cho mỗi chủ đề)

Các chủ đề: `zen`, `snow`, `tropical`, `oasis`, `lighthouse`, `greenhouse`.

**Hợp đồng chung** (Task 2/4 tạo registry; mỗi worker chủ đề chỉ thêm đúng 1 dòng vào registry):
- File: `src/features/garden3d/engine/themes/<id>.ts`, viết theo style của `engine/decor.ts` (JS có `// @ts-nocheck`, dùng `Sheet`, `kit.ts`, tên màu trong `palette.ts`).
- Export `build<Id>Landmark(seed: string, wild: number)`. Hàm trả về `{ group: THREE.Group; sheets: Sheet[]; glows: [x, y, z, r, k?][]; blocks: [x, z, r][]; update(dt, t, calm): void; dispose(): void }`.
  - Landmark đặt tại `windmillSpot(seed, wild)` và thay cho cối xay gió.
  - Có thể rải thêm vài cụm nhỏ (cây, đá…) trong cùng các sheet, miễn tránh được `countrysideReserved(seed, wild)`.
- Ngân sách: tổng ≤ **10 draw call** (sheet, cùng instanced mesh nếu có), không dùng texture mới, không dùng dependency mới. Hiệu ứng chuyển động (tia hải đăng, tuyết rơi, lá cọ đung đưa) chỉ chạy khi `!calm`.
- Registry: `src/features/garden3d/engine/themes/index.ts` export `LANDMARKS: Record<string, (seed, wild) => Landmark>`. Mỗi worker chủ đề thêm đúng 1 dòng `<id>: build<Id>Landmark`.
- Màu nền đảo (tuyết trắng, cát vàng) là trường `ground` trong `THEMES` và do Task 4 áp dụng. Worker chủ đề chỉ ghi hex mong muốn vào báo cáo.
- Test: `src/features/garden3d/engine/themes/<id>.test.ts` (vitest, môi trường của `critters.test.ts`). Builder chạy được với 3 seed và `wild` từ 3 đến 6; số draw call ≤ 10; mọi `blocks` nằm trong `islandHalf`; `dispose()` không throw.
