# Direktörlük özeti · ay sonu değerlerinin saklanması (E8-T09)

- **Task:** [CU-z8r3fec3gd · 169 · E8-T09 · Ay sonu değerlerini sakla](https://app.clickup.com/t/z8r3fec3gd)
- **Story:** IZL-US8.2.3 · **AC:** AC-1…AC-3
- **Kod:** [`lib/ay-sonu-kaydi.ts`](../../lib/ay-sonu-kaydi.ts) (saf) · testler: `lib/ay-sonu-kaydi.test.ts`
- **Bağlı:** önceki aya göre değişim E8-T07 ([kural](onceki-aya-gore-degisim.md)); eksik ve kısmi önceki ay E8-T08.

Bu adımda yalnız saf kısım var: ne zaman yazılır, hangi ay için, hangi satırlar. Tablo (divizyon-veri migration'ı), Vercel Cron rotası ve metrik anahtarları sonraki adımda bağlanır.

## Kural

| Konu       | Kural                                                                                                                                                                                                                                                                                                                                                                     |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kayıt anı  | Ayın son günü 23:00–23:59, Europe/Istanbul (PO, 16 Aralık). Aynı rotanın iki ayrı günlük cron kaydı var (`0 20 * * *`, `30 20 * * *`; Hobby'de bir ifade günde bir kez çalışır); ikisi de 20:00–20:59 UTC (= 23:00–23:59 TR) içinde tetiklenir. Rota yalnız `aySonuKayitAni` doğruysa yazar; ikinci çalıştırma ilkinde okunamayan metrikleri tamamlar (Selçuk, 17 Aralık) |
| Ay sütunu  | Ayın ilk günü: "2026-11" → "2026-11-01" (`kayitAyi`)                                                                                                                                                                                                                                                                                                                      |
| Satır      | Her metrik için bir satır: ay, metrik anahtarı, değer, kısmi mi. (ay, metrik) tekil; satır yalnız eklenir, değiştirilmez ve silinmez                                                                                                                                                                                                                                      |
| Okunamayan | Kaynağı okunamayan metriğin satırı yazılmaz; ekranda E8-T08'in "önceki ay verisi yok" durumu ([kural](eksik-kismi-onceki-ay.md)) görünür (Selçuk, 16 Aralık)                                                                                                                                                                                                              |
| Kasım 2026 | Ay sonu değeri yok; devreye alınırken bir kez hesaplanıp kısmi olarak yazılır (`KISMI_ILK_AY`)                                                                                                                                                                                                                                                                            |
| Önceki ay  | Önceki ayın değeri bu kayıttan okunur; içinde bulunulan ay canlı hesaplanır (Selçuk, 16 Aralık)                                                                                                                                                                                                                                                                           |
