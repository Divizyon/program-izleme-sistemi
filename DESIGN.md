---
version: alpha
name: Program İzleme Sistemi
description: "Direktörlük için katılım, devam ve sprint ilerlemesi izleme paneli. GEÇİCİ DEĞERLER: Tasarım dosyası ve programın ortak teması netleşene kadar NVIDIA Elements renkleri ile Newsreader/Inter yazı tipleri yer tutucu olarak kullanılmaktadır."
omitted: # kapsam dışı olanlar
  - section: Motion & Micro-interaction
    reason: Bu görevin kapsamında değil.
  - section: Voice & Content Strategy
    reason: Bu görevin kapsamında değil.
  - section: Components
    reason: Bileşen yazmak bu görevin kapsamı dışında (ISK-07).
colors:
  light:
    primary: "#0071DF"
    primary-hover: "#0060BD"
    primary-foreground: "#FFFFFF"
    background: "#EBEFF2"
    foreground: "#141619"
    card: "#FFFFFF"
    muted: "#F3F5F7"
    muted-foreground: "#696C6F"
    border: "#DBDEE2"
    ring: "#0071DF"
    success: "#237033"
    success-subtle: "#DFF1E0"
    warning: "#7A5F00"
    warning-subtle: "#FFF9D3"
    destructive: "#B82A40"
    destructive-subtle: "#FCE0E0"
    info: "#0060BD"
    info-subtle: "#E0F1FF"
  dark:
    primary: "#3D95F0"
    primary-hover: "#5AA7F3"
    primary-foreground: "#0F1114"
    background: "#0F1114"
    foreground: "#ECEFF2"
    card: "#1A1D21"
    muted: "#24282D"
    muted-foreground: "#9BA0A6"
    border: "#2E3238"
    ring: "#3D95F0"
    success: "#5FBF6E"
    success-subtle: "#16301B"
    warning: "#E3BE00"
    warning-subtle: "#332B05"
    destructive: "#F0707F"
    destructive-subtle: "#3D1820"
    info: "#6AB0F5"
    info-subtle: "#12263D"
typography:
  display:
    fontFamily: Inter
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
  heading-lg: # Sayfanın en üstünde; kenar menüden hangi sayfayı açtıysan onun adı yazar. Örn. "Genel bakış", "Katılım", "Sprintler"
    fontFamily: Newsreader
    fontSize: 28px
    fontWeight: 500
    lineHeight: 34px
  heading-md: # Sayfanın içindeki kısımların başlığı
    fontFamily: Inter
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
  heading-sm: # Alt başlık
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
  body-md: # Ekrandaki normal okuma yazısı. Örn. ekip adı, mentor adı, devam oranı
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
  body-sm: # Ana bilgiyi destekleyen, biraz daha küçük yazı
    fontFamily: Inter
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
  label:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
  code:
    fontFamily: Roboto Mono
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
rounded:
  sm: 6px
  md: 8px
  lg: 14px
  full: 9999px
spacing:
  unit: 4px
---

# Program İzleme Sistemi — Tasarım Sistemi

