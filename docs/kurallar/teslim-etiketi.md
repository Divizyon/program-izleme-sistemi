# Teslim etiketleri

- **Task:** [CU-z8r3fe99j2 · 059 · T-42.1 · Planlanan epic'leri teslim etiketleriyle listele](https://app.clickup.com/t/z8r3fe99j2)
- **Story:** US-42 · Direktör, seçtiği tarihe kadar teslim edilmesi gereken epic'lerden hangilerinin zamanında teslim edildiğini, hangilerinin geciktiğini ve hangilerinin hâlâ açık olduğunu görür; teslim açığının hangi işlerden kaynaklandığını belirler.
- **Karşıladığı AC'ler:** AC-42.1, AC-42.2
- **Dayandığı kurallar:** Sprint başlangıç planı (T-41.1, [`sprint-baslangic-plani.md`](sprint-baslangic-plani.md)) · Ortak gecikme kuralı (T-47.0, [`gecikme-kurali.md`](gecikme-kurali.md)) · Ortak iş sayım kuralı (T-53.0, [`is-sayim-kurali.md`](is-sayim-kurali.md))
- **Kod:** [`lib/teslim-etiketi.ts`](../../lib/teslim-etiketi.ts) · testler: [`lib/teslim-etiketi.test.ts`](../../lib/teslim-etiketi.test.ts)
- **Durum:** Tech Lead onayı bekliyor

## Kural

Liste, sprint başlangıç planındaki epic'lerden oluşur. Her epic için **ilk hedef tarih** (plandaki ilk teslim tarihi), **o tarihteki statü** ve **kapanış tarihi** gösterilir. Günler Türkiye saatine göre.

| Epic şu an                          | Hedef gün           | Hedef gündeki statü | Etiket                  |
| ----------------------------------- | ------------------- | ------------------- | ----------------------- |
| Açık (yeniden açılan dahil)         | Bugün               | —                   | `Bugün teslim edilecek` |
| Açık                                | Geçmiş              | —                   | `Gecikmiş (N gün)`      |
| Açık                                | İleride             | —                   | `Açık`                  |
| Kapalı                              | Bugün ya da ileride | —                   | `Zamanında`             |
| Kapalı                              | Geçmiş              | Kapalı              | `Zamanında`             |
| Kapalı                              | Geçmiş              | Açık                | `Geç`                   |
| Kapalı                              | Geçmiş              | Bulunamadı          | `Doğrulanamadı`         |
| Hedef tarihi yok / epic bulunamıyor | —                   | —                   | `Doğrulanamadı`         |

1. **Kapalı:** ClickUp durumu `CLOSED` (T-53.0). Diğer bütün durumlar, engelli (`BLOCKED`) dahil, açıktır.
2. **Yeniden açılan epic açık görünür:** hedef gününde kapalı olsa bile bugün açıksa açık etiketlerinden birini alır, kapanış tarihi gösterilmez.
3. **Gecikme günü** ortak gecikme kuralından gelir: bugün − hedef gün (takvim günü).
4. **Hedef gündeki statü:** hedef gününün (Türkiye saati) son senkron kaydındaki durum. O gün kayıt yoksa statü bulunamamıştır ve hedefi geçmiş kapalı epic `Doğrulanamadı` olur. Hedefi geçmemiş epic için bu bilgiye gerek yoktur.
5. Renkler `DESIGN.md`'deki "Teslim karşılaştırması (US-42)" satırında: `Zamanında` success, `Geç` warning, açık olanlar info.

## Veri kaynağı

| Alan                | Kaynak                                                                    |
| ------------------- | ------------------------------------------------------------------------- |
| Epic, ad, ekip      | Sprint başlangıç planı (T-41.1, önerilen `izleme.sprint_start_plans`)     |
| İlk hedef tarih     | Plandaki ilk teslim tarihi (değişmez)                                     |
| Bugünkü durum       | `izleme.tasks.status_name`                                                |
| Kapanış tarihi      | `izleme.tasks.clickup_closed_at`                                          |
| Hedef gündeki statü | `izleme.task_snapshots` (`clickup_task_id`, `snapshot_at`, `status_name`) |

## Örnek (testlerde var)

Bugün 10 Aralık 2026.

| Epic | Hedef     | Hedef gündeki statü | Bugün  | Etiket                  |
| ---- | --------- | ------------------- | ------ | ----------------------- |
| E-1  | 3 Aralık  | closed              | CLOSED | `Zamanında`             |
| E-2  | 3 Aralık  | in progress         | CLOSED | `Geç`                   |
| E-3  | 10 Aralık | —                   | açık   | `Bugün teslim edilecek` |
| E-4  | 7 Aralık  | —                   | açık   | `Gecikmiş (3 gün)`      |
| E-5  | 4 Aralık  | kayıt yok           | CLOSED | `Doğrulanamadı`         |

## Açık noktalar (varsayımlar)

1. **Ekran:** Bu PR kuralı, testleri ve listeyi (`teslimListesi()`) ekler. Plan kaydının tablosu divizyon-veri'de kurulunca ekran bu listeyi okur.
2. **Hedef tarihi olmayan epic:** karşılaştırılacak tarih olmadığı için `Doğrulanamadı`.
3. **Epic tanımı:** plandan gelir; PO kararıyla yalnızca ClickUp'ta tipi Epic olan kartlar olacak, değişiklik yalnızca `epicMi()`'de.
4. **Hedef gündeki statü** için o günün son senkron kaydı kullanılır; senkron o gün hiç çalışmadıysa statü bulunamaz.
