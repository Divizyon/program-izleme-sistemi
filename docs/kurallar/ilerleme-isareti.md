# "İlerleme yok" eşiği ve otomatik işaretleme (E5-T06)

- **Task:** [CU-z8r3feb6nn · 138 · E5-T06 · "İlerleme yok" eşiğini ve otomatik işaretlemeyi yap](https://app.clickup.com/t/z8r3feb6nn)
- **AC:** US-5.4.8 (tümü); US-5.4.1–5.4.4 (işaretleme kuralları)
- **Kod:**
  - Ortak tipler, işaret kuralı ve eşik okuma: [`lib/ilerleme-isareti.ts`](../../lib/ilerleme-isareti.ts). E5-T07 de bu tipleri kullanır.
  - Hesap: [`features/degerlendirme-360/ilerleme-isaretleme.ts`](../../features/degerlendirme-360/ilerleme-isaretleme.ts) (`ilerlemeIsaretle`, saf). Testler dosyaların yanında.
- **Durum:** Hesap katmanı hazır. Eşiklerin saklanması, eşik ekranı ve ekrana bağlama açık (aşağıda).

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

- **Varsayılan eşik değeri:** Kartta yok. `ilerlemeIsaretle` değeri girdi olarak alıyor. PO ya da TL'den bekleniyor.
- **Eşik ölçeği:** Tek eşik hem iki dönem arası puan değişimine hem envanter farkına uygulanıyor. Kaynak başına ayrı eşik gerekiyorsa söylenmeli.
- **Eşiklerin saklanması:** Kritik eşikteki gibi `izleme` şemasında yeni bir tablo gerekiyor (yetkinlik, eşik, değiştiren, zaman). Tablo `divizyon-veri`'de PR ile açılır. Ardından eşik listesi ve düzenleme ekranı (Direktörlük) yazılır.
- **Ekrana bağlama:** E5-T04'ün puanları henüz ekrana bağlı değil. `Degerlendirme360Ekrani` panele `ilerleme`yi E5-T02 ile birlikte ayrı PR'da verecek (Selçuk, 13 Aralık).
