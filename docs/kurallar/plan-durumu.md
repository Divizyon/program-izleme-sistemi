# Ekip plan durumu: Geride / Planında

- **Task:** [CU-z8r3fe99hb · 044 · T-47.1 · Ekiplere Geride / Planında durumunu ata](https://app.clickup.com/t/1100340000034725/z8r3fe99hb)
- **Story:** US-47 · Direktör, hangi ekibin planının gerisinde kaldığını her ekip için aynı kuralla görmek ister.
- **Karşıladığı AC'ler:** AC-47.3
- **Dayandığı kurallar:** Ortak iş sayım kuralı (T-53.0, [`is-sayim-kurali.md`](is-sayim-kurali.md)) · Ortak gecikme kuralı (T-47.0, [`gecikme-kurali.md`](gecikme-kurali.md))
- **Kod:** [`lib/plan-durumu.ts`](../../lib/plan-durumu.ts) · testler: [`lib/plan-durumu.test.ts`](../../lib/plan-durumu.test.ts)
- **Durum:** Tech Lead onayı bekliyor

Ekibin Geride ya da Planında olduğunu gösteren her ekran bu kuralı kullanır; durumu kendi içinde ayrıca hesaplamaz.

## Hangi kartlara bakılır

Ortak iş sayım kuralındaki kapsam: ekibin **aktif sprintinin güncel kapsamındaki US kartları**. Her kart bir kez, son gelen haliyle değerlendirilir. Alt görevler ve silinen kartlar değerlendirmeye girmez.

## Kural

1. Kapsamda **en az bir gecikmiş kart** varsa ekip **Geride**dir. Gecikme ortak gecikme kuralına göredir: hedef günü geçmiş ve CLOSED olmayan kart.
2. Gecikmiş kart yoksa ve **bütün açık kartların hedef tarihi** varsa ekip **Planında**dır.
3. Bu iki durumun dışında kalan ekip için bu kural karar vermez. Bunlar T-48.1'de ele alınır:
   - Gecikmiş kartı olmayan ama hedef tarihi eksik açık kartı olan ekip → "Veri eksik"
   - Aktif sprintinde hiç kart olmayan ekip → "Sprintte kart yok"
   - Aktif sprinti olmayan ekip → "Aktif sprint yok"
4. Gecikmiş kartı olan ekip, tarihi eksik açık kartı olsa da Geride'dir.
5. CLOSED kartın hedef tarihi olmasa da Planında olmayı engellemez; tarih koşulu yalnızca açık kartlara bakar.

## Gösterim

| Durum    | Metin      |
| -------- | ---------- |
| Geride   | `Geride`   |
| Planında | `Planında` |

Metin her zaman yazılı gösterilir; renk tek başına anlam taşımaz. Renk ve ikon seçimi bu task'ın kapsamında değil; ekran task'larında (T-46.1, T-49.1) DESIGN.md token'larıyla belirlenir.

## Örnekler (testlerde var)

Bugün: 10 Aralık 2026

| Ekibin kartları                                   | Sonuç     |
| ------------------------------------------------- | --------- |
| açık · 9 Aralık, açık · 20 Aralık, CLOSED · 1 Ara | Geride    |
| açık · 10 Aralık, açık · 20 Aralık, CLOSED · 1 Ar | Planında  |
| açık · 9 Aralık, açık · tarih yok                 | Geride    |
| açık · 20 Aralık, açık · tarih yok                | karar yok |
| açık · 20 Aralık, CLOSED · tarih yok              | Planında  |
| BLOCKED · 9 Aralık                                | Geride    |
| açık · 20 Aralık + gecikmiş alt görev             | Planında  |
| kart yok                                          | karar yok |

## Açık sorular (Tech Lead / PO)

1. **Gecikmiş kart sayısı:** T-49.1 satırda gecikmiş kart sayısını, T-48.1 tarihi eksik kartların kimliklerini istiyor. Bu fonksiyon şu an yalnızca durumu döndürüyor; bu ayrıntılar o task'larda mı eklensin, yoksa burada mı dönsün?
2. **Veri kaynağı:** Hedef tarih T-7.1 ile aktarıma ekleniyor; ekip listesi T-46.1'de geliyor. İkisi bitmeden bu kural ekrana bağlanamıyor.
