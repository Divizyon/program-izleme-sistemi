# Plan karşılama oranı

- **Task:** [CU-z8r3fe99m8 · 103 · T-42.2 · Plan karşılama oranını göster](https://app.clickup.com/t/z8r3fe99m8)
- **Story:** US-42 · Direktör, seçtiği tarihe kadar teslim edilmesi gereken epic'lerden hangilerinin zamanında teslim edildiğini, hangilerinin geciktiğini ve hangilerinin hâlâ açık olduğunu görür; teslim açığının hangi işlerden kaynaklandığını belirler.
- **Karşıladığı AC'ler:** AC-42.3
- **Dayandığı kurallar:** Sprint başlangıç planı (T-41.1, [`sprint-baslangic-plani.md`](sprint-baslangic-plani.md)) · Teslim etiketleri (T-42.1, [`teslim-etiketi.md`](teslim-etiketi.md)) · Ortak iş sayım kuralı (T-53.0, [`is-sayim-kurali.md`](is-sayim-kurali.md))
- **Kod:** [`lib/plan-karsilama-orani.ts`](../../lib/plan-karsilama-orani.ts) · testler: [`lib/plan-karsilama-orani.test.ts`](../../lib/plan-karsilama-orani.test.ts)
- **Durum:** Tech Lead onayı bekliyor

## Kural

Oran = seçilen güne kadar teslimi planlanan epic'lerden kapanmış olanlar / seçilen güne kadar teslimi planlanan epic'ler. Günler Türkiye saatine göre.

1. **Planlanan (payda):** sprint başlangıç planındaki ilk teslim tarihi seçilen gün ya da daha önce olan epic'ler. Hedef günü henüz gelmemiş epic, erken kapansa da orana girmez.
2. **Teslim tarihi olmayan epic** sayılmaz (T-41.2'deki gibi ayrı listede görünür).
3. **Kapanan (pay):** bunlardan bugün `CLOSED` olanlar (T-53.0). Yeniden açılan, engelli (`BLOCKED`) ve `izleme.tasks`'ta bulunamayan epic kapalı sayılmaz.
4. **Seçilen günden sonra kapanan epic** o gün için kapanmamış sayılır: kapanış günü `izleme.tasks.clickup_closed_at`'in Türkiye günü. Kapanış tarihi boşsa durum `CLOSED` olduğu için kapalı sayılır.
5. **Metin:** `%75 (3/4)`. Küsurat bir basamak (`%66,7 (2/3)`).
6. **Plan kaydı yoksa** ya da seçilen güne kadar planlanan epic yoksa: `Teslim hedefi yok`.

Görev geçmişi (`izleme.task_snapshots`) okunmaz (PO kararı, 6 Aralık).

## Örnek (testlerde var)

Seçilen gün 10 Aralık 2026.

| Epic | Hedef     | Bugün  | Kapanış  | Orana girer mi | Kapalı mı |
| ---- | --------- | ------ | -------- | -------------- | --------- |
| E-1  | 3 Aralık  | CLOSED | 2 Aralık | Evet           | Evet      |
| E-2  | 5 Aralık  | CLOSED | 6 Aralık | Evet           | Evet      |
| E-3  | 8 Aralık  | CLOSED | 8 Aralık | Evet           | Evet      |
| E-4  | 10 Aralık | açık   | —        | Evet           | Hayır     |
| E-5  | 18 Aralık | CLOSED | 4 Aralık | Hayır          | —         |

Sonuç: `%75 (3/4)`.

## Açık noktalar (varsayımlar)

1. **Ekran:** Bu PR kuralı ve testleri ekler. Plan kaydının tablosu divizyon-veri'de kurulunca ekran `planKarsilamaOrani()`'ni okur (T-41.1, T-42.1 ile aynı düzen).
2. **Geç kapanan epic:** hedeften sonra kapanan epic de kapanmış sayılır; oran "teslim edildi mi" sorusuna bakar, "zamanında mı" sorusunu teslim etiketleri (T-42.1) gösterir.
3. **Kapanış tarihi boş kapalı epic:** durum `CLOSED` olduğu için kapalı sayılır.
4. **Epic tanımı:** liste plandan gelir; tanım `epicMi()`'de (T-41.1), PO kararıyla değişirse bu kural değişmez.
