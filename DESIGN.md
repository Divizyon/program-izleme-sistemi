---
version: alpha
name: Program İzleme Sistemi
description: "Direktörlük için katılım, devam ve sprint ilerlemesi izleme paneli. Tasarım stili Atlassian Design System, yazı tipleri Montserrat (başlık) ve Open Sans (gövde), renkler Divizyon (Gece) paleti; PO kararı, 9 Aralık 2026."
omitted: # kapsam dışı olanlar
  - section: Motion & Micro-interaction
    reason: Bu görevin kapsamında değil.
  - section: Voice & Content Strategy
    reason: Bu görevin kapsamında değil.
  - section: Components
    reason: Bileşen yazmak bu görevin kapsamı dışında (ISK-07).
colors:
  light:
    primary: "#9A5B00"
    primary-hover: "#7D4A00"
    primary-foreground: "#FFFFFF"
    background: "#F6F4EF"
    sidebar: "#EFECE4"
    foreground: "#1A1A18"
    card: "#FFFFFF"
    muted: "#F0EDE6"
    muted-foreground: "#5F5D57"
    border: "#DCD8CD"
    ring: "#9A5B00"
    success: "#1F7A45"
    success-subtle: "#DEF3E6"
    warning: "#8A5A00"
    warning-subtle: "#FDF0D5"
    destructive: "#B3261E"
    destructive-subtle: "#FDE2E0"
    info: "#1D5FB4"
    info-subtle: "#E1ECFB"
  dark:
    primary: "#FAB758"
    primary-hover: "#FCC974"
    primary-foreground: "#1A1205"
    background: "#0E0E0E"
    sidebar: "#121212"
    foreground: "#F4F4F2"
    card: "#171717"
    muted: "#1F1F1F"
    muted-foreground: "#C9C7C2"
    border: "#3D3D3D"
    ring: "#FAB758"
    success: "#5FD38D"
    success-subtle: "#12291C"
    warning: "#F4B65C"
    warning-subtle: "#33270F"
    destructive: "#FF6B6B"
    destructive-subtle: "#3A1A1A"
    info: "#7CB7FF"
    info-subtle: "#14233A"
typography:
  display:
    fontFamily: Montserrat
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
  heading-lg: # Sayfanın en üstünde; kenar menüden hangi sayfayı açtıysan onun adı yazar. Örn. "Genel bakış", "Katılım", "Sprintler"
    fontFamily: Montserrat
    fontSize: 28px
    fontWeight: 500
    lineHeight: 34px
  heading-md: # Sayfanın içindeki kısımların başlığı
    fontFamily: Montserrat
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
  heading-sm: # Alt başlık
    fontFamily: Montserrat
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
  body-md: # Ekrandaki normal okuma yazısı. Örn. ekip adı, mentor adı, devam oranı
    fontFamily: Open Sans
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
  body-sm: # Ana bilgiyi destekleyen, biraz daha küçük yazı
    fontFamily: Open Sans
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
  label:
    fontFamily: Open Sans
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
  code:
    fontFamily: Roboto Mono
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
rounded:
  sm: 4px
  md: 8px
  lg: 12px
  full: 9999px
spacing:
  unit: 4px
---

# Program İzleme Sistemi — Tasarım Sistemi

