# Teslim etiketleri

- **Task:** [CU-z8r3fe99j2 · 059 · T-42.1 · Planlanan epic'leri teslim etiketleriyle listele](https://app.clickup.com/t/z8r3fe99j2)
- **Story:** US-42 · Direktör, seçtiği tarihe kadar teslim edilmesi gereken epic'lerden hangilerinin zamanında teslim edildiğini, hangilerinin geciktiğini ve hangilerinin hâlâ açık olduğunu görür; teslim açığının hangi işlerden kaynaklandığını belirler.
- **Karşıladığı AC'ler:** AC-42.1, AC-42.2
- **Dayandığı kurallar:** Sprint başlangıç planı (T-41.1, [`sprint-baslangic-plani.md`](sprint-baslangic-plani.md)) · Ortak gecikme kuralı (T-47.0, [`gecikme-kurali.md`](gecikme-kurali.md)) · Ortak iş sayım kuralı (T-53.0, [`is-sayim-kurali.md`](is-sayim-kurali.md))
- **Kod:** [`lib/teslim-etiketi.ts`](../../lib/teslim-etiketi.ts) · testler: [`lib/teslim-etiketi.test.ts`](../../lib/teslim-etiketi.test.ts)
- **Durum:** Tech Lead onayı bekliyor

## Kural

Liste, sprint başlangıç planındaki epic'lerden oluşur. Her epic için **ilk hedef tarih** (plandaki ilk teslim tarihi) ve **kapanış tarihi** gösterilir. Günler Türkiye saatine göre. Veri `izleme.tasks`'tan okunur; görev geçmişi (`izleme.task_snapshots`) okunmaz (PO kararı, 6 Aralık: geçmiş saklanır, ekran okumaz).

| Epic şu an                          | Karşılaştırma            | Etiket                  |
| ----------------------------------- | ------------------------ | ----------------------- |
| Açık (yeniden açılan dahil)         | Hedef gün bugün          | `Bugün teslim edilecek` |
| Açık                                | Hedef gün geçmiş         | `Gecikmiş (N gün)`      |
| Açık                                | Hedef gün ileride        | `Açık`                  |
| Kapalı                              | Kapanış günü ≤ hedef gün | `Zamanında`             |
| Kapalı                              | Kapanış günü > hedef gün | `Geç`                   |
| Kapalı                              | Kapanış tarihi boş       | `Doğrulanamadı`         |
| Hedef tarihi yok / epic bulunamıyor | —                        | `Doğrulanamadı`         |

1. **Kapalı:** ClickUp durumu `CLOSED` (T-53.0). Diğer bütün durumlar, engelli (`BLOCKED`) dahil, açıktır.
2. **Kapanış günü:** `izleme.tasks.clickup_closed_at`'in Türkiye saatine göre günü. Hedef günün 23:59'una kadar kapanan epic zamanındadır.
3. **Yeniden açılan epic açık görünür:** önceden kapanmış olsa da bugün açıksa açık etiketlerinden birini alır, kapanış tarihi gösterilmez.
4. **Gecikme günü** ortak gecikme kuralından gelir: bugün − hedef gün (takvim günü).
5. Renkler `DESIGN.md`'deki "Teslim karşılaştırması (US-42)" satırında: `Zamanında` success, `Geç` warning, açık olanlar nötr nokta (`text2`; DESIGN_RULES'ta `info` yok).
6. Seçilen güne kadarki karşılama oranı (`%75 (3/4)`) ayrı kuralda: [`plan-karsilama-orani.md`](plan-karsilama-orani.md) (T-42.2).

## Veri kaynağı

| Alan            | Kaynak                                                                |
| --------------- | --------------------------------------------------------------------- |
| Epic, ad, ekip  | Sprint başlangıç planı (T-41.1, önerilen `izleme.sprint_start_plans`) |
| İlk hedef tarih | Plandaki ilk teslim tarihi (değişmez)                                 |
| Bugünkü durum   | `izleme.tasks.status_name`                                            |
| Kapanış tarihi  | `izleme.tasks.clickup_closed_at`                                      |

## Örnek (testlerde var)

Bugün 10 Aralık 2026.

| Epic | Hedef     | Bugün  | Kapanış  | Etiket                  |
| ---- | --------- | ------ | -------- | ----------------------- |
| E-1  | 3 Aralık  | CLOSED | 2 Aralık | `Zamanında`             |
| E-2  | 3 Aralık  | CLOSED | 5 Aralık | `Geç`                   |
| E-3  | 10 Aralık | açık   | —        | `Bugün teslim edilecek` |
| E-4  | 7 Aralık  | açık   | —        | `Gecikmiş (3 gün)`      |
| E-5  | 4 Aralık  | CLOSED | boş      | `Doğrulanamadı`         |

## Açık noktalar (varsayımlar)

1. **Ekran:** Bu PR kuralı, testleri ve listeyi (`teslimListesi()`) ekler. Plan kaydının tablosu divizyon-veri'de kurulunca ekran bu listeyi okur.
2. **Hedef tarihi olmayan epic:** karşılaştırılacak tarih olmadığı için `Doğrulanamadı`.
3. **Epic tanımı:** liste plandan gelir; epic tanımı PO kararını bekliyor. Tanım tek yerde, `epicMi()`'de (T-41.1); değişirse bu kural değişmez.
4. **"O tarihteki statü" sütunu:** kart bu sütunu istiyor ama geçmiş veri gerektiriyor; PO'ya ayrıca soruluyor. Cevap gelene kadar sütun yok.
