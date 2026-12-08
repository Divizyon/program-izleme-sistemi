# Ekip durumu: Veri eksik, Sprintte kart yok, Aktif sprint yok

- **Task:** [CU-z8r3fe99hz · 056 · T-48.1 · 'Veri eksik' ve 'Sprintte kart yok' durumlarını ekle](https://app.clickup.com/t/1100340000034725/z8r3fe99hz)
- **Story:** US-48 · Direktör, hangi ekiplerin durumunun eksik bilgi nedeniyle belirlenemediğini görmek ister; böylece hangi ekipten planlama bilgisini tamamlamasını isteyeceğini anlar.
- **Karşıladığı AC'ler:** AC-48.1, AC-48.2, AC-48.3
- **Dayandığı kurallar:** Ekip plan durumu (T-47.1, [`plan-durumu.md`](plan-durumu.md)) · Ortak iş sayım kuralı (T-53.0, [`is-sayim-kurali.md`](is-sayim-kurali.md)) · Ortak gecikme kuralı (T-47.0, [`gecikme-kurali.md`](gecikme-kurali.md))
- **Kod:** [`lib/ekip-durumu.ts`](../../lib/ekip-durumu.ts) · testler: [`lib/ekip-durumu.test.ts`](../../lib/ekip-durumu.test.ts)
- **Durum:** Kural kabul edildi (#76) · ekip listesine bağlandı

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
- **Aktif sprint:** Programın bugünü kapsayan `ortak.sprints` satırıdır; bütün ekipler için aynıdır. Ekibin o sprintte kartı olup olmaması tanımı değiştirmez: kartı yoksa ekip **Sprintte kart yok**, bugünü kapsayan sprint yoksa **Aktif sprint yok** görünür (PO kararı, Sıla Aktaş, 7 Aralık 2026; AC-46.3, AC-48.3).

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

## Ekrana bağlama

Ekip listesinde (T-46.1, `/program`) her ekip satırının **Durum** sütunu bu kuralı gösterir; tablonun üstünde her durumdaki ekip sayısı ve toplam ekip sayısı yazar (`features/ekip-listesi/EkipDurumu.tsx`). Veri eksik ve Geride durumlarında kart kimlikleri hücrede ayrı gruplar olarak listelenir ("Gecikmiş (n): …", "Tarihi eksik (n): …").

- Ekip listesinin aktif sprinti de aynı tanıma çekildi (`aktifSprint()`, `features/ekip-listesi/liste.ts`); T-53.1'in iş sayıları bu sprintten sayılır, kartı olmayan ekipte 0 / 0 / 0.
- Kartın sprintle eşleşmesi ClickUp sprint listesinin ortak sprinte eşlenmesinden gelir (`izleme.clickup_lists.sprint_id`, T-16.2). Eşlenmemiş listedeki kartlar hiçbir sprinte sayılmaz. Programın ekipleri de bu eşleşmeden bulunduğu için (`programinEkipleri()`), eşleşme olmayan programda liste boş kalır.
