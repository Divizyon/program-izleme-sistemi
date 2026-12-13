# "Talep yanıt bekliyor" uyarısı (E7-T02)

- **Task:** [CU-z8r3febqr3 · 155 · E7-T02 · "Talep yanıt bekliyor" uyarısını oluştur](https://app.clickup.com/t/z8r3febqr3)
- **AC:** AC-01.6, 01.7, 05.3
- **Kod:** [`lib/uyari-talep-yanit-bekliyor.ts`](../../lib/uyari-talep-yanit-bekliyor.ts) (kural, saf) · [`lib/supabase/uyari-talep-yanit-bekliyor-kurali.ts`](../../lib/supabase/uyari-talep-yanit-bekliyor-kurali.ts) (veri ucu, Epic 7'nin çağırdığı `UyariKurali`)
- **Bağlı:** uyarı kaydı ve biçimi E7-T01 ([uyari-kaydi.md](uyari-kaydi.md)); talep ve ekip E6-T07; yanıt durumu T-18.7 (`lib/yanit-suresi.ts`).

## Kural

| Konu            | Kural                                                                                                                                                                                  |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sayılan         | Ekip başına: belirlenen süreyi aşmış ve ilk yanıtı olmayan talepler                                                                                                                    |
| Süre            | Epic 7 eşiği `talep_suresi_gun`, varsayılan 10 gün. "Aşmış" = açılıştan bu yana geçen süre eşikten uzun (tam 10 gün sayılmaz). Zamanlar zaman dilimli; Türkiye saatiyle ölçülenle aynı |
| Yanıt           | İlk yanıtı gelen talep sayıdan düşer (T-18.7 ortak hesabı); sayı 0 olunca durum dönmez ve uyarı E7-T01'in uzlaştırmasıyla kapanır                                                      |
| Sayılmayan      | Geri alınan (`cancelled`) talep; ekibi olmayan talep                                                                                                                                   |
| Ekip            | E6-T07'deki gibi (Sıla Ergezen, 14 Aralık): Epic 6 ve Epic 7 aynı talebi aynı ekibe yazar                                                                                              |
| Uyarıda         | Ekip, sayı ve süre: "2 talep 10 günden uzun süredir yanıt bekliyor." Talep sahibi ve içeriği yok                                                                                       |
| Bağlantı        | `/program/ilerleme` (Talep özeti, E6-T08)                                                                                                                                              |
| Veri okunamazsa | Kural hata verir; tür "hesaplanmadı" sayılır, açık uyarılar kapanmaz                                                                                                                   |

## Açık

- Eşik, E7-T01'in ayar tablosu gelince oradan okunacak; şimdilik varsayılan 10 gün.
