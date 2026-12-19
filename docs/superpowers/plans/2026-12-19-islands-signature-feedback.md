# Đảo theo team, vòng 2: nhận diện riêng, cầu, sông (để user feedback)

> Trạng thái: **đề xuất, chưa làm.** User ghi feedback vào các ô `Feedback:` bên dưới. Khi đã chốt, file này thành spec cho plan triển khai.
> Bối cảnh: đã seed workspace `garden` thành 7 đảo (`supabase/seed-islands.sql`). Plan gốc: `2026-12-16-team-islands.md`.

## Vấn đề user thấy (2026-12-19)

1. Nhìn từ xa, đảo nào cũng giống nhau.
2. Cầu nối chằng chịt.
3. Đảo nào cũng có sông cắt ngang.
4. Các đảo cách đều nhau, cùng độ cao, không tự nhiên như đảo nổi trong phim Avatar.
5. Muốn có các đảo nhỏ trống, lơ lửng quanh đảo làm vật trang trí (không phải đảo nào cũng có).

---

## 1. Vì sao các đảo nhìn giống nhau

Nguyên nhân, đã kiểm tra trong code:

- **Phần lớn đảo giống hệt nhau.** Đảo nào cũng có cùng lưới ô plot, cùng lối đi đất, cùng quảng trường đèn lồng ở giữa, cùng chuồng ngựa và sân trại ở hai góc trước (`wildFeature` cố định các góc), và cùng con sông (xem mục 3). Chủ đề chỉ đổi các feature nhỏ ở bốn cạnh vùng quê (`THEMES[].sides`).
- **Landmark quá nhỏ so với đảo.** Landmark nằm gọn trong bán kính khoảng 3 m, đặt ở chỗ cối xay gió, trong khi đảo rộng khoảng 50–70 m. Zoom ra thì landmark chỉ còn vài pixel.
- **Màu nền yếu hoặc không có.** Chỉ zen, tropical, snow và oasis có `ground`, và đều là màu nhạt gần với xanh cỏ. Sáu chủ đề đợt 1 không đổi màu gì.
- **Vách đá dưới đảo giống nhau** (cùng màu nâu đất), mà khi nhìn từ xa đây lại là phần chiếm nhiều diện tích nhất.

### Đề xuất: mỗi đảo một "chữ ký" nhận ra được từ xa

Xếp theo mức hiệu quả nhìn từ xa trên chi phí bỏ ra:

| # | Thay đổi | Ví dụ | Chi phí |
|---|---|---|---|
| A | **Màu nền đậm, rõ khác nhau** cho cả 12 chủ đề, áp lên cả cỏ lẫn lối đi | snow trắng tuyết, oasis cát vàng cam, tropical cát vàng và viền biển, zen rêu xanh đậm, greenhouse xanh lá non, lighthouse xanh xám biển | Rẻ (chỉ đổi màu, không thêm draw call) |
| B | **Vách đá theo chủ đề** (màu và dải lớp) | snow có băng xanh và tuyết phủ mép, oasis đá sa thạch đỏ cam, tropical có viền cát và bọt sóng, zen đá xám rêu, lighthouse đá đen vách biển | Rẻ |
| C | **Cây cối theo chủ đề**: thay cây chung bằng cây của chủ đề trên toàn đảo | snow có thông phủ tuyết, tropical và oasis có cọ, zen có anh đào hồng, fairy có nấm lớn | Vừa (đổi bảng cây, dùng instancing nên draw call gần như không tăng) |
| D | **Landmark to lên** (khoảng 2.5–3 lần) và đặt ở chỗ dễ thấy (góc sau, nhô cao) | hải đăng cao vượt đảo, nhà kính lớn, cổng torii to | Rẻ (scale lại, giữ ngân sách ≤10 draw call) |
| E | **Hiệu ứng không khí riêng cho từng chủ đề** nhìn thấy từ xa | tuyết rơi phủ cả đảo, đom đóm cho fairy, cánh hoa anh đào bay cho zen, sương biển cho lighthouse | Vừa (thêm 1 instanced mesh mỗi đảo) |
| F | **Bỏ các góc trại cố định** (chuồng ngựa, sân trại) khỏi đảo không phải nông trại | — | Rẻ |

