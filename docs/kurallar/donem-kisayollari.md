# Hazır dönem kısayolları

- **Task:** [CU-z8r3fe99jn · 077 · T-37.1 · Hazır dönem kısayollarını ekle](https://app.clickup.com/t/z8r3fe99jn)
- **Story:** US-37 · **Karşıladığı AC'ler:** AC-37.1, AC-37.2, AC-37.3
- **Kod:** [`lib/donem-kisayollari.ts`](../../lib/donem-kisayollari.ts) · aktif sprint: [`lib/aktif-sprint.ts`](../../lib/aktif-sprint.ts) · kısayollar: [`components/DonemKisayollari.tsx`](../../components/DonemKisayollari.tsx) · testler: [`lib/donem-kisayollari.test.ts`](../../lib/donem-kisayollari.test.ts), [`features/katilim-listesi/erisim.test.ts`](../../features/katilim-listesi/erisim.test.ts)
- **Dayandığı kurallar:** [Ortak filtre](ortak-filtre.md) (T-35.0), [Tarih aralığı](tarih-araligi.md) (T-36.1), [Devam hesaplama](devam-hesaplama.md) (T-20.0; hafta tanımı), [Ekip durumu](ekip-durumu.md) (aktif sprint PO kararı)
- **Bağlı ekran:** Katılımcı devam listesi (`/katilim/katilimcilar`, T-21.1)

## Kural

- **Kısayollar:** Bu Hafta, Geçen Hafta, Son 2 Hafta, Aktif Sprint, Tüm Program (bu sırayla).
- **Hafta:** Pazartesi–Pazar, Türkiye saati (T-20.0, `haftaAraligi`). Bugün `istanbulGunu()` ile bulunur; Pazartesi 00:00'da (TR) Bu Hafta yeni haftaya geçer.
- **Geçen Hafta:** Bu haftadan bir önceki Pazartesi–Pazar.
- **Son 2 Hafta:** Geçen haftanın Pazartesi'si – bu haftanın Pazar'ı (iki takvim haftası).
- **Aktif Sprint:** Programın bugünü kapsayan ortak sprinti (`ortak.sprints`); birden çoksa en son başlayan (PO kararı, Sıla Aktaş, 7 Aralık 2026). Kural `lib/aktif-sprint.ts`'te; ekip listesi (T-48.1) de aynı fonksiyonu kullanır. Aktif sprint yoksa kısayol pasif.
- **Bu Hafta ile birleşme (deneme/ui-ux, 16 Aralık; PO onayı bekliyor):** Aktif sprint bu haftanın (Pazartesi–Pazar) içinde kalıyorsa Aktif Sprint kısayolu gösterilmez; aynı günleri Bu Hafta kapsar. Sprint haftadan uzunsa (ör. iki haftalık) kısayol görünür.
- **Program sınırı:** Program dışındaki günler alınmaz; kısayolun aralığı programın ilk ve son gününe kırpılır. Bu Hafta, Geçen Hafta, Son 2 Hafta ve Aktif Sprint için aynı kural geçerli (PO kararı, Sıla Aktaş, 7 Aralık 2026). Örnekler: program Cuma bitiyorsa Bu Hafta Pazartesi–Cuma; program geçen haftanın ortasında başladıysa Son 2 Hafta programın başladığı günden itibaren. Programla hiç kesişmeyen kısayol pasif.
- **Uygula yok:** Kısayol bir bağlantıdır; tıklanınca adres değişir, veri sunucuda hemen yeniden okunur. Yalnızca tarih değişir; ekip, devam filtresi ve sıralama korunur.
- **Seçili kısayol:** Şu anki tarih filtresi bir kısayolun aralığıyla aynıysa o kısayol seçili görünür (`aria-current`). Aynı aralığa düşen iki kısayol birlikte seçili görünebilir.

## Tamamlanma koşulları

| Koşul                                                            | Nerede                                                                         | Durum               |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------ | ------------------- |
| Kısayola tıklayınca veriler hemen güncelleniyor                  | `donemKisayollari (AC-37.1)` testleri · kısayol adresi doğrudan tarih filtresi | ✓                   |
| Pazartesi 00:00'da (TR) 'Bu Hafta' yeni haftaya geçiyor          | `Pazartesi 00:00 (TR) geçişi (AC-37.2)` testi                                  | ✓                   |
| 'Aktif Sprint' Ortak Veri'deki güncel sprint tarihlerini seçiyor | `Aktif Sprint (AC-37.3)` testleri · erişim testleri                            | ✓ (veri bağlanınca) |
| Testleri var                                                     | `lib/donem-kisayollari.test.ts`, `features/katilim-listesi/erisim.test.ts`     | ✓                   |

## PO kararı (7 Aralık 2026)

1. **Program dışı günler:** Kısayollar program dışındaki günleri almaz; Bu Hafta, Geçen Hafta ve Son 2 Hafta programın ilk/son gününe kırpılır. Program geçen haftanın ortasında başladıysa Son 2 Hafta programın başladığı günden itibaren seçilir (Sıla Aktaş, Slack, 17:05).

## Açık soru

1. ~~**Veri:** Katılım listesinin verisi henüz bağlı değil.~~ Çözüldü (T-21.1, #91): `listeVerisiniOku` sprintleri `ortak.sprints`'ten okuyor; Aktif Sprint programın bugünü kapsayan sprintidir.
