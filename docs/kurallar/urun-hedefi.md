# Ürün hedefi

- **Task:** [CU-z8r3feb6p2 · 150 · E6-T09 · Ürün hedefi girişini ve değişiklik kaydını kur](https://app.clickup.com/t/z8r3feb6p2)
- **Story:** Dönemin ürün hedefine göre durum · **Karşıladığı AC:** F6.4 AC-01
- **Bu değeri kullananlar:** E6-T11 (hedef–gerçekleşen ve ürün dağılımları)
- **Bağlı olduğu kurallar:** [Rol ve ekran yetkileri](rol-ve-ekran-yetkileri.md) (T-21.0), oturum ve rol okuma (T-0.3)
- **Kod:** [`lib/urun-hedefi.ts`](../../lib/urun-hedefi.ts) · [`lib/urun-hedefi-oku.ts`](../../lib/urun-hedefi-oku.ts) · ekran: `features/urun-hedefi/` · testler: [`lib/urun-hedefi.test.ts`](../../lib/urun-hedefi.test.ts), `features/urun-hedefi/*.test.ts`
- **Saklama:** `izleme.product_targets` (`divizyon-veri` [#231](https://github.com/Divizyon/divizyon-veri/pull/231), `20261212190000_izleme_product_targets.sql`)

## Tanım

Ürün hedefi, bir program döneminde yayımlanması beklenen ürün adedidir. Hedef **dönem başına** tutulur: dönem `ortak.iterations`'taki bir satırdır (Yurdalan, 12 Aralık).

## Geçerli değer

| Kural      | Ayrıntı                                                                             |
| ---------- | ----------------------------------------------------------------------------------- |
| Tür        | Tam sayı, ürün adedi                                                                |
| Aralık     | En az 1. Formda en çok 6 hane (999 999); veritabanında üst sınır yok                |
| Reddedilir | Boş, `0`, negatif (`-1`), ondalıklı (`2,5`, `2.5`), harf, `1e2`, 7 ve daha çok hane |
| Uyarı      | "Ürün hedefi 1 veya daha büyük bir tam sayı olmalıdır."                             |

Geçersiz değer kaydedilmez; önceki hedef korunur ve uyarı alanın yanında gösterilir. 0'ın reddedilmesi kararı Yurdalan'ın (12 Aralık); task yalnızca negatif ve boş değeri sayıyordu.

## Hedef girilmemişse

Dönem için hiç satır yoksa ekranda **"Hedef girilmedi"** yazar (`HEDEF_GIRILMEDI`). Varsayılan hedef yoktur. Okuma hatası "Hedef girilmedi" olarak gösterilmez; ekran hata mesajı verir.

## Değişiklik kaydı

Tablo yalnızca **ekleme** kabul eder: hedef girilince ya da güncellenince yeni satır eklenir. Eski satırlar güncellenmez ve silinmez; tetikleyici tablo sahibi dahil herkesi durdurur.

| Bilgi      | Nereden                                                       |
| ---------- | ------------------------------------------------------------- |
| Kim        | `set_by` (oturumdaki kullanıcı) → `ortak.users` adı ve soyadı |
| Ne zaman   | `set_at` (sunucu zamanı; istemci gönderemez), tr-TR, İstanbul |
| Yeni değer | `value`                                                       |
| Eski değer | Aynı dönemin bir önceki satırının `value`'su; ilk girişte yok |

- **Sıra:** `set_at`, eşitse `id` (kritik eşikle aynı kural). Dönemin geçerli hedefi en son satırdır (`gecerliUrunHedefi`).
- Değeri bozuk satır (kısıt dışı) geçmişte ve hesapta atlanır.

## Kim görür, kim düzenler

| Rol                    | Görür | Girer / günceller |
| ---------------------- | :---: | :---------------: |
| Direktörlük `direktor` |   ✓   |         ✓         |
| Rolü yok               |   ✗   |         ✗         |

- Ekran sunucuda `urunHedefiErisimi()` ile, kaydetme Server Action'da `urunHedefiniDuzenleyebilir()` ile kontrol edilir.
- Veritabanında RLS: `ortak.has_permission('izleme', 'product_targets', 'read' | 'create')`. Kişi yalnızca kendi adına ekler (`set_by = auth.uid()`).

## Ekran

- **Adres:** `/program/urun-hedefi` (menüde Program → Ürün hedefi). Dönem `?donem=<iterations.id>` ile seçilir; yoksa bugünkü dönem (`guncelProgram`).
- Geçerli hedef, giriş / güncelleme formu ve değişiklik geçmişi tablosu (zaman, kim, eski değer, yeni değer; en yeni başta).
- Form değeri Server Action'da Zod ile doğrulanır. Kayıttan sonra `refresh()` ile ekran yeni hedefle çizilir.

## Açık sorular

1. **Dönem mi, program mı:** Katılım ekranları programı bitişik dönem zinciri olarak alıyor (`programKapsami`). Hedefin tek dönem yerine bütün program için olması istenirse anahtar değişir.
2. **Üst sınır:** Direktörlük makul bir üst sınır istiyor mu? Formda şimdilik 6 hane.
3. **Kişi silinince:** `set_by` → `ortak.users` bağı `on delete restrict`; hedef giren kişinin hesabı silinemez. KVKK gereği silme gerekirse kural değişmeli.
