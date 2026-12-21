# Marketplace olgunluk geçmişini okuma

- **Task:** [CU-z8r3feaxby · T-4.5 · Marketplace olgunluk geçmişini oku](https://app.clickup.com/t/z8r3feaxby) · AC-04.10
- **Dayandığı sözleşme:** `marketplace.pizle_marketplace_maturity_history_v1` (`divizyon-veri` `20261211045600_marketplace_olgunluk_gecmisi.sql`, dv#158)
- **Kod:** [`lib/marketplace-olgunluk-gecmisi.ts`](../../lib/marketplace-olgunluk-gecmisi.ts) · [`lib/supabase/marketplace-olgunluk-deposu.ts`](../../lib/supabase/marketplace-olgunluk-deposu.ts) · testler: [`lib/marketplace-olgunluk-gecmisi.test.ts`](../../lib/marketplace-olgunluk-gecmisi.test.ts)

## Kural

Program İzleme olgunluk geçmişini kendisi tutmaz (K4). Ekran açılışında ve "Yenile"de, ürün görünümünün (`pizle_marketplace_v1`, T-4.3) yanında sunucuda `service_role` ile okunur. Ürünün güncel seviyesi ürün görünümündeki tek değerdir (AC-04.3); geçmiş bunun yerine geçmez.

### Okunan ve okunmayan alanlar

| Görünüm kolonu      | Panel alanı    | Not                                                  |
| ------------------- | -------------- | ---------------------------------------------------- |
| `event_id`          | `id`           | Aynı andaki olayların sırası                         |
| `product_id`        | `urunId`       |                                                      |
| `previous_maturity` | `oncekiSeviye` | İlk seçimde boş                                      |
| `new_maturity`      | `yeniSeviye`   | Seviye temizlendiyse boş                             |
| `changed_at`        | `tarih`        | Ekranda `lib/tarih.ts` ile gösterilir                |
| `is_baseline`       | `tahmini`      | Marketplace'in tahmini başlangıcı                    |
| `changed_by`        | —              | **Okunmaz.** Sorguda seçilmez, şemada ve modelde yok |

### Sıra

Geçmiş ürün bazında döner. Her ürünün olayları ilk seçim dahil `changed_at`, ardından `event_id` sırasıyla gelir (görünümün sözleşmesindeki sıra).

### Önceki seviyede kalınan gün

- Her olay için `oncekiSeviyedeGun`, bir önceki olaydan bu olaya kadar geçen **Türkiye takvim günü** farkıdır. Örnek: 1 Aralık'ta Demo, 8 Aralık'ta Beta → "Demo → Beta, 7 gün".
- Ürünün ilk olayında süre yoktur (`null`).
- Bir önceki olay tahmini başlangıçsa (`is_baseline = true`) başlangıç zamanı gerçek olmadığı için süre hesaplanmaz (`null`). Tahmini olayın kendisi de süreye katılmaz.

### Yetki ve hata

- İzin ürün okumasıyla aynıdır: `getClaims()` ve `ortak.has_permission('izleme', 'marketplace', 'read')`. Yetkisiz kullanıcı için görünüme gidilmez.
- Görünüm yoksa `gorunum_yok`, okuma başarısızsa `hata` döner; ekran kırılmaz.
- Geçersiz satır sabit hata koduyla (`docs/kurallar/hata-kodlari.md`) rapora girer ve atlanır; diğer satırlar okunur.
