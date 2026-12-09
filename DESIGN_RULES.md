# Divizyon — Tasarım Kuralları (DESIGN_RULES)

> Sürüm: 1.1 · Tarih: 9 Aralık 2026 (1.0: 5 Aralık 2026)
> 1.1 değişikliği: Gece modu, Gündüz'ün renk kodlarından türetildi. Marka, buton ve durum renkleri iki modda birebir aynı; yazı tipleri aynı (bkz. §3.1).
> Kaynak: Tema Seçici (v20) üzerinde ekipçe alınan son kararlar.
> Bu dosya, arayüzde kullanılacak renk, yazı tipi, şekil ve bileşen kurallarının **tek doğru kaynağıdır**. Kararlar değişirse önce bu dosya güncellenir.

---

## 1. Karar özeti

| Konu | Karar |
| --- | --- |
| Tasarım stili | **Atlassian Design System** |
| Renk paleti | **Divizyon** |
| Varsayılan mod | **Gündüz** (açık tema) |
| İkinci mod | Gece (koyu tema), desteklenir |
| Gece modu renkleri | **Gündüz kodlarıyla aynı aile**: marka, buton ve durum renkleri aynı; metin ve zemin Gündüz'ün tersi (§3.1) |
| Başlık yazı tipi | **Montserrat** |
| Gövde yazı tipi | **Open Sans** |
| Erişilebilirlik hedefi | WCAG 2.2 AA |
| Gündüz buton kontrastı | **C: Olduğu gibi bırakıldı** (buton/sayfa 1.71:1). Gerekirse sonra A veya B'ye geçilir, bkz. §5.3 |

---

## 2. Genel ilkeler

1. **Hep token kullanılır.** Bileşenlerde sabit HEX yazılmaz. Renkler `var(--color-…)`, şekiller `var(--r-…)`, `var(--pad)` gibi değişkenlerden gelir.
2. **Renk tek başına anlam taşımaz.** Durumlar (başarılı, uyarı, hata) her zaman bir metin veya ikonla birlikte gösterilir.
3. **Marka rengi (turuncu) az kullanılır.** Birincil buton, aktif menü öğesi, grafik ve vurgularda kullanılır. Gövde metninde ve geniş alanlarda kullanılmaz.
4. **Gündüz ve Gece aynı yapıdadır.** Mod değişince sadece renk tokenları değişir, yerleşim ve şekil aynı kalır.

---

## 3. Renk tokenları

| Token | CSS değişkeni | Gündüz | Gece | Kullanım |
| --- | --- | --- | --- | --- |
| page | `--color-page` | `#fffcf8` | `#141414` | Sayfa arka planı |
| panel | `--color-panel` | `#f4f0e9` | `#1a1917` | Yan menü, üst bar |
| card | `--color-card` | `#ffffff` | `#201f1c` | Kart, tablo, liste zemini |
| muted | `--color-muted` | `#eeeae0` | `#2a2925` | Soluk dolgu, input zemini, satır hover |
| accent | `--color-accent` | `#bcb4a4` | `#474741` | Çizgiler, ayırıcılar (dekoratif) |
| text | `--color-text` | `#141414` | `#fffcf8` | Ana metin, başlıklar |
| text2 | `--color-text-2` | `#474741` | `#bcb4a4` | İkincil metin, etiketler, açıklamalar |
| brand | `--color-brand` | `#fab758` | `#fab758` | Marka vurgusu, aktif menü, grafik |
| btn | `--color-btn` | `#fab758` | `#fab758` | Birincil buton zemini |
| btnHover | `--color-btn-hover` | `#e9a441` | `#e9a441` | Birincil buton hover |
| btnText | `--color-btn-text` | `#161616` | `#161616` | Birincil buton yazısı |
| success | `--color-success` | `#4faf76` | `#4faf76` | Başarılı durum |
| warning | `--color-warning` | `#ca974c` | `#ca974c` | Uyarı durumu |
| danger | `--color-danger` | `#ff6b6b` | `#ff6b6b` | Hata, silme |

Türetilen tokenlar:

```css
--line:  color-mix(in srgb, var(--color-text) 11%, transparent); /* kenarlık */
--color-focus: var(--color-brand);                                /* odak halkası */
```

