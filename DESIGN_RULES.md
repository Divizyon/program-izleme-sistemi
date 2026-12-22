# Divizyon — Tasarım Kuralları (DESIGN_RULES)

> Sürüm: 2.0 · Tarih: 16 Aralık 2026 (1.3: 14 Aralık · 1.2: 10 Aralık · 1.1: 9 Aralık · 1.0: 5 Aralık 2026)
> 2.0 değişikliği: Beyza'nın site geneli tasarımı (deneme/ui-ux dalı, 14–16 Aralık). Köşeler her yerde 7px; seçili ve ana düğme gündüz siyah, gece sarı; soluk dolgular açık gri; üzerine gelme ve vurgu zeminleri Buz Mavisi; tek serili grafik sarı; ortak kutu, başlık, düğme, tablo, aç/kapa, filtre ve açılır liste tanımları tek dosyada (§12). Renk ve yazı tipi kararları bağlayıcıdır; 1.3'teki köşe ölçeği, hap düğme ve krem şerit kalktı.
> 1.3 değişikliği: Ana sayfa panosu ve panelin yeni tasarımı (CU-z8r3febqpk). 1.2: grafik serisi paleti. 1.1: Gece modu Gündüz'ün kodlarından türetildi.
> Kaynak: Tema Seçici (v20) kararları + Beyza'nın tasarımı (TL kararı 14 Aralık 2026: DESIGN_RULES tasarıma göre güncellenir).
> Belge sahibi: Beyza Varıcı (frontend). 1.0–1.2'nin sahibi Niyazi'ydi.
> Bu dosya arayüzdeki renk, yazı tipi, şekil ve bileşen kurallarının **tek doğru kaynağıdır**. Kararlar değişirse önce bu dosya, sonra aynı PR'da [DESIGN.md](DESIGN.md), `app/globals.css` ve ortak tanım dosyaları (§12) güncellenir.

---

## 1. Karar özeti

| Konu | Karar |
| --- | --- |
| Tasarım stili | Atlassian Design System temelli, Divizyon paleti |
| Tema | Dokuz tema, Ayarlar › Görünüm'den seçilir; varsayılan **Buz** (§11) |
| Yazı tipleri | Başlık **Montserrat**, gövde **Open Sans** |
| Köşe | **Her yerde 7px**: kutu, düğme, girdi, açılır liste, tablo başlık şeridi, rozet. Tam yuvarlak yalnız nokta ve madde işareti (§7) |
| Kabuk köşesi (195) | **İstisna:** yan menü, üst bar ve hesap penceresi tuvaldeki tasarımla ("Üst bar ile sayfa") yazılır: menü satırı `rounded-menu` 14px, alt satır `rounded-menu-alt` 10px, ikon düğmesi ve açılır pencere `rounded-kabuk` 12px, pencere öğesi `rounded-kabuk-oge` 8px. Renkleri `kabuk`, `kabuk-uzerine`, `kabuk-cizgi`, `menu-secili`, `menu-alt-secili`, `menu-secili-yazi`, `kehribar` token'larından gelir (gündüz / gece). Sayfa içinde bu token'lar kullanılmaz. |
| Seçili hâl ve ana düğme | Gündüz **siyah**, Gece **sarı** (`secili`); hepsi aynı yükseklikte, 40px (§8) |
| Bölüm başlığı | Solunda çizgi yok (22 Aralık) |
| Soluk dolgu | Açık gri (`gri-dolgu`): tablo başlık şeridi, ikincil düğme, seçili menü |
| Üzerine gelme | Buz Mavisi'nin soluk tonu (`uzerine`): tablo satırı, seçilebilir kutu, grafik günü |
| Grafik | Tek serili grafik **sarı** (`brand`); çok serili grafik kendi paletinde (§3.2) |
| Filtre | Bütün filtreler tek yapıda: Filtrele düğmesi, açılan tikli liste, Göster satırı (§8) |
| Boş durum | Kabul kriterinde ne yazıyorsa o; yalnız değer boşken "—" (§8) |
| Erişilebilirlik hedefi | WCAG 2.2 AA |
| Hareket | Kısa ve yumuşak (200–300 ms, `ease-out`); hareketi azaltma tercihinde animasyon yok (§7.1) |

