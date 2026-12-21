# Ayrıntı ekranlarında kişi verisi: doğrulama

- **Task:** CU-z8r3fec3gf · E8-T11 · Ayrıntıda gösterilen ve gösterilmeyen kişi verisi
- **US:** IZL-US8.3.2 (AC-1…AC-4)
- **Tür:** Doğrulama ve test. Ekran davranışı, metni ve okuma değişmedi. Kart gereği eksik bulunursa ekran burada değiştirilmez, ilgili ekranın kartına not düşülür.
- **Testler:** [`kisi-verisi-ayrinti.test.ts`](../../features/degerlendirme-360/kisi-verisi-ayrinti.test.ts) (360 okuma sonucu), [`kisi-verisi-ayrinti.test.ts`](../../scripts/kisi-verisi-ayrinti.test.ts) (okuma kolonları ve kaynak taraması)

## E5 kararlarıyla istisnalar

E8-T11'in üç cümlesi, 360 ekranları için daha önce verilmiş, uygulanmış ve kabul edilmiş PO kararlarıyla farklı. Kararı daha özel olan E5 kartları geçerli sayıldı; davranış değiştirilmedi. A ve B testte ayrı, adı açık bir blokta (`E5_KARARI`), C istisna listesinde (`AÇIK_UCLU_ISTISNALARI`) yazılı; farklı bir PO kararı gelirse yalnız onlar değişir. PO farklı karar verirse kart gereği E5-T03'e not düşülür.

|                          | E5-T03 (bugünkü kod)                                                                                                                                                               | E8-T11                                                  |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| A. Kim kime              | Direktörlük, kimin hangi puanı verdiğini görür; akran eşiği uygulanmaz                                                                                                             | Hangi değerlendiricinin hangi puanı verdiği gösterilmez |
| B. Eşik altı akran puanı | Alan boş, "Akran sayısı yetersiz" yazar                                                                                                                                            | "—" gösterilir                                          |
| C. Açık uçlu cevaplar    | E5-T03 m.12 ve E5-T11 (PO, Sıla Aktaş, 17 Aralık): katılımcı düzeyinde, "Açık uçlu soruları göster" düğmesinin arkasında, her basış erişim kaydında; ekip ve program düzeyinde yok | Hiçbir ekranda görünmez                                 |

## Koşul koşul

**1. Ad, ekip ve kişisel değerler görünür.** Kod ve tür üzerinden doğrulandı (tarayıcıda denenmedi). Özetten doğrudan açılan Katılım, Günlük ve Plan ekranları ekip ya da toplam düzeyindedir; kişiye bir adım aşağıda (katılımcı listesi ve detayı, 360 kişi satırları) inilir.

| Ekran                                   | Kişi adı / ekip                                                        | Not                                              |
| --------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------ |
| `/katilim` (ekip özeti)                 | yok, ekip düzeyi                                                       | Kişi yok; sayılar ekip bazında                   |
| `/katilim/katilimcilar`                 | ad, ekip                                                               | Liste                                            |
| `/katilim/katilimcilar/[id]` ve `/veri` | `EtkinlikDetayi.ad`, `ekip`                                            | Etkinlik bazlı devam                             |
| `/katilim/gunluk`                       | yok, ekip düzeyi                                                       | Günlük aktifliği ve talepler toplu (ekip satırı) |
| `/program/ozet`                         | yok                                                                    | Program ve ekip toplamı                          |
| `/degerlendirme`                        | `KisiPuanSatiri.katilimci`, `ekip`; `KatilimciDetayiVerisi.ad`, `ekip` | Puanlar kişi bazında, ekip ortalaması 360'tan    |
| `/degerlendirme` ekip üyeleri           | `EkipUyesi360.ad`                                                      | Üyelerin puanı ve seviyesi                       |
| `/program/urun-hedefi`                  | ürün sahibi adı                                                        | Ürün düzeyi                                      |

Kartın "kişisel değerler" cümlesi `/katilim/gunluk`, `/program/ozet` ve `/katilim` için karşılıksız kalıyor: bu ekranlar bugün ekip düzeyinde. Kişi düzeyi isteniyorsa yeni iş.

**2. Değerlendirici–puan eşleşmesi.** Kim kime (A, E5 kararı) dışında kilitli:

- Değerlendirenin kimliği ve adı, `iliskiler` dışında hiçbir bölümde yok (dönemler, program/ekip sonuçları, karşılaştırma, seviye karşılaştırması, envanter).
- Dışa aktarma, rapor, etkinlik ve katılım kodu `rater_id`, `ratee_id`, `competency_scores` ya da `pizle_360_iliski` içermez; `pizle_360_iliski_v1` 360 özelliği dışında hiçbir dosyada geçmez (`scripts/kisi-verisi-ayrinti.test.ts`).
- Rolü olmayan hesap 403 alır; Direktörde ilişki izni yoksa `iliskiler` null.

**3. Eşik altı akran puanı.** Metin (B, E5 kararı) dışında kilitli (mevcut `akran-esigi.test.ts`, `okuma.test.ts` ve yeni test): akran ve genel puan boş, öz ve mentor görünür, fark ve etiket gizli, eşik altı kişinin genel puanı program ortalamasına girmez, eşiği geçen kişide görünür.

**4. İçerik alanları.** Kolon taraması (`scripts/kisi-verisi-ayrinti.test.ts`): okuma dosyalarının seçtiği kolonlarda Günlük kayıt/talep içeriği, açık uçlu cevap ve yorum alanı yok. Günlük görünümleri yalnız içeriksiz kolon okur (`user_id, entry_day, created_at, deleted_at`; talep: `request_id, type_code, created_at, status, first_reply_at`). Yasak adlar divizyon-veri görünüm sözleşmelerinden alındı. Tek istisna aşağıda.

## Bulunan eksikler (düzeltilmedi)

1. **360 açık uçlu cevaplar Direktörlüğe gösteriliyor** (yukarıdaki C; E5 kararıyla istisna). `lib/supabase/degerlendirme-360-deposu.ts` `pizle_360_metin_v1`'i (`text_answer`, `question_body`; mentor metinleri dahil), `features/degerlendirme-360/depo.ts` `pizle_360_envanter_cevap_degisimi_v1`'i (`question_text`, `baseline_answers`, `end_answers`) okuyor; `okuma.ts` yalnız Direktörlük için `metinler` üretir. Bu E5-T03 madde 12 ve E5-T11'in kararıdır ("Açık uçlu cevaplar" bölümü, [360-katilimci-detayi.md](360-katilimci-detayi.md)). Kart ise "hiçbir ekranda görünmez" diyor; daha yeni ve doğrudan karar E5-T11 olduğu için istisna sayıldı. Test bunu adıyla istisna listesine yazar.
2. **Kim kime kişi izninden bağımsız geliyor.** `okuma.ts`'te `iliskiDuzeyi = direktor && iliskiOkur`; `kisiOkur` kapalıyken de kim kime (değerlendiren ve değerlendirilen adı) gelir. Bugün izinler aynı role birlikte verildiği için sonuç aynı; izin ayrılırsa kişi izni olmayan kişi adı görür. Kilitlenmedi.

## Testin sınırları

- Kolon taraması dizge desenine bakar (`"a, b, c"` biçimindeki kolon listeleri ve `.select("x")`); şablon dizge ve değişkenle kurulan listeleri görmez. Bu yüzden Günlük görünümleri için kolon listeleri ayrıca birebir doğrulanır.
- Test, `title` (etkinlik adı) ve `description` (uyarı metni) kolonlarını yasak listeden bilerek muaf tutar; ikisi de Günlük içeriği değildir.