> Hover rengi iki modda da `#e9a441`: buton üstüne gelince bir ton koyulaşır (karar: 9 Aralık 2026, §13 #2).

### 3.1 Gece modu Gündüz'den nasıl türetildi

Gece modunda yeni bir renk ailesi kullanılmaz; Gündüz'ün kodları kullanılır:

| Gece token | Değer | Gündüz'deki karşılığı |
| --- | --- | --- |
| page | `#141414` | Gündüz `text` |
| text | `#fffcf8` | Gündüz `page` |
| text2 | `#bcb4a4` | Gündüz `accent` |
| accent | `#474741` | Gündüz `text2` |
| brand, btn, btnText, success, warning, danger | aynı | Gündüz ile birebir aynı |
| panel, card, muted | `#1a1917`, `#201f1c`, `#2a2925` | Yeni: Gündüz zeminlerinin sıcak (bej) tonu koyulaştırıldı. Sayfadan karta doğru açılır: page < panel < card < muted |
| btnHover | `#e9a441` | Gündüz ile aynı |

- Yazı tipleri, boyutlar ve ağırlıklar iki modda aynıdır (§6).

---

## 4. Renk kullanım kuralları

- **Metin** sadece `text` veya `text2` ile yazılır. `text2`, başlık ya da birincil bilgi için kullanılmaz.
- **Durum renkleri** (success, warning, danger) Gündüz'de beyaz zeminde 3:1'in altında kalıyor. Bu yüzden:
  - Metin rengi olarak **kullanılmaz**.
  - Sadece **nokta, ikon veya %16 tonlu zemin** olarak kullanılır. Etiket yazısı `text` rengindedir (`.state` rozeti bu şekilde çalışır).
  - Gece'de aynı renkler koyu kartta 5.9–6.3:1 verir, yani metin olarak da okunur. Yine de iki mod aynı görünsün diye Gece'de de nokta/ton + `text` etiket kuralı uygulanır.
- **accent**, sadece dekoratif çizgilerde kullanılır. Anlam taşıyan sınırlarda (input kenarı gibi) kullanılmaz; orada `--line` veya daha koyu bir kenarlık kullanılır.
- **brand / btn** geniş zemin olarak kullanılmaz (sayfa bandı, kart zemini gibi).

---

## 5. Kontrast gereksinimleri

### 5.1 Eşikler (WCAG 2.2 AA)

| Öğe | En az |
| --- | --- |
| Normal metin | 4.5:1 |
| Büyük metin (≥ 24px veya ≥ 18.66px kalın) | 3:1 |
| Buton sınırı, odak halkası, ikon, grafik gibi metin dışı öğeler | 3:1 |

### 5.2 Ölçülen değerler

| Çift | Gündüz | Gece | Durum |
| --- | --- | --- | --- |
| text / page | 18.01 | 18.01 | ✅ |
| text2 / page | 9.14 | 8.95 | ✅ |
| text / card | 18.42 | 16.11 | ✅ |
| text2 / card | 9.35 | 8.01 | ✅ |
| text / panel | 16.22 | 17.18 | ✅ |
| text2 / panel | 8.23 | 8.54 | ✅ |
| text / muted | 15.34 | 14.23 | ✅ |
| text2 / muted | 7.78 | 7.07 | ✅ |
| btnText / btn | 10.32 | 10.32 | ✅ |
| btnText / btnHover | 8.49 | 8.49 | ✅ |
| **btn / page** | **1.71** | 10.51 | ❌ Gündüz (bilerek kabul edildi, §5.3 karar C) |
| brand / page | 1.71 | 10.51 | ⚠ Gündüz: sadece dekoratif |
| success / card | 2.72 | 6.06 | ⚠ Gündüz: sadece nokta/ton |
| warning / card | 2.61 | 6.31 | ⚠ Gündüz: sadece nokta/ton |
| danger / card | 2.78 | 5.94 | ⚠ Gündüz: sadece nokta/ton |
| accent / card | 2.06 | 1.76 | ⚠ sadece dekoratif çizgi |

> Gece değerleri 1.1 paletiyle (§3) yeniden ölçüldü.

### 5.3 Gündüz buton kontrastı: Karar C (olduğu gibi bırak)

> **Karar (9 Aralık 2026):** Seçenek **C**. Buton `#fab758`, kenarlıksız kalır. Buton yazısı okunaklı (10.32:1); buton sınırı AA metin dışı kontrastı (3:1) sağlamaz. Gerekirse sonra A veya B'ye geçilir; ikisi de aşağıda hazır.

Buton yazısı okunuyor (10.32:1), ama buton zemini sayfadan sadece **1.71:1** ayrışıyor. Buton sınırı yeterince belli değil. Seçenekler:

| Seçenek | Değer | Buton / sayfa | Yazı | Not |
| --- | --- | --- | --- | --- |
| A. Koyu buton | btn `#b88842` | 3.09 ✅ | koyu `#161616` 5.72 ✅ | Turuncu biraz koyulaşır |
| B. Kenarlık ekle | btn `#fab758` + `1px solid #b07d2e` | 3.53 ✅ (kenarlık) | 10.32 ✅ | Marka rengi korunur |
| C. Olduğu gibi bırak | — | 1.71 ❌ | 10.32 ✅ | AA metin dışı kontrast sağlanmaz |

> `#ca974c` (warning) kenarlık olarak yetmez: 2.55:1.

Hover: iki modda `#e9a441` kullanılır (§3, §13 #2).

---

## 6. Tipografi

**Yazı tipleri** (Google Fonts, `display=swap`, Türkçe karakter desteği var):

```css
--font-heading: "Montserrat", system-ui, sans-serif;
--font-body:    "Open Sans", system-ui, sans-serif;
```

| Rol | Font | Boyut | Ağırlık | Satır yüksekliği |
| --- | --- | --- | --- | --- |
| H1 (sayfa başlığı) | Montserrat | 24px | 500 | 1.25 |
| H2 (bölüm/kart başlığı) | Montserrat | 16px | 600 | 1.3 |
| KPI değeri | Montserrat | 30px | 500 | 1.1 |
| Gövde | Open Sans | 14px | 400 | 1.45 |
| Etiket / küçük metin | Open Sans | 12–13px | 400–600 | 1.4 |
| Tablo başlığı | Open Sans | 12px | 600 | — |
| Buton | Open Sans | 14px | 500 | — |

Kurallar:
- Başlıklarda Montserrat, diğer her yerde Open Sans.
- 12px'ten küçük yazı kullanılmaz.
- Tümü büyük harf (uppercase) sadece kısa etiketlerde, uzun metinde kullanılmaz.

---

## 7. Atlassian şekil kuralları

```css
.site[data-style="atlassian"] {
  --r-card: 3px; --r-btn: 3px; --r-input: 3px; --r-badge: 3px; --r-nav: 3px;
  --card-bg: var(--color-card);
  --card-border: 1px solid var(--line);
  --card-shadow: 0 1px 1px rgba(9,30,66,.25), 0 0 1px rgba(9,30,66,.31);
  --pad: 16px; --gap: 16px;
  --row-h: 40px; --cell-px: 8px;
  --th-weight: 600; --th-size: 12px; --th-border: 2px solid var(--line);
  --h1-size: 24px; --h1-weight: 500; --h2-size: 16px; --h2-weight: 600;
  --btn-h: 32px; --btn-weight: 500; --btn-px: 12px;
  --nav-active-bg: color-mix(in srgb, var(--color-brand) 16%, transparent);
  --input-bg: var(--color-muted); --input-border: 2px solid var(--line);
  --side-border: 1px solid var(--line);
}
```

| Konu | Kural |
| --- | --- |
| Köşe yarıçapı | Her yerde **3px**. Hap şeklinde (pill) buton kullanılmaz. |
| Boşluk | 8px tabanlı ızgara. Kart iç boşluğu ve kartlar arası **16px**. |
| Gölge | Sadece kartlarda, yukarıdaki hafif çift gölge. |
| Kenarlık | 1px `--line`. Input'ta 2px. |

---

## 8. Bileşenler

**Buton**
- Birincil: `btn` zemin, `btnText` yazı, 32px yükseklik, 12px yatay boşluk, 3px köşe.
- İkincil: `muted` zemin, `text` yazı.
- Ekranda tek bir birincil buton olur (örn. "Yeni kayıt").
- İkon butonlar 36px. Sistem yalnızca masaüstü için; mobil sürüm yok.

**Input / arama**
- Zemin `muted`, 2px `--line` kenarlık, 3px köşe.
- Odakta kenarlık `--color-focus`.
- Her input'un görünür bir etiketi veya `aria-label`'ı olur.

**Kart**
- `card` zemin, 1px `--line` kenarlık, Atlassian gölgesi, 16px iç boşluk.
- Başlık H2 (Montserrat 16/600).

**Tablo**
- Satır yüksekliği 40px, hücre yatay boşluğu 8px.
- Başlık satırı 12px/600, `text2` rengi, alt sınır 2px `--line`.
- İlk sütun tek satır (`white-space: nowrap`).
- Satır hover: `muted`.

**Liste** (örn. "Son günlük kayıtları")
- Satırlar `--line` ile ayrılır. Birincil bilgi `text`, zaman/meta `text2`.

**Durum rozeti (`.state`)**
- Durum renginde nokta + %16 tonlu zemin + `text` renginde etiket.

**Yan menü**
- Zemin `panel`. Aktif öğe: `--nav-active-bg` (marka %16) ve `text` renginde yazı.

**KPI kartı**
- Etiket `text2` 12–13px, değer Montserrat 30/500.

**Grafik**
- Çubuklar `brand`. Eksen ve ızgara `--line`. Değerler bir etiket veya tooltip ile de okunabilir olur.

---

## 9. Erişilebilirlik

- Odak: `outline: 2px solid var(--color-focus); outline-offset: 2px;`. Odak halkası kaldırılmaz.
- Tüm etkileşimler klavye ile yapılabilir (Tab, Enter, Esc).
- İkon butonlarda `aria-label` zorunlu.
- Renk tek başına bilgi taşımaz (bkz. §2).
- Kontrast eşikleri §5'teki gibidir. Yeni renk eklenirse ölçülüp tabloya yazılır.

---

## 10. Logo

| Mod | Dosya |
| --- | --- |
| Gündüz (açık zemin) | `assets/divizyon-logo-dark.png` |
| Gece (koyu zemin) | `assets/divizyon-logo.png` |

- Logo `.site[data-mode]` ile otomatik değişir.
- Logo yeniden renklendirilmez, gerilmez, etrafında en az logo yüksekliğinin yarısı kadar boşluk bırakılır.

---

## 11. Gündüz / Gece davranışı

- Varsayılan mod **Gündüz**. Kullanıcı üst bardaki ☀/☾ ile değiştirebilir.
- Mod sadece renk tokenlarını değiştirir. Şekil, yazı ve yerleşim aynı kalır.
- Gece renkleri Gündüz kodlarından türetilir (§3.1). Gündüz'de bir renk değişirse Gece karşılığı da aynı kurala göre güncellenir.
- İnce ayarlar (override) **her mod için ayrı** saklanır: `{ light: {}, dark: {} }`. Bir modda yapılan değişiklik diğerini etkilemez.

---

## 12. Kod yapısı (kısa)

- Düz HTML/CSS/JS, build adımı yok.
- Renkler `--color-*`, şekiller `.site[data-style="…"]` bloklarında.
- Tema yönetimi Refactoring.Guru kalıplarıyla: Singleton + Observer (ThemeManager), Command (geri al/yinele), Memento (kaydet/vazgeç), Strategy (stiller), Facade, Adapter (localStorage), Factory Method.
- Responsive: container query ile 980px ve 640px kırılım noktaları.

---

## 13. Açık konular

| # | Konu | Durum |
| --- | --- | --- |
| 1 | Gündüz buton / sayfa kontrastı 1.71:1 | ✅ Karar: C, olduğu gibi bırakıldı (9 Aralık 2026). Gerekirse A/B'ye geçilir (§5.3) |
| 2 | Gündüz `btnHover` = `btn` | ✅ Karar: hover iki modda `#e9a441` (9 Aralık 2026) |
| 3 | İkon buton boyutu 36px | ✅ Karar: 36px kalır; sistemin mobil sürümü olmayacak (9 Aralık 2026) |

---

## 14. Kaynaklar

- Atlassian Design System: https://atlassian.design
- WCAG 2.2: https://www.w3.org/TR/WCAG22/
- Montserrat: https://fonts.google.com/specimen/Montserrat
- Open Sans: https://fonts.google.com/specimen/Open+Sans
- Refactoring.Guru Design Patterns: https://refactoring.guru/design-patterns
