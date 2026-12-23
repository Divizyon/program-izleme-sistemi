---
version: "2.0"
name: Program İzleme Sistemi
description: "Direktörlük için katılım, devam ve sprint ilerlemesi izleme paneli. Tek doğru kaynak DESIGN_RULES.md (2.0, 16 Aralık 2026): dokuz tema (varsayılan Buz), Plus Jakarta Sans (Ayarlar'dan değişir), 5px köşe, seçili hâl gündüz siyah / gece sarı."
source: DESIGN_RULES.md
omitted: # kapsam dışı olanlar
  - section: Voice & Content Strategy
    reason: DESIGN_RULES.md'de tanımlı değil.
colors:
  gunduz:
    page: "#FFFCF8"
    panel: "#F4F0E9"
    card: "#FFFFFF"
    griDolgu: "#E6E6E8"
    muted: "#E6E6E8"
    krem: "#E6E6E8"
    accent: "#BCB4A4"
    text: "#141414"
    text2: "#474741"
    brand: "#FAB758"
    siyah: "#141414"
    secili: "#141414"
    seciliYazi: "#FFFCF8"
    baslikCizgi: "#141414"
    buz: "#8CCFFF"
    uzerine: "buz %20"
    etiketZemin: "buz %30"
    fume: "#64748B"
    turuncu: "#FD7304"
    success: "#4FAF76"
    warning: "#CA974C"
    danger: "#F52A2A"
    grafik: "temaya göre (DESIGN_RULES §3.2)"
    chart1-8: "temaya göre (DESIGN_RULES §3.2)"
  gece:
    page: "#000000"
    panel: "#000000"
    card: "#141414"
    griDolgu: "#44433C"
    muted: "#36352F"
    krem: "#36352F"
    accent: "#474741"
    text: "#FFFCF8"
    text2: "#BCB4A4"
    brand: "#FAB758"
    secili: "#FAB758"
    seciliYazi: "#141414"
    baslikCizgi: "#FAB758"
    uzerine: "buz %22"
    etiketZemin: "buz %45"
    success: "#4FAF76"
    warning: "#CA974C"
    danger: "#F52A2A"
typography:
  h1:
    {
      fontFamily: Plus Jakarta Sans,
      fontSize: 24px,
      fontWeight: 500,
      lineHeight: 1.25,
    }
  h2:
    {
      fontFamily: Plus Jakarta Sans,
      fontSize: 16px,
      fontWeight: 600,
      lineHeight: 1.3,
    }
  h3:
    {
      fontFamily: Plus Jakarta Sans,
      fontSize: 14px,
      fontWeight: 600,
      lineHeight: 1.3,
    }
  kpi:
    {
      fontFamily: Plus Jakarta Sans,
      fontSize: 38px,
      fontWeight: 700,
      lineHeight: 1.1,
    }
  body:
    {
      fontFamily: Plus Jakarta Sans,
      fontSize: 14px,
      fontWeight: 400,
      lineHeight: 1.45,
    }
  small:
    {
      fontFamily: Plus Jakarta Sans,
      fontSize: 13px,
      fontWeight: 400,
      lineHeight: 1.4,
    }
  label:
    {
      fontFamily: Plus Jakarta Sans,
      fontSize: 12px,
      fontWeight: 500,
      lineHeight: 1.4,
    }
rounded:
  her-yer: 5px
  nokta: 9999px
spacing:
  unit: 4px
  sayfa: 24px
  sayfa-ust: 16px
  kutular-arasi: 16px
  kutu-ici: 20px
  dugme-yuksekligi: 40px
---

# Program İzleme Sistemi — Tasarım Sistemi

> **Tek doğru kaynak [DESIGN_RULES.md](DESIGN_RULES.md)'dir** (sürüm 2.0, 16 Aralık 2026). Bu dosya o kararların bu uygulamadaki **kod karşılığını** gösterir: hangi token hangi Tailwind sınıfı, hangi bileşen hangi ortak tanımı kullanır. DESIGN_RULES değişirse aynı PR'da bu dosya, `app/globals.css` ve ortak tanım dosyaları güncellenir.

## Nerede ne var

