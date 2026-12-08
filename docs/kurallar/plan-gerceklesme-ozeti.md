# Sprint plan / gerçekleşme özeti

- **Task:** [CU-z8r3fe99hn · 054 · T-40.1 · Sprint plan / gerçekleşme özetini göster](https://app.clickup.com/t/z8r3fe99hn)
- **Story:** US-40 · Direktör, sorumlu olduğu programdaki sprintler için bugün itibarıyla kaç epic'in teslim edilmesinin planlandığını ve kaçının tamamlandığını görür; hangi sprintin ayrıntısına bakacağına karar verir.
- **Karşıladığı AC'ler:** AC-40.1, AC-40.2
- **Dayandığı kurallar:** Sprint başlangıç planı (T-41.1, [`sprint-baslangic-plani.md`](sprint-baslangic-plani.md)) · Plan karşılama oranı (T-42.2, [`plan-karsilama-orani.md`](plan-karsilama-orani.md)) · Ortak iş sayım kuralı (T-53.0, [`is-sayim-kurali.md`](is-sayim-kurali.md))
- **Kod:** [`lib/plan-gerceklesme.ts`](../../lib/plan-gerceklesme.ts) · ekran: [`features/plan-ozeti/`](../../features/plan-ozeti/) · testler: [`lib/plan-gerceklesme.test.ts`](../../lib/plan-gerceklesme.test.ts), [`features/plan-ozeti/gorunum.test.ts`](../../features/plan-ozeti/gorunum.test.ts)
- **Adres:** `/program/ozet` · yalnızca Direktörlük (`plan_ozeti`, [`rol-ve-ekran-yetkileri.md`](rol-ve-ekran-yetkileri.md))
- **Durum:** Tech Lead onayı bekliyor

## Kural

Günler Türkiye saatine göre; "bugün" sayfanın açıldığı gündür.

1. **Satırlar:** bugünü kapsayan (başlangıç ≤ bugün ≤ bitiş) her sprint, proje başına bir satır. Proje = kartın ekibi (squad). Ekibi eşleşmemiş kartlar sprintin son satırında `-` olarak görünür.
2. **Hangi kartlar:** sprint başlangıç planındaki kartlardan epic etiketi (`<squad>-eN`) taşıyanlar; başlangıç planı ekranıyla aynı süzme. Her kart bir kez sayılır.
3. **Dört sayı:**
   - **Başlangıçta toplam:** plandaki tüm epic'ler; teslim tarihi olmayanlar da.
   - **Bugüne kadar planlanan:** plandaki ilk teslim tarihi bugün ya da daha önce olanlar.
   - **Tamamlanan:** bunlardan bugün itibarıyla kapanmış olanlar. Kapanma kuralı T-42.2'dekiyle aynıdır (`kapandiMi`): durum `CLOSED`, kapanış günü bugün ya da daha önce; kapanış tarihi boşsa kapalı sayılır. Yeniden açılan, engelli ve `izleme.tasks`'ta bulunamayan kart kapalı sayılmaz.
   - **Açık:** bugüne kadar planlanan − tamamlanan. Böylece Tamamlanan + Açık = Bugüne kadar planlanan her zaman tutar.
4. **Hedef günü gelmemiş kart** erken kapansa da planlanan ve tamamlanana girmez; yalnızca toplamda görünür.
5. **Tıklama:** her sayı bir bağlantıdır; o sayının kartlarını aynı sayfada listeler (`?liste=<sprint>:<ekip>:<sayı>`). Liste sayıyla aynı fonksiyondan geldiği için kart sayısı her zaman sayıya eşittir. Sprint adı başlangıç planı ekranına (`/program/plan?sprint=…`) gider.

Görev geçmişi (`izleme.task_snapshots`) okunmaz (PO kararı, 6 Aralık).

## Örnek (testlerde var)

Bugün 10 Aralık 2026, tek proje.

| Kart | İlk teslim | Bugün                 | Kapanış   | Planlanan | Tamamlanan |
| ---- | ---------- | --------------------- | --------- | --------- | ---------- |
| U-1  | 8 Aralık   | CLOSED                | 8 Aralık  | Evet      | Evet       |
| U-2  | 9 Aralık   | açık                  | —         | Evet      | Hayır      |
| U-3  | 10 Aralık  | CLOSED                | 10 Aralık | Evet      | Evet       |
| U-4  | 14 Aralık  | CLOSED                | 9 Aralık  | Hayır     | —          |
| U-5  | yok        | açık                  | —         | Hayır     | —          |
| U-6  | 10 Aralık  | `izleme.tasks`'ta yok | —         | Evet      | Hayır      |

Satır: Başlangıçta toplam 6 · Bugüne kadar planlanan 4 · Tamamlanan 2 (U-1, U-3) · Açık 2 (U-2, U-6).

## Boş durumlar

| Durum                               | Metin                                                    |
| ----------------------------------- | -------------------------------------------------------- |
| Bugün süren program yok             | Bugün süren bir program yok.                             |
| Bugünü kapsayan sprint yok          | Bugünü kapsayan sprint yok.                              |
| Plan tablosu kurulmamış             | Başlangıç planı kaydı henüz kurulmadı.                   |
| Sprintin plan kaydı yok             | Başlangıç planı kaydı bulunmuyor (o sprintin satırında)  |
| Plandaki kartlarda epic etiketi yok | Plandaki kartların hiçbirinde epic etiketi yok.          |
| Veri okunamadı                      | Plan verisi okunamadı. Sayfayı yenileyip tekrar deneyin. |

## PO kararları

1. **Satır = sprint × proje; proje = ekip (squad):** sprintler ekiplerce ortak olduğu için her aktif sprint, ekip başına ayrı satırda görünür; "proje adı" `ortak.squads` ekip adıdır (PO kararı, 9 Aralık).
2. **Epic = epic etiketli US kartı:** sayılan kartlar epic etiketi (`<squad>-eN`) taşıyan US kartlarıdır; başlangıç planı ekranıyla aynı (PO kararı, 8 Aralık).

## Açık noktalar (varsayımlar)

1. **Aktif sprint:** tarih aralığı bugünü kapsayan sprint. Sprintin ayrı bir "aktif" alanı yok.
