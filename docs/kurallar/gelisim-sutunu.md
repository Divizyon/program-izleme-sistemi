# Program İlerlemesi · Gelişim sütunu

- **Task:** [CU-z8r3feb6nw · 144 · E6-T03 · Gelişim sütununu 360'tan bağla](https://app.clickup.com/t/z8r3feb6nw)
- **Dayandığı sözleşme:** `deg360.pizle_360_donem_v1` (`divizyon-veri` `docs/izleme/pizle_360_v1-sozlesme.md` §5.7, `docs/izleme/pizle_360_donem_v1.md`)
- **Kod:** [`lib/gelisim-sutunu.ts`](../../lib/gelisim-sutunu.ts) · [`lib/supabase/gelisim-deposu.ts`](../../lib/supabase/gelisim-deposu.ts) · testler: [`lib/gelisim-sutunu.test.ts`](../../lib/gelisim-sutunu.test.ts)

## Kural

Gelişim sütunu her ekip için 360'ın hazır verdiği, **genel dönem puanına dayalı ekip ortalamasını** gösterir. Yetkinlik bazındaki ekip ortalaması ayrı bir değerdir ve bu sütunda kullanılmaz.

- **Hesabı 360 yapar.** Program İzleme toplamaz, bölmez, yuvarlamaz. 360'ın kuralı: geçerli genel dönem puanlarının toplamı / geçerli puanı olan katılımcı sayısı; eksik puan sıfır sayılmaz, akran eşiği (3 kişi) altındaki katılımcı ortalamaya girmez, ekip dönem açılışındaki ekiptir.
- **Ölçek 1–5, harf notu yok.** Değer tr-TR biçiminde, 360'ın verdiği haliyle yazılır (ör. `3,75`).
- **Seviye yok.** Seviye değerlendirici rolüne göre ayrı tanımlandığı için ekip satırında tek seviye gösterilmez.
- **Yalnızca yayımlanmış dönem** (`result_status = 'published'`). Onaylı ama yayımlanmamış dönem görünmez; yayından kaldırılan dönem bir sonraki okumada ekrandan kalkar.
- **Sprint × ekip eşlemesi:** seçili sprintin (`sprint_id`) ve satırdaki ekibin (`team_id` = `ortak.squads.id`) dönemi. Aynı sprint ve ekipte birden çok yayımlanmış dönem gelirse en son yayımlanan (`published_at`) alınır. Sprinti olmayan (aktarılan eski) dönem eşlenmez.
- **"Veri yok":** ekibin seçili sprintte yayımlanmış dönemi yoksa ya da 360 ortalamayı boş verdiyse (geçerli puan yok). 360 değerlendirmesi sprint bitişinden 3 gün sonra 23:59'da kapandığı için aktif sprintte ve biten sprintin ilk günlerinde de "Veri yok" yazar.
- **Okuma:** ekran açılınca ve "Yenile"de, sunucuda. Veri kopyalanmaz. E6-T05'ten beri seçili sprint ve ondan önce başlamış sprintler tek sorguda okunur (önceki sprinte göre değişim için; [dikkat-isaretleri.md](dikkat-isaretleri.md)).

### Okunan kolonlar

| Görünüm kolonu         | Kullanım                             |
| ---------------------- | ------------------------------------ |
| `period_id`            | Aynı yayın zamanında sıra            |
| `sprint_id`            | Seçili sprintle eşleme               |
| `team_id`              | Ekip satırıyla eşleme                |
| `result_status`        | Yalnızca `published`                 |
| `published_at`         | Birden çok dönemde en son yayımlanan |
| `sprint_average_score` | Sütundaki değer                      |

`sprint_total_score`, `scored_count` ve `unscored_count` okunmaz.

## Erişim

- İzin 360 sonuç okumasıyla aynı: `getClaims()` oturumuyla `ortak.has_permission('izleme', 'degerlendirme_sonuc', 'read')`. İzin yoksa görünüme gidilmez.
- Görünüm yalnızca `service_role`'e açık; `lib/supabase/gelisim-deposu.ts` (`server-only`) okur. Veri ekip düzeyindedir, kişi kolonu yoktur.

## Hata durumu

- Biçimi hatalı satır sabit hata koduyla (E01, E02) rapora girer ve atlanır; diğer ekipler gösterilir.
- Görünüm henüz yoksa sütun "Veri yok" der, ekran kırılmaz.
- Okuma başarısızsa "360° Değerlendirme'den ekip ortalamaları okunamadı." döner; ekranın son başarılı verisi kalır (ortak yenileme, `docs/kurallar/ortak-yenileme.md`).
- **Log (T-13.1):** Her okuma `izleme.import_log`'a bir satır yazar (`source = degerlendirme`, `mode = screen`): başarılıysa `success`, geçersiz satır varsa `partial`, hepsi geçersizse ya da okuma düştüyse `failed`. Başarısız okumada neden `errors`'a `{ kod: "OKUMA", asama: "gelisim-okuma", neden }` olarak düşer. İzin yoksa, sprint seçili değilse ya da görünüm yoksa görünüme gidilmediği için satır yazılmaz. Log yazılamaması okumayı durdurmaz (`lib/okuma-logu.ts`).