**Đề xuất làm trước:** A + B + D + F, vì rẻ và đổi diện mạo từ xa nhiều nhất. Sau đó làm C, rồi E nếu vẫn chưa đủ khác.

Feedback:

---

## 2. Cầu chằng chịt

Nguyên nhân: model hiện vẽ **một cây cầu cho mỗi cặp đảo có lời cảm ơn qua lại** (`buildModel`, map `counts`). Với 7 đảo, dữ liệu seed sinh ra 17 cây cầu, cắt chéo nhau.

### Đề xuất: mô hình "nan hoa"

- Mỗi đảo vệ tinh có **đúng 1 cầu, nối về đảo trung tâm** (`main`). Tổng số cầu là số đảo trừ 1. Cầu không còn cắt nhau, vì các đảo vốn đã xếp thành vòng quanh main.
- Bậc cầu (dây, gỗ, lễ hội) tính theo **tổng lời cảm ơn giữa đảo đó và tất cả các đảo khác**. Các ngưỡng 1–4 / 5–11 / 12+ có thể nâng lên, vì con số giờ là tổng.
- Đảo chưa có lời cảm ơn nào với đảo khác: **(a)** vẫn có cầu dây mặc định để nối vào trung tâm, hay **(b)** không có cầu?
- Nhánh phụ không chọn (giữ cầu theo cặp, chỉ vẽ cầu cho 1–2 cặp nhiều nhất) vì vẫn rối.

Feedback (chọn a hay b, ngưỡng mới bao nhiêu):

---

## 3. Đảo nào cũng có sông

Nguyên nhân: `buildScenery` luôn gọi `planRiver`, nên đảo nào cũng có một dòng sông xuyên qua, với thác nước, cầu gỗ nhỏ và các lối đi bị cắt. Sông được thiết kế cho đảo duy nhất ban đầu và chưa từng được tắt theo chủ đề.

### Đề xuất: sông là thuộc tính của chủ đề

Thêm `water` vào `THEMES`, với các giá trị:
- `"river"`: giữ như hiện tại. Dùng cho đảo main (nông trại) và lake.
- `"none"`: không có sông, cỏ liền một mảng. Dùng cho snow, oasis, greenhouse, camp, orchard, meadow, lighthouse.
- `"stream"`: một khe nước nhỏ không có thác. Tuỳ chọn cho zen và fairy.
- Tropical: không có sông, nhưng có viền biển hoặc cát quanh đảo (gộp vào mục 1B).

Cần lưu ý thêm:
- Cối xay nước (`watermill`) cần sông. Đảo không có sông thì bỏ cối xay nước.
- Lưới đi lại của động vật (nav), vị trí đèn đường và chỗ đặt landmark đều đang tính đến sông. Phải test lại với đảo không có sông.

Feedback:

---

## 5. Các đảo cách đều nhau và cùng độ cao, nhìn không tự nhiên

Nguyên nhân: `layoutIslands` chia góc đều trên một vòng tròn, chọn bán kính nhỏ nhất để không đảo nào chồng nhau, và đặt mọi đảo ở **cùng độ cao y = 0**. Kết quả là một vòng tròn rất "toán học", không giống cụm đảo nổi kiểu Avatar.

### Đề xuất: bố trí lệch có kiểm soát

Mọi độ lệch dưới đây là ngẫu nhiên nhưng cố định theo id đảo (seed), nên đảo không nhảy chỗ sau mỗi lần tải lại trang.

