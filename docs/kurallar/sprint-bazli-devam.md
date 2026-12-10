# Sprint bazlı devam

- **Task:** [CU-z8r3fe99jd · 069 · T-34.1 · Sprint bazlı devam görünümünü ekle](https://app.clickup.com/t/z8r3fe99jd)
- **Story:** US-34 · **AC:** AC-34.1–34.5 (AC-34.4 ve 34.5'teki "US-12" → US-31)
- **Dayandığı kurallar:** ortak devam kuralı (T-20.0), haftalık değişim (T-31.0, [`haftalik-degisim.md`](haftalik-degisim.md)), program kapsamı (T-1.1)
- **Kod:** [`lib/sprint-devam.ts`](../../lib/sprint-devam.ts) · ekran: `/katilim/haftalik?gorunum=sprint` ([`features/haftalik-grafik/`](../../features/haftalik-grafik/))

## Kural

1. Haftalık devam ekranında **Haftalık ↔ Sprint** geçişi var. Sprint görünümünde grafik ve tablo sprint bazındadır. Görünüm adreste durur (`?gorunum=sprint`); bilinmeyen değer haftalık sayılır.
2. **Sprintler ve tarihleri Ortak Veri'den (`ortak.sprints`) olduğu gibi gelir.** Programın sprintleri, program kapsamındaki iterasyonlara (`programKapsami`) bağlı olanlardır. Sprintler bütün ekipler için ortaktır; Ortak Veri'de ekip başına sprint tarihi yok.
3. Henüz başlamamış sprint listelenmez. Bugünü içeren sprint "devam ediyor" diye işaretlenir; oranı o ana kadarki etkinliklerle.
4. **Sprintin ortalaması** haftalık grafikle aynı hesaptır: sprintin gerçekleşmiş etkinlikleri, bütün katılımcılar tek grup (`ekipEtkinlikDevami`). Etkinliği olmayan sprintin oranı yoktur (—), %0 sayılmaz.
5. **Değişim** = sprint oranı − önceki sprintin oranı, puan (T-31.0). **İlk sprintte değişim —**; oranlardan biri yoksa da —.

## Açık soru

- Devam eden sprintin değişimi şimdilik o ana kadarki oranla gösteriliyor ve "devam ediyor" diye işaretleniyor. Haftalık değişimde (T-31.0) devam eden hafta hesaba girmiyor; sprintte de gizlenmesi istenirse tek satırlık değişiklik.
