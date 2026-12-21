# Etkinlikler ekranı (T10.2)

- **Task:** [CU-z8r3feb69j · 121 · T10.2 · Etkinlikler ekranını yap: liste, detay, filtreler, takvim ve plan özeti](https://app.clickup.com/t/z8r3feb69j)
- **AC:** US-10.1.1: AC-1–7 · US-10.1.2: AC-1–4 · US-10.1.3: AC-1–5 · US-10.1.5: AC-1–8
- **Adres:** `/etkinlikler`, yalnızca Direktörlük (`direktor`)
- **Kod:** [`features/etkinlikler/etkinlikler.ts`](../../features/etkinlikler/etkinlikler.ts) (kurallar, saf) · [`features/etkinlikler/veri.ts`](../../features/etkinlikler/veri.ts) (okuma, server-only)
- **Veri:** T10.1'in `etkinlikVerisiniOku()` modeli ([etkinlik-verisi.md](etkinlik-verisi.md)) ve `ortak.sprints`. Tarayıcıya kayıt olan adları gitmez.

## Kurallar

| Konu       | Kural                                                                                                                                                                                        |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Durum      | Yalnızca Planlandı ve Gerçekleşti. Şu an planlanan bitiş anından sonraysa Gerçekleşti (19 Aralık 19.00–22.00 etkinliği 22.00'de Planlandı, 22.01'de Gerçekleşti). Katılım kaydına bakılmaz.  |
| Bitiş yok  | Bitişi eksik etkinlik, etkinlik günü (Türkiye saati) bitince Gerçekleşti. **PO'ya soruldu.**                                                                                                 |
| Tür        | Dört tür; Günlük'ün tür değeri tür adıyla (büyük/küçük harf ve boşluk farkı gözetilmeden) aynıysa o türdür. Değilse Günlük'teki değer görünür ve tür filtresine uymaz.                       |
| Liste      | Gün ve başlangıç sırası; Pazartesi–Pazar haftalarına gruplu, başlıkta tarih aralığı. Açılışta bulunulan haftaya, yoksa sonraki ilk haftaya, o da yoksa son haftaya kaydırılır.               |
| Plan özeti | Süzülmüş listeden: planlanan = listedeki etkinlik sayısı, gerçekleşen = Gerçekleşti olanlar, plan uyumu = gerçekleşen ÷ planlanan (tam yüzde); planlanan 0 ise yüzde yok.                    |
| Tarih      | Açılışta bulunulan ay. Etkinlik başlangıç gününe göre aralığa girer. Tarih elle değişince sprint seçimi kalkar.                                                                              |
| Sprint     | Seçilince tarih aralığı sprintin aralığı olur; seçenekte sprint adı ve tarih aralığı görünür. Kaldırılınca bulunulan aya dönülür.                                                            |
| Tür, durum | Çoklu seçim; seçili yoksa hepsi.                                                                                                                                                             |
| Çipler     | Sprint, tür, durum; tarih yalnızca açılış ayından farklıysa. Her çip kendi filtresini kaldırır, "Filtreleri temizle" açılış haline döner.                                                    |
| Takvim     | Gösterilen ay tarih aralığının başladığı ay. Önceki ay / Sonraki ay / Bugün tarih filtresini o aya çeker (sprint kalkar). Hücrede en çok 3 etkinlik; fazlası "+N etkinlik daha" ile açılır.  |
| Görünümler | Liste ve Takvim aynı süzülmüş listeden çizilir; filtre ve plan özeti görünüm değişince aynı kalır. Açılışta Liste.                                                                           |
| Dar ekran  | Detay sütunu (22rem) yalnızca bir etkinlik seçiliyken açılır. Liste tablosu 52rem'den daralmaz (sabit sütunlar 39rem, ad en az 13rem); kart darsa tablo yatay kaydırılır (#188 QA, 1280 px). |

## Boş durumlar

| Durum                        | Metin                          |
| ---------------------------- | ------------------------------ |
| Programda hiç etkinlik yok   | Henüz etkinlik yok             |
| Filtreye uyan etkinlik yok   | Bu filtreye uyan etkinlik yok  |
| Gösterilen ayda etkinlik yok | Bu ayda etkinlik yok           |
| Günlük'ten hiç veri alınmadı | Etkinlik verisi henüz alınmadı |

## Diğer task'ların yeri

- **T10.3:** Detay panelinin "Kayıt ve katılım" bölümü (`EtkinlikDetayi` · `sayilar`) ve listede etkinlik adının altındaki satır (`EtkinlikListesi` · `satirEki`). Kurallar: [etkinlik-katilim-sayilari.md](etkinlik-katilim-sayilari.md).
- **T10.4:** Plan özeti alanındaki "Düşük katılımlı etkinlik" sayısı (`EtkinlikGorunumu` · `planOzetiEki`).
- **T10.5:** Başlamamış etkinlikler Günlük görünümüne gelene kadar listede ve takvimde görünmez; ekran değişmeden onları da gösterir.