| Değiştirmek istediğin                                            | Dosya                                                                         | Not                                                                                              |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Bir rengin değeri (Gündüz ve Gece)                               | `app/globals.css` · `@theme` ve `[data-mode="gece"]`                          | Anlamsal token'ı değiştir (`--color-secili`, `--color-uzerine`…); bütün site değişir             |
| Yazı boyutu, köşe, gölge, animasyon süresi                       | `app/globals.css` · `@theme`                                                  | `--text-*`, `--radius-*`, `--shadow-*`, `--animate-*`                                            |
| Sayfa boşluğu, kutu, bölüm başlığı, alt başlık, ana düğme, girdi | `components/gorunum.ts`                                                       | `SAYFA`, `KUTU`, `BOLUM_BASLIGI`, `ALT_BASLIK`, `DUGME_BIRINCIL`, `GIRDI`                        |
| Tablo başlığı ve satırı                                          | `components/tablo.ts`                                                         | `TABLO_BASLIK`, `TABLO_BASLIK_SIKI`, `SATIR`, `TIKLANIR_SATIR`, `SATIR_BAGLANTISI`, `SATIR_USTU` |
| Aç/kapa                                                          | `components/ac-kapa.ts`                                                       | `AC_KAPA_OZET`                                                                                   |
| Filtre                                                           | `components/AcilirFiltre.tsx`, `components/GosterSatiri.tsx`                  |                                                                                                  |
| Açılır seçim                                                     | `components/AcilirSecim.tsx`                                                  |                                                                                                  |
| Çok serili grafik rengi                                          | `features/ekip-haftalik-karsilastirma/grafik.ts`, `.seri-ton` (`globals.css`) |                                                                                                  |

Kullanım: ortak tanım + yerleşim sınıfları.

```tsx
import { BOLUM_BASLIGI, KUTU, SAYFA } from "@/components/gorunum";

<main className={SAYFA}>
  <section className={`${KUTU} flex flex-col gap-4`}>
    <h2 className={BOLUM_BASLIGI}>Ekipler</h2>…
  </section>
</main>;
```

## Temalar

- Dokuz tema (DESIGN_RULES §11). Liste ve ilk çizimden önce çalışan betik `lib/tema.ts`'te, renkler `app/globals.css` · `[data-tema="…"]` bloklarında, seçim ekranı Ayarlar › Görünüm'de.
- `<html data-tema>` seçili tema, `<html data-mode="gunduz|gece">` açık / koyu; seçim `localStorage`'da (`divizyon-tema`).
- Her temanın kendi vurgu rengi vardır (`brand` = `btn` = `kehribar` = `sonuc-dolu`). Vurgu zemininde yazı `text-btn-text`, kart üstünde vurgu renginde kısa yazı `text-vurgu-yazi`. Değerler DESIGN_RULES §11'de.
- Bileşen `dark:` yazmaz; token'ın değeri temayla kendiliğinden değişir.

## Colors

| Tailwind sınıfı                                                       | Token                               | Kullanım                                                    |
| --------------------------------------------------------------------- | ----------------------------------- | ----------------------------------------------------------- |
| `bg-background`                                                       | `page`                              | Sayfa zemini                                                |
| `bg-sidebar`                                                          | Gündüz `page`, Gece `panel`         | Yan menü                                                    |
| `bg-card`                                                             | `card`                              | Kutu, tablo, girdi                                          |
| `bg-muted`, `hover:bg-muted`                                          | `muted` (açık gri)                  | Soluk dolgu, ikincil düğme, girdi üzerine gelme             |
| `bg-muted-hover`                                                      | `muted` bir ton koyu                | İkincil düğmenin üzerine gelme hâli                         |
| `bg-krem`                                                             | `krem` (açık gri)                   | Tablo başlık şeridi: `<tr className="bg-krem">`             |
| `bg-nav-active`                                                       | `nav-active`                        | Yan menüde seçili öğe                                       |
| `bg-secili`, `hover:bg-secili-2`, `text-secili-yazi`, `border-secili` | `secili`, `secili-2`, `secili-yazi` | Seçili kutu ve düğme, ana düğme (Gündüz siyah, Gece sarı)   |
| `before:bg-baslik-cizgi`                                              | `baslik-cizgi`                      | Madde işareti (başlık çizgisi kalktı)                       |
| `bg-uzerine`, `hover:bg-uzerine`, `fill-uzerine`                      | `uzerine`                           | Tablo satırı, seçilebilir kutu, grafik günü üzerine gelince |
| `bg-etiket-zemin`                                                     | `etiket-zemin`                      | Açık mavi bilgi etiketi                                     |
| `text-foreground`                                                     | `text`                              | Ana metin, başlıklar                                        |
| `text-muted-foreground`                                               | `text2`                             | İkincil metin, etiket                                       |
| `bg-brand`                                                            | `brand`                             | Marka vurgusu; grafikte kullanılmaz                         |
| `bg-grafik`, `fill-grafik`, `stroke-grafik`                           | `grafik`                            | Tek serili grafik; temaya göre değişir                      |
| `border-border`                                                       | `--line`                            | Kenarlık                                                    |
| `decoration-gri-dolgu`                                                | `gri-dolgu`                         | Bağlantı alt çizgisi                                        |
| `bg-success-subtle` / `nokta-success` (warning, destructive aynı)     | durum %16 / nokta                   | Durum rozeti ve noktası                                     |
| `nokta-notr`                                                          | `text2` nokta                       | Nötr durum                                                  |
| `stroke-chart-1` … `stroke-chart-8`                                   | `chart1` … `chart8`                 | Çok serili grafik (karşılaştırmada `stroke-(--seri)`)       |
| `stroke-tur-toplanti` · `stroke-tur-ders` · `stroke-tur-diger`        | `tur-*`                             | Etkinlik türü (takvim, tür dağılımı); Sprint `chart-1`      |
| `text-chart-yazi`                                                     | `chart-yazi`                        | Seri renginin üstündeki yazı                                |

