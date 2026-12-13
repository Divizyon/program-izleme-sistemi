# Hedef–gerçekleşen ve ürün dağılımları (E6-T11)

- **Task:** [CU-z8r3feb6p4 · 152 · E6-T11 · Hedef–gerçekleşen ve ürün dağılımlarını göster](https://app.clickup.com/t/z8r3feb6p4)
- **AC:** F6.4 AC-02, AC-03, AC-05
- **Kod:** [`lib/urun-hedef-gerceklesen.ts`](../../lib/urun-hedef-gerceklesen.ts) (kurallar, saf) · testler: `lib/urun-hedef-gerceklesen.test.ts`
- **Durum:** Hesap katmanı. Ekrana (Program İlerlemesi, E6-T01) bağlama E6-T01, E6-T09 (hedef) ve E6-T10 (gerçekleşen ürünler) birleşince yapılacak. `lib/` altında, çünkü ekranı başka bir özellik (E6-T01) kuruyor.

## Girdi

- **Hedef:** dönemin ürün hedefi (E6-T09 · `gecerliUrunHedefi`); girilmemişse `null`.
- **Gerçekleşen ürünler:** E6-T10'un listesi; her ürünün sprinti, güncel Ürün Sahibi'nin ekibi ve olgunluk seviyesi. Hangi ürünün sayılacağı E6-T10'un kuralıdır.
- **Kaynak:** Marketplace okunabildi mi.

## Kurallar

| Konu              | Kural                                                                                                            |
| ----------------- | ---------------------------------------------------------------------------------------------------------------- |
| Tamamlanma        | Gerçekleşen ÷ hedef, tam yüzdeye yuvarlanır; 100'ü aşabilir. Hedef yoksa yüzde gösterilmez.                      |
| Hedef yok         | "Hedef girilmedi"; gerçekleşen sayı ve dağılımlar yine görünür.                                                  |
| Veri yok          | Marketplace okunamazsa yalnızca bu bölüm "Veri yok" der; ekranın diğer bölümleri çalışır.                        |
| Sprint dağılımı   | Sprint başlangıcı eskiden yeniye; sprinti bilinmeyen ürün "Sprint bilgisi yok" satırında.                        |
| Ekip dağılımı     | Güncel Ürün Sahibi'nin ekibine göre (E6-T10), ekip adı sırasıyla; ekibi bilinmeyen "Ekip bilgisi yok" satırında. |
| Olgunluk dağılımı | Demo · Beta · Yayında · Durduruldu her zaman (0 olsa da); boş seviye "Seviye belirtilmemiş" satırında.           |
| Toplam            | Her dağılımın toplamı gerçekleşen ürün sayısına eşittir.                                                         |
| Son güncelleme    | Ekranda Marketplace'in son güncellemesi (`sonGuncellemeyiOku("marketplace")`) gösterilir; bağlama işinde.        |
