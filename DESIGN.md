---
version: alpha
name: Program İzleme Sistemi
description: "Direktörlük için katılım, devam ve sprint ilerlemesi izleme paneli. Tek doğru kaynak DESIGN_RULES.md (1.2, 10 Aralık 2026): Atlassian Design System, Divizyon paleti, varsayılan Gündüz, ikinci mod Gece, Montserrat + Open Sans."
source: DESIGN_RULES.md
omitted: # kapsam dışı olanlar
  - section: Motion & Micro-interaction
    reason: DESIGN_RULES.md'de tanımlı değil.
  - section: Voice & Content Strategy
    reason: DESIGN_RULES.md'de tanımlı değil.
colors:
  gunduz:
    page: "#FFFCF8"
    panel: "#F4F0E9"
    card: "#FFFFFF"
    muted: "#EEEAE0"
    accent: "#BCB4A4"
    text: "#141414"
    text2: "#474741"
    brand: "#FAB758"
    btn: "#FAB758"
    btnHover: "#E9A441"
    btnText: "#161616"
    success: "#4FAF76"
    warning: "#CA974C"
    danger: "#FF6B6B"
    chart1: "#C97A12"
    chart2: "#2F7FD1"
    chart3: "#8A5CD6"
    chart4: "#1F9A8A"
    chart5: "#D14F8F"
    chart6: "#7F8F1F"
    chart7: "#A86A3C"
    chart8: "#5F7A99"
  gece:
    page: "#141414"
    panel: "#1A1917"
    card: "#201F1C"
    muted: "#2A2925"
    accent: "#474741"
    text: "#FFFCF8"
    text2: "#BCB4A4"
    brand: "#FAB758"
    btn: "#FAB758"
    btnHover: "#E9A441"
    btnText: "#161616"
    success: "#4FAF76"
    warning: "#CA974C"
    danger: "#FF6B6B"
    chart1: "#C97A12"
    chart2: "#2F7FD1"
    chart3: "#8A5CD6"
    chart4: "#1F9A8A"
    chart5: "#D14F8F"
    chart6: "#7F8F1F"
    chart7: "#A86A3C"
    chart8: "#5F7A99"
typography:
  h1:
    fontFamily: Montserrat
    fontSize: 24px
    fontWeight: 500
    lineHeight: 1.25
  h2:
    fontFamily: Montserrat
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.3
  kpi:
    fontFamily: Montserrat
    fontSize: 30px
    fontWeight: 500
    lineHeight: 1.1
  body:
    fontFamily: Open Sans
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.45
  small:
    fontFamily: Open Sans
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.4
  label:
    fontFamily: Open Sans
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.4
rounded:
  all: 3px
spacing:
  unit: 4px
  pad: 16px
  gap: 16px
---

# Program İzleme Sistemi — Tasarım Sistemi

> **Tek doğru kaynak [DESIGN_RULES.md](DESIGN_RULES.md)'dir** (sürüm 1.1, 9 Aralık 2026; Niyazi'nin sprint kanalında paylaştığı dosyanın birebir kopyası). Renk, yazı tipi, şekil ve bileşen kararları orada verilir. Bu dosya o kararların bu uygulamadaki **Tailwind karşılığını** gösterir. DESIGN_RULES değişirse önce o dosya, sonra aynı PR'da bu dosya ve `app/globals.css` güncellenir.

Token'ların kod karşılığı `app/globals.css`'teki Tailwind v4 `@theme` bloğundadır.

## DESIGN_RULES §12 bu uygulamaya uygulanmaz

DESIGN_RULES §12 (düz HTML/CSS/JS, build adımı yok, ThemeManager kalıpları, container query kırılımları) Tema Seçici prototipinin kod yapısını anlatır. Bu uygulama Next.js 16 + Tailwind v4'tür:

