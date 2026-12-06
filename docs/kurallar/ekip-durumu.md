# Ekip durumu: Veri eksik, Sprintte kart yok, Aktif sprint yok

- **Task:** [CU-z8r3fe99hz · 056 · T-48.1 · 'Veri eksik' ve 'Sprintte kart yok' durumlarını ekle](https://app.clickup.com/t/1100340000034725/z8r3fe99hz)
- **Story:** US-48 · Direktör, hangi ekiplerin durumunun eksik bilgi nedeniyle belirlenemediğini görmek ister; böylece hangi ekipten planlama bilgisini tamamlamasını isteyeceğini anlar.
- **Karşıladığı AC'ler:** AC-48.1, AC-48.2, AC-48.3
- **Dayandığı kurallar:** Ekip plan durumu (T-47.1, [`plan-durumu.md`](plan-durumu.md)) · Ortak iş sayım kuralı (T-53.0, [`is-sayim-kurali.md`](is-sayim-kurali.md)) · Ortak gecikme kuralı (T-47.0, [`gecikme-kurali.md`](gecikme-kurali.md))
- **Kod:** [`lib/ekip-durumu.ts`](../../lib/ekip-durumu.ts) · testler: [`lib/ekip-durumu.test.ts`](../../lib/ekip-durumu.test.ts)
- **Durum:** Tech Lead onayı bekliyor

Her ekip aşağıdaki beş durumdan **yalnızca birinde** sayılır. Bu yüzden durum sayılarının toplamı ekip sayısına eşittir. Ekip durumunu gösteren her ekran bu kuralı kullanır; durumu kendi içinde ayrıca hesaplamaz.

## Kural

Sırayla bakılır; ilk tutan durum ekibin durumudur.

1. Aktif sprint yoksa → **Aktif sprint yok**
2. Aktif sprintin kapsamında kart yoksa → **Sprintte kart yok**
3. Kapsamda en az bir gecikmiş kart varsa → **Geride** (T-47.1)
4. Bütün açık kartların hedef tarihi varsa → **Planında** (T-47.1)
5. Diğer durumda, yani gecikmiş kart yok ama hedef tarihi eksik açık kart varsa → **Veri eksik**

- **Kapsam:** Ortak iş sayım kuralındaki kapsam: aktif sprintin güncel kapsamındaki US kartları, her kart bir kez. Alt görevler ve silinen kartlar girmez. Yalnızca alt görevi ya da silinen kartı olan ekip **Sprintte kart yok** görünür.
- **Geride / Planında:** Karar T-47.1'in `planDurumu` fonksiyonundan gelir; burada yeniden tanımlanmaz.
- **CLOSED kart:** Hedef tarihi olmasa da **Veri eksik** yapmaz; tarih koşulu yalnızca açık kartlara bakar.
- **Aktif sprint:** Bugünü kapsayan `ortak.sprints` satırıdır (bkz. [`plan-durumu.md`](plan-durumu.md), Veri kaynağı).

## Detay: kart grupları

| Durum      | Verilen kart kimlikleri                                            |
| ---------- | ------------------------------------------------------------------ |
| Veri eksik | Hedef tarihi eksik açık kartlar                                    |
| Geride     | Gecikmiş kartlar ve hedef tarihi eksik açık kartlar, iki ayrı grup |
| Diğerleri  | Yok                                                                |

Gecikmiş ve tarihi eksik kart aynı ekipte olabilir; ekip Geride görünür ve detayda iki grup ayrı sayılır.

## Gösterim

| Durum             | Metin               |
| ----------------- | ------------------- |
| Geride            | `Geride`            |
| Planında          | `Planında`          |
| Veri eksik        | `Veri eksik`        |
| Sprintte kart yok | `Sprintte kart yok` |
| Aktif sprint yok  | `Aktif sprint yok`  |

Metin her zaman yazılı gösterilir; renk tek başına anlam taşımaz. Renk ve ikon ekran task'larında DESIGN.md token'larıyla belirlenir.

## Örnekler (testlerde var)

Bugün: 10 Aralık 2026

| Ekibin durumu                                               | Sonuç                                 |
| ----------------------------------------------------------- | ------------------------------------- |
| aktif sprint yok                                            | Aktif sprint yok                      |
| aktif sprint var, kart yok                                  | Sprintte kart yok                     |
| yalnızca alt görev ve silinen kart                          | Sprintte kart yok                     |
| açık · 20 Aralık, açık · tarih yok, açık · tarih yok        | Veri eksik (tarihi eksik: 2 kart)     |
| açık · 9 Ara, açık · 8 Ara, açık · tarih yok, açık · 20 Ara | Geride (gecikmiş: 2, tarihi eksik: 1) |
| açık · 20 Aralık, CLOSED · tarih yok                        | Planında                              |
| açık · 20 Aralık, alt görev · tarih yok                     | Planında                              |

## Kapsam notları

- **Ekrana bağlama:** Bu task kuralı ve sayımı verir. Ekip listesinde (T-46.1) ilerleme sütunu şimdilik "—" gösteriyor; T-47.1 ile birlikte ekrana bağlanması, kartların ekibe ve aktif sprinte nasıl eşleşeceğine bağlı (aşağıdaki açık soru).

## Açık sorular (PO)

1. **Kartın sprintle eşleşmesi:** T-47.1'deki soruyla aynı; eşleşme yöntemi netleşince kural ekrana bağlanır.
2. **İki "aktif sprint" tanımı:** Ekip listesi (T-46.1) aktif sprinti ekibin işi olan sprintlerden bugünü kapsayanı olarak buluyor; bu kural bugünü kapsayan `ortak.sprints` satırını kullanıyor. Ekip listesindeki tanımla, sprintte hiç görevi olmayan ekip "Aktif sprint yok" görünür; "Sprintte kart yok" yalnızca ekibin o sprintte yalnızca alt görevi varsa çıkar. Hangi tanımın geçerli olacağı netleşmeli.
