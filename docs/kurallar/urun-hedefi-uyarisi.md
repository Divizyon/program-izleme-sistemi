# "Ürün hedefinin gerisinde" uyarısı (E6-T12)

- **Task:** [CU-z8r3febqq7 · E6-T12](https://app.clickup.com/t/z8r3febqq7)
- **Kod:** [`lib/uyari-urun-hedefi.ts`](../../lib/uyari-urun-hedefi.ts) (kural, saf) · [`lib/supabase/uyari-urun-hedefi-kurali.ts`](../../lib/supabase/uyari-urun-hedefi-kurali.ts) (veri ucu) · kural listesinde: [`lib/supabase/uyari-kurallari.ts`](../../lib/supabase/uyari-kurallari.ts)
- **Bağlı:** uyarı kaydı E7-T01 ([uyari-kaydi.md](uyari-kaydi.md)); hedef E6-T09 ([urun-hedefi.md](urun-hedefi.md)); gerçekleşen E6-T10 (`lib/gerceklesen-urun-sayimi.ts`); konu türü `program` divizyon-veri#266.

## Kural

| Konu             | Kural                                                                                                                                               |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Program          | Bugünü kapsayan program dönemi (bitişik iterasyon zinciri; ürün hedefi ekranıyla aynı). Yoksa uyarı yok                                             |
| Karşılaştırma    | Program dönemi hedefi ile program dönemi boyunca gerçekleşen ürün sayısı (Selçuk, 15 Aralık)                                                        |
| Açılır           | Programın yarısı geçmişse **ve** gerçekleşen < hedef × eşik %. Eşiğe eşitse açılmaz                                                                 |
| Programın yarısı | Program döneminin gün sayısının yarısından fazlası geçmişse (bugün dahil). Dönem zincirin son iterasyonunun bitişinde biter; showcase günü sayılmaz |
| Eşik             | `alert_types.threshold_value` (`urun_hedefi_gerisinde`); yoksa varsayılan %50                                                                       |
| Hedef yoksa      | Karşılaştırma yapılmaz, uyarı yok                                                                                                                   |
| Değer            | Gerçekleşenin hedefe oranı (%, bir ondalık); açıklama: "Gerçekleşen 3 ürün, hedef 10 (%30); eşik %50."                                              |
| Uyarıda          | Konu türü `program`, kimlik program döneminin anahtarı (zincirin ilk iterasyonu). squad_ref boş. Ürün ve kişi bilgisi yok                           |
| Bağlantı         | `/program/urun-hedefi`                                                                                                                              |
| Veri okunamazsa  | Hedef ya da Marketplace ürünleri okunamazsa kural hata verir; tür "hesaplanmadı" sayılır, açık uyarı kapanmaz                                       |
