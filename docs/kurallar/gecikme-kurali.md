# Ortak gecikme kuralı

- **Task:** [CU-z8r3fe99f8 · 006 · T-47.0 · Ortak gecikme kuralını yaz](https://app.clickup.com/t/1100340000034725/z8r3fe99f8)
- **Kullanan story'ler:** US-42, US-47, US-50, US-51, US-55
- **Karşıladığı AC'ler:** AC-47.2, AC-50.1
- **Dayandığı kural:** Ortak iş sayım kuralı (T-53.0, CLOSED tanımı)
- **Kod:** [`lib/gecikme.ts`](../../lib/gecikme.ts) · testler: [`lib/gecikme.test.ts`](../../lib/gecikme.test.ts)
- **Durum:** Tech Lead onayı bekliyor

Bir kartın gecikip gecikmediğini gösteren her ekran bu kuralı kullanır; gecikmeyi kendi içinde ayrıca hesaplamaz.

## Kural

1. **Hedef günü geçmiş** ve durumu **CLOSED olmayan** kart gecikmiştir.
2. **Gecikme süresi** = bugün − hedef gün, **gün** olarak.
3. Günler projenin yerel takvimine, **Europe/Istanbul** saatine göre hesaplanır. Saat önemli değildir, yalnızca gün karşılaştırılır.
4. Hedef günü **bugün** olan kart gecikmemiştir. Gecikme ertesi gün başlar.
5. CLOSED kart hiçbir zaman gecikmiş sayılmaz. CLOSED tanımı iş sayım kuralıyla aynıdır (büyük/küçük harf fark etmez); CLOSED dışındaki bütün durumlar açıktır.
6. **Açık engel kuralı değiştirmez.** Engellenmiş (BLOCKED) kart da hedef günü geçmişse gecikmiştir.
7. _(Öneri)_ **Hedef tarihi olmayan** açık kart için gecikme hesaplanmaz; sonuç `tarih_yok` olur. Bu kartlar "Veri eksik" durumunda değerlendirilir (T-48.1).

> **Öneri olarak işaretlenen:** Görev tanımında hedef tarihi eksik kart için kural yok. 7. madde tarafımdan öneri olarak eklendi; Tech Lead onayıyla kesinleşecek.

## Gösterim

| Sonuç      | Metin            |
| ---------- | ---------------- |
| Gecikmiş   | `3 gün gecikmiş` |
| Gecikmemiş | `Gecikmemiş`     |
| Tarih yok  | gösterilmez      |

## Örnekler (testlerde var)

Bugün: 10 Aralık 2026

| Kart durumu | Hedef tarih | Sonuç            |
| ----------- | ----------- | ---------------- |
| açık        | 9 Aralık    | `1 gün gecikmiş` |
| açık        | 10 Aralık   | `Gecikmemiş`     |
| CLOSED      | 9 Aralık    | `Gecikmemiş`     |
| açık        | 1 Aralık    | `9 gün gecikmiş` |
| BLOCKED     | 9 Aralık    | `1 gün gecikmiş` |
| açık        | yok         | gösterilmez      |

## Açık sorular (Tech Lead / PO)

1. **Hedef tarihi olmayan kart:** `tarih_yok` dönüp "Veri eksik"e bırakmak doğru mu?
2. **Geç kapanmış kart:** Hedef gününden sonra CLOSED olan kart şu an gecikmemiş sayılıyor. Teslim karşılaştırmasında (US-42) "Geç" olarak ayrıca mı gösterilecek? → US-42 teslim etiketlerinde `Geç` olarak gösteriliyor (T-42.1, [`teslim-etiketi.md`](teslim-etiketi.md)); bu kural değişmedi.
3. **Hafta sonu ve tatil:** Gecikme takvim günüyle sayılıyor. İş günü mü sayılmalı?