- Token'lar `--color-*` adlarıyla `@theme`'de; şekil değerleri `.site[data-style]` bloğu yerine yine `@theme`'de (`--radius-*`, `--shadow-card`).
- Mod `<html data-mode="gunduz|gece">` ile seçilir; ThemeManager yerine `lib/tema.ts` + `components/TemaGecisi.tsx`. Seçim `localStorage`'da (`divizyon-mod`) saklanır.
- Mod başına ince ayar (§11, `{ light: {}, dark: {} }`) bu uygulamada yok; yalnızca mod seçimi saklanır.
- Responsive düzen Tailwind kırılımlarıyla (`md:`) yapılır.

## Gündüz / Gece

- **Varsayılan mod Gündüz.** Gece ikinci moddur (§11).
- Üst bardaki ☀/☾ düğmesi (`components/TemaGecisi.tsx`, `aria-label` ile) modu değiştirir; seçim tarayıcıda saklanır.
- `app/layout.tsx`'teki satır içi betik kayıtlı modu ilk çizimden önce uygular; yanıp sönme olmaz.
- Mod yalnızca renk token'larını değiştirir. Bileşenler `dark:` ön ekine ihtiyaç duymaz.

## Colors

Ekranlarda kullanılan Tailwind adları korunmuştur; değerleri DESIGN_RULES §3 token'larına bağlıdır.

| Tailwind sınıfı                                               | DESIGN_RULES token        | Kullanım                                         |
| ------------------------------------------------------------- | ------------------------- | ------------------------------------------------ |
| `bg-background`                                               | `page`                    | Sayfa zemini                                     |
| `bg-sidebar`                                                  | `panel`                   | Yan menü, üst bar                                |
| `bg-card`                                                     | `card`                    | Kart, tablo, liste zemini                        |
| `bg-muted`                                                    | `muted`                   | Input zemini, ikincil buton, satır hover         |
| `bg-muted-hover`                                              | `muted` + `text` %6       | İkincil butonun hover'ı                          |
| `text-foreground`                                             | `text`                    | Ana metin, başlıklar, durum etiketlerinin yazısı |
| `text-muted-foreground`                                       | `text2`                   | İkincil metin, etiket, tablo başlığı             |
| `bg-primary`, `hover:bg-primary-hover`                        | `btn`, `btnHover`         | Birincil buton (ekranda bir tane)                |
| `text-primary-foreground`                                     | `btnText`                 | Birincil buton yazısı                            |
| `decoration-primary`, `bg-primary` (grafik), `border-primary` | `brand`                   | Link alt çizgisi, grafik çubuğu, vurgu çizgisi   |
| `bg-nav-active`                                               | `brand` %16               | Yan menüde ve sekme/kısayolda seçili öğe         |
| `border-border`                                               | `--line` (`text` %11)     | Kenarlık, ayırıcı                                |
| `ring-ring`, odak halkası                                     | `--color-focus` (`brand`) | Klavye odağı                                     |
| `bg-success-subtle` / `nokta-success`                         | `success` %16 / nokta     | Başarılı durum                                   |
| `bg-warning-subtle` / `nokta-warning`                         | `warning` %16 / nokta     | Uyarı durumu                                     |
| `bg-destructive-subtle` / `nokta-destructive`                 | `danger` %16 / nokta      | Hata, kritik durum                               |
| `nokta-notr`                                                  | `text2` nokta             | Nötr durum (ör. açık, kayıt yok)                 |
| `stroke-chart-1` … `stroke-chart-8` (`fill-`, `bg-` de)       | `chart1` … `chart8`       | Çok serili grafikte seri rengi (§3.2)            |

### Grafik serisi renkleri (§3.2)

