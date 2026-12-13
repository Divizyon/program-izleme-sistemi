# Etkinlik bazlı katılım detayı

- **Task:** [CU-z8r3fe99hm · 053 · T-22.1 · Etkinlik bazlı katılım detayını göster](https://app.clickup.com/t/z8r3fe99hm)
- **Story:** US-22 · **AC:** AC-22.1, AC-22.2
- **Dayandığı kurallar:** Ortak devam hesaplama kuralı (T-20.0, [`devam-hesaplama.md`](devam-hesaplama.md)), katılımcı devam listesi (T-21.1)
- **Kod:** [`features/katilimci-detayi/etkinlikler.ts`](../../features/katilimci-detayi/etkinlikler.ts) · [`lib/devam.ts`](../../lib/devam.ts) `bireyselEtkinlikSonuclari`
- **Ekran:** `/katilim/katilimcilar/[id]`; katılımcı devam listesinde ada tıklayınca açılır. Erişim T-23.2 ile aynı (Direktörlük, her açılış erişim kaydına yazılır).

Katılım etkinlik bazındadır (PO Sıla Ergezen, 6 Aralık 2026). Detayda program günleri değil, katılım alınan etkinlikler (`ortak.events`) listelenir.

## Hangi etkinlikler listelenir

| Etkinlik                                         | Listede | Durum                         |
| ------------------------------------------------ | :-----: | ----------------------------- |
| Programa ait, Günlük'te katılımı alınmış, geçmiş |    ✓    | T-20.0'a göre (aşağıda)       |
| Programa ait, bugünden sonra                     |    ✓    | Etiketsiz (—)                 |
| Programa ait, geçmiş ama Günlük'te katılımı yok  |    ✗    | Listede yok (T-21.1 ile aynı) |
| Programa başlama gününden önce                   |    ✗    | Orana da girmez               |
| Programa ait olmayan (seed, iterasyonsuz)        |    ✗    | —                             |

- Sıra: başlangıç zamanı (Türkiye saati), sonra etkinlik kimliği. Aynı gündeki her etkinlik ayrı satırdır.
- Bugünkü etkinlik gerçekleşmiş sayılır (T-20.0, açık soru 6).

## Durum etiketleri

| Sonuç       | Metin       | İkon | Renk token'ı   |
| ----------- | ----------- | ---- | -------------- |
| attended    | Katıldı     | ✓    | `success`      |
| online      | Online      | ◐    | `success`      |
| absent      | Katılmadı   | ✕    | `destructive`  |
| excused     | Mazeretli   | !    | `warning`      |
| kayit_eksik | Kayıt eksik | ?    | nötr (`muted`) |
| gelecek     | —           | —    | —              |

- Metin her zaman yazılır; her etiketin ikonu ayrı şekildir. Renk tek başına anlam taşımaz.
- Online ve Mazeretli kendi adıyla görünür; Katıldı ya da Katılmadı'ya dönüşmez.
- Kaydı olmayan etkinlik: kaynağın başarılı senkronu varsa **Katılmadı**, yoksa **Kayıt eksik** (T-20.0).

Özet sayılar (Katıldığı, Devamsız, Devam oranı) `bireyselEtkinlikDevami` ile hesaplanır; katılımcı listesindeki satırla aynıdır.

## Açık sorular (Tech Lead / PO)

1. **"Kayıt eksik" etiketi:** Görev dört durum sayıyor; kaydı olmayan ve senkronu olmayan etkinlik T-20.0'a göre "Kayıt eksik" olarak ayrı etiketlendi. Uygun mu?
2. **Programa başlamadan önceki etkinlikler:** Oranla tutarlı olsun diye listede gösterilmiyor. "Programa başlamadan önce" etiketiyle gösterilmeleri istenir mi?
3. **İkonlar** (◐, !, ?) öneridir; ortak tasarım kuralıyla değişebilir.

## Günlük aktifliği (E4-T02)

- **Task:** [CU-z8r3feb6n9 · 126 · E4-T02 · Katılımcı detayında Günlük aktifliğini göster](https://app.clickup.com/t/z8r3feb6n9) · **AC:** AC-04.1–04.5
- **Kod:** [`features/katilimci-detayi/gunluk-aktiflik.ts`](../../features/katilimci-detayi/gunluk-aktiflik.ts) · test yanında.
- **Sayı (ör. 7/10):** programa başladığı günden bugüne gerçekleşmiş program günlerinden kaçında en az bir silinmemiş girdisi var / o program günlerinin sayısı. Başlangıç günü yukarıdaki "programa başlama" ile aynı (ilk "uye" üyeliği).
- **Gün listesi:** her program günü için "Kayıt var / Kayıt yok" ve girdi sayısı (T-2.4 okumasından hazır gelir). Saat ve içerik gösterilmez; girdi sayısı orana girmez.
- **Program dışı gün:** girdisi varsa "Program dışı · N girdi" olarak listede; sayıya ve orana girmez. Girdisi olmayan program dışı gün görünmez.
- **Devre dışı katılımcı** (`users.is_active = false`): geçmişi görünmeye devam eder, başlıkta "Devre dışı" etiketi.
