# Etkinlik katılım özeti: toplamlar, ekip kırılımı, düşük katılım (E10-T05)

- **Task:** [CU-z8r3feb69n · 124 · E10-T05 · Toplam etkinlik katılımını, sprint etkinliklerinde ekip kırılımını ve düşük katılım etiketini göster](https://app.clickup.com/t/z8r3feb69n)
- **AC:** US-10.2.2: AC-1–8 · US-10.2.4: AC-1–6
- **Kod:** [`lib/etkinlik-katilim-ozeti.ts`](../../lib/etkinlik-katilim-ozeti.ts) (saf) · testler: [`lib/etkinlik-katilim-ozeti.test.ts`](../../lib/etkinlik-katilim-ozeti.test.ts)
- **Dayandığı sayılar:** E10-T03'ün etkinlik başına katılan, kayıt ve kesinleşme değerleri ([etkinlik-katilim-sayilari.md](etkinlik-katilim-sayilari.md)): katılan = Katıldı + Online, kişi bir kez sayılır, eşleşmeyen kayıt katılana girmez.

Bütün değerler Etkinlikler ekranındaki **seçili filtrenin** etkinliklerinden hesaplanır; filtre değişince güncellenir.

## Toplamlar

| Değer                    | Kural                                                                                                                               |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| Toplam katılan           | Gerçekleşmiş etkinliklerin katılanları. Sprint etkinlikleri ve sprint dışı etkinlikler ayrıca yazılır.                              |
| Toplam kayıt             | Sprint dışı, gerçekleşmiş, verisi kesinleşmiş ve kaydı olan etkinliklerin kayıt toplamı.                                            |
| Genel katılım oranı      | Aynı etkinliklerde toplam katılan ÷ toplam kayıt, bir ondalıkla. Etkinlik oranlarının ortalaması değildir. Etkinlik yoksa yazılmaz. |
| Gerçekleşen etkinlik yok | "Bu dönemde gerçekleşen etkinlik yok"                                                                                               |

## Ekip kırılımı (yalnızca sprint etkinlikleri, Teknik Atölye)

- Her ekip için katılan kişi sayısı ayrı satırda; kişi adı yok.
- Ekip, kişinin etkinlik tarihindeki sprint ekibidir (Günlük `squad_id`).
- Ekibi bilinmeyenler "Ekip bilgisi yok" satırında sayılır, toplamdan düşmez; bu satır en sondadır.
- Sprint dışı etkinlikler ekip satırlarına girmez.
- Animasyon ve Yeni Medya sprint düzeninde çalışmaz; bu programlar seçiliyken
  bütün etkinlikler sayılır ve sprint göstergesi çıkmaz.
- Ekip büyüklüğü payda olmaz. Ekipler adına göre (tr-TR) sıralanır; büyüklüğe göre sıralanmaz, karşılaştırılmaz.
- Satırların toplamı sprint etkinliklerinin katılan toplamına eşittir.
- Filtrede sprint etkinliği yoksa "Bu dönemde sprint etkinliği yok".

## Düşük katılım

- Eşik **%20**, tek yerde tutulur (`DUSUK_KATILIM_ESIGI`); ekrandan değiştirilmez. Ekranda "Düşük katılım eşiği: %20" yazar ve değer değişince yazı da değişir.
- Gerçekleşmiş, verisi kesinleşmiş (ertesi gün 23:59 geçmiş), kaydı olan sprint dışı etkinlikte oran %20'nin **altındaysa** "Düşük katılım" etiketi; tam %20'de yok.
- Oran ekranda bir ondalıkla yazar (liste, detay, genel oran); karşılaştırma yuvarlanmamış oranla yapılır (`oran < eşik`). %19,6 "Düşük katılım" etiketi alır ve ekranda da "%19,6" yazar (#205, PO kararı 13 Aralık 2026).
- Oranı hesaplanamayan (kayıt yok, sprint etkinliği, kesinleşmemiş) ve gerçekleşmemiş etkinlikte vurgu yok.
- Plan özetinde seçili filtredeki "Düşük katılımlı etkinlik" sayısı; tıklanınca liste yalnızca bu etkinliklere daralır. Yoksa sayı 0.
- Etiketli etkinliğin detayında oran ve eşik yan yana yazar.