- Durum renkleri yazı rengi değildir: `text-foreground nokta-destructive`.
- `bg-buz/20` gibi saydam tonlar yazılmaz; `bg-uzerine` ya da `bg-etiket-zemin` kullanılır.
- Ürün durumlarının renk eşlemesi (Normal / Sınırda / Kritik → `success` / `warning` / `danger`; Mazeretli, Kayıt yok, Açık → nötr) değişmedi.

## Typography

| Tailwind sınıfı                | Rol                                                     | Yazı tipi         | Boyut | Kalınlık |
| ------------------------------ | ------------------------------------------------------- | ----------------- | ----- | -------- |
| `font-heading text-heading-lg` | H1, sayfa başlığı                                       | Plus Jakarta Sans | 24px  | 500      |
| `font-heading text-heading-md` | H2, bölüm başlığı                                       | Plus Jakarta Sans | 16px  | 600      |
| `font-heading text-heading-sm` | Alt başlık, tablo başlığı                               | Plus Jakarta Sans | 14px  | 600      |
| `font-heading text-display`    | KPI değeri                                              | Plus Jakarta Sans | 38px  | 700      |
| `text-body-md`                 | Gövde, düğme                                            | Plus Jakarta Sans | 14px  | 400      |
| `text-body-sm`                 | Küçük metin                                             | Plus Jakarta Sans | 13px  | 400      |
| `text-label`                   | Etiket                                                  | Plus Jakarta Sans | 12px  | 500      |
| `font-mono`                    | Kod ve sayı (seçilen yazı tipine göre, DESIGN_RULES §6) | Roboto Mono       | 13px  | 400      |

12px'ten küçük yazı yok; Tailwind'in hazır boyutları (`text-sm`, `text-lg`…) kullanılmaz.

## Layout ve şekil

| Konu           | Kural                                                                                      | Kod                                                                                                 |
| -------------- | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| Köşe           | 5px her yerde                                                                              | `rounded-sm` / `rounded-md` / `rounded-lg` (hepsi 5px); `button` ve sekmeler `globals.css`'ten alır |
| Tam yuvarlak   | Yalnız nokta, madde işareti, avatar                                                        | `rounded-full`                                                                                      |
| Sayfa          | Üst ve kutular arası 16px, yan ve alt 24px                                                 | `SAYFA`                                                                                             |
| Kutu           | `card`, 1px `--line`, gölge, 20px iç boşluk, açılışta belirir                              | `KUTU`                                                                                              |
| Bölüm başlığı  | 16/600, çizgisiz                                                                           | `BOLUM_BASLIGI`                                                                                     |
| Alt başlık     | 14/600                                                                                     | `ALT_BASLIK`                                                                                        |
| Ana düğme      | 40px, `secili` zemin                                                                       | `DUGME_BIRINCIL`                                                                                    |
| Girdi          | 40px, `card`, ince çerçeve                                                                 | `GIRDI`                                                                                             |
| İkon düğme     | 36px, `aria-label` zorunlu                                                                 | `size-9`                                                                                            |
| Tablo          | Gri başlık şeridi; satır üzerine gelince `uzerine`; ayrıntısı olan satırın tamamı tıklanır | `bg-krem` + `TABLO_BASLIK`, `SATIR`, `TIKLANIR_SATIR`                                               |
| Aç/kapa        | Beyaz, ince çerçeve, ok                                                                    | `AC_KAPA_OZET`                                                                                      |
| Filtre         | Filtrele düğmesi + tikli liste + Göster                                                    | `AcilirFiltre`, `GosterSatiri`                                                                      |
| Açılır seçim   | `<select>` yerine                                                                          | `AcilirSecim`                                                                                       |
| Gölge          | Kutuda kart gölgesi, açılırda yüzen gölge                                                  | `shadow-card`, `shadow-md`                                                                          |
| Kutu genişliği | İçeriğe göre makul; tek kutu enine gerilmez                                                | `w-fit`, `max-w-*`, `flex-wrap`                                                                     |