> **Değerler PO kararıdır** (Sıla Aktaş, PO grubu, 9 Aralık 2026 02:37): tasarım stili Atlassian Design System, yazı tipleri Montserrat + Open Sans, renkler Divizyon (Gece) paleti. UX cilası (ayrıntılı bileşen ve etkileşim kararları) PO istekleri geldikçe ayrı kartlarla yapılır. Ayrıntılar için bkz. [Token değerlerinin kaynağı](#token-değerlerinin-kaynağı).

Bu dosya, [Google Labs DESIGN.md](https://github.com/google-labs-code/design.md) formatını izler. Üstteki YAML bölümü token'ların **bağlayıcı değerlerini**, alttaki bölümler bu değerlerin **nasıl ve neden** kullanılacağını içerir.

Token'ların kod karşılığı `app/globals.css` dosyasındaki Tailwind v4 `@theme` bloğundadır. Bu dosya ve `globals.css` her zaman aynı PR'da birlikte güncellenir.

## Overview

### Ürün

Program İzleme Sistemi, Direktörlüğün katılımcı ve ekiplerin devam durumunu, sprint ilerlemesini ve veri kaynaklarının güncelliğini tek ekrandan izlediği bir paneldir. Arayüz yoğun veri (tablo, grafik, durum etiketi) gösterir; bu yüzden okunabilirlik ve durumların hızla ayırt edilmesi önceliklidir.

### Görsel karakter

Atlassian Design System yaklaşımı: işlevsel, okunaklı, küçük köşe yuvarlaklığı. Varsayılan görünüm koyu "Divizyon (Gece)": neredeyse siyah sayfa zemini, bir kademe açık kutular ve ince gri çizgiler. Tek bir amber vurgu rengi (`primary`) etkileşimi gösterir: ana buton, seçili menü öğesi, link. Yeşil, sarı ve kırmızı yalnızca durumlara ayrılmıştır. Sol kenar menü, sayfa başlığı ve veri kutuları (özet kartı, tablo, liste) temel yerleşimdir; başlıklar Montserrat, gövde Open Sans'tır. Kutular gölge kullanmaz; derinlik katman kontrastıyla sağlanır.

### Token değerlerinin kaynağı

| Alan           | Durum                                                                                                                                                                                                                                                                         |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Durum          | **PO kararı** — tasarım stili, yazı tipi ve renk paleti seçildi.                                                                                                                                                                                                              |
| Kaynak         | Sıla Aktaş'ın PO grubuna 9 Aralık 02:37'de gönderdiği tema seçimi: "Atlassian Design System", "Montserrat + Open Sans", "Divizyon (Gece)" renk ayarları. Soluk durum zeminleri (`*-subtle`), `primary-hover`, `sidebar` (aydınlık) ve aydınlık tema bu değerlerden türetildi. |
| Karar veren    | Sıla Aktaş (PO)                                                                                                                                                                                                                                                               |
| Son güncelleme | 2026-12-09                                                                                                                                                                                                                                                                    |
| Açık           | Aydınlık temanın onayı ve tema değiştirici; "Atlassian Design System" ile "v2" ayrımı; UX cilası.                                                                                                                                                                             |

### Tema

- Aydınlık (`light`) ve karanlık (`dark`) tema **aynı token adlarını farklı değerlerle** kullanır.
- **Varsayılan tema karanlıktır:** `<html class="dark">` kök yerleşimde sabittir (`app/layout.tsx`). Aydınlık değerler hazırdır ama henüz tema değiştirici yoktur. Bileşenler `dark:` ön ekine ihtiyaç duymaz.

## Colors

### Marka

| Token                | Tailwind sınıfı              | Aydınlık  | Karanlık  | Kullanım                                          |
| -------------------- | ---------------------------- | --------- | --------- | ------------------------------------------------- |
| `primary`            | `bg-primary`, `text-primary` | `#9A5B00` | `#FAB758` | Birincil buton, link, seçili menü öğesi ve filtre |
| `primary-hover`      | `bg-primary-hover`           | `#7D4A00` | `#FCC974` | Birincil butonun üzerine gelindiğinde             |
| `primary-foreground` | `text-primary-foreground`    | `#FFFFFF` | `#1A1205` | Marka zemini üzerindeki metin                     |

### Metin

| Token              | Tailwind sınıfı         | Aydınlık  | Karanlık  | Kullanım                                                          |
| ------------------ | ----------------------- | --------- | --------- | ----------------------------------------------------------------- |
| `foreground`       | `text-foreground`       | `#1A1A18` | `#F4F4F2` | Ana metin, başlıklar, tablo içeriği                               |
| `muted-foreground` | `text-muted-foreground` | `#5F5D57` | `#C9C7C2` | Yardımcı metin, açıklama, tablo başlığı, "Son güncelleme" bilgisi |

### Zemin

| Token        | Tailwind sınıfı | Aydınlık  | Karanlık  | Kullanım                                         |
| ------------ | --------------- | --------- | --------- | ------------------------------------------------ |
| `background` | `bg-background` | `#F6F4EF` | `#0E0E0E` | Sayfa zemini                                     |
| `card`       | `bg-card`       | `#FFFFFF` | `#171717` | Kutu, panel, tablo, kenar menü                   |
| `sidebar`    | `bg-sidebar`    | `#EFECE4` | `#121212` | Sol kenar menünün zemini                         |
| `muted`      | `bg-muted`      | `#F0EDE6` | `#1F1F1F` | Tablo satırı üzerine gelindiğinde, pasif alanlar |

### Çizgi

| Token    | Tailwind sınıfı | Aydınlık  | Karanlık  | Kullanım                                              |
| -------- | --------------- | --------- | --------- | ----------------------------------------------------- |
| `border` | `border-border` | `#DCD8CD` | `#3D3D3D` | Kenar menü ayırıcı, tablo satır ayırıcı, input kenarı |
| `ring`   | `ring-ring`     | `#9A5B00` | `#FAB758` | Klavye odak halkası (focus)                           |

### Durum renkleri

Her durum renginin bir **ana** (metin/ikon) ve bir **soluk** (etiket zemini) değeri vardır.

| Token                | Tailwind sınıfı         | Aydınlık  | Karanlık  | Kullanım                               |
| -------------------- | ----------------------- | --------- | --------- | -------------------------------------- |
| `success`            | `text-success`          | `#1F7A45` | `#5FD38D` | Olumlu durum metni ve ikonu            |
| `success-subtle`     | `bg-success-subtle`     | `#DEF3E6` | `#12291C` | Olumlu durum etiketinin zemini         |
| `warning`            | `text-warning`          | `#8A5A00` | `#F4B65C` | Dikkat gerektiren durum metni ve ikonu |
| `warning-subtle`     | `bg-warning-subtle`     | `#FDF0D5` | `#33270F` | Dikkat etiketinin zemini               |
| `destructive`        | `text-destructive`      | `#B3261E` | `#FF6B6B` | Kritik durum, hata mesajı              |
| `destructive-subtle` | `bg-destructive-subtle` | `#FDE2E0` | `#3A1A1A` | Kritik etiketinin zemini               |
| `info`               | `text-info`             | `#1D5FB4` | `#7CB7FF` | Bilgilendirme metni ve ikonu           |
| `info-subtle`        | `bg-info-subtle`        | `#E1ECFB` | `#14233A` | Bilgi etiketinin zemini                |

### Ürün durumlarının renk eşlemesi (ÖNERİ!!!)

| Ekran / Story                     | Durum                                  | Token                                                                   |
| --------------------------------- | -------------------------------------- | ----------------------------------------------------------------------- |
| Devam eşiği (US-25, US-26, US-27) | Normal                                 | `success`                                                               |
|                                   | Uyarı                                  | `warning`                                                               |
|                                   | Kritik                                 | `destructive`                                                           |
| Günlük katılım (US-22)            | Katıldı                                | `success`                                                               |
|                                   | Mazeretli                              | `info`                                                                  |
|                                   | Katılmadı                              | `destructive`                                                           |
|                                   | Kayıt yok                              | Kesikli `border` + `muted-foreground` metin (nötr — katılmadı sayılmaz) |
| Sprint ilerleme farkı (US-47)     | Planında                               | `success`                                                               |
|                                   | Uyarı                                  | `warning`                                                               |
|                                   | Kritik                                 | `destructive`                                                           |
| Teslim karşılaştırması (US-42)    | Zamanında                              | `success`                                                               |
|                                   | Geç                                    | `warning` (kırmızı uyarı olarak gösterilmez)                            |
|                                   | Açık                                   | `info`                                                                  |
| Kaynak aktarımı (US-12)           | Başarılı                               | `success`                                                               |
|                                   | Kısmi başarılı / güncelliğini yitirmiş | `warning`                                                               |
|                                   | Başarısız                              | `destructive`                                                           |
|                                   | Henüz güncellenmedi                    | `muted-foreground`                                                      |

## Typography

İki yazı tipi kullanılır; ikisi de `next/font/google` ile yüklenir ve Türkçe karakterleri (ç, ğ, ı, İ, ö, ş, ü) eksiksiz destekler:

- **Montserrat** (geometrik başlık yazı tipi): sayfa başlığı, bölüm başlığı, kutu başlığı ve özet kartındaki büyük sayı. `h1`–`h3` öğeleri varsayılan olarak Montserrat kullanır; diğer öğelerde `font-heading` sınıfı gerekir.
- **Open Sans** (gövde): diğer tüm metinler.

| Token        | Tailwind sınıfı                | Yazı tipi   | Boyut | Kalınlık | Satır yüksekliği | Kullanım                                                 |
| ------------ | ------------------------------ | ----------- | ----- | -------- | ---------------- | -------------------------------------------------------- |
| `display`    | `text-display font-heading`    | Montserrat  | 28px  | 600      | 34px             | Özet kartlarındaki büyük sayı (ör. "Ortalama devam %86") |
| `heading-lg` | `text-heading-lg font-heading` | Montserrat  | 28px  | 500      | 34px             | Sayfa başlığı ("Genel bakış")                            |
| `heading-md` | `text-heading-md font-heading` | Montserrat  | 18px  | 600      | 24px             | Bölüm başlığı, kenar menüdeki "Divizyon" yazısı          |
| `heading-sm` | `text-heading-sm font-heading` | Montserrat  | 14px  | 600      | 20px             | Kutu başlığı ("Ekip devam durumu")                       |
| `body-md`    | `text-body-md`                 | Open Sans   | 14px  | 400      | 20px             | Gövde metni, tablo içeriği, menü öğesi                   |
| `body-sm`    | `text-body-sm`                 | Open Sans   | 13px  | 400      | 18px             | Form alanı, filtre, yardımcı metin                       |
| `label`      | `text-label`                   | Open Sans   | 12px  | 500      | 16px             | Etiket (badge), grafik ekseni, tablo başlığı, menü grubu |
| `code`       | `font-mono`                    | Roboto Mono | 13px  | 400      | 20px             | US kimliği, ClickUp görev kimliği gibi kodlar            |

## Layout

| Token          | Tailwind sınıfı       | Değer | Kullanım                                   |
| -------------- | --------------------- | ----- | ------------------------------------------ |
| `spacing.unit` | `p-*`, `m-*`, `gap-*` | 4px   | Tüm boşlukların temel birimi; `p-4` = 16px |

Yerleşim yoğun ve kompakttır:

| Kullanım              | Önerilen sınıf       |
| --------------------- | -------------------- |
| Etiket içi            | `px-2 py-0.5`        |
| Buton / input içi     | `px-3 py-1.5`        |
| Kutu içi              | `p-3` veya `p-4`     |
| Kutular arası         | `gap-2` veya `gap-3` |
| Sayfa bölümleri arası | `gap-6`              |

## Elevation & Depth

Kutular gölge kullanmaz; zeminden **katman kontrastıyla** (gri sayfa zemini üzerinde beyaz kutu) ayrılır. Gölge yalnızca diğer içeriğin üzerinde açılan öğelerde kullanılır.

| Token       | Tailwind sınıfı | Aydınlık                          | Karanlık                      | Kullanım                                |
| ----------- | --------------- | --------------------------------- | ----------------------------- | --------------------------------------- |
| `shadow-md` | `shadow-md`     | `0 4px 16px rgb(20 22 25 / 0.12)` | `0 4px 16px rgb(0 0 0 / 0.5)` | Açılır menü, tarih seçici, detay paneli |

> Gölge, Google DESIGN.md formatında ayrı bir token grubu değildir; bu yüzden değerleri yalnızca bu tabloda ve `globals.css`'te tutulur.

## Shapes

| Token          | Tailwind sınıfı | Değer  | Kullanım                      |
| -------------- | --------------- | ------ | ----------------------------- |
| `rounded.sm`   | `rounded-sm`    | 4px    | Buton, input, menü öğesi      |
| `rounded.md`   | `rounded-md`    | 8px    | Kutu, panel                   |
| `rounded.lg`   | `rounded-lg`    | 12px   | Modal, büyük paneller         |
| `rounded.full` | `rounded-full`  | 9999px | Durum etiketi (badge), avatar |

## Do's and Don'ts

> **Bileşenlerde ham renk kodu ya da piksel değeri yazılmaz, token kullanılır.**

| ❌ Yapma                                | ✅ Yap                         |
| --------------------------------------- | ------------------------------ |
| `className="bg-[#0071DF]"`              | `className="bg-primary"`       |
| `className="text-red-600"`              | `className="text-destructive"` |
| `style={{ padding: "13px" }}`           | `className="p-3"`              |
| `className="rounded-[8px]"`             | `className="rounded-md"`       |
| `className="text-[28px] font-semibold"` | `className="text-display"`     |

- **Yap:** Her durum renginin yanında metin etiketi ya da ikon kullan; renk tek başına anlam taşımaz (US-26 AC-26.4).
- **Yap:** Metin/zemin çiftlerinde en az WCAG AA (4.5:1) kontrast sağla.
- **Yap:** Yeni bir token gerekiyorsa öner; bu dosya ve `globals.css` aynı PR'da güncellensin, TL onayıyla merge edilsin.
- **Yap:** Başlıklarda Montserrat (`font-heading`), gövdede Open Sans kullan; başka yazı tipi ekleme.
- **Yapma:** Tailwind'in hazır renk paletini (`red-500`, `slate-700` vb.) ya da köşeli parantezli keyfi değerleri (`[#...]`, `[13px]`) kullanma.
- **Yapma:** Karanlık tema için bileşende ayrı renk yazma (`dark:bg-...`); token'ın değeri temaya göre zaten değişir.
- **Yapma:** `primary` (amber) rengini durum göstermek için kullanma; `warning` ile karışmasın: `primary` etkileşimi gösterir. Durumlar yalnızca `success`, `warning`, `destructive`, `info` ile gösterilir.
- **Yapma:** Kutulara gölge ekleme; ayrım katman kontrastıyla sağlanır.
