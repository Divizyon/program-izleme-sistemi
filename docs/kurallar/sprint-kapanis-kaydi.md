# Sprint kapanış kaydı

- **Task:** [CU-z8r3fe99gz · 034 · T-45.1 · Sprint kapanış kaydını al](https://app.clickup.com/t/1100340000034725/z8r3fe99gz)
- **Story:** US-45 · Direktör, sprint kapandığında hangi işlerin tamamlandığını, hangilerinin beklemede kaldığını görmek ister; geçmiş sprinti kapanış anındaki bilgilerle değerlendirir.
- **Karşıladığı AC'ler:** AC-45.1
- **Dayandığı kurallar:** Ortak iş sayım kuralı (T-53.0, [`is-sayim-kurali.md`](is-sayim-kurali.md)) · ClickUp geçmiş spike'ı (T-18.1, [`clickup-gecmis-ve-engel.md`](../spike/clickup-gecmis-ve-engel.md))
- **Kod:** [`lib/sprint-kapanis.ts`](../../lib/sprint-kapanis.ts) · testler: [`lib/sprint-kapanis.test.ts`](../../lib/sprint-kapanis.test.ts)
- **Durum:** Tech Lead onayı bekliyor

## Neden gerekli

ClickUp bir görevin eski sprintini ya da eski durumunu vermez (spike T-18.1). Açık bir görev sonraki sprinte devredildiğinde ClickUp'ta artık yeni sprintte görünür; eski sprintte ne durumda kaldığı kaybolur. Bu yüzden kapanış anındaki hali **biz** saklarız. Kayıt **geriye dönük oluşturulamaz**: ilk sprint kapanmadan saklama hazır olmalı.

## Kapsam (PO kararı)

PO'nun son kararıyla kayıtta ve ekranda şunlar yer alır:

- Görev kimliği, görev adı, liste
- İki değerli durum: yalnızca `CLOSED` **Tamamlanan**, diğer bütün durumlar **Bekleyen**
- Görevin başlangıç ve bitiş tarihi
- Sprint tarihleri (başlangıç, bitiş)
- Sprint × ekip bazında Bekleyen / Tamamlanan sayıları

Epic bazlı gösterim ve hedef tarih (`hedefTarih`) kapsamdan çıktı.

## Veri kaynağı

| Kuraldaki alan    | Kaynak                                                                |
| ----------------- | --------------------------------------------------------------------- |
| `id`              | `izleme.tasks.source_record_id`                                       |
| `ad`              | `izleme.tasks.name`                                                   |
| `listeId`         | `izleme.tasks.list_id`                                                |
| `ekip`            | `izleme.tasks.team`                                                   |
| `tur`             | `izleme.tasks.parent_task_id` boşsa `us`, doluysa `alt_gorev`         |
| `durum`           | `izleme.tasks.status_name` → Tamamlanan / Bekleyen                    |
| `baslangicTarihi` | `izleme.tasks.start_at`                                               |
| `bitisTarihi`     | `izleme.tasks.due_at`                                                 |
| `silindi`         | `izleme.tasks.is_active = false` ya da `izleme.tasks.archived = true` |
| Sprint tarihleri  | `ortak.sprints.starts_on`, `ortak.sprints.ends_on`                    |

- **Görevin sprintle eşleşmesi:** Ekip plan durumu kuralındaki ([`plan-durumu.md`](plan-durumu.md)) gibi PO kararıyla netleşecek. Aday: `izleme.tasks.sprint_list_id` = `ortak.sprints.clickup_list_id`.

## Kural

1. **Ne zaman:** Sprint kapanırken, açık işler sonraki sprinte **devredilmeden önce**. Sprint başına **bir** kayıt alınır.
2. **Ne saklanır:**
   - Kapanış zamanı (kaydın alındığı an)
   - Sprint kimliği ve tarihleri
   - Kapsam: o an sprintte bulunan US kartları; her biri bir kez, son gelen haliyle. Alt görevler ve silinen görevler alınmaz (ortak iş sayım kuralı).
   - Her görevin kimliği, adı, listesi, ekibi, başlangıç / bitiş tarihi (yoksa boş) ve iki değerli durumu.
3. **Kayıt değişmez.** Görev sonradan başka sprinte taşınsa, durumu ya da tarihi değişse de kayıt kapanış anındaki gibi kalır. Aynı sprint için ikinci kayıt reddedilir.
4. **Sayılar:** Kayıttaki görevler ekibe göre gruplanır; her ekip için Tamamlanan, Bekleyen ve toplam sayı verilir. Ekibi olmayan görevler en sonda tek satırda toplanır.
5. **Kayıt yoksa** ekranda `Kapanış verisi bulunmuyor` yazar. Örneğin saklama kurulmadan önce kapanan sprintler için.
6. Durum her zaman yazıyla (`Tamamlanan` / `Bekleyen`) gösterilir; renk tek başına anlam taşımaz. Sonuç ekranı T-45.2'de.

## Sonuç ekranı (`/program/kapanis`, T-45.2)

Kapanış kaydı başlangıç planıyla (T-41.1) karşılaştırılır; iki kayıt da değişmez. Kural: `lib/sprint-sonucu.ts` (`sprintSonucu`).

| Grup                           | Planda | Kapanışta                   |
| ------------------------------ | :----: | --------------------------- |
| Plandan teslim edilen          |   ✓    | Tamamlanan                  |
| Plandan teslim edilmeyen       |   ✓    | Bekleyen ya da sprintte yok |
| Sonradan eklenip teslim edilen |   ✗    | Tamamlanan                  |
| Sonradan eklenip açık kalan    |   ✗    | Bekleyen                    |

- Yalnızca epic etiketli kartlar; kartlar epic'e göre gruplu (plan ekranıyla aynı kural, `lib/plan-epicleri.ts`). Ekranda epic satırı görünür, kartlar "Kartları görüntüle" ile açılır (PO, 8 Aralık 22:07).
- **Sonradan eklenip açık kalan** (PO, Sıla Aktaş, 10 Aralık 02:24): sprint başı planında olmayan ve kapanış anında hâlâ açık (Bekleyen) olan kartlar. Düzen diğer gruplarla aynı (epic satırı, "Kartları görüntüle"); grup en sonda.
- **Devredilen:** kapanışta açık kalan kart (plandan teslim edilmeyen ya da sonradan eklenip açık kalan) sonraki sprintin (başlangıca göre ilk sprint) plan ya da kapanış kaydında varsa "Devredildi: <sprint>". Sonraki sprintin hiç kaydı yoksa "Devir bilinmiyor".
- **Sonradan kapanan kart:** kapandığı sprintte teslim sayılır; eski sprintin kaydı değişmediği için orada teslim edilmeyen kalır.
- Sprint seçimi: kapanmış sprintler (bitişi bugünden önce); varsayılan son kapanan. Plan kaydı yoksa yalnızca kapanış sayıları gösterilir.
- Ekip × Tamamlanan / Bekleyen sayıları (PO kapsamı, Kural 4) ekranın altında.

## Örnek (testlerde var)

Sprint 3 (30 Kasım – 11 Aralık 2026), 11 Aralık 2026 18:00'de kapanıyor. Sprintte iki görev var: T-1 `Closed`, T-2 `in progress`. Kapanış kaydı alındıktan sonra T-2 sprint 4'e devrediliyor ve orada kapanıyor.

| Görev | Kayıttaki sprint | Kayıttaki durum |
| ----- | ---------------- | --------------- |
| T-1   | Sprint 3         | Tamamlanan      |
| T-2   | Sprint 3         | Bekleyen        |

Sprint × ekip sayıları örneği:

| Ekip        | Tamamlanan | Bekleyen | Toplam |
| ----------- | ---------- | -------- | ------ |
| Atlas       | 2          | 0        | 2      |
| Bora        | 0          | 1        | 1      |
| Çınar       | 1          | 1        | 2      |
| (ekibi yok) | 0          | 1        | 1      |

## Önerilen saklama (divizyon-veri için girdi)

> Tablo bu repoda değil, `divizyon-veri`'de migration ile kurulur. Aşağıdaki yalnızca öneridir. Kendi verimiz olduğu için `izleme` şemasında durur; `pizle_*` adı kullanılmaz (o adlar yalnızca başka ürünlerin verisi için).

Kapanıştaki hal büyük ölçüde `izleme.task_snapshots`'tan çıkarılabilir: sprintin bitişinden önceki son senkron çalışmasının satırları (`clickup_task_id`, `list_id`, `status_name`, `team`, `sprint_list_id`, `due_date`). Kapanış kaydı bu çalışmayı işaret eder:

```text
izleme.sprint_closures
  sprint_id    bigint primary key references ortak.sprints(id)  -- sprint başına bir kayıt
  closed_at    timestamptz not null                              -- kapanış zamanı
  import_id    uuid not null references izleme.import_log(id)    -- kapanıştaki snapshot çalışması
  created_at   timestamptz not null default now()
```

- Yalnızca ekleme: `update` ve `delete` RLS ile kapalı. Kaydı senkron yazar, panel yalnızca okur (direktor).
- Panel kaydı ve ilgili `task_snapshots` satırlarını okuyup `kapanisGorunumu()` ile doğrular.
- `task_snapshots`'ta görev adı ve başlangıç tarihi yok (bkz. açık soru 2).

## Açık sorular (Tech Lead / PO)

1. **Kaydı ne tetikler?** Öneri: saatlik senkron (ADR-0005) sprintin bitiş zamanının geçtiği ilk çalışmada kaydı alır. Bu durumda devir, bitişten en az bir senkron sonra yapılmalı; aksi halde devredilen görev kayıtta görünmez.
2. **Ad ve başlangıç tarihi:** `task_snapshots`'ta `name` ve `start_at` yok. Bu iki alan snapshot'a mı eklenmeli, yoksa `izleme.tasks`'tan güncel haliyle mi okunmalı? (Bitiş tarihi için de `due_date` mi `due_at` mı kullanılacağı netleşmeli.)
3. **Görevin sprintle eşleşmesi:** `sprint_list_id` = `ortak.sprints.clickup_list_id` eşleşmesi PO kararıyla netleşecek (plan durumu kuralındaki açık soruyla aynı).
4. **Epic bazlı gösterim:** Bu belgenin "Kapsam" bölümü epic bazlı gösterimin kapsamdan çıktığını söylüyor; T-45.2 kartı ise epic'ler üzerinden üç grup istiyor. Ekran kartı ve PO'nun 8 Aralık 22:07 düzenini izliyor (epic satırları, kartlar açılır); ekip × sayılar da duruyor. Hangisi geçerli, PO teyidi gerekiyor.