> ⚠️ **Bu dosyadaki tüm değerler GEÇİCİDİR.** Token adları ve yapı kalıcıdır; renk, yazı tipi, boyut ve köşe değerleri tasarım dosyası ya da programın ortak teması gelene kadar yer tutucu olarak kullanılmaktadır. Ayrıntılar için bkz. [Token değerlerinin kaynağı](#token-değerlerinin-kaynağı).

Bu dosya, [Google Labs DESIGN.md](https://github.com/google-labs-code/design.md) formatını izler. Üstteki YAML bölümü token'ların **bağlayıcı değerlerini**, alttaki bölümler bu değerlerin **nasıl ve neden** kullanılacağını içerir.

Token'ların kod karşılığı `app/globals.css` dosyasındaki Tailwind v4 `@theme` bloğundadır. Bu dosya ve `globals.css` her zaman aynı PR'da birlikte güncellenir.

## Overview

### Ürün

Program İzleme Sistemi, Direktörlüğün katılımcı ve ekiplerin devam durumunu, sprint ilerlemesini ve veri kaynaklarının güncelliğini tek ekrandan izlediği bir paneldir. Arayüz yoğun veri (tablo, grafik, durum etiketi) gösterir; bu yüzden okunabilirlik ve durumların hızla ayırt edilmesi önceliklidir.

### Görsel karakter

Sade, operasyonel ve okunaklı. Soğuk gri bir sayfa zemini üzerinde beyaz kutular; derinlik gölgeyle değil, katman kontrastıyla sağlanır. Tek bir mavi vurgu rengi etkileşimi (buton, seçili öğe, link) gösterir; yeşil, sarı ve kırmızı yalnızca durumlara ayrılmıştır. Sayfa başlıklarında kullanılan serif yazı tipi (Newsreader), teknik görünüme sıcaklık katar.

### Token değerlerinin kaynağı

| Alan           | Durum                                                                                                                                                                                |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Durum          | **GEÇİCİ** — Tasarım dosyası ve programın ortak teması netleşmedi.                                                                                                                   |
| Kaynak         | [NVIDIA Elements DESIGN.md](https://github.com/NVIDIA/elements/blob/main/DESIGN.md) renk ve ölçüleri temel alındı; yazı tipleri ve eksik değerler ekip tarafından seçildi/türetildi. |
| Karar veren    | _TL onayı bekleniyor_                                                                                                                                                                |
| Son güncelleme | 2026-11-29                                                                                                                                                                           |

### Tema

- Aydınlık (`light`) ve karanlık (`dark`) tema **aynı token adlarını farklı değerlerle** kullanır.
- Karanlık tema `<html class="dark">` ile açılır. Bileşenler `dark:` ön ekine ihtiyaç duymaz.

## Colors

### Marka

| Token                | Tailwind sınıfı              | Aydınlık  | Karanlık  | Kullanım                                                          |
| -------------------- | ---------------------------- | --------- | --------- | ----------------------------------------------------------------- |
| `primary`            | `bg-primary`, `text-primary` | `#0071DF` | `#3D95F0` | Birincil buton, link, seçili filtre                               |
| `primary-hover`      | `bg-primary-hover`           | `#0060BD` | `#5AA7F3` | Birincil butonun üzerine gelindiğinde; seçili menü öğesinin metni |
| `primary-foreground` | `text-primary-foreground`    | `#FFFFFF` | `#0F1114` | Marka zemini üzerindeki metin                                     |

### Metin

| Token              | Tailwind sınıfı         | Aydınlık  | Karanlık  | Kullanım                                                          |
| ------------------ | ----------------------- | --------- | --------- | ----------------------------------------------------------------- |
| `foreground`       | `text-foreground`       | `#141619` | `#ECEFF2` | Ana metin, başlıklar, tablo içeriği                               |
| `muted-foreground` | `text-muted-foreground` | `#696C6F` | `#9BA0A6` | Yardımcı metin, açıklama, tablo başlığı, "Son güncelleme" bilgisi |

### Zemin

| Token        | Tailwind sınıfı | Aydınlık  | Karanlık  | Kullanım                                         |
| ------------ | --------------- | --------- | --------- | ------------------------------------------------ |
| `background` | `bg-background` | `#EBEFF2` | `#0F1114` | Sayfa zemini                                     |
| `card`       | `bg-card`       | `#FFFFFF` | `#1A1D21` | Kutu, panel, tablo, kenar menü                   |
| `muted`      | `bg-muted`      | `#F3F5F7` | `#24282D` | Tablo satırı üzerine gelindiğinde, pasif alanlar |

### Çizgi

| Token    | Tailwind sınıfı | Aydınlık  | Karanlık  | Kullanım                                              |
| -------- | --------------- | --------- | --------- | ----------------------------------------------------- |
| `border` | `border-border` | `#DBDEE2` | `#2E3238` | Kenar menü ayırıcı, tablo satır ayırıcı, input kenarı |
| `ring`   | `ring-ring`     | `#0071DF` | `#3D95F0` | Klavye odak halkası (focus)                           |

### Durum renkleri

Her durum renginin bir **ana** (metin/ikon) ve bir **soluk** (etiket zemini) değeri vardır.

| Token                | Tailwind sınıfı         | Aydınlık  | Karanlık  | Kullanım                                             |
| -------------------- | ----------------------- | --------- | --------- | ---------------------------------------------------- |
| `success`            | `text-success`          | `#237033` | `#5FBF6E` | Olumlu durum metni ve ikonu                          |
| `success-subtle`     | `bg-success-subtle`     | `#DFF1E0` | `#16301B` | Olumlu durum etiketinin zemini                       |
| `warning`            | `text-warning`          | `#7A5F00` | `#E3BE00` | Dikkat gerektiren durum metni ve ikonu               |
| `warning-subtle`     | `bg-warning-subtle`     | `#FFF9D3` | `#332B05` | Dikkat etiketinin zemini                             |
| `destructive`        | `text-destructive`      | `#B82A40` | `#F0707F` | Kritik durum, hata mesajı                            |
| `destructive-subtle` | `bg-destructive-subtle` | `#FCE0E0` | `#3D1820` | Kritik etiketinin zemini                             |
| `info`               | `text-info`             | `#0060BD` | `#6AB0F5` | Bilgilendirme metni ve ikonu                         |
| `info-subtle`        | `bg-info-subtle`        | `#E0F1FF` | `#12263D` | Bilgi etiketinin zemini; seçili menü öğesinin zemini |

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

- **Newsreader** (serif): yalnızca sayfa başlıkları.
- **Inter** (sans-serif): diğer tüm metinler.

| Token        | Tailwind sınıfı              | Yazı tipi   | Boyut | Kalınlık | Satır yüksekliği | Kullanım                                                    |
| ------------ | ---------------------------- | ----------- | ----- | -------- | ---------------- | ----------------------------------------------------------- |
| `display`    | `text-display`               | Inter       | 28px  | 600      | 34px             | Özet kartlarındaki büyük sayı (ör. "Ortalama devam %86")    |
| `heading-lg` | `text-heading-lg font-serif` | Newsreader  | 28px  | 500      | 34px             | Sayfa başlığı ("Genel bakış")                               |
| `heading-md` | `text-heading-md`            | Inter       | 18px  | 600      | 24px             | Bölüm başlığı                                               |
| `heading-sm` | `text-heading-sm`            | Inter       | 14px  | 600      | 20px             | Kutu başlığı ("Ekip devam durumu"), kenar menüdeki ürün adı |
| `body-md`    | `text-body-md`               | Inter       | 14px  | 400      | 20px             | Gövde metni, tablo içeriği                                  |
| `body-sm`    | `text-body-sm`               | Inter       | 13px  | 400      | 18px             | Form alanı, filtre, yardımcı metin                          |
| `label`      | `text-label`                 | Inter       | 12px  | 500      | 16px             | Etiket (badge), grafik ekseni, tablo başlığı                |
| `code`       | `font-mono`                  | Roboto Mono | 13px  | 400      | 20px             | US kimliği, ClickUp görev kimliği gibi kodlar               |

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
| `rounded.sm`   | `rounded-sm`    | 6px    | Buton, input, menü öğesi      |
| `rounded.md`   | `rounded-md`    | 8px    | Kutu, panel                   |
| `rounded.lg`   | `rounded-lg`    | 14px   | Modal, büyük paneller         |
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
- **Yap:** Serif yazı tipini (Newsreader) yalnızca sayfa başlıklarında kullan.
- **Yapma:** Tailwind'in hazır renk paletini (`red-500`, `slate-700` vb.) ya da köşeli parantezli keyfi değerleri (`[#...]`, `[13px]`) kullanma.
- **Yapma:** Karanlık tema için bileşende ayrı renk yazma (`dark:bg-...`); token'ın değeri temaya göre zaten değişir.
- **Yapma:** `primary` (mavi) rengini durum göstermek için kullanma; durumlar yalnızca `success`, `warning`, `destructive`, `info` ile gösterilir.
- **Yapma:** Kutulara gölge ekleme; ayrım katman kontrastıyla sağlanır.