---

## 2. Genel ilkeler

1. **Hep token ve ortak tanım kullanılır.** Bileşenlerde ham renk, köşeli parantezli keyfi değer ya da hazır Tailwind paleti yazılmaz. Kutu, başlık, düğme, tablo ve aç/kapa sınıfları ortak tanım dosyasından gelir (§12); sayfa kendi kopyasını yazmaz.
2. **Renge yaptığı işe göre ad verilir.** Bileşen "siyah" ya da "buz %20" değil, "seçili", "üzerine gelme", "başlık çizgisi" der. Bir rengi değiştirmek için yalnız token'ın değeri değişir (`globals.css`, gündüz ve gece yan yana).
3. **Renk tek başına anlam taşımaz.** Durumlar (başarılı, uyarı, hata) her zaman bir metin ya da ikonla birlikte gösterilir.
4. **Gündüz ve Gece aynı yapıdadır.** Tema değişince yalnız renk token'ları değişir; bileşende `dark:` yazılmaz.
5. **Görünüm veriyle değişmez.** Veri azalıp çoğaldığında, boş geldiğinde ya da hata verdiğinde aynı ortak tanımlar kullanılır; kutu içeriğe göre makul genişlikte durur, ekranı doldurmak için gerilmez (§7).
6. **"Sadece bu sayfada" istisnaları** bilerek yapılır, kodda yorumla işaretlenir ve §13'te listelenir.

---

## 3. Renk tokenları

> 22 Aralık 2026: aşağıdaki Gündüz / Gece değerleri açık ve koyu temaların **taban** değerleridir. Seçili tema (§11) bunların üstüne kendi zemin, kutu, yazı, marka, squad ve kabuk renklerini yazar; tek kaynak `globals.css`'teki `[data-tema]` bloklarıdır. Durum renkleri (`success`, `warning`, `danger`) bütün temalarda aynıdır.

### 3.1 Temel renkler

| Token | CSS değişkeni | Gündüz | Gece | Kullanım |
| --- | --- | --- | --- | --- |
| page | `--color-page` | `#fffcf8` | `#000000` | Sayfa zemini; Gündüz'de yan menü de bu renk. Gece tam siyah (195) |
| panel | `--color-panel` | `#f4f0e9` | `#000000` | Gece yan menü (sayfayla aynı tam siyah) |
| card | `--color-card` | `#ffffff` | `#141414` | Kutu, tablo, liste, girdi zemini |
| gri-dolgu | `--color-gri-dolgu` | `#e6e6e8` | `#44433c` | Soluk dolguların kaynağı |
| text | `--color-text` | `#141414` | `#fffcf8` | Ana metin, başlıklar |
| text2 | `--color-text-2` | `#474741` | `#bcb4a4` | İkincil metin, etiket, açıklama |
| accent | `--color-accent` | `#bcb4a4` | `#474741` | Yalnız dekoratif çizgi |
| brand | `--color-brand` | `#fab758` | `#fab758` | Marka sarısı: tek serili grafik, Gece seçili hâl, odak halkası |
| grafik | `--color-grafik` | `brand` | `brand` | Tek serili grafik çizgisi ve çubuğu; Asagi, Aotake ve Urushi'de temanın kendi rengi |
| siyah | `--color-siyah` | `#141414` | `#141414` | Gündüz seçili hâl, Gece seçili üstündeki yazı |
| buz | `--color-buz` | `#8ccfff` | `#8ccfff` | Buz Mavisi; yalnız saydam tonlarıyla (§3.3) |
| fume | `--color-fume` | `#64748b` | `#64748b` | Füme Mavi: ana sayfada üçüncü renk, ikincil seri |
| turuncu | `--color-turuncu` | `#fd7304` | `#fd7304` | Marka turuncusu: metalik yüzeyler |
| success | `--color-success` | `#4faf76` | `#4faf76` | Başarılı durum |
| warning | `--color-warning` | `#ca974c` | `#ca974c` | Uyarı durumu |
| danger | `--color-danger` | `#f52a2a` | `#f52a2a` | Hata, kritik (sitedeki bütün kırmızılar tek ton; `kritik-zemin` ile aynı) |

