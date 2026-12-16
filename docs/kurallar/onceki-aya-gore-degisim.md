# Direktörlük özeti · önceki aya göre değişim (E8-T07)

- **Task:** [CU-z8r3fec3gb · 167 · E8-T07 · Önceki aya göre değişimi hesapla ve kartlarda göster](https://app.clickup.com/t/z8r3fec3gb)
- **Story:** IZL-US8.2.1 · **AC:** AC-1…AC-5
- **Kod:** [`lib/aylik-degisim.ts`](../../lib/aylik-degisim.ts) (hesap, saf) · testler: `lib/aylik-degisim.test.ts`
- **Bağlı:** kartlar E8-T02–T05; önceki ayın saklanan değeri E8-T09; eksik ve kısmi önceki ay E8-T08.

Bu adımda yalnız hesap var. Kartlar bağlanınca her kart kendi metriğini (`tur`, `iyiYon`) ve iki ayın değerini verir.

## Kural

| Konu        | Kural                                                                                                                                                                       |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ay          | Takvim ayı, Europe/Istanbul (`istanbulAyi`). Önceki ay: bir önceki takvim ayı; Ocak'ın öncesi geçen yılın Aralık'ı                                                          |
| Fark birimi | Oran: puan (%60 → %66 "+6 puan"). Sayı: adet. Süre: saat (değer milisaniye gelir)                                                                                           |
| Yuvarlama   | Fark bir ondalığa; yarım sıfırdan uzağa (−2,25 → −2,3). Yuvarlanmış fark 0 ise "değişmedi"                                                                                  |
| Yön         | Artış "+", azalış "−", değişmedi işaretsiz; ayrıca `aciklama` metni ("Önceki aya göre 6 puan arttı, iyi yönde."). Renk tek başına anlam taşımaz                             |
| İyi / kötü  | Metriğe göre (`iyiYon`): ör. katılım oranı artınca iyi, yanıt süresi artınca kötü. Değişmediyse nötr                                                                        |
| Bu ay       | İçinde bulunulan ayın adı "(bugüne kadar)" etiketini alır: "Aralık 2026 (bugüne kadar)"                                                                                     |
| Değer yoksa | Bu ayın değeri yoksa değişim gösterilmez (`yok`). Önceki ayın değeri yoksa `onceki_yok`; ekrandaki metni E8-T08 ("önceki ay verisi yok", [kural](eksik-kismi-onceki-ay.md)) |
