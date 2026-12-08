# Sprint başlangıç planı

- **Task:** [CU-z8r3fe99gy · 033 · T-41.1 · Sprint başlangıç planını kaydet](https://app.clickup.com/t/z8r3fe99gy)
- **Story:** US-41 · Direktör, sprint başında hangi epic'ler için hangi teslim tarihlerinin belirlendiğini görmek ister; seçtiği haftada ekipten hangi teslimlerin beklendiğini anlar.
- **Karşıladığı AC'ler:** AC-41.1
- **Dayandığı kurallar:** Ortak iş sayım kuralı (T-53.0, [`is-sayim-kurali.md`](is-sayim-kurali.md)) · ClickUp geçmiş spike'ı (T-18.1, [`clickup-gecmis-ve-engel.md`](../spike/clickup-gecmis-ve-engel.md)) · Sprint kapanış kaydı (T-45.1) ile aynı düzen
- **Kod:** [`lib/sprint-baslangic-plani.ts`](../../lib/sprint-baslangic-plani.ts) · testler: [`lib/sprint-baslangic-plani.test.ts`](../../lib/sprint-baslangic-plani.test.ts)
- **Durum:** Tech Lead onayı bekliyor

## Neden gerekli

ClickUp bir kartın eski teslim tarihini vermez (spike T-18.1). Bir epic'in tarihi sprint içinde ertelendiğinde ClickUp'ta yalnızca yeni tarih görünür; sprint başında ne söz verildiği kaybolur. Bu yüzden sprint başındaki planı **biz** saklarız. Kayıt **geriye dönük oluşturulamaz**: ilk US geliştirme haftası başlamadan saklama hazır olmalı.

## Kural

1. **Ne zaman:** Yalnızca sprintin başlangıç gününde (Türkiye saati). Sprint başına **bir** kayıt alınır. Başlamamış sprint için, sprint ortasında ya da bittikten sonra alınmaz (`planKaydiAlinmali`).
2. **Kapsam:** o an sprintin listesinde olan **aktif epic'ler**. Her epic bir kez, son gelen haliyle. ClickUp'ta silinen ya da arşivlenen kart alınmaz.
3. **Epic nedir:** üst görevi olmayan kart (US kartı). Alt görevler kendi kartına dahildir, ayrı iş sayılmaz (T-53.0). Bu yüzden **yalnızca alt görevi sprintte olan epic kayda girmez**; epic kartın kendisi sprintte olmalı. Tanım tek bir fonksiyonda: `epicMi()`.
4. **Ne saklanır:** her epic için kimlik, ad, sorumlu ekip ve **ilk teslim tarihi** (kayıt anındaki bitiş günü; yoksa boş). Ayrıca kaydın alındığı an.
5. **Kayıt değişmez.** Epic'in teslim tarihi sonradan değişse, kart başka sprinte taşınsa da kayıt alındığı andaki gibi kalır. Aynı sprint için ikinci kayıt reddedilir.
6. **Kayıt yoksa** ekranda `Başlangıç planı kaydı bulunmuyor` yazar (T-41.2). Örneğin saklama kurulmadan önce başlamış sprintler için.

## Veri kaynağı

| Alan              | Kaynak                                                                            |
| ----------------- | --------------------------------------------------------------------------------- |
| Kimlik, ad        | `izleme.tasks.source_record_id`, `name`                                           |
| Epic mi           | `izleme.tasks.parent_task_id` boş                                                 |
| Sorumlu ekip      | `izleme.tasks.team` (T-15.3)                                                      |
| Sprint            | `izleme.tasks.sprint_list_id` → `izleme.clickup_lists.sprint_id` (T-16.2)         |
| İlk teslim tarihi | `izleme.tasks.due_date`: ClickUp senkronu Türkiye saatine göre gün olarak yazıyor |
| Aktif             | `izleme.tasks.is_active`                                                          |

## Örnek (testlerde var)

Sprint 6, 7 Aralık 2026'da başlıyor. Listede E-1 (bitiş 18 Aralık), E-2 (bitiş yok) ve başka bir sprintteki E-9'un alt görevi A-1 var. Kayıt 7 Aralık 09:00'da alınıyor. 10 Aralık'ta E-1'in tarihi 25 Aralık'a erteleniyor.

| Epic | Kayıtta mı | Kayıttaki ilk teslim tarihi | Neden                                 |
| ---- | ---------- | --------------------------- | ------------------------------------- |
| E-1  | Evet       | 18 Aralık 2026              | Erteleme kaydı değiştirmez            |
| E-2  | Evet       | Boş                         | Tarih yoktu                           |
| E-9  | Hayır      | —                           | Yalnızca alt görevi (A-1) bu sprintte |

## Görünüm (T-41.2)

- **Task:** [CU-z8r3fe99m7 · 102 · T-41.2 · Başlangıç planını hafta ve tarihe göre göster](https://app.clickup.com/t/z8r3fe99m7) · AC-41.2, AC-41.3
- **Kod:** [`lib/baslangic-plani-ozeti.ts`](../../lib/baslangic-plani-ozeti.ts) (`planOzeti`) · testler: [`lib/baslangic-plani-ozeti.test.ts`](../../lib/baslangic-plani-ozeti.test.ts)

Plan kaydı iki ayrı sayıyla gösterilir:

| Bölüm         | Hangi epic'ler                                                                                                                     |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Seçilen hafta | İlk teslim tarihi haftanın Pazartesi'si ile Pazar'ı arasında olanlar; **iki uç gün dahil** (hafta T-20.0 ile aynı, `haftaAraligi`) |
| Bugüne kadar  | İlk teslim tarihi bugün ya da daha önce olanlar (sprint başından bugüne)                                                           |

- **Teslim tarihi eksik** epic sayılara girmez, `Teslim tarihi eksik` başlıklı ayrı listede görünür.
- Bir bölümde epic yoksa: `Başlangıçta teslim planlanmadı`.
- Kayıt yoksa: `Başlangıç planı kaydı bulunmuyor`.
- Epic'ler ilk teslim tarihine, sonra ada göre sıralıdır.

Örnek (testlerde var): Seçilen hafta 7–13 Aralık 2026, bugün 10 Aralık. Plan: 6, 7, 9, 13, 14 Aralık ve tarihsiz bir epic. Hafta: 7, 9, 13 Aralık (3). Bugüne kadar: 6, 7, 9 Aralık (3). Tarihi eksik: 1.

Varsayım: Görünüm bir sprintin kaydını gösterir; ekran hangi sprintin kaydını okuyacağını seçer (seçilen haftayı kapsayan sprint). Kayıt tablosu divizyon-veri'de kurulunca ekran `planOzeti()`'ni okur.

## Ekran (`/program/plan`, T-41.2 · T-42.1)

- **Yalnızca epic kartları** (PO, Sıla Aktaş, 8 Aralık): plana, epic etiketi (`<squad>-eN`; eski `pi-epic-N`, T-42.3) olan kartlar girer. Epic etiketi olmayan kart (ör. yalnızca `altyapi`) plana girmez. Etiketler bugünkü etiketlerdir (`izleme.task_tags`, yalnızca aktif görevler).
- **Epic satırları** (Tech Lead, Selçuk, 8 Aralık; PO, Sıla Aktaş, 8 Aralık 22:07): teslim bölümünde her epic bir satır: kart sayısı, kapanan sayısı, en geç ilk teslim tarihi ve teslim etiketlerinin toplamı. Satırın altında "Kartları görüntüle" açılınca epic'in kartları başlık olarak listelenir; teslim etiketi kart bazındadır (`teslimEtiketi`, T-42.1). Karta tıklayınca kart detayı açılır: detay ekranı (T-54.2) gelene kadar kart ClickUp'ta açılır.
- Kural tek yerde: `lib/plan-epicleri.ts` (`kartinEpigi`, `planiEpicKartlarinaSuz`, `planEpicleri`). "Kart bazında plan" sorusu PO'da açık; "yalnızca epic satırları" denirse ekran yalnızca grup başlıklarını gösterir, kural değişmez.
- Seçilen hafta ve bugüne kadar sayıları (`planOzeti`) da yalnızca epic kartlarıyla hesaplanır.
- **Seçimler:** sprint (`?sprint=`; varsayılan bugünü kapsayan sprint) ve hafta (`?hafta=`, haftanın herhangi bir günü; varsayılan bugün).
- **Boş durumlar:** program yok, programda sprint yok, bugünü kapsayan sprint yok, kayıt yok ("Başlangıç planı kaydı bulunmuyor"), plan okunamadı, epic etiketli kart yok. Bölüm boşsa "Başlangıçta teslim planlanmadı".

## Saklama (divizyon-veri)

> Tablolar bu repoda değil, `divizyon-veri`'de migration ile kurulur (ADR-0020). Kapanış kaydıyla (T-45.1) aynı düzendedir.

```text
izleme.sprint_start_plans                 -- sprint başına bir kayıt (migration 20261211040000)
  sprint_id         bigint primary key    -- ortak.sprints(id), on delete restrict
  sprint_starts_on  date not null
  sprint_ends_on    date not null
  recorded_at       timestamptz not null  -- kaydın alındığı an
  import_id         uuid not null         -- izleme.import_log(id): kaydı yazan aktarım
  created_at        timestamptz not null

izleme.sprint_start_plan_tasks            -- kayıttaki kartlar
  sprint_id         bigint not null       -- izleme.sprint_start_plans(sprint_id)
  clickup_task_id   text not null         -- primary key (sprint_id, clickup_task_id)
  name              text not null
  list_id           text not null
  team              text                  -- ortak.squads.app_id; eşleşmemişse null
  first_due_date    date                  -- kayıt anındaki teslim günü; yoksa null
```

- Kaydı senkron (Edge Function, `service_role`) yazar; kayıt değişmez. Panel yalnızca okur.
- Tablo, kayıt anında sprint listesindeki **üst görevi olmayan bütün kartları** saklar. PO kararıyla (Sıla Aktaş, 8 Aralık) ekranda yalnızca epic'ler listelenir; epic bilgisi kart etiketlerinde (`pi-eN` / `<squad>-eN`, T-42.3). Süzme ekran PR'ında, tek yerde yapılır.
- RLS açık; okuma `ortak.has_permission` ile, `direktor`'de. Panel kullanıcının oturumuyla okur, `service_role` gerekmez. Kişisel veri yok.
- Okuma: `lib/sprint-baslangic-plani-oku.ts` · `sprintBaslangicPlaniniOku(sprintId)`. Görev satırları sayfalı okunur (`lib/sayfali-oku.ts`, PostgREST 1000 satır sınırı). Tablo henüz yoksa `tablo_yok` döner.
- Satırlar `planSatirlarindanKayit()` ile kayda çevrilir: `sprintId` = `sprint_id`, `kayitZamani` = `recorded_at` (ISO, UTC), `epicler` = `{ id: clickup_task_id, ad: name, ekip: team, ilkTeslimTarihi: first_due_date }`. Ekran kaydı `planGorunumu()` / `planOzeti()` ile doğrular.
- Koddaki `sprintId` sayıdır (`number`) ve doğrudan `ortak.sprints.id` (`bigint`) değeridir; dönüşüm gerekmez.

## Açık noktalar (varsayımlar)

1. **Tetikleme:** Saatlik senkron (ADR-0005), **yalnızca sprintin başlangıç gününde** (Türkiye saati) kaydı alır (`planKaydiAlinmali`). Sprint ortasında ya da sonra kayıt alınmaz: o günlerdeki tarihler ertelenmiş olabilir ve kayıt geriye dönük oluşturulamaz. Başlangıç günü kaçırılırsa o sprintin planı "Başlangıç planı kaydı bulunmuyor" olarak kalır. Planlama sprint başlamadan bitmiş olmalı; sonradan eklenen epic plana girmez.
2. **Epic tanımı:** Üst görevi olmayan kart. Ekip `pi-epic-N` etiketini esas alırsa yalnızca `epicMi()` değişir (T-45.1'de de aynı soru açık).
3. **İlk teslim tarihi:** Görevin ClickUp bitiş tarihi (Due date). `izleme.tasks.due_date`, Türkiye saatine göre gün (T-7.1).
