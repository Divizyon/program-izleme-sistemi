# Direktörlük özeti · eksik ve kısmi önceki ay (E8-T08)

- **Task:** [CU-z8r3fec3gc · 168 · E8-T08 · Eksik ve kısmi önceki ay durumlarını göster](https://app.clickup.com/t/z8r3fec3gc)
- **Story:** IZL-US8.2.2 · **AC:** AC-1…AC-3
- **Kod:** [`lib/onceki-ay-durumu.ts`](../../lib/onceki-ay-durumu.ts) (saf) · testler: `lib/onceki-ay-durumu.test.ts`
- **Bağlı:** önceki aya göre değişim E8-T07 ([kural](onceki-aya-gore-degisim.md)); ay sonu değerleri E8-T09 ([kural](ay-sonu-degerleri.md)); kartlar E8-T02–T05.

Bu adımda yalnız saf kısım var: kartın önceki ay alanında ne yazacağı. Kartlar bağlanınca her kart kendi metriğini, bu ayın canlı değerini, önceki ayın ay sonu kaydını ve (kısmiyse) verinin başladığı günü `oncekiAyAlani`'na verir; gelişim kartı yayımlanmış 360° dönemlerinin yayım anlarını `gelisimDonemMesaji`'na verir.

## Kural

| Durum                       | Ekranda                                                                                                                                                         |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Önceki ayın değeri yok      | Fark alanında **"önceki ay verisi yok"**; fark 0 yazılmaz, önceki ay değeri yazılmaz (AC-1). Kaynağı okunamadığı için ay sonu satırı yazılmamış metrik de budur |
| Önceki ayın değeri kısmi    | Değerin yanında **"kısmi veri (19–30 Kasım)"**: verinin başladığı günden ayın son gününe (AC-2). Fark yine gösterilir                                           |
| Kısmi, başlangıç bilinmiyor | Yalnız "kısmi veri"                                                                                                                                             |
| Bu ayın değeri yok          | Fark alanı boş (E8-T07 `yok`)                                                                                                                                   |
| Yeni 360° dönemi yok        | Gelişim kartında **"Bu ay yeni 360° dönemi yok."**: içinde bulunulan takvim ayında (Europe/Istanbul) `published_at`'ı düşen yayımlanmış dönem yoksa (AC-3)      |

## Varsayımlar

1. **Kısmi aralığın başlangıcı:** verinin başladığı gün, Kasım 2026 için programın başlangıcı (19 Kasım, `programKapsami(...).baslangic`). Ay sonu kaydında başlangıç günü tutulmuyor; kart bağlanırken programdan verilir.
2. **"önceki ay verisi yok" ve E8-T09'daki "önceki ay verisi eksik":** ay sonu satırı olmayan bütün durumlar (sistem öncesi ay, okunamayan kaynak) tek metinle, task'taki "önceki ay verisi yok" ile gösterilir.
3. **360° dönemi "bu ay yayımlandı":** sprint × ekip dönemlerinden herhangi birinin yayım anı bu aydaysa yeni dönem var sayılır.
