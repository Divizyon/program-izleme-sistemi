# Ortak iş sayım kuralı

Bir ekibin sprintinde kaç işin tamamlandığını ve kaç işin beklediğini sayarken herkesin aynı sonucu bulması için yazıldı.

- **Kaynak:** US-53 · T-53.0
- **Karşıladığı AC'ler:** AC-53.2, AC-47.1
- **Bu kuralı kullananlar:** US-47, US-53, US-54, US-55, US-58
- **Kod:** [`lib/is-sayim.ts`](../../lib/is-sayim.ts) · testler: [`lib/is-sayim.test.ts`](../../lib/is-sayim.test.ts)
- **Durum:** Önerildi, Tech Lead onayı bekleniyor

## Kural

1. **Ne sayılır:** Ekibin **aktif sprintinin güncel kapsamındaki** user story (US) kartları. Her kart **bir kez** sayılır.
2. **Tamamlanan:** Durumu `CLOSED` olan kartlar.
3. **Bekleyen:** `CLOSED` dışındaki bütün durumlar. Örneğin `OPEN`, `in progress`, `in review`, `BLOCKED`.
4. **Toplam:** Tamamlanan + bekleyen.
5. **Eksik bilgili kartlar da sayılır.** Sorumlusu ya da tarihi boş olan kart sayıdan düşmez.
6. **Ayrıca sayılmayanlar:**
   - Alt görevler (subtask). Kendi US kartına dahil kabul edilir, ayrı iş sayılmaz.
   - Kabul kriterleri (AC) ve checklist maddeleri.
   - Engeller ("Blocked by" ilişkileri).

## Terimler

> **Öneri:** Bu bölüm ve "Kenar durumları" bölümü görev tanımında yer almıyor; tarafımdan öneri olarak eklendi. Tech Lead onayıyla kesinleşecek.

- **Aktif sprint:** Başlangıç tarihi bugün ya da daha önce olan, bitiş tarihi bugün ya da daha sonra olan sprint.
- **Güncel kapsam:** Sayımın yapıldığı anda sprintte bulunan kartlar. Sprint ortasında eklenen kart sayılır, sprintten çıkarılan kart sayılmaz.

## Örnek (testlerde var)

Bir sprintte 10 US kartı ve bu kartlara bağlı 2 alt görev var. Kartlardan 3'ü `CLOSED`, kalan 7'si başka durumlarda.

|            | Sayı |
| ---------- | ---- |
| Tamamlanan | 3    |
| Bekleyen   | 7    |
| Toplam     | 10   |

2 alt görev sayıya girmez. Toplam 12 değil, 10'dur.

## Kenar durumları

| Durum                                       | Sonuç                                           |
| ------------------------------------------- | ----------------------------------------------- |
| Ekibin aktif sprinti yok                    | Sayı gösterilmez, "Aktif sprint yok" yazar      |
| Aktif sprintte hiç kart yok                 | 0 tamamlanan / 0 bekleyen / 0 toplam            |
| Kart `CLOSED` olduktan sonra yeniden açıldı | Yeni durumuna göre bekleyen sayılır             |
| Kart silindi                                | Sayılmaz                                        |
| Aynı kart veride iki kez geldi              | Bir kez, son gelen durumuyla sayılır            |
| Durum adı küçük harfle geldi (`closed`)     | Büyük/küçük harf fark etmez, tamamlanan sayılır |

## Açık sorular

Tech Lead onayında netleşmesi gerekenler:

1. **Tamamlanma durumunun adı:** Görevde `CLOSED` yazıyor. Dev docs'taki ekip akışında ise son durum `completed` olarak geçiyor. ClickUp listesinde `CLOSED`, `COMPLETED`, `ACCEPTED` ve `REJECTED` durumlarının hepsi var. Bu kurala göre sadece `CLOSED` tamamlanan sayılıyor. `COMPLETED` ve `ACCEPTED` da tamamlanan sayılmalı mı? `REJECTED` kartlar sayıdan çıkarılmalı mı?
2. **Durum sözlüğü:** Bu eşleme ortak ADR-0006 (Durum sözlükleri) kapsamına giriyor olabilir. Kural oraya mı taşınmalı?
3. **Veri kaynağı:** `pizle_*_v1` görünümlerinde ve `users.sprint` tablosunda henüz görev ve durum alanları yok. Sayım hangi görünümden yapılacak?
