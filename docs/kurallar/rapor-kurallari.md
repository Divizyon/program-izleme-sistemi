# Raporlar · ay seçici ve ortak rapor kuralları (E9-T01)

- **Task:** [CU-z8r3fed2ak · 173 · E9-T01 · Raporlar ekranını, ay seçiciyi ve ortak rapor kurallarını yap](https://app.clickup.com/t/z8r3fed2ak)
- **Story:** US-9.1.1 (AC-1…5), US-9.1.4 (AC-1…4); ortak kurallar US-9.2.1 AC-4, US-9.1.3 AC-5, US-9.2.2 AC-7
- **Kod:** [`lib/rapor-kurallari.ts`](../../lib/rapor-kurallari.ts) (saf, ortak kurallar) · ekran [`features/raporlar/`](../../features/raporlar/) · adres `/raporlar`
- **Kullanan işler:** E9-T02…E9-T07 kuralları buradan çağırır, kendi içinde yeniden yazmaz.

## Ekran

- **Güncel ekran (Sıla Aktaş, 23 Aralık):** Raporlar'da yalnız **Aylık rapor** var; sprint raporu Yazılım Programı › **Program Raporu** oldu (`/program/rapor`, eski `/raporlar/sprint` oraya yönlenir). Katılım seyri programlara göre (Animasyon, Yazılım, Yeni Medya). Aktif katılımcı son 4 haftanın haftalık ortalaması, toplam 150 kişi. Animasyon ve Yeni Medya verisi ile 150'ye tamamlayan kişiler örnektir ([`lib/ornek-program-verisi.ts`](../../lib/ornek-program-verisi.ts)); Planlanan ve gerçekleşen yalnız gerçek etkinlikleri sayar. Aşağıdaki üç bölüm ilk sürümün kuralıdır.
- Üç bölüm: **Aylık gösterge raporu**, **Sprint özeti**, **Rapor arşivi**. Bölümlerin içeriği kendi işleriyle gelir (E9-T02 göstergeler, E9-T04 sprint özeti, E9-T05 dosyalar).
- Yalnız Direktörlük açar (toplu ekran, `lib/yetki.ts` · `raporlar`); rolü olmayan 403, oturumu olmayan 401. Kişi verisi olmadığı için erişim kaydı yazılmaz.
- Ay adresten okunur: `/raporlar?ay=2026-12`. Listede olmayan ya da verisi olmayan ay seçilmemiş sayılır.

## Kurallar

| Konu                     | Kural                                                                                                                                                                  | Fonksiyon                                      |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| Ay sınırı                | Takvim ayı, Europe/Istanbul: ayın 1'i 00:00:00.000 – son günü 23:59:59.999                                                                                             | `ayAraligi`, `ayinIcindeMi`                    |
| Ay seçici                | Verinin başladığı aydan içinde bulunulan aya kadar bütün aylar, en yeni üstte                                                                                          | `raporAylari`                                  |
| Verisi olmayan ay        | Seçilemez; yanında **"Bu ay için veri yok"**. Başlangıç bilinmiyorsa yalnız bu ay, seçilemez olarak                                                                    | `raporAylari`, `seciliAy`                      |
| Ay seçilmedi             | Gösterge listesi görünmez, rapor alınamaz; "Gösterge listesini görmek ve rapor almak için ay seçin."                                                                   | `features/raporlar/model.ts`                   |
| Veri yok                 | Veri gelmeyen göstergenin değeri **"Veri yok"**; boş bırakılmaz, 0 yazılmaz; diğer göstergeler yerinde                                                                 | `gostergeMetni`                                |
| Veri olmayan göstergeler | Ekranda uyarı, dosyada raporun başında: "Şu göstergeler için veri yok: A, B."                                                                                          | `veriOlmayanGostergeler`, `veriOlmayanUyarisi` |
| Bitmemiş ay              | **"Ay tamamlanmadı"** ve "Verinin tarihi: GG.AA.YYYY SS:dd" (ekranda ve dosyada)                                                                                       | `ayDevamNotu`                                  |
| Süren sprint             | **"Sprint devam ediyor"** ve verinin tarihi; bugün (TR) bitiş günü ya da öncesiyse sürüyor                                                                             | `sprintDevamNotu`                              |
| Veri başlangıç notu      | Verinin ay ortasında başladığı ilk ay: **"Veri 2 Aralık'tan itibaren"** ve kapsanan aralık ("2–31 Aralık 2026"; ay sürüyorsa bugüne kadar). Ayın 1'inde başladıysa yok | `baslangicNotu`                                |
| Verinin tarihi           | Kaynakların `import_log`'daki son çalışmalarının en eskisi; hiçbiri yoksa "bilinmiyor"                                                                                 | `raporVeriTarihi`, `veriTarihiMetni`           |
| Kişi adı                 | Raporu alan Direktör dışında kişi adı ve kişi düzeyi sonuç yok; ortak metinler kişi verisi taşımaz                                                                     | —                                              |

## Varsayımlar (PR'da soruldu)

1. **Verinin başladığı gün:** ClickUp günlük kopyasının (Epic 1, `izleme.import_log`, `source = clickup`, `mode` hourly/full) ilk başarılı ya da kısmi başarılı çalışmasının günü (TR). Kart "günlük ClickUp kopyası 2 Aralık'ta başladı" diyor.
2. **Verisi olan ay:** günlük kopya kesintisiz alındığı için başlangıç ayından bu aya kadar her ayın verisi var sayılır. `raporAylari` boşlukları `veriAylari` ile destekler; ay başına veri bilgisi gerekirse bağlanır.
3. **Verinin tarihi:** raporun hiçbir parçası daha yeni veriye dayanmasın diye kaynakların son çalışmalarının en eskisi.