| # | Thay đổi | Gợi ý giá trị |
|---|---|---|
| G | **Khoảng cách khác nhau**: bán kính của từng đảo lệch ±25% quanh vòng, góc lệch ±12° | Vẫn giữ khe tối thiểu `GAP` để không chồng nhau |
| H | **Độ cao khác nhau**: mỗi đảo vệ tinh cao hoặc thấp hơn đảo chính | y từ -8 đến +10 m. Đảo nằm thấp phía trước, đảo cao phía sau, để không che nhau |
| I | **Đảo bồng bềnh**: nhấp nhô lên xuống chậm, lệch pha giữa các đảo | Biên độ 0.3–0.6 m, chu kỳ 8–14 giây. Tắt khi bật Pause motion. Cầu phải nhấp nhô theo cả hai đầu |
| J | **Nghiêng nhẹ** (xoay quanh trục đứng) để lưới ô không song song tuyệt đối | ±8°. Cần kiểm tra lại cầu, banner và camera |
| K | **Treo dưới đáy đảo**: rễ cây, dây leo, thác nước nhỏ rơi xuống mây (chỉ đảo có nước) | Tạo cảm giác "đảo nổi" rõ hơn khi nhìn từ xa |

Rủi ro cần test: cầu nối giữa hai đảo khác độ cao sẽ dốc (có thể cần cầu thang dây hoặc cầu cong), camera fit, chọn plot bằng chuột (`islandAt` hiện chỉ xét x/z), và vị trí mây.

Feedback (chọn những mục nào; biên độ độ cao bao nhiêu):

---

## 6. Đảo nhỏ trang trí lơ lửng quanh đảo (đảo trống, không có người)

Hiện trạng: mỗi đảo đã có **5 tảng đá nổi nhỏ** (`floatingRocks` trong `engine/river-island.ts`), nhưng **vị trí giống hệt nhau trên mọi đảo**. Đây cũng là một lý do khiến các đảo trông như nhau.

### Đề xuất: cụm đảo vệ tinh mini, không phải đảo nào cũng có

- **Không phải đảo nào cũng có:** khoảng 50–60% số đảo có cụm này, chọn theo seed. Đảo chính luôn có. Đảo có cụm thì có 1–4 đảo mini.
- **Đảo mini là gì:** một mỏm đất nổi rộng 2–6 m, không có plot và không có người. Hình dạng và độ cao khác nhau, nhấp nhô lệch pha. Mặt trên mang chút trang trí theo chủ đề của đảo mẹ:

| Chủ đề | Đảo mini có thể có |
|---|---|
| Nông trại, vườn cây | 1 cây ăn trái, đống rơm, chú cừu |
| Vườn thiền | cây anh đào nhỏ, đèn đá, vài viên đá cuội |
| Đảo tuyết | thông phủ tuyết, người tuyết nhỏ, tảng băng |
| Nhiệt đới | 1 cây cọ, cát và vỏ sò |
| Ốc đảo | cồn cát, xương rồng |
| Hải đăng | đá vách, phao, hải âu đậu |
| Nhà kính, đồng hoa | chậu hoa, bụi hoa |
| Rừng tiên | nấm lớn, đom đóm |

- **Vị trí:** quanh mép đảo mẹ, ở độ cao lệch (một số cao hơn, một số thấp hơn đảo mẹ), tránh đường đi của cầu và tránh che đảo khác.
- **Thay cho 5 tảng đá cố định hiện tại**, hoặc giữ đá nhưng rải ngẫu nhiên theo seed.
- **Chi phí:** dùng chung 1 instanced mesh cho đất của mọi đảo mini, cùng 1–2 sheet trang trí cho mỗi đảo mẹ. Ước tính chưa tới 3 draw call mỗi đảo. Tắt khi đảo nằm ngoài khung nhìn, như phần culling hiện có.
- Có thể thêm (tuỳ chọn): vài đảo mini lạc giữa các đảo lớn, không thuộc đảo nào, để khoảng trời giữa các đảo bớt trống.

Feedback (tỉ lệ đảo có cụm, số đảo mini, có muốn đảo mini lạc giữa các đảo không):

---

## 7. Việc còn mở từ vòng 1

