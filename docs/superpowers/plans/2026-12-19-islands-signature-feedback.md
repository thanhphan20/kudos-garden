# Đảo theo team, vòng 2: nhận diện riêng, cầu, sông (để user feedback)

> Trạng thái: **đề xuất, chưa làm.** User ghi feedback vào các ô `Feedback:` bên dưới. Khi đã chốt, file này thành spec cho plan triển khai.
> Bối cảnh: đã seed workspace `garden` thành 7 đảo (`supabase/seed-islands.sql`). Plan gốc: `2026-12-16-team-islands.md`.

## Vấn đề user thấy (2026-12-19)

1. Nhìn từ xa, đảo nào cũng giống nhau.
2. Cầu nối chằng chịt.
3. Đảo nào cũng có sông cắt ngang.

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

## 4. Việc còn mở từ vòng 1

- Trên app thật **chưa có cách tạo đảo thứ hai** khi workspace mới có 1 đảo: màn chọn team chỉ hiện khi đã có từ 2 đảo, còn `/admin/islands` không có nút tạo. Có ba cách:
  1. Admin tạo đảo trong `/admin/islands` (cần migration 0013 cho phép insert).
  2. Member tự tạo: luôn hỏi team ở lần cảm ơn đầu tiên.
  3. Làm cả hai.

Feedback:
