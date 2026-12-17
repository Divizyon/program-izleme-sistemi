# Rapor arşivi ekranı (E9-T07)

- **Task:** [CU-z8r3fed2ar · E9-T07 · Rapor arşivi ekranı](https://app.clickup.com/t/z8r3fed2ar)
- **Story:** US-9.3.2 (arşiv listesi) · US-9.3.3 (arşivden açma ve yeniden indirme)
- **Kod:** kurallar [`features/raporlar/arsiv.ts`](../../features/raporlar/arsiv.ts) · okuma [`arsiv-verisi.ts`](../../features/raporlar/arsiv-verisi.ts) · yeniden indirme [`arsiv-indirme.ts`](../../features/raporlar/arsiv-indirme.ts), [`app/raporlar/arsiv/[id]/route.ts`](../../app/raporlar/arsiv/[id]/route.ts) · ekran [`ArsivBolumu.tsx`](../../features/raporlar/ArsivBolumu.tsx) · Excel okuma `lib/rapor-excel.ts` · `excelHucreleriniOku` · testler `arsiv.test.ts`
- **Bağımlılık:** E9-T06. Tablo `izleme.report_archive` ve bucket `izleme-report-archive` divizyon-veri PR #290'da; arşive yazma program PR #281'de. İkisi merge olmadan ekranda kayıt görünmez.

## Kurallar

- **Okuma:** Direktör'ün kendi oturumuyla; tablo ve bucket'ı okuma izni yalnız direktor'de (RLS · `has_permission('izleme','report_archive','read')`). `service_role` kullanılmaz. Rol, okumadan önce sunucuda kontrol edilir (Raporlar ekranı ve indirme rotası).
- **Liste (US-9.3.2 · AC-1):** rapor türü, dönem (ay adı ya da sprint adı), alınma tarihi ve saati (Europe/Istanbul, `formatTarihSaat`), raporu alan Direktör. En son alınan üstte. Aynı rapor ikinci kez alındıysa ayrı satır.
- **Filtre (AC-2):** tür ve dönem; adreste `?arsiv_tur=aylik|sprint`, `?arsiv_donem=ay:2026-11|sprint:4`. Dönem seçenekleri arşivde geçen dönemlerdir. Ay (`?ay=`) ve sprint (`?sprint=`) seçimi korunur.
- **Boş durum (AC-3):** arşiv boşsa "Henüz rapor alınmadı"; filtre eşleşmezse "Bu filtreyle eşleşen rapor yok."
- **Saklama notu:** "Raporlar alındığı tarihten itibaren 1 yıl saklanır; bu süre boyunca silinmez ve açılabilir." Tabloya yalnız ekleme yapılır; ekranda silme yok.
- **Açma (US-9.3.3 · AC-1, AC-2):** kayıt seçilince (`?arsiv=<id>`) saklanan Excel okunur ve raporun o günkü hali listenin altında gösterilir: üst bilgi, notlar, tablolar. Üstünde "Bu rapor <tarih ve saat> tarihindeki halidir". Değerler dosyadaki metindir; yeniden hesaplanmaz.
- **Yeniden indirme (AC-3):** "Yeniden indir · Excel" ve "Yeniden indir · PDF"; `/raporlar/arsiv/<id>?bicim=xlsx|pdf` saklanan dosyayı değiştirmeden döner. Dosya adı tür, dönem ve alınma anı: `aylik-gosterge-raporu-2026-11-alinma-2026-12-17-1430.pdf`.
- **Güncel veriyle yeniden oluşturma yok (AC-4):** arşivden rapor üretilmez; ekranda "Güncel hali için yukarıdan yeni rapor alın." yazar.
- **Hata (AC-5):** arşiv okunamazsa "Arşiv okunamadı…"; kayıt açılamazsa "Rapor açılamadı…" ya da "Rapor dosyası bulunamadı." Hata yalnız açılan kaydın yerinde görünür; liste yerinde kalır.

## Açık sorular

- `lib/yetki.ts`'teki Raporlar notu "kişi adı yok" diyor; AC listede raporu alan Direktör'ün adını istiyor. Ad, rapor dosyasındaki "Raporu alan" ile aynı yerden (`ortak.users`) okunuyor.
- 1 yıl dolunca kayıtlara ne olacağı (silme işi, ekranda gizleme) belirsiz; ekran şimdilik bütün kayıtları gösterir.