- Trên app thật **chưa có cách tạo đảo thứ hai** khi workspace mới có 1 đảo: màn chọn team chỉ hiện khi đã có từ 2 đảo, còn `/admin/islands` không có nút tạo. Có ba cách:
  1. Admin tạo đảo trong `/admin/islands` (cần migration 0013 cho phép insert).
  2. Member tự tạo: luôn hỏi team ở lần cảm ơn đầu tiên.
  3. Làm cả hai.

Feedback:

---

## 8. Thứ tự làm (theo độ phức tạp, dễ trước)

Mục trong ngoặc là mã đề xuất ở các phần trên. Các chỗ user chưa chốt dùng mặc định ghi trong cột cuối.

### P1: Dễ (chỉ đổi dữ liệu hoặc màu, ít file, rủi ro thấp)

| # | Task | File chính | Mặc định nếu chưa chốt |
|---|---|---|---|
| 1 | Màu nền đậm, khác hẳn nhau cho 12 chủ đề (A) | `garden3d/themes.ts` | Theo bảng mục 1 |
| 2 | Vách đá theo chủ đề: màu đất, dải lớp, mép tuyết hoặc cát (B) | `themes.ts`, `engine/river-island.ts` (`drawCliffs`) | — |
| 3 | Bỏ chuồng ngựa và sân trại ở góc cho đảo không phải nông trại (F) | `model.ts` (`wildFeature`) | Chỉ `farm` giữ các góc này |
| 4 | Landmark to gấp 2.5–3 lần (D) | `engine/themes/*.ts` hoặc scale trong `decor.ts` | Scale 2.5×, vẫn ≤ 10 draw call |
| 5 | Cầu kiểu nan hoa: mỗi đảo 1 cầu về đảo trung tâm (mục 2) | `model.ts` (bridges) | **(a)** Luôn có cầu dây. Ngưỡng cầu gỗ 10, cầu lễ hội 25 |

### P2: Vừa (đổi logic, phải test lại đường đi của động vật, đèn, cầu)

| # | Task | File chính | Mặc định |
|---|---|---|---|
| 6 | Sông theo chủ đề: `water: river \| none` (mục 3) | `themes.ts`, `scenery.ts`, `river.ts`, `decor.ts` (cối xay nước), `world.ts` (nav) | Chỉ `farm` và `lake` có sông. Chưa làm `stream` |
| 7 | Khoảng cách và góc lệch theo seed (G) | `layout.ts` (`layoutIslands`) | Bán kính ±25%, góc ±12°, vẫn giữ `GAP` |
| 8 | 5 tảng đá nổi rải theo seed, thay vị trí cố định (một phần mục 6) | `engine/river-island.ts` (`floatingRocks`) | — |
| 9 | Admin tạo đảo mới trong `/admin/islands` (mục 7) | migration 0013, `app/admin/(panel)/islands/*` | Chỉ admin. Member tự tạo để sau |

### P3: Khó hơn (đụng vị trí 3D của cả đảo, camera, chọn plot bằng chuột)

| # | Task | File chính | Mặc định |
|---|---|---|---|
| 10 | Đảo cao thấp khác nhau (H) và cầu dốc giữa hai độ cao | `layout.ts`, `model.ts` (`oy`), `world.ts` (`place`, `islandAt`, culling), `scenery.ts` (`buildBridges`), `stage.ts` (camera) | y từ -8 đến +10 m |
| 11 | Đảo nhấp nhô chậm (I), cầu nhấp nhô theo | `world.ts` (update), `scenery.ts` (cầu) | Biên độ 0.4 m, chu kỳ 8–14 giây, tắt khi Pause motion |
| 12 | Đảo mini trang trí theo chủ đề, khoảng 50–60% đảo có (mục 6) | file mới `engine/islets.ts`, `world.ts` | Mỗi đảo 1–4 đảo mini, chưa làm đảo mini lạc |
| 13 | Cây cối theo chủ đề trên toàn đảo (C) | `scenery.ts`, `vignettes.ts`, `themes.ts` | — |

### P4: Làm sau, tuỳ feedback

