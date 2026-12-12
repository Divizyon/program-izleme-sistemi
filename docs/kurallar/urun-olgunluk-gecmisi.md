# Ürün detayında olgunluk geçmişi (E4-T06)

- **Task:** [CU-z8r3feb6nd · 130 · E4-T06 · Ürün detayında olgunluk geçmişini göster](https://app.clickup.com/t/z8r3feb6nd) · AC-09.1–09.4
- **Ekran:** `/uretim/[id]` (Direktörlük). Ürün listesinde (`/uretim`) her ürünün adının altında "Olgunluk geçmişi" bağlantısı var.
- **Kod:** [`features/uretim-urunleri/olgunluk-gecmisi.ts`](../../features/uretim-urunleri/olgunluk-gecmisi.ts) (gösterim, saf) · [`UrunDetayiEkrani.tsx`](../../features/uretim-urunleri/UrunDetayiEkrani.tsx) · `urunDetayiniOku()` ([`veri.ts`](../../features/uretim-urunleri/veri.ts))
- **Veri:** Geçmiş T-4.5'in okumasından gelir ([kural](marketplace-olgunluk-gecmisi.md)). Sıra, gün sayısı ve tahmini başlangıç orada hesaplanır; bu ekran yalnızca gösterir.

## Gösterim

| Durum                             | Ekranda                                                               |
| --------------------------------- | --------------------------------------------------------------------- |
| İlk seçim (önceki seviye yok)     | `01.12.2026  İlk seçim: Demo`                                         |
| Seviye değişikliği                | `08.12.2026  Demo → Beta, 7 gün` (önceki seviyede kalınan gün)        |
| Tahmini başlangıç (`is_baseline`) | "Tahmini" etiketi; gün yazmaz, sonraki geçişin günü de hesaplanmaz    |
| Seviye temizlenmiş                | `Beta → Belirtilmemiş`                                                |
| Geçiş yok                         | "Henüz olgunluk değişikliği yok."                                     |
| Geçmiş görünümü yok / okunamadı   | "Olgunluk geçmişi henüz bağlı değil." / "Olgunluk geçmişi okunamadı." |

- Geçişler tarih sırasıyla (eskiden yeniye) listelenir; tarih Türkiye günüdür (`GG.AA.YYYY`).
- Seviye adları ürün listesindekiyle aynıdır (Demo, Beta, Yayında, Durduruldu).
- **Değişikliği yapan kişi gösterilmez.** Okumada da yoktur (`changed_by` seçilmez). Detayda başka kişi verisi de yok, bu yüzden ekran rol matrisinde "toplu"dur ve erişim kaydı yazılmaz.
- Ürün bulunamazsa "Ürün bulunamadı." yazar. Ürün okunamazsa son başarılı içerik `OrtakYenileme` ile ekranda kalır.