Türetilen: `--line` (`text` %11, kenarlık), `--color-focus` (`brand`, odak halkası).

### 3.2 Grafik serisi paleti

| Token | CSS değişkeni | Gündüz ve Gece | Ad |
| --- | --- | --- | --- |
| chart1 | `--color-chart-1` | `#c97a12` | koyu turuncu |
| chart2 | `--color-chart-2` | `#2f7fd1` | mavi |
| chart3 | `--color-chart-3` | `#8a5cd6` | mor |
| chart4 | `--color-chart-4` | `#1f9a8a` | camgöbeği |
| chart5 | `--color-chart-5` | `#d14f8f` | pembe |
| chart6 | `--color-chart-6` | `#7f8f1f` | zeytin |
| chart7 | `--color-chart-7` | `#a86a3c` | kahve |
| chart8 | `--color-chart-8` | `#5f7a99` | gri-mavi |

- **Tek serili grafik sarıdır** (`brand`). Palet yalnız birden çok seriyi (ekipler, olgunluk seviyeleri, gelen/yanıtlanan) ayırmak içindir.
- Serilere sırayla verilir; bir seri gizlenince ötekilerin rengi değişmez.
- **Sekizden fazla seri:** ilk sekiz paletten; sonrakiler sıradan hesaplanan ton alır (renk çemberinde altın açı, ≈137,5°). Parlaklık ve doygunluk sabittir, Gece biraz açıktır (`globals.css` · `.seri-ton`). Renk seri sırasına bağlıdır, rastgele değildir.
- Durum renkleri seri rengi olmaz. Seri rengi yazı rengi olmaz; seri adı `text` renginde yazılır.

### 3.3 İşe göre adlı renkler (anlamsal token'lar)

Bileşenler bunları kullanır; değerleri yalnız `globals.css`'te, Gündüz ve Gece yan yana değişir.