| # | Task |
|---|---|
| 14 | Xoay nhẹ ±8° (J) |
| 15 | Rễ và dây leo treo dưới đáy đảo, thác rơi xuống mây (K) |
| 16 | Hiệu ứng không khí theo chủ đề: tuyết, đom đóm, cánh hoa, sương (E) |
| 17 | Đảo mini lạc giữa các đảo lớn |
| 18 | ~~Member tự tạo team khi workspace mới có 1 đảo~~ (bỏ, 2026-12-20) |

### Cách giao việc dự kiến

- P1: task 1–3 gom chung 1 worker (cùng `themes.ts`). Task 4 và task 5 mỗi task 1 worker. Chạy song song.
- P2: task 6, 7, 8, 9 mỗi task 1 worker, chạy song song. Task 6 và 8 cùng đụng `river-island.ts`, nên task 8 làm sau task 6.
- P3: làm tuần tự 10 → 11, vì cả hai đụng vị trí đảo. Task 12 và 13 chạy song song với nhau.
- Mỗi đợt xong thì merge, chạy test, typecheck và lint, chụp ảnh 7 đảo trên workspace `garden`, rồi push thẳng lên `main`.

---

## 9. Đảo trung tâm chưa có concept riêng (user hỏi 2026-12-19)

Hiện trạng: "đảo trung tâm" chỉ là đảo được tạo sớm nhất (tid `main`), chủ đề nông trại. Thứ duy nhất làm nó khác là mọi cầu đều nối về nó và nó có sông với thác. Nó không có kích thước, độ cao hay công trình nào báo hiệu "đây là trung tâm".

### Đề xuất: đảo Quảng trường chung (Hub), không thuộc team nào

| # | Ý tưởng | Ghi chú |
|---|---|---|
| L | **Cây Kudos khổng lồ** ở giữa: tán to dần theo tổng số lời cảm ơn của cả workspace, ra hoa với màu của các team | Thấy được từ xa, là "ngọn hải đăng" của cả vườn |
| M | **Cổng cầu**: mỗi cầu chạm đảo trung tâm qua một cổng mang màu và emoji của đảo bên kia | Biến đảo thành nút giao, nhìn là hiểu |
| N | **To hơn và cao hơn** các đảo khác, viền vách đá màu vàng hoặc đá trắng, thác nước rơi ra nhiều phía | Cần phối hợp với task 10 (độ cao: đảo chính y=0 thì các đảo khác thấp hơn một chút) |
| O | **Bảng tin chung**: banner hoặc tháp chuông hiện số kudos của cả workspace trong tuần | Có thể gom với L |

Hai hướng về dữ liệu:
- (a) Giữ nguyên: đảo `main` vẫn là đảo của team đầu tiên, chỉ thêm L, M, N lên trên. Ít việc, không cần migration.
- (b) Tách hẳn: đảo Hub không có plot của ai, team nào cũng có đảo riêng. Cần đổi model và có thể cần migration.

Feedback (chọn ý nào, hướng a hay b): **Hướng (a). Duyệt M (cổng cầu)**, và mỗi cây cầu mang chủ đề của đảo nó dẫn tới (đi sang đảo tuyết thì cầu băng...). **Bỏ tính năng lớn dần theo số kudos** (bỏ các cấp cầu dây, cầu gỗ có cờ, cầu có đèn lồng). L, N, O chưa duyệt.

### Quyết định cho đảo trung tâm (2026-12-19)

User chọn:
- **Cây Kudos khổng lồ** kiểu cây thế giới Yggdrasil. Mặc định đã rất lớn, **không lớn dần**. Hoa mang màu của tất cả các đội, phát sáng khi trời tối.
- **Thác nước đổ ra 4 phía**, một vành mây quanh chân đảo và đèn lồng nổi bay vòng quanh.
- **Cột sáng hoặc hào quang** trên đỉnh cây, như ngọn hải đăng của cả vườn.

Không chọn: làm đảo trung tâm cao nhất hoặc to nhất.
