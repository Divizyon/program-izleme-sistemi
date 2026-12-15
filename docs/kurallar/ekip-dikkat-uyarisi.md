# "Ekip dikkat" uyarısı (E6-T12)

- **Task:** [CU-z8r3febqq7 · E6-T12](https://app.clickup.com/t/z8r3febqq7)
- **Kod:** [`lib/uyari-ekip-dikkat.ts`](../../lib/uyari-ekip-dikkat.ts) (kural, saf) · [`lib/supabase/uyari-ekip-dikkat-kurali.ts`](../../lib/supabase/uyari-ekip-dikkat-kurali.ts) (veri ucu) · kural listesinde: [`lib/supabase/uyari-kurallari.ts`](../../lib/supabase/uyari-kurallari.ts)
- **Bağlı:** uyarı kaydı E7-T01 ([uyari-kaydi.md](uyari-kaydi.md)); dikkat işareti E6-T05 ([dikkat-isaretleri.md](dikkat-isaretleri.md)); aktif sprint ve ekip seçimi `lib/program-ilerlemesi-secimi.ts`.

## Kural

| Konu            | Kural                                                                                                                                                                                                                                          |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sprint          | Yalnız aktif sprint (bugünü kapsayan). Aktif sprint yoksa uyarı yok                                                                                                                                                                            |
| Ekipler         | Aktif sprintin aktif ekipleri; Program İlerlemesi'nin satırlarıyla aynı                                                                                                                                                                        |
| Açılır          | Program İlerlemesi'nin Dikkat sütunundaki nedenlerden en az biri varsa: Katılım: Kritik (Sınırda işaretlenmez; PO, 13 Aralık · `ISARETLENEN_KATILIM_DURUMLARI`), Üretim: Geride, Gelişim: ilerleme yok / geriledi. Epic 6 yeni eşik tanımlamaz |
| Değer           | Neden sayısı (1–3). Eşik boş (Selçuk, 15 Aralık)                                                                                                                                                                                               |
| Açıklama        | Nedenler, ekrandaki sırayla: "Katılım: Kritik, Üretim: Geride"                                                                                                                                                                                 |
| Uyarıda         | Konu ve squad_ref ekip kimliği (`ortak.squads.id`). Ekip adı ve kişi düzeyi veri yok                                                                                                                                                           |
| Bağlantı        | `/program/ilerleme`                                                                                                                                                                                                                            |
| Veri okunamazsa | Seçim ya da bir sütunun kaynağı (Günlük, ClickUp, 360) okunamazsa kural hata verir; tür "hesaplanmadı" sayılır, açık uyarılar kapanmaz (PO, 14 Aralık)                                                                                         |
