# Ürün hedefi

- **Task:** [CU-z8r3feb6p2 · 150 · E6-T09 · Ürün hedefi girişini ve değişiklik kaydını kur](https://app.clickup.com/t/z8r3feb6p2)
- **Story:** Dönemin ürün hedefine göre durum · **Karşıladığı AC:** F6.4 AC-01
- **Bu değeri kullananlar:** E6-T11 (hedef–gerçekleşen ve ürün dağılımları)
- **Bağlı olduğu kurallar:** [Rol ve ekran yetkileri](rol-ve-ekran-yetkileri.md) (T-21.0), oturum ve rol okuma (T-0.3)
- **Kod:** [`lib/urun-hedefi.ts`](../../lib/urun-hedefi.ts) · [`lib/urun-hedefi-oku.ts`](../../lib/urun-hedefi-oku.ts) · ekran: `features/urun-hedefi/` · testler: [`lib/urun-hedefi.test.ts`](../../lib/urun-hedefi.test.ts), `features/urun-hedefi/*.test.ts`
- **Saklama:** `izleme.product_targets` (`divizyon-veri` [#231](https://github.com/Divizyon/divizyon-veri/pull/231), `20261212190000_izleme_product_targets.sql`)

## Tanım

Ürün hedefi, bir program döneminde yayımlanması beklenen ürün adedidir. Direktörlük hedefi bir kez girer, gerektiğinde günceller. F6.4, program döneminin sonuna kadar kalan açığı bu hedefe göre gösterir.

Hedef **program dönemi başına** tutulur, iterasyon başına değil. PO kararı (Ayşegül Kocabaş, PO grubu 14 Aralık 19:01): seçenek b geçerli, hedef program dönemi için bir kez girilir; 13 Aralık 19:20'deki "her iterasyon ayrı" cevabı geçersiz.

**Dönemin sonu:** Program dönemi zincirin son iterasyonunun bitişinde biter (bu program için 18 Aralık). Showcase günü (19 Aralık) program dönemine sayılmaz (PO, 14 Aralık).

### Program dönemi ve anahtarı

- Veritabanında program tablosu yok. Program dönemi bitişik iterasyonların zinciridir; katılım ekranlarıyla aynı kural geçerlidir (`programKapsami`, [`lib/program-secimi.ts`](../../lib/program-secimi.ts) · `programDonemleri`).
- Hedef, zincirin **ilk iterasyonunun** kimliğiyle saklanır: `product_targets.iteration_id` = `ProgramDonemi.anahtar`. Bu yüzden tabloda değişiklik gerekmedi (Yurdalan, 13 Aralık).
- Zincire sonradan eklenen iterasyon anahtarı değiştirmez. Ama programın başına iterasyon eklenirse anahtar değişir ve eski hedef görünmez.
- Seed iterasyonları gerçek takvime bitişik değilse ayrı bir program dönemi olur. Bir seed zinciri gerçek programla aynı ilk iterasyona düşerse yalnız gerçek program listelenir.
- Kaydederken Server Action gelen anahtarın bir program döneminin ilk iterasyonu olduğunu doğrular. Değilse hiçbir şey yazılmaz.
- İterasyon başına dönemde girilmiş satırlar (ilk iterasyon dışındaki `iteration_id`'ler) okunmaz.

## Geçerli değer

| Kural      | Ayrıntı                                                                             |
| ---------- | ----------------------------------------------------------------------------------- |
| Tür        | Tam sayı, ürün adedi                                                                |
| Aralık     | En az 1. Formda en çok 6 hane (999.999); veritabanında üst sınır yok                |
| Reddedilir | Boş, `0`, negatif (`-1`), ondalıklı (`2,5`, `2.5`), harf, `1e2`, 7 ve daha çok hane |
| Uyarı      | "Ürün hedefi 1 ile 999.999 arasında bir tam sayı olmalıdır."                        |

Geçersiz değer kaydedilmez; önceki hedef korunur ve uyarı alanın yanında gösterilir. 0'ın reddedilmesi kararı Yurdalan'ın (12 Aralık); task yalnızca negatif ve boş değeri sayıyordu.

## Hedef girilmemişse

Program dönemi için hiç satır yoksa ekranda **"Hedef girilmedi"** yazar (`HEDEF_GIRILMEDI`). Varsayılan hedef yoktur. Okuma hatası "Hedef girilmedi" olarak gösterilmez; ekran hata mesajı verir.

## Değişiklik kaydı

Tablo yalnızca **ekleme** kabul eder: hedef girilince ya da güncellenince yeni satır eklenir. Eski satırlar güncellenmez ve silinmez; tetikleyici tablo sahibi dahil herkesi durdurur.

| Bilgi      | Nereden                                                                 |
| ---------- | ----------------------------------------------------------------------- |
| Kim        | `set_by` (oturumdaki kullanıcı) → `ortak.users` adı ve soyadı           |
| Ne zaman   | `set_at` (sunucu zamanı; istemci gönderemez), tr-TR, İstanbul           |
| Yeni değer | `value`                                                                 |
| Eski değer | Aynı program döneminin bir önceki satırının `value`'su; ilk girişte yok |

- **Sıra:** `set_at`, eşitse `id` (kritik eşikle aynı kural). Program döneminin geçerli hedefi en son satırdır (`gecerliUrunHedefi`).
- Değeri bozuk satır (kısıt dışı) geçmişte ve hesapta atlanır.

## Kim görür, kim düzenler

| Rol                    | Görür | Girer / günceller |
| ---------------------- | :---: | :---------------: |
| Direktörlük `direktor` |   ✓   |         ✓         |
| Rolü yok               |   ✗   |         ✗         |

- Ekran sunucuda `urunHedefiErisimi()` ile, kaydetme Server Action'da `urunHedefiniDuzenleyebilir()` ile kontrol edilir.
- Veritabanında RLS: `ortak.has_permission('izleme', 'product_targets', 'read' | 'create')`. Kişi yalnızca kendi adına ekler (`set_by = auth.uid()`).

## Ekran

- **Adres:** `/program/urun-hedefi` (menüde Program → Ürün hedefi). Program dönemi `?program=<ilk iterasyonun id'si>` ile seçilir; yoksa bugünkü program dönemi (`guncelProgramDonemi`). Seçicide program dönemi "İlk iterasyon – Son iterasyon" adıyla ve tarih aralığıyla görünür.
- Geçerli hedef, giriş / güncelleme formu ve değişiklik geçmişi tablosu (zaman, kim, eski değer, yeni değer; en yeni başta).
- Form değeri Server Action'da Zod ile doğrulanır. Kayıttan sonra `refresh()` ile ekran yeni hedefle çizilir.

## Açık sorular

1. **Üst sınır:** Direktörlük makul bir üst sınır istiyor mu? Formda şimdilik 6 hane.
2. **Kişi silinince:** `set_by` → `ortak.users` bağı `on delete restrict`; hedef giren kişinin hesabı silinemez. KVKK gereği silme gerekirse kural değişmeli.
