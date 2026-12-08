# Kart etiketi ayrıştırma

Bir ClickUp kartının hangi squad'a, hangi epic'e ve hangi US'ye ait olduğunu dört squad'da aynı biçimde okumak için yazıldı.

- **Task:** [CU-z8r3feaju5 · 116 · T-42.3 · Kart etiketlerini epic, US ve altyapı olarak ayrıştır](https://app.clickup.com/t/z8r3feaju5)
- **Dayandığı karar:** ClickUp etiket standardı (Selçuk ve Sıla Aktaş, 8 Aralık 2026 12:53; US kodu farkı 13:08)
- **Kod:** [`lib/kart-etiketi.ts`](../../lib/kart-etiketi.ts) · testler: [`lib/kart-etiketi.test.ts`](../../lib/kart-etiketi.test.ts)
- **Kullananlar:** henüz yok. Ekranlara bağlama ayrı işte (T-41.x, T-42.2, T-45.x, T-48.1).
- **Durum:** Tech Lead onayı bekliyor

## Etiket standardı

| Etiket             | Anlamı                                                                              | Örnek                                                   |
| ------------------ | ----------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `<squad>-e<N>`     | Epic                                                                                | `pi-e2`, `gnl-e1`, `mkt-e3`, `d360-e3`                  |
| `<squad>-us-<kod>` | US; noktalı kod `-` ile yazılır                                                     | `pi-us-31`, `gnl-us-2-1`, `mkt-us-2-1`, `d360-us-3-4-6` |
| `altyapi`          | US'si olmayan kart (kurulum, ortam, belge, DevOps)                                  | `altyapi`                                               |
| `pi-epic-N`        | Eski biçim (8 Aralık'ta `pi-eN`'e geçildi); geriye dönük uyum için `pi-eN` ile aynı | `pi-epic-3`                                             |

- Squad kısaltmaları: `pi` (Program İzleme), `gnl` (Günlük), `mkt` (Marketplace), `d360` (360°).
- Feature seviyesi yok.
- Alt görevler etiketlenmez; bağlı oldukları kartın etiketini kullanır.

## Kural

1. **Yazım:** baş/son boşluk ve büyük/küçük harf etkisizdir (`" PI-Epic-2 "` = `pi-epic-2`). Boş etiket yok sayılır.
2. **Epic:** `<squad>-e<N>`. Program İzleme için eski biçim `pi-epic-N` de geriye dönük uyum için epic'tir. Aynı epic iki biçimde de varsa (`pi-epic-3` ve `pi-e3`) çakışma sayılmaz. Geçiş biçimi yalnızca `pi` içindir.
3. **US:** `<squad>-us-<kod>`; kod rakamlar ve `-`'den oluşur. Noktalı kod (`gnl-us-2.1`) standarda girmez.
4. **Squad:** epic ve US etiketinden okunur.
5. **Bilinmeyen etiketler** (`mobil`, `adim-2a`, `teknik_altyapi` …) sonucu etkilemez; kartta yazıldığı gibi `bilinmeyen` listesinde döner.
6. **Sorunlar** (`sorunlar` listesi, sabit sırayla):

   | Sorun              | Ne zaman                                                  | Sonuç          |
   | ------------------ | --------------------------------------------------------- | -------------- |
   | `epic-yok`         | Epic etiketi yok. Yalnızca `altyapi` olan kartta aranmaz. | `epic` boş     |
   | `us-yok`           | Ne US etiketi ne `altyapi` var                            | `us` boş       |
   | `birden-cok-epic`  | Birden çok farklı epic                                    | `epic` boş     |
   | `birden-cok-us`    | Birden çok farklı US                                      | `us` boş       |
   | `birden-cok-squad` | Etiketler birden çok squad'ı gösteriyor                   | `squad` boş    |
   | `altyapi-ve-us`    | `altyapi` ile US birlikte                                 | ikisi de döner |

   `altyapi` ile epic birlikte olabilir; sorun sayılmaz.

7. **Alt görevler değerlendirilmez:** `kartEtiketiniOku()` üst görevi olan kart için `null` döner.

## Örnekler (testlerde var)

| Etiketler                        | squad  | epic | us      | sorunlar             |
| -------------------------------- | ------ | ---- | ------- | -------------------- |
| `pi-epic-3`, `pi-us-42`          | `pi`   | 3    | `42`    | —                    |
| `gnl-e2`, `gnl-us-2-1`, `mobil`  | `gnl`  | 2    | `2-1`   | —                    |
| `d360-e3`, `d360-us-3-4-6`       | `d360` | 3    | `3-4-6` | —                    |
| `altyapi`                        | —      | —    | —       | —                    |
| `mkt-e2`                         | `mkt`  | 2    | —       | `us-yok`             |
| `mkt-e2`, `mkt-e3`, `mkt-us-2-1` | `mkt`  | —    | `2-1`   | `birden-cok-epic`    |
| (etiket yok)                     | —      | —    | —       | `epic-yok`, `us-yok` |

## Veri kaynağı

- Etiketler: `izleme.task_tags (clickup_task_id, tag)`; ClickUp senkronu yazar, direktörün okuma politikası var. Migration gerekmez.
- Okuyan yardımcı bu PR'da yalnızca arayüz olarak var (`GorevEtiketleriniOku`); uygulaması ekrana bağlanırken yazılır. Oturumla okunur ve yalnızca aktif görevler (`izleme.tasks.is_active`) alınır: pasif görevlerin etiket satırları tabloda kalıyor.
- `etiketleriGorevlereGoreTopla()` satırları görev kimliğine göre toplar.

## Açık noktalar

1. **`pi-epic-N` → `pi-eN` geçişi yapıldı (8 Aralık 2026).** ClickUp'ta `pi-epic-*` etiketi kalmadı, `pi-eN` 109 kartta. `pi-epic-N` deseni geriye dönük uyum için kalıyor (`izleme.task_tags`'te eski satırlar olabilir); eski satırlar temizlenince kaldırılabilir.
2. **Epic tanımı:** Sprint başlangıç planındaki `epicMi()` (T-41.1, [`sprint-baslangic-plani.md`](sprint-baslangic-plani.md)) bugün "üst görevi olmayan kart" der ve bu fonksiyonu kullanmaz. "Kart bazında plan" önerisi PO'da; karar gelince `epicMi()`'nin bu fonksiyona bağlanıp bağlanmayacağı belirlenir.
3. **US kodundaki baştaki sıfır** (`pi-us-031`) olduğu gibi kalır; `31` ile aynı sayılmaz. Standartta baştaki sıfır yok.
