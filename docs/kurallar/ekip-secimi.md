# Ekip çoklu seçimi

- **Task:** [CU-z8r3fe99m4 · 099 · T-35.1 · Ekip çoklu seçim filtresini ekle](https://app.clickup.com/t/z8r3fe99m4)
- **Story:** US-35 · **Karşıladığı AC'ler:** AC-35.1, AC-35.2, AC-35.3
- **Kod:** [`lib/ekip-secimi.ts`](../../lib/ekip-secimi.ts) · seçici: [`components/EkipCokluSecim.tsx`](../../components/EkipCokluSecim.tsx) · testler: [`lib/ekip-secimi.test.ts`](../../lib/ekip-secimi.test.ts)
- **Dayandığı kural:** [Ortak filtre](ortak-filtre.md) (T-35.0); seçim orada, `?ekip=A&ekip=B` olarak tutulur.
- **Bağlı ekran:** Katılımcı devam listesi (`/katilim/katilimcilar`, T-21.1)

## Kural

- **Seçenekler:** Aktif ekipler. Ekibin kendi aktiflik alanı yok (`ortak.squads`: `id`, `key`, `name`, `app_id`); aktif katılımcısı olan ekip aktif sayılır (PO kararı, 7 Aralık 2026). Aktif katılımcısı olmayan ekip listede görünmez, adreste gelse de yok sayılır.
- **Kapsam:** Direktörlük bütün aktif ekipleri görür ve seçebilir; seçenekler role göre daraltılmaz (PO kararı, 7 Aralık 2026).
- **Arama:** Ada göre, adın herhangi bir yerinde. Büyük/küçük harf ve Türkçe harfler (İ/i, I/ı) ayırt edilmez. Arama yalnızca listeyi daraltır; aramada görünmeyen işaretli ekipler seçili kalır.
- **Tümünü Seç:** Hepsi işaretli değilse bütün ekipleri işaretler, hepsi işaretliyse hepsini kaldırır. Arama açıkken de bütün ekiplere uygulanır.
- **Tümü:** Hiçbir ekip işaretli değilse ya da hepsi işaretliyse filtre Tümü'dür (ortak filtre kuralı). Tümü seçiliyken seçicide bütün ekipler işaretli görünür.
- **Uygulama:** "Göster" ile form gönderilir; adres `?ekip=A&ekip=B` olur ve ekrandaki bütün bileşenler aynı filtreden beslenir. Ekip dışındaki ortak filtreler (tarih, devam) gizli alanla korunur.
- **Erişim kaydı:** Yalnızca seçili ekiplerin listede görünen katılımcıları için yazılır (ortak filtrenin 3. açık sorusu).
- Ekibi olmayan katılımcı yalnızca Tümü'de görünür.

## Tamamlanma koşulları

| Koşul                                                                                | Nerede                                                                  | Durum                                        |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------- | -------------------------------------------- |
| Pasif ekip listede yok                                                               | `ekip seçici` testi (`features/katilim-listesi/liste.test.ts`)          | ✓                                            |
| Ad aramasıyla ekip bulunuyor, 'Tümünü Seç' hepsini seçiyor                           | `ekipleriAra`, `Tümünü Seç` testleri                                    | ✓                                            |
| İki ekip seçilince kartlar, tablo, liste ve grafikler yalnızca o ekipleri gösteriyor | `iki ekip seçilince…` testi (`features/katilim-listesi/erisim.test.ts`) | ✓ Katılım ekranında şu an yalnızca tablo var |

## PO kararları (7 Aralık 2026)

1. **Pasif ekip:** `ortak.squads`'ta aktiflik alanı yok. Aktif katılımcısı olan ekip aktif sayılır; Ortak Veri'ye ayrı bir alan eklenmez.
2. **Sorumlu olunan squad'lar:** US-35'teki "sadece sorumlu olduğum squad'lar" ifadesi seçenekleri daraltmaz. Direktörlük tek rol (5 Aralık PO kararı) ve seçicide bütün aktif ekipler listelenir.