## Hareket

| Konu             | Kural                           | Kod                                                      |
| ---------------- | ------------------------------- | -------------------------------------------------------- |
| Renk / hover     | 200 ms, `ease-out`              | `transition-colors duration-200 ease-out`                |
| Kayan öğe        | 300 ms                          | `transition-transform duration-300`                      |
| Özellik listesi  | Yalnız değişen özellik          | `transition-[translate,background-color]`                |
| Giriş            | 400 ms belir, 800 ms dolum      | `motion-safe:animate-belir`, `motion-safe:animate-dolum` |
| Hareketi azaltma | Animasyon yalnız `motion-safe:` | `motion-reduce:transition-none`                          |

## Erişilebilirlik

- Odak halkası `globals.css`'te tek yerde; bileşende `outline-none` / `ring-0` ile ezilmez.
- İkon düğmede `aria-label` zorunlu. Kontrast eşikleri ve ölçümler DESIGN_RULES §5'te.

## Logo

Gündüz `public/divizyon-logo-gunduz.png`, Gece `public/divizyon-logo-gece.png` (Divizyon logo setinden, 336×84). Hangisinin görüneceği `globals.css`'teki `.logo-gunduz` / `.logo-gece` ile seçilir.

## Denetim

`npm run check:tasarim` (CI'da ve Claude Code hook'unda) şunları arar: ham renk, renk fonksiyonu, köşeli parantezli keyfi değer, hazır Tailwind paleti, 5px dışı köşe, saydam buz tonu, hareket azaltma, odak halkası, `dark:`, hazır yazı boyutu, marka/grafik rengiyle yazı, durum rengiyle yazı (uyarı), ortak tanımın elle yazılması (uyarı), satır içi görsel stil (uyarı), etiketsiz ikon düğme (uyarı). Bilerek yapılan istisnada satıra `tasarim-kurallari-yoksay: <neden>` yazılır.

## Do's and Don'ts

| ❌ Yapma                                                          | ✅ Yap                                          |
| ----------------------------------------------------------------- | ----------------------------------------------- |
| `className="bg-[#FAB758]"`                                        | `className="bg-brand"`                          |
| `className="bg-siyah text-page-acik"` (seçili)                    | `className="bg-secili text-secili-yazi"`        |
| `className="hover:bg-buz/20"`                                     | `className="hover:bg-uzerine"`                  |
| `className="kart border border-border bg-card p-5 shadow-card …"` | ``className={`${KUTU} flex flex-col gap-4`}``   |
| `className="h-10 bg-secili px-4 …"`                               | `className={DUGME_BIRINCIL}`                    |
| `className="rounded-2xl"` / `rounded-full` düğme                  | Köşe yazma ya da `rounded-md`                   |
| `className="text-destructive"` (yazı)                             | `className="text-foreground nokta-destructive"` |
| `className="animate-belir"`                                       | `className="motion-safe:animate-belir"`         |
| `<select>`                                                        | `<AcilirSecim>`                                 |

- **Yap:** Yeni renk gerekiyorsa önce DESIGN_RULES §3.3'e anlamsal token öner, Gündüz ve Gece değerini birlikte ver, kontrastı ölç.
- **Yapma:** Tailwind'in hazır renk paletini (`red-500` vb.) ya da köşeli parantezli keyfi değerleri kullanma.
- **Yapma:** Mod için bileşende ayrı renk yazma (`dark:bg-...`).