| Token | Gündüz | Gece | Nerede |
| --- | --- | --- | --- |
| `secili` | `siyah` | `brand` | Seçili kutu ve düğme, ana düğme zemini, tablo satırı çubuğu |
| `secili-2` | `#474741` | `brand` + %20 beyaz | Ana düğme ve seçili öğenin üzerine gelme hâli |
| `secili-yazi` | `#fffcf8` | `siyah` | `secili` zemin üstündeki yazı ve ikon |
| `baslik-cizgi` | `siyah` | `brand` | Etkinlik katılım özetindeki madde işareti (başlık çizgisi 22 Aralık'ta kalktı) |
| `baslik` | `text` (siyah) | `text` | Başlık ve tablo başlığı yazısı; lacivert yok |
| `uzerine` | `buz` %20 | `buz` %22 | Tablo satırı, seçilebilir kutu, grafik gününün üzerine gelince |
| `etiket-zemin` | `buz` %30 | `buz` %45 | Açık mavi bilgi etiketi |
| `muted` | `gri-dolgu` | `#36352f` | Soluk dolgu, ikincil düğme, girdi üzerine gelme |
| `krem` | `gri-dolgu` | `#36352f` | Tablo başlık şeridi (ad geçmişten kaldı; rengi gri) |
| `nav-active` | `gri-dolgu` | `brand` %16 | Yan menüde seçili öğe |

- Kutunun üzerine gelince hafif mavi geçiş (`buz` %5 → %25) yalnız sayı kartlarındadır.
- Yeni bir görev için renk gerekiyorsa önce bu tabloya yeni bir anlamsal token eklenir, ölçülür (§5), sonra kullanılır.

---

## 4. Renk kullanım kuralları

- **Metin** yalnız `text` ya da `text2` ile yazılır; `secili` zemin üstünde `secili-yazi`.
- **Durum renkleri** yazı rengi olmaz: nokta, ikon ya da %16 tonlu zemin olarak kullanılır; etiket yazısı `text`. Hata ve eski veri işareti: başarılı yeşil nokta, eski/kısmi veri sarı nokta, güncellenemedi kırmızı nokta.
- **Marka sarısı** geniş zemin olmaz; Gündüz'de yazı rengi olmaz.
- **Tarih, son güncelleme ve bilgi yazılarının arkasında gri zemin olmaz**; yazı doğrudan kutunun beyazında durur.
- Bağlantı alt çizgisi `gri-dolgu` (`decoration-gri-dolgu`).

---

## 5. Kontrast gereksinimleri

Eşikler (WCAG 2.2 AA): normal metin 4.5:1, büyük metin 3:1, metin dışı öğe (sınır, ikon, grafik) 3:1.

Ölçülen değerler (2.0, WCAG bağıl parlaklık; saydam tonlar kart zemini üstünde):

| Çift | Gündüz | Gece | Durum |
| --- | --- | --- | --- |
| text / card | 18.42 | 16.11 | ✅ |
| text / gri-dolgu (G), muted (N) | 14.78 | 12.03 | ✅ |
| text2 / gri-dolgu (G), muted (N) | 7.50 | 5.98 | ✅ |
| secili-yazi / secili | 18.01 | 10.51 | ✅ |
| baslik-cizgi / card | 18.42 | 9.40 | ✅ |
| text / uzerine | 16.61 | 9.57 | ✅ |
| text2 / uzerine | 8.43 | 4.76 | ✅ Gece `uzerine` %22 (TL, PR #261) |
| text / etiket-zemin | 15.85 | 5.26 | ✅ |
| danger / card | 4.00 | — | ✅ metin dışı |
| siyah / danger (Kritik etiketi) | 4.60 | 4.60 | ✅ yazı siyah, iki modda aynı (TL, PR #261) |
| fume / card | 4.76 | — | ✅ |
| gri-dolgu / card | 1.25 | 1.34 | Dekoratif zemin; sınır taşımaz |
| chart1–8 / card, page | ≥ 3.27 | ≥ 3.60 | ✅ (1.2 ölçümü) |

---

## 6. Tipografi

| Rol | Font | Boyut | Ağırlık | Satır | Sınıf |
| --- | --- | --- | --- | --- | --- |
| H1 (sayfa başlığı) | Montserrat | 24px | 500 | 1.25 | `text-heading-lg` |
| H2 (bölüm başlığı) | Montserrat | 16px | 600 | 1.3 | `text-heading-md` |
| Alt başlık, tablo başlığı | Montserrat | 14px | 600 | 1.3 | `text-heading-sm` |
| KPI değeri | Montserrat | 30px | 500 | 1.1 | `text-display` |
| Gövde, düğme | Open Sans | 14px | 400 (düğme 500) | 1.45 | `text-body-md` |
| Küçük metin | Open Sans | 13px | 400 | 1.4 | `text-body-sm` |
| Etiket | Open Sans | 12px | 500 | 1.4 | `text-label` |

- Başlıklarda Montserrat, diğer her yerde Open Sans. 12px'ten küçük yazı yok. Büyük harf yalnız kısa etiketlerde.

---

## 7. Şekil ve yerleşim

| Konu | Kural |
| --- | --- |
| Köşe | **7px her yerde** (`rounded-sm` = `rounded-md` = `rounded-lg` = 7px): kutu, düğme, girdi, açılır liste, tablo başlık şeridinin uçları, rozet ve sayaç. `button`, sekme ve düğme gibi bağlantılar köşesini `globals.css`'ten alır. `rounded-xl` ve üstü yazılmaz. Tam yuvarlak (`rounded-full`) yalnız durum noktası, madde işareti ve avatar. **İstisna, giriş ekranı** (kabuk dışında): metin kutuları `rounded-giris` (12px), "Devam et" düğmesi `rounded-giris-dugme` (hap); tuval PI_MainD. |
| Sayfa | Kenar boşluğu 24px, kutular arası **20px** (`SAYFA`: `p-6 gap-5`); bütün panel sayfalarında aynı. |
| Kutu | `card` zemin, 1px `--line`, Atlassian gölgesi, 7px köşe, 20px iç boşluk, açılışta belirir (`KUTU`). |
| Kutu genişliği | İçeriğe göre makul, sabit genişlik; tek kutu ekran enine gerilmez. Yan yana kutular ekranı oranlı doldurabilir, alt kenarları eşit olur. |
| Gölge | Kutuda `shadow-card`; açılır liste ve menüde yüzen gölge (`shadow-md`). Kutu üzerine gelince parlama yok. |
| Kenarlık | 1px `--line`. |

### 7.1 Hareket

| Konu | Kural |
| --- | --- |
| Süre | Renk ve hover 200 ms; kayan öğe 300 ms; giriş 400 ms (`belir`); oran çubuğu 800 ms (`dolum`). |
| Eğri | `ease-out` (girişte `cubic-bezier(0.22, 1, 0.36, 1)`, token'da). |
| Ne canlanır | Yalnız değişen özellik (`transition-colors`, `transition-transform`, `transition-[translate,background-color]`); keyfi süre yok. |
| Hover | Düğme en çok 1px yükselir; tablo satırında yalnız zemin `uzerine` olur. |
| Hareketi azaltma | Animasyon yalnız `motion-safe:animate-*`; geçişte `motion-reduce:transition-none`. |
| Anlam | Bilgi animasyon bitmeden de okunur. |

---

## 8. Bileşenler

**Ana düğme** (`DUGME_BIRINCIL`)
- `secili` zemin, `secili-yazi` yazı (Gündüz siyah, Gece sarı), 40px yükseklik, 7px köşe, 14/500, kart gölgesi; üzerine gelince `secili-2` ve 1px yükselme.
- Bütün eylem düğmeleri (Göster, Kaydet, Süz, İçe aktar, CSV, Yazdır…) bu görünümdedir; ekranda birden çok olabilir.

**İkincil düğme ve ikon düğme**
- `card` ya da `muted` zemin, 1px `--line`, `text` yazı, 7px köşe. İkon düğme 36px, `aria-label` zorunlu.

**Girdi ve açılır seçim**
- Girdi (`GIRDI`): `card` zemin, 1px `--line`, 7px köşe, 40px; üzerine gelince `muted`; odakta kenar `--color-focus`.
- Açılır seçim yerel `<select>` değil, `components/AcilirSecim.tsx`: `combobox` + `listbox`, tam klavye.
- Her girdinin görünür etiketi ya da `aria-label`'ı olur.

**Filtre**
- Tek yapı: sağda "Filtrele" düğmesi (`components/AcilirFiltre.tsx`), açılınca küçük listede başlıklı tikli listeler ve katlanır satırlar, altta "Filtreleri Sıfırla" + "Göster" (`components/GosterSatiri.tsx`). Ayrı bir "Filtreler" kutusu açılmaz.
- Filtre olarak açılır seçim kullanılmaz; açılır seçimin içinde ikinci açılır liste olmaz.
- "Yalnızca Kritik Durumdakileri Göster" ayrı bir düğmedir (`KritikFiltresiDugmesi`); açıkken `secili`.

**Kutu ve bölüm başlığı**
- Kutu: `KUTU` (§7). Bölüm başlığı: `BOLUM_BASLIGI` (Montserrat 16/600, çizgisiz). Kutu içi alt başlık: `ALT_BASLIK` (14/600).
- Seçilebilir (süzen) kutu: üzerine gelince `uzerine`; seçiliyken `secili` zemin, `secili-yazi` yazı.

**Tablo** (`components/tablo.ts`)
- Başlık satırı `<tr className="bg-krem">`: gri şerit, uçları 7px; başlık hücresi `TABLO_BASLIK` (Montserrat 14/600; yer yetmezse iki satıra iner, alta hizalı) ya da çok sütunlu dar tabloda daha sıkı `TABLO_BASLIK_SIKI`.
- Satır `SATIR`: üzerine gelince yalnız zemin `uzerine` olur; solda çubuk, adın altında çizgi, adın yanında baş harf kutusu olmaz (22 Aralık).
- Ayrıntısı olan satırın tamamı tıklanır: satır `TIKLANIR_SATIR`, addaki bağlantı `SATIR_BAGLANTISI`; satırdaki öteki bağlantılar `SATIR_USTU`.
- Tablo önce sığdırılır: sütunlar daralır, başlık gerekirse iki satıra iner (`TABLO_BASLIK_SIKI`). Yana kaydırma yalnız sütun sayısı veriyle büyüyen tablolarda kalır (ör. haftalar).

**Aç/kapa** (`components/ac-kapa.ts` · `AC_KAPA_OZET`)
- Beyaz zemin, ince çerçeve, 7px köşe, sağda aşağı ok (açılınca döner); üzerine gelince çerçeve koyulaşır.

**Sayı kartı** (`components/SayacKarti.tsx`)
- Sayfadan sayfaya farklı olabilir (bilerek). Üzerine gelince hafif yükselir, zemine `buz` geçişi.

**Grafik**
- Tek serili: `brand` (sarı). Çok serili: §3.2. Eksen ve ızgara `--line`.
- Değer ipucu grafiğin üstüne binmez; yanındaki küçük kutuda, yalnız üzerine gelince görünür (ör. Günlük aktiflik). Yeni grafiklerde bu yol izlenir.
- Renk tek başına bilgi taşımaz: seri adı çizgi ucunda ve lejantta yazar, komşu seri farklı desen alır, ekran okuyucu tablosunda yer alır.

**Boş ve hata durumu**
- Bölüm ya da tablo boşsa kabul kriterinde yazan metin gösterilir. Tek bir değer boşsa "—".
- Hata ve eski veri işareti nokta + metindir (§4).

**Durum rozeti**
- Durum renginde nokta + %16 tonlu zemin + `text` yazı. Kritik etiketi `danger` zemin, `siyah` kalın yazı (iki modda aynı; 4.60:1).

**Yan menü**
- Gündüz `page`, Gece `panel`; seçili öğe `nav-active` + `text`. Kapalı grup başlığının üzerine gelince metalik turuncu geçiş (`metalik-turuncu`).

---

## 9. Erişilebilirlik

- Odak: `outline: 2px solid var(--color-focus); outline-offset: 2px;`. Odak halkası kaldırılmaz.
- Bütün etkileşimler klavyeyle yapılabilir. İkon düğmede `aria-label` zorunlu.
- Renk tek başına bilgi taşımaz. Yeni renk eklenirse ölçülüp §5'e yazılır.

---

## 10. Logo

| Mod | Dosya |
| --- | --- |
| Gündüz | `public/divizyon-logo-gunduz.png` (Birincil, koyu yazı) |
| Gece | `public/divizyon-logo-gece.png` (Dışı, beyaz yazı) |

Logo yeniden renklendirilmez, gerilmez; çevresinde en az yüksekliğinin yarısı kadar boşluk bırakılır.

---

## 11. Temalar

- Kaynak: tuval "Direktörlük özeti V1 · temalar" (PO seçimi, 21 Aralık). Üst bardaki Gündüz/Gece anahtarı 22 Aralık'ta kalktı; tema Ayarlar › Görünüm'den seçilir ve tarayıcıda saklanır.
- Açık temalar: Asagi, Aotake, Kum, **Buz (varsayılan)**, Kâğıt. Koyu temalar: Urushi, Ember, Grafit, Gece mavisi. Eskiden Gece'yi seçmiş kişi Ember'le açılır.
- `<html data-tema>` renkleri, `<html data-mode>` temanın açık mı koyu mu olduğunu söyler (logo ve koyuya özel kurallar buna bakar).
- Tema yalnız renk token'larını değiştirir. Şekil, yazı ve yerleşim aynı kalır. Yazdırırken varsayılan açık temaya geçilir.
- Yeni bir renk kararı dokuz temada da denenir; temaya göre değişen token bütün `[data-tema]` bloklarına aynı PR'da eklenir.

---

## 12. Kod yapısı: tek kaynak dosyalar

| Ne | Dosya | İçerik |
| --- | --- | --- |
| Renk, yazı, köşe, gölge, hareket token'ları | `app/globals.css` (`@theme` ve `[data-mode="gece"]`) | §3, §6, §7 değerleri |
| Sayfa, kutu, başlık, düğme, girdi | `components/gorunum.ts` | `SAYFA`, `KUTU`, `BOLUM_BASLIGI`, `ALT_BASLIK`, `DUGME_BIRINCIL`, `GIRDI` |
| Tablo | `components/tablo.ts` | `TABLO_BASLIK`, `TABLO_BASLIK_SIKI`, `SATIR`, `TIKLANIR_SATIR`, `SATIR_BAGLANTISI`, `SATIR_USTU` |
| Aç/kapa | `components/ac-kapa.ts` | `AC_KAPA_OZET` |
| Filtre | `components/AcilirFiltre.tsx`, `components/GosterSatiri.tsx` | §8 Filtre |
| Açılır seçim | `components/AcilirSecim.tsx` | §8 |
| Grafik serisi rengi | `features/ekip-haftalik-karsilastirma/grafik.ts` + `.seri-ton` | §3.2 |

- Sayfalar bu tanımları kullanır; yerleşim sınıfları (flex, gap, genişlik) yanına eklenir: `` className={`${KUTU} flex flex-col gap-4`} ``.
- Bir değer bu dosyalarda değişince bütün sitede değişir.
- `npm run check:tasarim` bu kuralların koda dökülebilenlerini denetler (ham renk, keyfi değer, hazır palet, köşe, buz tonu, ortak tanımın elle yazılması, hareket azaltma, odak halkası, `dark:`, yazı boyutu ve rengi).

---

## 13. Açık konular ve istisnalar

| # | Konu | Durum |
| --- | --- | --- |
| 1 | Gece `text2` / `uzerine` 3.45:1 | ✅ Gece `uzerine` %22'ye indi: 4.76:1 (17 Aralık) |
| 2 | Kritik etiketi yazısı 3.91:1 | ✅ Yazı siyah: 4.60:1 (17 Aralık) |
| 3 | 360° ekranları | ✅ Ortak tanımlara geçti (16 Aralık) |
| 4 | Plan tablolarında satır hover'ı yok | İstisna (bilerek) |
| 5 | Başlangıç planında ilk 3 + "daha fazla" | İstisna (bilerek) |
| 6 | İçe aktar kutusunun büyük başlığı (24px) | İstisna (bilerek) |
| 7 | Sayı kartlarının sayfaya göre farklı görünümü | İstisna (bilerek) |
| 8 | Değerlendirme sonuçları (PO tasarımı, direktör V2, 20 Aralık): kendi renkleri (`sonuc-*`), köşeleri (`rounded-sonuc` 16px, `rounded-sonuc-ic` 12px, `rounded-hap`), renkli etiket ve sayı yazısı, Roboto Mono sayılar, başlığın sayfa içindeki çerçevede durması | İstisna (bilerek); token'lar yalnız bu ekranda |
| 9 | Sprint › Ekip özeti (Ekip özeti V1 tuvali, 22 Aralık): ölçü ve animasyon `globals.css` `.eo-*`; artış/düşüş yazısı `sonuc-olumlu` / `sonuc-olumsuz`, Roboto Mono sayılar | İstisna (bilerek) |

---

## 14. Kaynaklar

- Atlassian Design System: https://atlassian.design
- WCAG 2.2: https://www.w3.org/TR/WCAG22/
- Montserrat: https://fonts.google.com/specimen/Montserrat
- Open Sans: https://fonts.google.com/specimen/Open+Sans