- Çok serili grafikte (ör. ekip karşılaştırması, `/katilim/haftalik/ekipler`) her seri sırayla `chart-1` … `chart-8`'den bir renk alır. Kodlar Gündüz ve Gece'de aynıdır; `app/globals.css`'te yalnızca `@theme`'de tanımlıdır.
- Seri rengi metin rengi değildir: seri adı `text-foreground` (SVG'de `fill-foreground`) ile yazılır.
- Renk tek başına anlam taşımaz: seri adı çizginin ucunda ve lejantta yazar, komşu seriler farklı desen alır, ipucunda ve ekran okuyucu tablosunda da yer alır.
- Tek serili grafikte `brand` / `primary` kullanılır; seri paleti gerekmez.

### Durum renkleri metin rengi değildir (§4)

- Durum renkleri (success, warning, danger) Gündüz'de 3:1'in altında kalır; **yazı rengi olarak kullanılmaz.**
- Durum rozeti (§8 `.state`): `bg-*-subtle` (%16 ton) + `nokta-*` (durum renginde nokta) + `text-foreground` yazı.
- Hata mesajı ve tablo hücresi: `text-foreground nokta-destructive`.
- İkonlu rozet (`DurumEtiketi`): ikon durum renginde (`text-success` vb. yalnızca ikonda), yazı `text-foreground`.
- Renk tek başına anlam taşımaz; her durumun yanında metin vardır.

### `info` rengi kaldırıldı

DESIGN_RULES'ta `info` yoktur. Eskiden `info` kullanılan tek yer (`features/plan-ozeti/TarihSecici.tsx`'teki seçili tarih kutusu) `bg-muted` + `text-foreground`'a çevrildi. Durum eşlemesinde `info` görünen yerler (Mazeretli, açık teslim) nötr nokta (`nokta-notr`, `text2`) kullanır.

### Ürün durumlarının renk eşlemesi

| Ekran / Story                     | Durum               | Token          |
| --------------------------------- | ------------------- | -------------- |
| Devam eşiği (US-25, US-26, US-27) | Normal              | `success`      |
|                                   | Sınırda             | `warning`      |
|                                   | Kritik              | `danger`       |
| Günlük katılım (US-22)            | Katıldı             | `success`      |
|                                   | Mazeretli           | nötr (`text2`) |
|                                   | Katılmadı           | `danger`       |
|                                   | Kayıt yok           | nötr (`text2`) |
| Sprint ilerleme farkı (US-47)     | Planında            | `success`      |
|                                   | Uyarı               | `warning`      |
|                                   | Kritik              | `danger`       |
| Teslim karşılaştırması (US-42)    | Zamanında           | `success`      |
|                                   | Geç                 | `warning`      |
|                                   | Açık                | nötr (`text2`) |
| Kaynak aktarımı (US-12)           | Başarılı            | `success`      |
|                                   | Kısmi başarılı      | `warning`      |
|                                   | Başarısız           | `danger`       |
|                                   | Henüz güncellenmedi | `text2` metin  |

## Typography (§6)

| Tailwind sınıfı                | DESIGN_RULES rolü         | Yazı tipi   | Boyut | Kalınlık | Satır |
| ------------------------------ | ------------------------- | ----------- | ----- | -------- | ----- |
| `text-heading-lg font-heading` | H1, sayfa başlığı         | Montserrat  | 24px  | 500      | 1.25  |
| `text-heading-md font-heading` | H2, bölüm ve kart başlığı | Montserrat  | 16px  | 600      | 1.3   |
| `text-heading-sm font-heading` | Alt başlık                | Montserrat  | 14px  | 600      | 1.3   |
| `text-display font-heading`    | KPI değeri                | Montserrat  | 30px  | 500      | 1.1   |
| `text-body-md`                 | Gövde, buton              | Open Sans   | 14px  | 400      | 1.45  |
| `text-body-sm`                 | Küçük metin               | Open Sans   | 13px  | 400      | 1.4   |
| `text-label`                   | Etiket, tablo başlığı     | Open Sans   | 12px  | 500      | 1.4   |
| `font-mono`                    | Kod (US kimliği vb.)      | Roboto Mono | 13px  | 400      | —     |

