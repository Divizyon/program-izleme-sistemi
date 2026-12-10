# Ortak haftalık değişim kuralı

- **Task:** [CU-z8r3fe99fh · 014 · T-31.0 · Ortak haftalık değişim kuralını yaz](https://app.clickup.com/t/1100340000034725/z8r3fe99fh)
- **Kullanan story'ler:** US-31, US-33, US-34
- **US-33:** sürekli düşüş eğilimi bu kuralın karşılaştırmasını kullanır ([`surekli-dusus.md`](surekli-dusus.md))
- **Karşıladığı AC'ler:** AC-31.3, AC-31.4, AC-34.4, AC-34.5
- **Dayandığı kural:** Ortak devam hesaplama kuralı (T-20.0, `docs/kurallar/devam-hesaplama.md`)
- **Kod:** [`lib/degisim.ts`](../../lib/degisim.ts) · testler: [`lib/degisim.test.ts`](../../lib/degisim.test.ts)
- **Durum:** Tech Lead onayı bekliyor

Devam oranının bir önceki haftaya göre değişimini gösteren her ekran bu kuralı kullanır.

Kullanan ekranlar: ekip özeti (`/katilim`, ekip ortalaması) ve katılımcı devam listesi (`/katilim/katilimcilar`, bireysel oran; T-31.1). Listede değişim seçili tarih aralığından bağımsızdır; iki hafta her zaman bugüne göre belirlenir.

## Kural

```
Değişim = mevcut hafta oranı − önceki hafta oranı   (puan)
```

1. Oranlar ortak devam hesaplama kuralından gelir. Ekip için ekip ortalaması, katılımcı için bireysel oran kullanılır.
2. Hafta **Pazartesi–Pazar**, günler **Türkiye saatine** göredir (devam kuralıyla aynı).
   **Mevcut hafta son biten haftadır** (Tech Lead kararı, 8 Aralık 2026): Değişim = son biten hafta − ondan önceki hafta. Devam eden hafta hesaba girmez; hafta başında az etkinlikle oran yanıltıcı olur. Kod: `karsilastirilanHaftalar(bugun)`.
3. _(Öneri)_ Fark, ekranda gösterilen **bir ondalığa yuvarlanmış** oranlar üzerinden hesaplanır. Böylece kullanıcı ekrandaki iki sayıyı çıkardığında aynı sonucu bulur.
4. Değişim **puan** olarak yazılır, yüzde olarak yazılmaz. %80'den %74'e düşüş **6 puan**dır, %7,5 değildir.
5. **Önceki hafta oranı yoksa** (ilk hafta ya da önceki haftanın verisi yok) değişim gösterilmez, **—** yazılır.
6. _(Öneri)_ **Mevcut hafta oranı yoksa** da **—** yazılır.

> **Öneri olarak işaretlenenler:** Görev tanımında yalnızca formül, düşüş örneği ve ilk hafta için "—" var. _(Öneri)_ ile işaretlenen maddeler ve aşağıdaki artış / değişmedi gösterimleri tarafımdan öneri olarak eklendi; Tech Lead onayıyla kesinleşecek.

## Gösterim

| Durum      | Gösterim            |
| ---------- | ------------------- |
| Düşüş      | `−6 puan, düşüş`    |
| Artış      | `+2,5 puan, artış`  |
| Aynı kaldı | `0 puan, değişmedi` |
| Veri yok   | `—`                 |

- Ondalık ayırıcı virgüldür. Tam sayıysa ondalık yazılmaz (`−6`, `−6,0` değil).
- Düşüşte eksi işareti olarak `−` karakteri kullanılır.

## Örnekler (testlerde var)

| Önceki hafta | Bu hafta | Sonuç               |
| ------------ | -------- | ------------------- |
| %80          | %74      | `−6 puan, düşüş`    |
| %80          | %82,5    | `+2,5 puan, artış`  |
| %80          | %80      | `0 puan, değişmedi` |
| yok          | %74      | `—`                 |

## Açık sorular (Tech Lead / PO)

1. **"Değişmedi" metni:** Görevde sadece düşüş örneği var. Fark 0 olunca `0 puan, değişmedi` yazılıyor. Başka bir ifade mi istenir?
2. **Önceki haftada oran hesaplanamazsa:** Önceki haftanın verisi var ama payda 0 ise (ör. bütün günler Kayıt eksik) oran yoktur. Bu durumda da `—` gösteriliyor. Doğru mu?
3. **Ondalık gösterimi:** Devam oranları `%80,0` gibi her zaman bir ondalıkla gösteriliyor. Görevdeki örneğe uyarak değişimde tam sayılar ondalıksız yazılıyor (`−6 puan`). İkisi aynı biçimde mi olmalı?
4. **Önceki hafta hangi hafta:** Bir önceki takvim haftası mı, yoksa programın bir önceki ders haftası mı (ör. ara tatil haftası atlanacak mı)?
