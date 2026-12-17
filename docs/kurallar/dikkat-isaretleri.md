# Program İlerlemesi · Dikkat işaretleri ve önceki sprinte göre değişim

- **Task:** [CU-z8r3feb6ny · 146 · E6-T05 · Dikkat işaretlerini ve önceki sprinte göre değişimi göster](https://app.clickup.com/t/z8r3feb6ny)
- **AC:** F6.2 AC-01, AC-02, AC-03
- **Dayandığı kurallar:** durum sınıflandırma (T-26.0) ve kritik eşik (T-25.1), ekip durumu Geride (T-47.1, T-48.1), "ilerleme yok" işaretleri (E5-T06), sprintler arası puan değişimi (T-3.4), Program İlerlemesi sütunları (E6-T02, E6-T03)
- **Kararlar:** Selçuk, 13 Aralık (değişimin konusu, gelişim işareti, eşleme, veri kaynağı); Sınırda Epic 7'de (13 Aralık)
- **Kod:** [`lib/dikkat-isaretleri.ts`](../../lib/dikkat-isaretleri.ts) (saf kurallar) · ekran: `/program/ilerleme` ([`features/program-ilerlemesi/ProgramIlerlemesiEkrani.tsx`](../../features/program-ilerlemesi/ProgramIlerlemesiEkrani.tsx))

## Kural

Epic 6 yeni eşik tanımlamaz; ekipler öteki epiclerin hazır durumlarıyla işaretlenir. Bir ekip herhangi bir sütunda işaretliyse **Dikkat** sütununda her neden ayrı satırda, sütun adıyla görünür. İşaretli ekipler listenin üstünde durur; iki grup içinde sıra ekip adına göredir.

| Sütun   | İşaret                                                        | Kaynak                                                                                   |
| ------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Katılım | `Katılım: Kritik`                                             | Ekibin sprint oranı (E6-T02), kritik eşiğe göre `durumSiniflandir` (T-26.0, eşik T-25.1) |
| Üretim  | `Üretim: Geride`                                              | Ekip listesinin durumu (E6-T02); yalnız aktif sprintte hesaplanır                        |
| Gelişim | `Gelişim: 1 yetkinlikte geriledi, 2 yetkinlikte ilerleme yok` | E5-T06'nın ekip düzeyi işaretleri (`lib/ilerleme-isaretleme.ts`)                         |

- **Sınırda** bu kartta işaretlenmez; Epic 7'de ele alınacak. İşaretlenen katılım durumları tek listededir: `ISARETLENEN_KATILIM_DURUMLARI`.
- Katılım oranı yoksa (sprintte ekibin etkinliği yok) ya da kaynak okunamadıysa ("Veri yok") katılım işareti konmaz.
- Geçmiş ve gelecek sprintte üretim durumu "—" olduğu için üretim işareti yalnız aktif sprintte çıkar (program-ilerlemesi.md, açık soru).
- **Gelişim işareti:** ekibin en az bir yetkinliğinde "ilerleme yok" ya da "geriledi" varsa. Bir yetkinlik iki kaynaktan (iki dönem arası, dönem içi envanter) işaretlenmişse bir kez sayılır; geriledi ilerleme yoktan ağır basar. Eşik E5-T06'nın eşiğidir (varsayılan 0, karar bekleniyor; `lib/yetkinlik-esigi.ts`).
- **Gelişim işaretinin sprinti:** aktif değilse seçili sprint. Aktif sprintte 360 henüz kapanmadığı için son yayımlanmış dönemin sprinti: seçili sprintten önce başlamış sprintlerin yayımlanmış dönemlerinden en son yayımlanan (`published_at`).

### Eşleme

E5-T06 ekibi adla, dönemi 360 dönem anahtarıyla verir; Program İlerlemesi ise `ortak.squads.id` ve sprint kullanır.

- **Ekip:** işaretteki ekip adı `ortak.squads.name`'e birebir eşlenir (yalnız baştaki ve sondaki boşluk yok sayılır).
- **Dönem:** `sprint:<id>:<kaynak>` anahtarı doğrudan o sprinttir; `donem:<360 dönem kimliği>` anahtarı `pizle_360_donem_v1.sprint_id` ile sprinte eşlenir.
- Eşleşmeyen ekip ya da dönem işaretsiz kalır; tekil sayıları sunucu loguna yazılır (`[dikkat-isaretleri] eşleşmeyen gelişim işaretleri`). Tahmine dayalı eşleme yapılmaz.

### Veri kaynağı (geçici)

E5-T06'nın işaretlerini gerçek puanlarla besleyen okuma (`lib/ilerleme-isareti-oku.ts` · `ilerlemeIsaretleriniOku`) 360 ekranıyla aynı okumayı kullanır (A yolu A2; [kural](ilerlemeyen-yetkinlikler.md)). Okuma `null` dönerse (hata, kişi düzeyi yetkisi yok, eşikler okunamadı) gelişim işareti konmaz ve tablonun altında "Gelişim işareti için 360 verisi henüz yok." yazar (E5-T07'deki yöntem).

## Önceki sprinte göre değişim (AC-03)

Gelişim sütununun, yani 360'ın genel dönem puanına dayalı ekip ortalamasının (E6-T03) seçili sprintle önceki sprint arasındaki farkı. T-3.4'ün kuralıyla (`PuanDegisimi`, `puanDegisimiMetni`): iki değer yan yana ve farkı, `Önceki sprint: 3,5 → 3,75 (+0,25)`. Değerler 360'tan geldiği gibidir; yeniden hesaplanmaz, yuvarlanmaz.

- **Önceki sprint:** programda seçili sprintten hemen önce başlayan sprint.
- Önceki sprint yoksa (ilk sprint) ya da önceki sprintte ekibin değeri yoksa `Önceki sprint: Veri eksik` yazar, değişim gösterilmez.
- Seçili sprintte değer yoksa (aktif sprint, yayımlanmamış dönem) değişim satırı hiç gösterilmez; hücrede "Veri yok" yazar.
- Katılım ve üretimde değişim gösterilmez.

## Okuma

- 360 görünümü (`pizle_360_donem_v1`) seçili sprint ve ondan önce başlamış sprintler için **tek okumada** okunur (`gelisimDonemleriniGetir`); ortalama, önceki sprint ve son yayımlanmış dönem buradan çıkar. İzin, `service_role` ve `import_log` kuralları E6-T03'teki gibidir ([gelisim-sutunu.md](gelisim-sutunu.md)).
- Kritik eşik her istekte okunur (`kritikEsigiOku`), önbelleğe alınmaz.
- E5-T06'nın verisinde katılımcı düzeyi de olabilir; burada yalnız **ekip düzeyi** işaretler kullanılır ve ekrana yalnız ekip sayıları gider. Kişi düzeyi veri gösterilmediği için erişim kaydı gerekmez.