- 12px'ten küçük yazı kullanılmaz.
- `h1`–`h3` öğeleri varsayılan olarak Montserrat'tır; diğer öğelerde `font-heading` gerekir.
- Büyük harf yalnızca kısa etiketlerde (ör. menü grup adı).

## Layout ve şekil (§7)

| Konu           | Kural                                                                                 | Tailwind                                                    |
| -------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Köşe           | Her yerde 3px; hap (pill) buton yok                                                   | `rounded-sm` / `rounded-md` / `rounded-lg` hepsi 3px        |
| Kart           | `card` zemin, 1px `--line`, Atlassian gölgesi, 16px iç boşluk                         | `rounded-md border border-border bg-card p-4 shadow-card`   |
| Kartlar arası  | 16px                                                                                  | `gap-4`                                                     |
| Birincil buton | 32px yükseklik, 12px yatay boşluk, 14/500                                             | `h-8 px-3 bg-primary text-primary-foreground font-medium`   |
| İkincil buton  | `muted` zemin, `text` yazı                                                            | `h-8 px-3 bg-muted text-foreground hover:bg-muted-hover`    |
| İkon buton     | 36px, `aria-label` zorunlu                                                            | `size-9`                                                    |
| Input          | `muted` zemin, 2px `--line`, odakta kenar `focus`                                     | `border-2 border-border bg-muted focus-visible:border-ring` |
| Tablo          | Satır 40px; başlık 12/600 `text2` + 2px alt çizgi; ilk sütun tek satır; hover `muted` | `globals.css` taban stili (`thead th`, `tbody tr`)          |
| Yan menü       | `panel` zemin; aktif öğe marka %16 + `text`                                           | `bg-sidebar`, `bg-nav-active`                               |
| Gölge          | Yalnızca kartlarda; açılır öğelerde `shadow-md`                                       | `shadow-card`, `shadow-md`                                  |

## Erişilebilirlik (§9)

- Odak halkası `globals.css`'te tek yerde: `outline: 2px solid var(--color-focus); outline-offset: 2px`. Bileşenlerde `outline-none` ya da `ring-*` ile ezilmez.
- İkon butonlarda `aria-label` zorunlu.
- Kontrast eşikleri DESIGN_RULES §5'teki gibidir.

## Logo (§10)

`divizyon-logo-dark.png` (Gündüz) ve `divizyon-logo.png` (Gece) henüz repoda yok. O zamana kadar yan menüde ve giriş ekranında "Divizyon" yazısı yer tutucudur. Dosyalar Niyazi'den istenecek.

## Do's and Don'ts

> **Bileşenlerde ham renk kodu ya da piksel değeri yazılmaz, token kullanılır.**

| ❌ Yapma                              | ✅ Yap                                                     |
| ------------------------------------- | ---------------------------------------------------------- |
| `className="bg-[#FAB758]"`            | `className="bg-primary"`                                   |
| `className="text-destructive"` (yazı) | `className="text-foreground nokta-destructive"`            |
| `className="text-primary"` (link)     | `className="text-foreground underline decoration-primary"` |
| `className="rounded-full"` (buton)    | `className="rounded-sm"`                                   |
| `focus-visible:outline-none`          | Odak halkasını olduğu gibi bırak                           |

- **Yap:** Ekranda tek birincil buton kullan; diğerleri ikincil.
- **Yap:** Yeni bir renk gerekiyorsa önce DESIGN_RULES.md'ye öner; kontrastı ölçülüp §5'e yazılsın.
- **Yapma:** Marka rengini (`brand` / `primary`) yazı rengi, geniş zemin ya da durum rengi olarak kullanma.
- **Yapma:** Tailwind'in hazır renk paletini (`red-500` vb.) ya da köşeli parantezli keyfi değerleri kullanma.
- **Yapma:** Mod için bileşende ayrı renk yazma (`dark:bg-...`); token'ın değeri moda göre zaten değişir.
