# "İlerleme yok" eşiği ve otomatik işaretleme (E5-T06)

- **Task:** [CU-z8r3feb6nn · 138 · E5-T06 · "İlerleme yok" eşiğini ve otomatik işaretlemeyi yap](https://app.clickup.com/t/z8r3feb6nn)
- **AC:** US-5.4.8 (tümü); US-5.4.1–5.4.4 (işaretleme kuralları)
- **Kod:**
  - Ortak tipler, işaret kuralı ve eşik okuma: [`lib/ilerleme-isareti.ts`](../../lib/ilerleme-isareti.ts). E5-T07 de bu tipleri kullanır.
  - Hesap: [`lib/ilerleme-isaretleme.ts`](../../lib/ilerleme-isaretleme.ts) (`ilerlemeIsaretle`, saf). Testler dosyaların yanında.
  - Okuma ucu: [`lib/ilerleme-isareti-oku.ts`](../../lib/ilerleme-isareti-oku.ts) (`ilerlemeIsaretleriniOku`; Program İlerlemesi ve E7-T03 için). 360 ekranıyla aynı okumayı (`lib/degerlendirme-360-oku.ts` · `degerlendirme360uOku`) ve aynı hesabı (`ilerlemeyiHesapla`) kullanır; ayrıntı [kuralda](ilerlemeyen-yetkinlikler.md) (A yolu A2).
  - Hesap, girdisi (`lib/donem-karsilastirma.ts`, `lib/envanter-ilerlemesi.ts`) ve okuma ucu 13 Aralık'ta `features/degerlendirme-360/`'dan `lib/`'e taşındı (E6-T05, Selçuk): Program İlerlemesi'nin dikkat işaretleri de aynı işaretleri kullanır ve bir özellik başka bir özelliği içe aktarmaz. Davranış değişmedi.
- **Durum:** Hesap katmanı ve eşik ekranı hazır. Eşik tablosu divizyon-veri#239'da; ekrana bağlama açık (aşağıda).

## Bölüşüm (Esmanur ve Niyazi, 12 Aralık)

- **E5-T06:** Eşik, işaret kuralı, dönem bazında işaretler (`YetkinlikIsareti[]`) ve değerlendirici türüne göre değişim (`DegerlendiriciDegisimi[]`).
- **E5-T07:** Ardışık dönem sayısı, değerlendirici kırılımının gösterimi, listeler ve özet ([kural](ilerlemeyen-yetkinlikler.md)).

## Kurallar

| Konu                  | Kural                                                                                                                                                                    |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| İşaret                | Değişim iki ondalığa yuvarlanır. 0'ın altındaysa "geriledi"; 0 ile eşik arasındaysa (eşik hariç) "ilerleme yok"; eşik ve üstü işaretsiz. İkisi aynı anda konmaz.         |
| Eşik                  | Her yetkinlik kendi eşiğiyle. Eşiği belirlenmemiş yetkinlikte varsayılan kullanılır, işarette `varsayilanEsik: true`. Geçerli eşik `esigiBul` ile okunur.                |
| İki dönem arası       | Her dönem listedeki bir önceki dönemle karşılaştırılır. E5-T04'ün "genel" puan değişimi kullanılır; program, ekip ve katılımcı düzeyinde. Değişimi olmayan işaretlenmez. |
| Dönem içi envanter    | Dönemin iterasyonundaki E5-T05 değerleri: katılımcı farkı (`inventory_gap`), ekip ve program ortalaması. Fark boşsa işaret yok.                                          |
| Başlangıçtan envanter | 360 bu farkı henüz vermiyor (E5-T05, 11 Aralık). İşaret üretilmez.                                                                                                       |
| Kırılım               | Yalnızca iki dönem arası işaretlerde, işaretli her konu için: `self`, `teammate`, `mentor`, `program_team` (360 `rater_type`). O türde değişim yoksa `degisim: null`.    |
| Öz algı               | Öz algı etiketi ve seviye girdi değil. Öz puan yalnızca kırılımda görünür, işareti etkilemez. Açık uçlu cevaplar girdiye girmez.                                         |
| Eşik değişince        | İşaret saklanmaz; hesap her açılışta güncel eşiklerle yeniden yapılır.                                                                                                   |

## Varsayımlar

- **Kimlik:** E5-T04 ve E5-T05 yetkinliği ve ekibi adla veriyor; `yetkinlikId` ve `ekipId` şimdilik ad.
- **Envanter ve dönem:** Envanter iterasyon başına geldiği için aynı iterasyondaki sprintlerde aynı envanter işareti tekrar eder. E5-T07 bunu ardışık dönem olarak sayar.

## Açık

- **Varsayılan eşik değeri:** Kartta yok; PO ya da TL'den bekleniyor. Karar gelene kadar `VARSAYILAN_ILERLEME_ESIGI = 0` (`lib/yetkinlik-esigi.ts`): yalnızca gerileme işaretlenir, "ilerleme yok" için beklenti uydurulmaz.
- **Eşik ölçeği:** Tek eşik hem iki dönem arası puan değişimine hem envanter farkına uygulanıyor. Kaynak başına ayrı eşik gerekiyorsa söylenmeli.
- **Eşiklerin saklanması:** `izleme.competency_thresholds` (divizyon-veri#239): yetkinlik (`deg360.competencies.id`), eşik, değiştiren, zaman; yalnızca ekleme. Tablo dev'e uygulanınca `database.types.ts` yeniden üretilir.
- **Ekrana bağlama:** E5-T04'ün puanları henüz ekrana bağlı değil. `Degerlendirme360Ekrani` panele `ilerleme`yi E5-T02 ile birlikte ayrı PR'da verecek (Selçuk, 13 Aralık).

## Eşik ekranı

- **Adres:** `/degerlendirme/esikler` (Direktörlük; menüde 360° → İlerleme yok eşikleri). Kişisel veri yok; rol matrisinde "toplu", erişim kaydı yazılmaz.
- **Liste:** 360 sonuçlarında geçen bütün yetkinlikler (`pizle_360_v1`: `competency_id`, `competency_name`) ada göre, tek tabloda. Görünüm `service_role` ile okunur; önce kişinin 360 sonuç okuma izni (`degerlendirme_sonuc`) oturumla kontrol edilir.
- **Sütunlar:** yetkinlik, güncel eşik (belirlenmemişse varsayılan değer ve "Varsayılan"), son değişiklik (`set_at`, tr-TR), yeni eşik formu.
- **Kaydetme:** Server Action, Zod ile: 0 ile 999,99 arası, en çok iki ondalık ("0,25" ve "0.25" kabul). Geçersiz değerde uyarı alanın yanında görünür, önceki eşik korunur. Değer yeni satır olarak eklenir (`set_by` = oturumdaki kişi); RLS ikinci kez kontrol eder.
- **Eşik değişince:** İşaret saklanmadığı için bir sonraki çizimde yeni eşikle hesaplanır (`yetkinlikEsikleriniOku`, önbellek yok).
