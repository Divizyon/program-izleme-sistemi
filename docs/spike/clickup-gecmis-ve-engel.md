# Spike: ClickUp görev geçmişi ve engel verisinin kaynağı

- **Task:** [CU-z8r3fe99f5 · 003 · T-18.1 · ClickUp geçmiş ve engel verisinin kaynağını araştır (spike)](https://app.clickup.com/t/z8r3fe99f5)
- **Story:** US-18-CP · ClickUp görev geçmişi ve engel bilgilerinin alınması
- **Karşıladığı AC'ler:** AC-18.1, 18.3, 18.5, 18.6
- **Tarih:** 4 Aralık 2026 · **Yazan:** Esmanur Polattimur · **Onaylayan:** Tech Lead (onay bekliyor)
- **Etkilediği task'lar:** T-18.2 (geçmiş tablosu), T-18.3 (geçmişi aktarıma ekle), T-18.5 (engel aktarımı)

## Kısa sonuç

| Veri                                      | ClickUp API'den hazır geliyor mu?                                                                    | Nereden alınacak                                                                                    |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Görevin **şu anki** durumu                | Evet (`status`, `status.type`)                                                                       | Saatlik aktarım (ADR-0005)                                                                          |
| Görevin **şu anki** bitiş tarihi          | Evet (`due_date`)                                                                                    | Saatlik aktarım                                                                                     |
| **Durum geçmişi** (eski → yeni, ne zaman) | **Hayır.** Time in Status bu workspace'in planında kapalı; açık olsa bile tam geçiş listesi vermiyor | **Biz yakalayacağız:** aktarımda önceki değerle karşılaştırma (+ öneri: webhook)                    |
| **Bitiş tarihi geçmişi**                  | **Hayır.** REST API'de tarih değişikliği geçmişi yok                                                 | **Biz yakalayacağız:** aktarımda önceki değerle karşılaştırma (+ öneri: webhook)                    |
| **Engel açıklaması**                      | **Hayır.** Listede bu bilgiyi tutan alan yok, engelli görevlerde yorum da yok                        | Listeye özel alan eklenmeli (karar gerekiyor)                                                       |
| **Çözüm sorumlusu**                       | **Hayır.** Aynı sebeple                                                                              | Listeye "kişi" tipi özel alan eklenmeli; kişi `users.harici_kimlik` ile katılımcıya bağlanır (F1.4) |

Özetle, geçmişi ClickUp'tan geriye dönük **alamıyoruz**. Geçmiş, aktarımın ilk çalıştığı andan itibaren bizim tarafımızda birikecek.

## Denenenler ve bulgular

Denemeler 4 Aralık 2026'da "Divizyon x 021" space'indeki **Program İzleme Sistemi** listesinde (`1100340000208627`), ClickUp API v2 üzerinden yapıldı.

### 1. Durum geçmişi: Time in Status

- `GET /task/{task_id}/time_in_status` çağrısı `Time In Status is not available on your plan` hatası verdi.
- Toplu sürüm (`GET /task/bulk_time_in_status/task_ids`) de veri döndürmedi. "Total time in Status" ClickApp'i workspace'te açık değil ve plan buna izin vermiyor.
- **Açılsa bile yetmez:** ClickUp API belgelerine göre bu uç her durum için yalnızca o durumda geçen toplam süreyi ve bir başlangıç zamanını verir; plan izin vermediği için canlı yanıt görülemedi. Bir görev `in progress` → `blocked` → `in progress` giderse iki ayrı geçiş değil, `in progress` için tek bir toplam süre döner. T-18.3'ün "durumu iki kez değişen görev için geçmişte iki satır" koşulu bu veriyle sağlanamaz.

### 2. Bitiş tarihi geçmişi

- ClickUp REST API'de görev aktivitesi ya da alan değişikliği geçmişi veren bir uç yok. Görev yalnızca güncel `due_date` değerini döndürür.
- `date_updated` her alan değişikliğinde güncellenir. Bu yüzden "bitiş tarihi ne zaman değişti" sorusunun cevabı olarak kullanılamaz.

### 3. Engel açıklaması ve çözüm sorumlusu

- Listede, folder'da, space'te ve workspace'te tanımlı tek özel alan **"Geliştirme Alanı"** (Frontend / Backend / DevOps / QA). Engel ya da sorumlu için alan yok.
- Listede `blocked` durumunda **9 görev** var. Örnekler: [Vercel projesini program-izleme reposuna bağla](https://app.clickup.com/t/z8r3fe81q1) ve "Program İzleme reposunu lokalde çalıştır" görevleri. Bunlardan üçünün yorumlarına bakıldı: [z8r3fe81q1](https://app.clickup.com/t/z8r3fe81q1), [z8r3fe81pv](https://app.clickup.com/t/z8r3fe81pv), [z8r3fe81pk](https://app.clickup.com/t/z8r3fe81pk). **Hiçbirinde yorum yok.** Engelin sebebi bugün ClickUp'ta hiçbir yere yazılmıyor.
- `rejected` durumunda görev yok.

### 4. Durum adları ve tipleri (aktarımda dikkat)

Listedeki durumlar ve ClickUp'taki tipleri:

| Durum          | Tip         | Not                                                                                    |
| -------------- | ----------- | -------------------------------------------------------------------------------------- |
| `backlog list` | `open`      |                                                                                        |
| `Open`         | `unstarted` | Büyük harfle başlıyor                                                                  |
| `pendi̇ng`      | `custom`    | **Dikkat:** `i` harfinin üstünde birleşik nokta (U+0307) var; `"pending"` ile eşleşmez |
| `in progress`  | `custom`    |                                                                                        |
| `blocked`      | `custom`    | Küçük harf; story'deki "BLOCKED"                                                       |
| `completed`    | `done`      |                                                                                        |
| `in review`    | `done`      | **Dikkat:** ClickUp bunu "bitti" tipinde sayıyor                                       |
| `rejected`     | `done`      | Story'deki "REJECTED"                                                                  |
| `accepted`     | `done`      |                                                                                        |
| `Closed`       | `closed`    | Büyük harfle başlıyor                                                                  |

**Öneri:** Aktarım durumları adıyla değil, ClickUp durum kimliğiyle (`status.id`, ör. `sc1100340000208627_2PhLgPj8` = blocked) ya da en azından `NFC` + küçük harfe çevrilmiş adla eşleştirsin. Geçmiş tablosu durumun adını ve tipini birlikte saklasın.

### 5. Program ekiplerinin listeleri (ek kontrol, 4 Aralık 2026)

PR #36'nın incelemesinde Tech Lead, senkronun okuyacağı program ekibi listelerinin de kontrol edilmesini istedi. "Divizyon x 021" space'indeki dört liste salt okunur olarak karşılaştırıldı: Günlük (`1100340000208512`), 360° Değerlendirme (`1100340000208511`), Marketplace (`1100340000208626`) ve Program İzleme Sistemi (`1100340000208627`).

**Durum adları listeden listeye farklı:**

| Anlam        | Program İzleme     | Günlük         | 360° Değerlendirme                      | Marketplace   |
| ------------ | ------------------ | -------------- | --------------------------------------- | ------------- |
| Bekleyen iş  | `backlog list`     | `backlog list` | `backlog lıst` (**noktasız ı**, U+0131) | `backlog`     |
| Açık         | `Open`             | `Open`         | `Open`                                  | `Open`        |
| Beklemede    | `pendi̇ng` (U+0307) | **yok**        | `pending`                               | `pending`     |
| Devam ediyor | `in progress`      | `in progress`  | `in progress`                           | `in progress` |
| Engelli      | `blocked`          | `blocked`      | `blocked`                               | **yok**       |
| Tamamlandı   | `completed`        | `completed`    | `complated` (**yazım hatası**)          | `complete`    |
| İncelemede   | `in review`        | `in review`    | `in review`                             | `in review`   |
| Kabul edildi | `accepted`         | `accepted`     | `accepted`                              | `accepted`    |
| Reddedildi   | `rejected`         | `rejected`     | `rejected`                              | `rejected`    |
| Kapalı       | `Closed`           | `Closed`       | `Closed`                                | `Closed`      |

**Durum tipleri de tutarsız.** Program İzleme'de `completed`, `in review`, `rejected` ve `accepted` `done` tipinde. Günlük ve Marketplace'te bunların hepsi `custom`. 360°'ta `Open` ve `pending` `unstarted`, geri kalanı `custom`. Bu yüzden "iş bitti mi?" sorusu ClickUp'ın `status.type` alanından cevaplanamaz.

**Özel alanlar:**

- Program İzleme: "Geliştirme Alanı" (açılır liste)
- Günlük: hiç özel alan yok
- 360°: "Development Area" (İngilizce, seçenekleri farklı)
- Marketplace: "Teknik Liderlik Onayı" (onay kutusu)

Hiçbir listede engel açıklaması ya da çözüm sorumlusu için alan yok.

**Engelli görevler:** Günlük'te 5 `blocked` görev var; 360° ve Marketplace'te `blocked` ya da `rejected` görev yok. Günlük'te bakılan üç engelli görevin ikisinde sebep yorum olarak yazılmış, belli bir kalıpla: `Durum (2 Aralık): …` satırının ardından `Neden: …`. Sebep metninde engelleyen görev de anılıyor (ör. "bkz. T16"). Çözüm sorumlusu hiçbir yorumda yok.

**Bu kontrolün sonuçları:**

1. **Durum sözlüğü gerekiyor.** Her listenin durum kimlikleri (`status.id`) tek bir ortak durum listesine eşlenmeli. Ör. `completed`, `complated` ve `complete` → "Tamamlandı". Bu, dev docs'taki **ADR-0006 · Durum sözlükleri** (Önerildi, PO kararı bekliyor) ile aynı konu; eşleme tablosu orada karara bağlanmalı. Yeni bir durum eklenince eşlemede yoksa aktarım onu "bilinmiyor" diye kaydetmeli, durmamalı.
2. **Marketplace'te `blocked` durumu yok.** Bu listede engel bilgisi (AC-18.5–18.7) hiç oluşmaz. Ya listeye durum eklenmeli ya da bu ekip için AC'nin kapsam dışı olduğu yazılmalı.
3. **Özel alanlar space düzeyinde açılmalı.** Engel açıklaması ve çözüm sorumlusu alanları liste yerine "Divizyon x 021" space'ine eklenirse dört listede de aynı alan kimliğiyle gelir; aktarım dört ayrı alanla uğraşmaz.
4. **Günlük'ün yorum kalıbı geçici bir kaynak olabilir.** Özel alanlar doldurulana kadar `Neden:` ile başlayan son yorum engel açıklaması olarak okunabilir (bkz. "Engel bilgisi için" · B). Diğer listelerde böyle bir alışkanlık henüz yok.
5. **Yazım hataları liste sahiplerine iletilmeli** (`complated`, `backlog lıst`). Düzeltilse bile aktarım ada değil kimliğe baktığı sürece etkilenmez.

## Seçenekler

### Geçmiş için

- **A · Yalnızca saatlik aktarımda karşılaştırma (ADR-0005'te var)**
  - Her aktarımda görevin `status` ve `due_date` değeri bir önceki aktarımdakiyle karşılaştırılır. Fark varsa geçmiş tablosuna satır eklenir; değişim zamanı olarak aktarım zamanı yazılır.
  - \+ Yeni altyapı gerekmez; mevcut `clickup-senkron` Edge Function'ına eklenir.
  - − Değişim zamanı en fazla 1 saat sapar.
  - − Bir saat içinde olan ara geçişler kaybolur (ör. `in progress` → `blocked` → `in progress`).
  - − İlk aktarımdan önceki geçmiş yok.
- **B · ClickUp webhook'u + A yedek olarak**
  - `taskStatusUpdated` ve `taskDueDateUpdated` olayları bir Edge Function'a gelir.
  - ClickUp belgelerine göre olayın `history_items` alanında eski değer, yeni değer, zaman ve değiştiren kişi var. **Bu spike'ta canlı denenmedi:** webhook kurmak workspace'e kalıcı ayar ekler, bunun için önce Tech Lead onayı gerekiyor.
  - Saatlik karşılaştırma, kaçan olayları yakalamak için kalır.
  - \+ Değişim zamanı ve her ara geçiş kaydedilir.
  - − Herkese açık bir uç (Edge Function) ve webhook imzasının doğrulanması gerekir.
  - − Webhook'u bir workspace üyesinin API token'ı kurar.
- **C · ClickUp planını yükseltip Time in Status'u açmak**
  - − Yukarıda anlatıldığı gibi tam geçiş listesi vermiyor, bitiş tarihi geçmişini hiç vermiyor. Tek başına AC'leri karşılamıyor. **Önerilmiyor.**

**Öneri:** Önce **A** ile başlanmalı (T-18.3 doğrudan bunu kurar), **B** ise ayrı bir task olarak eklenmeli. Tam geçiş listesi ve kesin zaman bir AC için şartsa B zorunlu hale gelir.

### İlk doldurma (T-18.3'teki "ilk doldurma T-18.1'de bulunan API ile yapılır")

Geriye dönük geçmiş veren bir API yok. İlk aktarımda her görev için tek satır yazılabilir:

- alan: `durum`, eski değer: boş, yeni değer: o anki durum
- değişim zamanı: görevin oluşturulma zamanı değil, **ilk aktarımın zamanı**

Raporlar bu tarihten önceki durumu "bilinmiyor" göstermeli.

### Engel bilgisi için

- **A · Listeye iki özel alan eklemek (öneri)**
  - "Engel açıklaması" (metin) ve "Çözüm sorumlusu" (kişi).
  - Görev `blocked` ya da `rejected` yapılırken doldurulur.
  - API görevle birlikte `custom_fields` içinde döndürür; aktarımda ek istek gerekmez.
  - "Kişi" alanı ClickUp kullanıcı kimliği verir. Bu kimlik `users.harici_kimlik` (`sistem = 'clickup'`) üzerinden katılımcıya bağlanır.
  - − Alanları bir workspace yöneticisi eklemeli, ekip de doldurmayı alışkanlık haline getirmeli. Boş kalırsa T-18.5'teki gibi alanlar boş aktarılır.
- **B · Yorumdan okumak**
  - Örneğin `Engel:` ile başlayan en son yorum okunur.
  - − Biçim serbest olduğu için kırılgan.
  - − Görev başına ek API isteği gerekir (`GET /task/{id}/comment`).
  - − Bugün engelli görevlerde hiç yorum yok.
- **C · Engel olarak bağlı görevi kullanmak**
  - ClickUp'taki "waiting on" bağımlılığı kullanılır.
  - − Açıklama vermez, yalnızca başka bir görevi gösterir.

## Önerilen veri modeli (T-18.2 ve T-18.5 için girdi)

> Tablolar `divizyon-veri` reposunda migration ile kurulur (ADR-0020). Aşağıdakiler yalnızca öneridir.

```text
program_izleme.gorev_durum_gecmisi
  id, gorev_clickup_id, alan ('durum' | 'bitis_tarihi'),
  eski_deger, yeni_deger, durum_tipi (yalnızca durum için),
  degisim_zamani timestamptz, kaynak ('senkron' | 'webhook' | 'ilk_doldurma'),
  kaydedilme_zamani timestamptz

program_izleme.gorev_engel
  gorev_clickup_id, aciklama (boş olabilir),
  cozum_sorumlusu_katilimci_id (boş olabilir), guncellenme_zamani
```

## Tech Lead'in karar vermesi gerekenler

1. Geçmiş için A ile başlamak ve webhook'u (B) ayrı bir task olarak açmak uygun mu?
2. "Engel açıklaması" ve "Çözüm sorumlusu" özel alanları listeye eklenebilir mi? Ekleme yetkisi kimde?
3. İlk doldurma için "geçmiş, ilk aktarımdan itibaren başlar" kabul ediliyor mu? Bu, AC-18.1 ve 18.3 metnine not olarak eklenmeli.
4. Story'de büyük harfle yazılan `BLOCKED` ve `REJECTED` durumları, listedeki `blocked` ve `rejected` durumlarıyla aynı mı?
5. `in review` durumu ClickUp'ta "bitti" tipinde. Tamamlanma oranı hesaplanırken bitmiş sayılmalı mı?

## Kaynaklar

- ClickUp API v2: Get Task, Get Task's Time in Status, Get Bulk Tasks' Time in Status, Get Task Comments, Get Accessible Custom Fields, Webhooks (`https://clickup.com/api`)
- Dev docs: ADR-0005 (ClickUp senkronu, saatlik Edge Function), ADR-0020 (migration'lar `divizyon-veri`'de)
