# Raporlar · aylık rapor ve sprint özeti dosyaları (E9-T05)

- **Task:** [CU-z8r3fed2ap · 176 · E9-T05 · Aylık rapor ve sprint özeti dosyalarını (Excel ve PDF) üret ve indir](https://app.clickup.com/t/z8r3fed2ap)
- **Story:** US-9.1.3 (AC-1…8), US-9.2.3 (AC-1…8); dosya kısmı US-9.1.4 (AC-1, 2, 4)
- **Kod:**
  - [`lib/rapor-dosyasi.ts`](../../lib/rapor-dosyasi.ts): dosya içeriği (saf, biçimden bağımsız)
  - [`lib/rapor-excel.ts`](../../lib/rapor-excel.ts), [`lib/rapor-pdf.ts`](../../lib/rapor-pdf.ts), [`lib/rapor-dosyasi-uret.ts`](../../lib/rapor-dosyasi-uret.ts): Excel ve PDF yazımı (server-only)
  - [`lib/kullanici-adi-oku.ts`](../../lib/kullanici-adi-oku.ts): raporu alanın adı
  - [`features/raporlar/dosya.ts`](../../features/raporlar/dosya.ts): istek doğrulama (Zod) ve model; [`dosya-istegi.ts`](../../features/raporlar/dosya-istegi.ts): rol → doğrulama → okuma (değerler dahil) → içerik → üretim
  - [`app/raporlar/dosya/route.ts`](../../app/raporlar/dosya/route.ts): `POST /raporlar/dosya`
  - [`features/raporlar/RaporIndir.tsx`](../../features/raporlar/RaporIndir.tsx): biçim seçimi ve indirme düğmesi
- **Bağlı:** ortak kurallar E9-T01 ([kural](rapor-kurallari.md)); arşiv E9-T06; değişim alanı E9-T03.

Dosyanın içeriği biçimden bağımsız kurulur. Excel ve PDF aynı modelden (`RaporDosyasi`) yazılır; böylece ikisi aynı üst bilgiyi, aynı satırları ve aynı değerleri taşır.

## Biçimler (Selçuk, 17 Aralık)

- **Excel:** gerçek `.xlsx`, `exceljs` ile. Hücreler metindir; `=` ile başlayan değer formül olarak çalışmaz.
- **PDF:** sunucuda kodla, `pdf-lib` ile (E9-T06 dosyayı arşive kaydedeceği için yazdırma penceresi yetmez). Türkçe karakterler için Geist yazı tipi (SIL OFL 1.1, `geist` paketi) gömülür; yalnız kullanılan harfler girer. A4 dikey; sığmayan tablo yeni sayfada sütun başlıklarıyla sürer.
- **Raporu alan:** `ortak.users` · `name + surname`, oturumdaki kullanıcının kimliğiyle, kullanıcının oturumuyla (RLS). Ad okunamazsa dosya üretilmez; satır var ama ad boşsa "Adı girilmemiş kişi" yazılır.
- `exceljs`'in getirdiği `unzipper` (yüksek önem açığı, yalnız `.xlsx` okurken kullanılır) `package.json` · `overrides` ile düzeltilmiş 0.12.5'e sabitlendi; `npm audit --audit-level=high` temiz.

## İndirme

- İstek yalnız seçimleri taşır (aylık: ay ve seçilen göstergelerin kodu; sprint: sprint kimliği). Değerleri sunucu, Raporlar ekranının okuyucularıyla (`aylikGostergeleriOku`, `sprintOzetiVerisiniOku`) kendisi okur ve ekranın saf fonksiyonlarıyla içeriğe çevirir ([`icerik-oku.ts`](../../features/raporlar/icerik-oku.ts), [`icerik.ts`](../../features/raporlar/icerik.ts)); istemciden değer alınmaz (E9-T06 ön şartı, Selçuk 17 Aralık). Bilinmeyen gösterge, seçilmemiş ya da başlamamış sprint 400 alır. Üst bilgi ve notlar sunucuda kurulur: program, alınma anı, verinin tarihi, raporu alan, "Ay tamamlanmadı", ilk ayın başlangıç notu (ekrandakiyle aynı metin, `baslangicNotuMetni`), "Sprint devam ediyor", veri yok uyarısı.
- Biçim (Excel ya da PDF) seçilmeden istek atılmaz; düğme "Önce dosya biçimini seçin." der.
- Hazırlanırken düğme pasif ve "Hazırlanıyor"; art arda tıklama ikinci istek açmaz.
- Dosya oluşturulamazsa "Dosya oluşturulamadı. Lütfen yeniden deneyin." Arşiv kaydı (E9-T06) ancak dosya üretildikten sonra eklenebilir.
- Gelecekteki ay ve başlamamış sprint için dosya üretilmez (400).
- Program: raporun döneminin son günündeki (bugünü geçmez) program dönemi, `ortak.iterations` (`guncelProgram` kuralı); yoksa "bilinmiyor".

## Dosyaya girenler

| Bölüm     | Aylık gösterge raporu                                                                                                                               | Sprint özeti                                                                                         |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Üst bilgi | Program, Rapor türü, **Ay**, Alınma tarihi ve saati, Verinin son güncellenme zamanı, Raporu alan                                                    | Aynı; **Sprint**: ad ve tarih aralığı ("Sprint 4 (07.12.2026 – 20.12.2026)")                         |
| Notlar    | "Ay tamamlanmadı · Verinin tarihi: …", ilk ayda "Veri 20 Kasım'dan itibaren · Kapsanan tarih aralığı: …", veri olmayan göstergeler uyarısı (E9-T01) | "Sprint devam ediyor · Verinin tarihi: …" (E9-T01)                                                   |
| Tablolar  | Göstergeler: Gösterge, Değer, Birim, Kaynak, Ay; **yalnız seçilenler**, ekrandaki sırayla. Değeri olmayan gösterge "Veri yok"                       | Özetin bütün bölümleri (Gösterge, Değer), sonra Ekip kırılımı: Ekip, Planlanan, Tamamlanan, Bekleyen |
| Dosya adı | `aylik-gosterge-raporu-2026-12.xlsx` / `.pdf`                                                                                                       | `sprint-ozeti-sprint-4.xlsx` / `.pdf`                                                                |

## Kurallar

- Tarih ve saatler Europe/Istanbul (`lib/tarih.ts`). Verinin son güncellenme zamanı bilinmiyorsa "bilinmiyor".
- Gösterge seçilmeden aylık dosya kurulmaz.
- Kişi adı yok: raporu alan Direktör dışında hiçbir alan kişi taşımaz.
- Dosya adında Türkçe harfler sadeleşir, boşluk ve işaretler tireye döner.

## Arşiv (E9-T06, US-9.3.1)

- Rapor her alındığında, indirilen biçim hangisi olursa olsun **hem Excel hem PDF** aynı modelden üretilir ve arşive yazılır; iki dosya indirilenle aynı değerleri taşır.
- Arşiv: `izleme.report_archive` (her alınış bir satır) ve özel `izleme-report-archive` bucket'ı (divizyon-veri `20261217160000`). Yazan [`features/raporlar/depo.ts`](../../features/raporlar/depo.ts), service_role ile; rol kontrolü yazmadan önce. Satır yalnızca eklenir: kaynak veri sonradan değişse de saklanan rapor değişmez.
- Sıra: iki dosya yüklenir → satır eklenir → istenen biçim indirilir. Bir adım başarısız olursa yüklenen dosyalar silinir, ekranda "Rapor arşive kaydedilemediği için indirilmedi. Lütfen yeniden deneyin." görünür ve dosya inmez.
- Aynı gün aynı rapor ikinci kez alınırsa yeni satır olur; alınma anıyla (`taken_at`, dosyadaki alınma anıyla aynı) ayrılır.

## Açık sorular (TL)

1. **Program adı:** şimdilik raporun dönemine düşen `ortak.iterations` dönemi (ekip listesindeki gibi). Doğru mu?
2. ~~**İçerik ekrandan geliyor**~~: kapandı (Selçuk, 17 Aralık). İstek yalnız seçimleri taşır, değerleri sunucu okur.
3. **Yerleşim:** `RaporIndir` bileşeni hazır; aylık bölümde E9-T02 (seçilen göstergelerle, "Dışarı al"), sprint bölümünde E9-T04 (özetle, "Rapor al") yerleştirir. Uygun mu?
