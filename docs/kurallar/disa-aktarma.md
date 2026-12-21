# Ekip ve program sonuçlarını dışa aktarma (E5-T08)

- **Task:** [CU-z8r3feb6nq · 140 · E5-T08 · Ekip ve program sonuçlarını CSV ve PDF olarak dışa aktar](https://app.clickup.com/t/z8r3feb6nq)
- **Story:** US-5.1.6: AC-1–6 · ayrıca US-5.1.7 AC-4 (dışa aktarımda kişi adı yok)
- **Kod:** kurallar [`features/degerlendirme-360/disa-aktarma.ts`](../../features/degerlendirme-360/disa-aktarma.ts) · düğmeler ve yazdırma raporu [`DisaAktarmaDugmeleri.tsx`](../../features/degerlendirme-360/DisaAktarmaDugmeleri.tsx) · yazdırma kuralı `app/globals.css` · testler `disa-aktarma.test.ts`, `DisaAktarmaDugmeleri.test.tsx`
- **Bağımlılık:** E5-T02, E5-T04, E5-T05, E5-T06. PO (Sıla Aktaş, 13 Aralık): hazır olan kısımlarla başlanır, diğerleri hazır oldukça eklenir.

## Dosyaya girenler

| Bölüm                                  | Kaynak         | Durum                                          |
| -------------------------------------- | -------------- | ---------------------------------------------- |
| Envanter ilerlemesi (program, ekip)    | E5-T05         | Var                                            |
| Envanter ilerlemesi sırayla            | E5-T05         | Var (program ve ekip düzeyi)                   |
| "İlerleme yok" / "Geriledi" işaretleri | E5-T06, E5-T07 | Var (program ve ekip düzeyi)                   |
| Program ve ekip dönem sonuçları        | E5-T02         | Var (program: toplam ve her tür; ekip: toplam) |
| Dönemler arası değişim                 | E5-T04         | Var (program ve ekip düzeyi; takip PR'ı)       |

## Kurallar

- **Seçim:** dosya 360° ekranında o an seçili dönemi izler (AC-2). Envanter için seçili dönemin iterasyonu ve öncesi; işaretler için seçili dönem ve kaç ardışık dönemdir sürdüğü. Değerler ekrandaki hesaplardan gelir, yeniden hesaplanmaz.
- **Biçim (AC-3):** CSV ve PDF. CSV: Ayırıcı `;` (Excel'in Türkçe ayarında ondalık ayırıcı virgül), UTF-8 BOM, CRLF. Sayılar tr-TR: ortalamalar iki ondalık ve işaretli (`+0,04`), 360'ın verdiği değerler olduğu gibi.
  Formül koruması: `=`, `+`, `-`, `@`, sekme ya da CR ile başlayan metin hücresinin başına `'` eklenir (yetkinlik ve ekip adları 360'ta serbest metin); sayılar ve işaretli sayı metinleri (`+0,04`) hariç.
- **PDF:** tarayıcının yazdırma penceresiyle alınır (Selçuk, 13 Aralık); "PDF indir" yazdırma penceresini açar, hedef "PDF olarak kaydet". Basılan şey sayfa değil, CSV ile aynı bölümlerden kurulan yazdırma raporudur. Rapor body'nin doğrudan çocuğudur ve `app/globals.css` yazdırırken body'deki geri kalan her şeyi gizler; Ctrl+P ile yazdırmada da ekrandaki kişi düzeyi tablolar kâğıda çıkmaz. Yazdırırken sayfa gündüz moduna alınır, bitince geri döner.
- **Dönemler arası değişim (E5-T04):** ekrandaki iki dönem karşılaştırmasında seçili başlangıç ve karşılaştırma dönemi ile değerlendirici türü dosyaya da girer; bu seçim panelde tutulur (`Degerlendirme360Paneli`). Program: her yetkinlikte iki dönemin değeri, değişim (karşılaştırma − başlangıç; ekrandaki gibi iki ondalık ve işaretli, `-0,67`) ve yön yazısı ("Artış", "Azalış", "Değişim yok"). Ardışık olmayan seçimde aradaki dönemler sırayla ayrı tabloda. Ekip: 360'ın hazır ekip değerleri, yanında program değişimi; yalnız bir dönemde sonucu olan ekip için neden yazar. Tek dönem varsa "karşılaştırma yapılamaz" notu. Karşılaştırma bölümü ekranda yoksa (kişi düzeyi yetkisi yok) dosyada da yoktur. Katılımcı düzeyindeki değişim kişi düzeyi sonuçtur, girmez.
- **Dönem sonuçları:** ekranla aynı değerler ve aynı yazım ("3,8 / 5", puan yoksa "veri yok"). Ekipte yalnız toplam: türe göre ekip sonucu 360'tan gelmiyor (E5-T02 kararı). Sonucu olmayan ekip "sonuç yok".
- **Başlık (AC-4):** dönem adı, tarih aralığı, dışa aktarma tarihi (Türkiye saati), ölçek.
- **Ölçek (AC-5):** bütün puanlar ve farklar 1–5 ölçeğinde (`pizle_360_agirlik_v1`, 360'ta sabit). Farklı ölçekte değer olmadığı için yan yana gelme sorunu yok; 360 dönem başına ölçek tutmaya başlarsa bölümler ölçeğe göre ayrılmalı.
- **Girmeyenler (AC-5, AC-6):** kişi adı, kişi düzeyi sonuç (katılımcı tabloları, katılımcı düzeyindeki işaretler), öz algı etiketi, seviye, değerlendirici kimliği, açık uçlu cevaplar. Dosyanın başında bu da yazar.
- **Boş durumlar:** envanter görünümü yoksa "Envanter verisi yok", okunamadıysa "Envanter verisi okunamadı", sprintin iterasyonu bilinmiyorsa bu yazar; işaret verisi yoksa "İlerleme işaretleri henüz alınmadı", işaret yoksa "İşaretlenen yetkinlik yok".
- **Üretim:** dosya tarayıcıda, ekranda zaten olan veriden üretilir; sunucuya yeni istek gitmez, ekranda olmayan veri dosyaya giremez.

## Açık

- **Bölüm içi filtreler:** iki dönem karşılaştırmasındaki ekip sıralaması (seçilen yetkinliğe göre) dosyaya taşınmadı; dosyada ekipler ada göre sıralı.
- **Diğer bölüm içi filtreler:** "Program ve ekip sonuçları"ndaki tür ve ekip seçimi, "İlerlemeyen yetkinlikler"deki sekme ve tür filtresi ve envanterdeki düzey seçimi dosyayı daraltmıyor; dosyada program, bütün ekipler ve bütün türler var. Daraltma istenirse bu seçimlerin panele taşınması gerekir.
