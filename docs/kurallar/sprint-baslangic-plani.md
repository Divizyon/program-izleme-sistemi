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

## Önerilen saklama (divizyon-veri için girdi)

> Tablo bu repoda değil, `divizyon-veri`'de migration ile kurulur (ADR-0020). Aşağıdaki yalnızca öneridir; kapanış kaydının önerisiyle (T-45.1) aynı biçimdedir.

```text
izleme.sprint_start_plans
  sprint_id    bigint primary key references ortak.sprints (id)  -- sprint başına bir kayıt
  recorded_at  timestamptz not null
  epics        jsonb not null      -- [{ id, ad, ekip, ilkTeslimTarihi }]
  created_at   timestamptz not null default now()
```

- Yalnızca ekleme: `update`, `delete` ve `truncate` hiçbir role açık değil (erişim kaydındaki gibi, `izleme.participant_access_log`). Kaydı senkron (Edge Function, `service_role`) yazar, panel yalnızca okur.
- Panel kaydı okuyup `planGorunumu()` ile doğrular.
- Koddaki `sprintId` sayıdır (`number`) ve doğrudan `ortak.sprints.id` (`bigint`) değeridir; dönüşüm gerekmez. Sprint kimlikleri JavaScript'in güvenli tamsayı sınırının çok altında kalır.

## Açık noktalar (varsayımlar)

1. **Tetikleme:** Saatlik senkron (ADR-0005), **yalnızca sprintin başlangıç gününde** (Türkiye saati) kaydı alır (`planKaydiAlinmali`). Sprint ortasında ya da sonra kayıt alınmaz: o günlerdeki tarihler ertelenmiş olabilir ve kayıt geriye dönük oluşturulamaz. Başlangıç günü kaçırılırsa o sprintin planı "Başlangıç planı kaydı bulunmuyor" olarak kalır. Planlama sprint başlamadan bitmiş olmalı; sonradan eklenen epic plana girmez.
2. **Epic tanımı:** Üst görevi olmayan kart. Ekip `pi-epic-N` etiketini esas alırsa yalnızca `epicMi()` değişir (T-45.1'de de aynı soru açık).
3. **İlk teslim tarihi:** Görevin ClickUp bitiş tarihi (Due date). `izleme.tasks.due_date`, Türkiye saatine göre gün (T-7.1).
