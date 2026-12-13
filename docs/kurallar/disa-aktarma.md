# Ekip ve program sonuçlarını dışa aktarma (E5-T08)

- **Task:** [CU-z8r3feb6nq · 140 · E5-T08 · Ekip ve program sonuçlarını CSV ve PDF olarak dışa aktar](https://app.clickup.com/t/z8r3feb6nq)
- **Story:** US-5.1.6: AC-1–6 · ayrıca US-5.1.7 AC-4 (dışa aktarımda kişi adı yok)
- **Kod:** kurallar [`features/degerlendirme-360/disa-aktarma.ts`](../../features/degerlendirme-360/disa-aktarma.ts) · düğme [`DisaAktarmaDugmesi.tsx`](../../features/degerlendirme-360/DisaAktarmaDugmesi.tsx) · testler `disa-aktarma.test.ts`
- **Bağımlılık:** E5-T02, E5-T04, E5-T05, E5-T06. PO (Sıla Aktaş, 13 Aralık): hazır olan kısımlarla başlanır, diğerleri hazır oldukça eklenir.

## Dosyaya girenler

| Bölüm                                  | Kaynak         | Durum                           |
| -------------------------------------- | -------------- | ------------------------------- |
| Envanter ilerlemesi (program, ekip)    | E5-T05         | Var                             |
| Envanter ilerlemesi sırayla            | E5-T05         | Var (program ve ekip düzeyi)    |
| "İlerleme yok" / "Geriledi" işaretleri | E5-T06, E5-T07 | Var (program ve ekip düzeyi)    |
| Ekip ve program dönem sonuçları        | E5-T02         | E5-T02 merge olunca eklenecek   |
| Dönemler arası değişim                 | E5-T04         | E5-T04 ekrana gelince eklenecek |

## Kurallar

- **Seçim:** dosya 360° ekranında o an seçili dönemi izler (AC-2). Envanter için seçili dönemin iterasyonu ve öncesi; işaretler için seçili dönem ve kaç ardışık dönemdir sürdüğü. Değerler ekrandaki hesaplardan gelir, yeniden hesaplanmaz.
- **Biçim:** CSV (AC-3). Ayırıcı `;` (Excel'in Türkçe ayarında ondalık ayırıcı virgül), UTF-8 BOM, CRLF. Sayılar tr-TR: ortalamalar iki ondalık ve işaretli (`+0,04`), 360'ın verdiği değerler olduğu gibi.
- **Başlık (AC-4):** dönem adı, tarih aralığı, dışa aktarma tarihi (Türkiye saati), ölçek.
- **Ölçek (AC-5):** bütün puanlar ve farklar 1–5 ölçeğinde (`pizle_360_agirlik_v1`, 360'ta sabit). Farklı ölçekte değer olmadığı için yan yana gelme sorunu yok; 360 dönem başına ölçek tutmaya başlarsa bölümler ölçeğe göre ayrılmalı.
- **Girmeyenler (AC-5, AC-6):** kişi adı, kişi düzeyi sonuç (katılımcı tabloları, katılımcı düzeyindeki işaretler), öz algı etiketi, seviye, değerlendirici kimliği, açık uçlu cevaplar. Dosyanın başında bu da yazar.
- **Boş durumlar:** envanter görünümü yoksa "Envanter verisi yok", okunamadıysa "Envanter verisi okunamadı", sprintin iterasyonu bilinmiyorsa bu yazar; işaret verisi yoksa "İlerleme işaretleri henüz alınmadı", işaret yoksa "İşaretlenen yetkinlik yok".
- **Üretim:** dosya tarayıcıda, ekranda zaten olan veriden üretilir; sunucuya yeni istek gitmez, ekranda olmayan veri dosyaya giremez.

## Açık

- **PDF:** nasıl üretileceği Tech Lead'e soruldu (13 Aralık); karar gelince eklenecek.
- **Bölüm içi filtreler:** "İlerlemeyen yetkinlikler"deki sekme, tür filtresi ve envanterdeki düzey seçimi dosyayı daraltmıyor; dosyada program ve bütün ekipler var. Daraltma istenirse bu seçimlerin panele taşınması gerekir.
