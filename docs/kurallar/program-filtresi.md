# Program filtresi (Katılımcı listesi ve Etkinlikler)

- **Task:** [CU-z8r3feekvk · Katılımcılar · Üstteki ekipler yerine program filtresi koy](https://app.clickup.com/t/z8r3feekvk) · [CU-z8r3feekvw · Etkinlikler · Program filtresi ekle](https://app.clickup.com/t/z8r3feekvw)
- **Kod:** [`lib/gelisim-programlari.ts`](../../lib/gelisim-programlari.ts) (programlar ve geçici eşleme, saf) · [`features/katilim-listesi/liste-karsilastirma.ts`](../../features/katilim-listesi/liste-karsilastirma.ts) (`programdakiler`, `programEkipSayilari`) · [`features/etkinlikler/EtkinlikGorunumu.tsx`](../../features/etkinlikler/EtkinlikGorunumu.tsx)
- **Test:** [`lib/gelisim-programlari.test.ts`](../../lib/gelisim-programlari.test.ts) · [`features/katilim-listesi/liste-karsilastirma.test.ts`](../../features/katilim-listesi/liste-karsilastirma.test.ts)
- **Tasarım:** program filtresi tuvali (Katılımcı listesi · program filtresi V1, Etkinlikler · program filtresi V1)

## Kurallar

| Konu                | Kural                                                                                                                                                                                              |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Programlar          | Yazılım programı, Animasyon programı, Yeni Medya programı; açılışta Yazılım programı.                                                                                                              |
| Ekibin programı     | Veritabanında yok. Bugünkü bütün program ekipleri (ve ekipsiz kişi) Yazılım programı sayılır. **Geçici; PO'ya soruldu.**                                                                           |
| Etkinliğin programı | Veritabanında yok. Bugünkü bütün etkinlikler Yazılım programı sayılır. **Geçici; PO'ya soruldu.**                                                                                                  |
| Katılımcı listesi   | Önce program, sonra o programın ekibi seçilir (iki açılır seçim, listenin üstünde). Seçeneklerde kişi sayısı. Program değişince ekip "Tümü" olur; arama, sayfa ve karşılaştırma seçimi sıfırlanır. |
| Etkinlikler         | Takvim, liste, bu hafta, plan, katılım özeti ve ekip kırılımı seçili programın etkinlikleriyle çizilir. Seçeneklerde etkinlik sayısı. Program değişince açık etkinlik kapanır.                     |
| Boş program         | Programda kişi ya da etkinlik yoksa "Bu programda henüz veri yok."                                                                                                                                 |

Kaynak gelince yalnız `ekibinProgrami` ve `etkinliginProgrami` değişir; ekranlar aynı kalır.
