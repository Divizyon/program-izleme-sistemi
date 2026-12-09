# Marketplace ürünlerini sprint ve ekiple eşleştirme

- **Task:** [CU-z8r3fe99kv · T-4.4 · Ürünü sprint ve ekiple ilişkilendir](https://app.clickup.com/t/z8r3fe99kv)
- **Dayandığı sözleşme:** `marketplace.pizle_marketplace_v1` (`divizyon-veri` `20261211043200_marketplace_izleme_gorunumu.sql`, dv#156) · T-4.3 okuma katmanı
- **Kod:** [`lib/marketplace-urunleri.ts`](../../lib/marketplace-urunleri.ts) · [`lib/supabase/marketplace-deposu.ts`](../../lib/supabase/marketplace-deposu.ts) · testler: [`lib/marketplace-urunleri.test.ts`](../../lib/marketplace-urunleri.test.ts)

## Kural

Marketplace ürünleri Program İzleme veritabanına kopyalanmaz (K4): sunucuda `marketplace.pizle_marketplace_v1` görünümünden okunur, doğrulanır ve ortak listelerle (`ortak.sprints` ve `ortak.users`) eşleştirilir.

### 1. Sprint eşleştirme (`sprint_id` → `ortak.sprints`)

| Durum                                         | `sprintId`  | `sprintEslesme` | `izleme.unmatched_records`                                                         |
| --------------------------------------------- | ----------- | --------------- | ---------------------------------------------------------------------------------- |
| `sprint_id` dolu ve `ortak.sprints`'te var    | `sprint_id` | `"eslesti"`     | Yazılmaz                                                                           |
| `sprint_id` dolu ve `ortak.sprints`'te yok    | `null`      | `"eslesmedi"`   | `source: "marketplace"`, `field: "sprint"`, `reason: "no_match"`, `id: sprint_id`  |
| `sprint_id` boş ve `source === "sprint_case"` | `null`      | `"eslesmedi"`   | `source: "marketplace"`, `field: "sprint"`, `reason: "no_match"`, `id: product_id` |
| `sprint_id` boş ve `source !== "sprint_case"` | `null`      | `"yok"`         | Yazılmaz (sprint zorunlu değil)                                                    |

- Sprint eşleşmediğinde **ürün atılmaz**; sprint alanı boş (`null`) olarak döner.
- Aynı eşleşmeyen sprint kimliği tek okumada `izleme.record_unmatched`'e bir kez yazılır.

### 2. Ekip üyeleri eşleştirme (`member_user_ids` → `ortak.users`)

- Görünümdeki her `member_user_ids` öğesi `ortak.users.id` listesinde aranır.
- Bulunan üye `{ kaynakKimlik: id, katilimciId: id, eslesti: true }` olarak döner ve `uyeKimlikleri` listesine eklenir.
- Bulunmayan üye **atılmaz**: `uyeler` listesinde `{ kaynakKimlik: id, katilimciId: null, eslesti: false }` olarak korunur ve `izleme.record_unmatched`'e kişi başına bir kez (`source: "marketplace"`, `field: "participant"`, `reason: "no_match"`) yazılır.

### 3. Yetki ve kişi düzeyi veri süzme

- Okumadan önce kullanıcının oturumu (`getUser()`) ve `ortak.has_permission('izleme', 'marketplace', 'read')` kontrol edilir; yetkisiz kullanıcı için görünüme gidilmez.
- Kişi düzeyindeki veri (`uyeler` ve `uyeKimlikleri`) rol matrisine göre sunucuda süzülür (`kisiVerisiniSuz`); yetkisiz role kişi kimliği gönderilmez.
