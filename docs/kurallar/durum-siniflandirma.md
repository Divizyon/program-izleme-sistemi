# Ortak durum sınıflandırma kuralı

- **Task:** [CU-z8r3fe99fg · 013 · T-26.0 · Ortak durum sınıflandırma kuralını yaz](https://app.clickup.com/t/1100340000034725/z8r3fe99fg)
- **Kullanan story'ler:** US-26, US-27, US-28, US-29
- **Karşıladığı AC'ler:** AC-26.1, AC-26.2, AC-26.3, AC-26.4
- **Dayandığı kurallar:** Ortak devam hesaplama kuralı (T-20.0, `docs/kurallar/devam-hesaplama.md`), kritik eşik (T-25.1)
- **Kod:** [`lib/durum.ts`](../../lib/durum.ts) · testler: [`lib/durum.test.ts`](../../lib/durum.test.ts)
- **Durum:** Tech Lead onayı bekliyor
- **Kullanan ekranlar:** Ekip özeti (`/katilim`, T-26.1) · etiket bileşeni [`components/DurumEtiketi.tsx`](../../components/DurumEtiketi.tsx), eşik [`lib/kritik-esik-oku.ts`](../../lib/kritik-esik-oku.ts)

Ekibin devam durumunu (Kritik / Sınırda / Normal) gösteren her ekran bu kuralı kullanır; durumu kendi içinde ayrıca hesaplamaz.

## Girdiler

| Girdi | Kaynağı                                    | Değer                     |
| ----- | ------------------------------------------ | ------------------------- |
| Oran  | Ortak devam hesaplama kuralı (ekip oranı)  | 0–100 arası ya da yok (—) |
| Eşik  | Kritik eşik (T-25.1), Direktörlük belirler | 0–100 arası tam sayı      |

## Kural

- yuvarlanmış oran **<** eşik → **Kritik**
- yuvarlanmış oran **=** eşik → **Sınırda**
- yuvarlanmış oran **>** eşik → **Normal**

1. AC-26.2 netleşene kadar oran **tam sayıya yuvarlanıp** eşikle karşılaştırılır. Eşik zaten tam sayıdır (T-25.1).
2. ,5 **yukarı** yuvarlanır (79,5 → 80).
3. _(Öneri)_ Yuvarlama, ekranda **gösterilen** bir ondalıklı oran üzerinden yapılır. Böylece ekranda %79,5 gören kullanıcı ekibi Sınırda görür, Kritik görmez (haftalık değişim kuralındaki yaklaşımla aynı).
4. _(Öneri)_ **Oran yoksa** (program günü yok ya da bütün günler Kayıt eksik) durum etiketi gösterilmez, oran yerinde **—** yazar. Verisi olmayan ekip Kritik sayılmaz.
5. Eşik değişince durum yeniden hesaplanır; ayrıca saklanmaz.

> **Öneri olarak işaretlenenler:** Görev tanımında yalnızca üç durum, tam sayıya yuvarlama ve 79,4 / 80,2 / 81 örnekleri var. _(Öneri)_ ile işaretlenen maddeler ve aşağıdaki ikonlar tarafımdan öneri olarak eklendi; Tech Lead onayıyla kesinleşecek.

## Gösterim

| Durum    | Metin     | İkon | Renk token'ı  |
| -------- | --------- | ---- | ------------- |
| Kritik   | `Kritik`  | ▼    | `destructive` |
| Sınırda  | `Sınırda` | ●    | `warning`     |
| Normal   | `Normal`  | ✓    | `success`     |
| Veri yok | `—`       | —    | —             |

- Metin **her zaman** gösterilir; renk ve ikon tek başına kullanılmaz (AC-26.4, DESIGN.md).
- Her durumun ikonu farklı bir şekildir; renk ayırt edilemese de etiketler ayrılır.
- Renkler DESIGN.md'deki durum token'larıdır; ham renk kodu kullanılmaz.

## Örnekler (testlerde var)

| Eşik | Oran  | Karşılaştırılan   | Sonuç   |
| ---- | ----- | ----------------- | ------- |
| 80   | 79,4  | 79                | Kritik  |
| 80   | 79,46 | 80 (ekranda 79,5) | Sınırda |
| 80   | 79,5  | 80                | Sınırda |
| 80   | 80    | 80                | Sınırda |
| 80   | 80,2  | 80                | Sınırda |
| 80   | 80,5  | 81                | Normal  |
| 80   | 81    | 81                | Normal  |
| 80   | yok   | —                 | —       |

## Açık sorular (Tech Lead / PO)

1. **,5 durumu:** 79,5 Sınırda, 80,5 Normal çıkıyor. "Tam eşik" bu kadar geniş mi olmalı? AC-26.2 netleşince yuvarlama kalkacak mı?
2. **Ekranda gösterilen orana göre yuvarlama (madde 3):** Ham oran 79,46 iken ekranda %79,5 görünüyor ve ekip Sınırda sayılıyor. Ham oran üzerinden yuvarlansaydı Kritik olurdu. Hangisi istenir?
3. **Veri yoksa:** Oranı olmayan ekipte etiket gösterilmiyor. Ayrı bir "Veri yok" etiketi mi istenir?
4. **Durum adı:** Görevde "Sınırda", DESIGN.md'deki öneri tablosunda "Uyarı" geçiyor. Hangisi kullanılacak? DESIGN.md buna göre güncellensin mi?
5. **AC-26.2 ve AC-26.3:** Görev notunda düzeltilmeleri gerektiği yazıyor. Bu kuralla uyumlu olacak şekilde nasıl değişecekler?
6. **Ortak tasarım Kural 9:** Görev bu kurala bağımlı ama repoda ve ClickUp'ta bulunamadı. İkon ve renk seçimi Kural 9'a göre değişebilir.
