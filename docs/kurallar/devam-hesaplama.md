# Ortak devam hesaplama kuralı

- **Task:** [CU-z8r3fe99fa · 008 · T-20.0 · Ortak devam hesaplama kuralını yaz](https://app.clickup.com/t/z8r3fe99fa)
- **Kullanan story'ler:** US-20, 21, 22, 23, 27, 30, 31, 33, 34, 36, 39
- **Karşıladığı AC'ler:** AC-20.4, AC-27.4, AC-27.5, AC-39.1
- **Kod:** [`lib/devam.ts`](../../lib/devam.ts) · testler: [`lib/devam.test.ts`](../../lib/devam.test.ts)
- **Durum:** Dört katılım durumu (PO, 5 Aralık 2026). Katılım **etkinlik bazında** (PO Sıla Ergezen, 6 Aralık 2026); kural Selçuk'un 8 Aralık kararıyla etkinlik bazına çevrildi.

Devam oranı gösteren her ekran bu kuralı kullanır; oranı kendi içinde ayrıca hesaplamaz.

> **Hesap divizyon-veri'de, TS karşılığı devre dışı (21 Aralık 2026, Selçuk: ekranlar ham satır okumaz).** Kişi × dönem sayıları `izleme.gunluk_devam_sayilari`'ndan gelir (divizyon-veri#319, `docs/izleme/gunluk-ekran-ozetleri.md`); kural bu belgedekiyle aynıdır. Uygulamada `bireyselEtkinlikDevami` girdide `sayilar` varsa sayıyı oradan alır ([`lib/devam-sayilari.ts`](../../lib/devam-sayilari.ts)); ekranın bütün dönemleri tek çağrıda okunur. Ham satırdan hesap (`katilimiOku`, `satirlariDogrula`, `katilimcilarlaEslestir`, `etkinlikleriCikar`) `@deprecated`; ekranlar çağırmaz, testleri duruyor. Kaldırma kararı Selçuk'ta.

> **Etkinlik bazı (PO, 6 Aralık 2026):** Katılım Program İzleme'de tutulmaz; Dijital Günlük'ten etkinlik bazında okunur (`gunluk.pizle_gunluk_katilim_v1`, K4; okuma `lib/gunluk-katilim.ts`). Devam oranı = katıldığı etkinlik ÷ sayılan etkinlik. Aynı gündeki iki etkinlik ayrı sayılır. Fonksiyonlar: `bireyselEtkinlikDevami`, `ekipEtkinlikDevami`.
>
> **Geçiş:** Program günü bazındaki eski hesap (`bireyselDevam`, `ekipDevami`) yalnızca henüz etkinlik bazına geçmemiş ekranlar için duruyor (katılımcı listesi T-21.1, Direktörlük toplu görünümü T-23.1). Onlar geçince kaldırılır. Yeni kod etkinlik bazındaki fonksiyonları kullanır. Aşağıda "gün" yazan eski anlatım bu geçiş içindir; geçerli kural "Etkinlik bazında hesap" bölümündedir.

## Tanımlar

| Terim                     | Anlamı                                                                                                 |
| ------------------------- | ------------------------------------------------------------------------------------------------------ |
| Program günü              | Programın takviminde yer alan gün.                                                                     |
| Gerçekleşmiş program günü | Hesabın yapıldığı güne kadar (o gün dahil) olan program günü. Gelecekteki günler hiçbir hesaba girmez. |
| Katılım durumu            | Katılımcının o gün için eşleşmiş kaydındaki durum: Katıldı, Katılmadı, Mazeretli ya da Online.         |
| Kayıt eksik               | Katılımcının o gün kaydı yok **ve** kaynağın o gün başarılı senkronu yok.                              |
| Aktif üye                 | Ekipte pasif olmayan katılımcı.                                                                        |
| Eşleşmiş kayıt            | Bir katılımcıya bağlanabilmiş kayıt. Eşleşmemiş kayıt hiçbir hesaba girmez.                            |

## Katılım durumları

PO kararı (5 Aralık 2026): katılım durumu dört değer alır. Kod, Dijital Günlük görünümünün (`gunluk.pizle_gunluk_katilim_v1`) `status` değeridir.

| Durum     | Kod        | Devam oranında | Pay | Payda |
| --------- | ---------- | -------------- | :-: | :---: |
| Katıldı   | `attended` | Katıldı        |  ✓  |   ✓   |
| Online    | `online`   | Katıldı        |  ✓  |   ✓   |
| Katılmadı | `absent`   | Katılmadı      |  ✗  |   ✓   |
| Mazeretli | `excused`  | Katılmadı      |  ✗  |   ✓   |

Aşağıda "Katıldı" ve "Katılmadı" devam oranındaki karşılığı anlatır: Katıldı = Katıldı + Online, Katılmadı = Katılmadı + Mazeretli. Hesap Online ve Mazeretli gün sayısını ayrıca da verir.

## Bir günün sonucu

Her katılımcı ve her gerçekleşmiş program günü için tek bir sonuç vardır:

1. Eşleşmiş kayıt varsa kaydın durumu: **Katıldı**, **Online**, **Katılmadı** ya da **Mazeretli**.
2. Kayıt yoksa ve kaynağın o gün başarılı senkronu varsa: **Katılmadı**.
3. Kayıt yoksa ve kaynağın o gün başarılı senkronu yoksa: **Kayıt eksik**. Bu gün paydaya girmez.

Aynı gün için birden çok kayıt gelirse gün bir kez sayılır; kayıtlardan biri katıldı sayılıyorsa (Katıldı ya da Online) gün katıldı sayılır. Program günü olmayan bir güne ait kayıt hesaba girmez.

## Formüller

**Bireysel oran**

```
Bireysel oran = Katıldı / (gerçekleşmiş program günü − Kayıt eksik) × 100
              = (Katıldı + Online) / (Katıldı + Online + Katılmadı + Mazeretli) × 100
```

**Ekip ortalaması**

```
Ekip ortalaması = aktif üyelerin Katıldı toplamı / aktif üyelerin paydalarının toplamı × 100
```

Kayıt eksik gün yoksa bu, görevdeki tanımın aynısıdır: `Katıldı toplamı / (aktif üye sayısı × program günü) × 100`.

- Pasif üyeler ve eşleşmemiş kayıtlar ne paya ne paydaya girer.
- Ekip ortalaması üyelerin oranlarının ortalaması değildir; günler üzerinden hesaplanır.
- Pay yalnızca paydadaki günlerden geldiği için oran %100'ü geçemez.

**Oran hesaplanamazsa**

Payda 0 ise oran yoktur ve ekranda **—** gösterilir. Örnekler: program günü yok, bütün günler Kayıt eksik, ekipte aktif üye yok.

## Etkinlik bazında hesap

**Tanımlar**

| Terim                 | Anlamı                                                                                                            |
| --------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Etkinlik              | Katılım alınan etkinlik (Günlük). Her etkinliğin günü (Türkiye saati) ve kaynağın senkron bilgisi vardır.         |
| Gerçekleşmiş etkinlik | Günü, hesabın yapıldığı güne kadar (o gün dahil) olan etkinlik. Gelecekteki etkinlikler hiçbir hesaba girmez.     |
| Programa başlama günü | Katılımcının ekibe katıldığı gün (`ortak.squad_members.joined_on`). O günkü etkinlik sayılır, öncekiler sayılmaz. |
| Kayıt eksik           | Katılımcının o etkinlik için kaydı yok **ve** kaynağın o etkinlik için başarılı senkronu yok.                     |

**Bir etkinliğin sonucu** (her katılımcı ve sayılan her etkinlik için):

1. Eşleşmiş kayıt varsa kaydın durumu: **Katıldı**, **Online**, **Katılmadı** ya da **Mazeretli**.
2. Kayıt yoksa ve kaynağın o etkinlik için başarılı senkronu varsa: **Katılmadı**.
3. Kayıt yoksa ve başarılı senkron yoksa: **Kayıt eksik**. Bu etkinlik paydaya girmez.

- Aynı etkinlik için birden çok kayıt gelirse etkinlik bir kez sayılır; biri katıldı sayılıyorsa etkinlik katıldı sayılır.
- Aynı gündeki iki etkinlik ayrı ayrı sayılır.
- Dört değer dışındaki durum ve eşleşmemiş kayıt hesaba girmez.

**Formüller**

```
Bireysel oran   = (Katıldı + Online) / (Katıldı + Online + Katılmadı + Mazeretli) × 100
                  (yalnızca programa başlama gününden sonraki gerçekleşmiş etkinlikler)
Ekip ortalaması = aktif üyelerin Katıldı toplamı / aktif üyelerin paydalarının toplamı × 100
```

Her üye ekip ortalamasına kendi başlangıç gününden sonraki etkinliklerle girer. Payda 0 ise oran yoktur ve **—** gösterilir.

**Örnekler (testlerde var)**

| Durum                                                                                | Hesap   | Sonuç |
| ------------------------------------------------------------------------------------ | ------- | ----- |
| 10 etkinlik: 5 Katıldı, 2 Online, 1 Katılmadı, 1 Mazeretli, 1 Kayıt eksik            | 7 / 9   | %77,8 |
| 6. etkinlikten sonra başlayan, kalan 4 etkinliğin 3'üne katılan                      | 3 / 4   | %75,0 |
| 2 aktif üye: biri 10 etkinliğin 8'ine, diğeri başladıktan sonraki 5'in 4'üne katıldı | 12 / 15 | %80,0 |
| Etkinlik yok                                                                         | —       | —     |

## Hafta ve saat dilimi

- Günler Türkiye saatine (Europe/Istanbul) göre belirlenir. Örneğin UTC 21:30, İstanbul'da ertesi günün 00:30'udur.
- Hafta **Pazartesi–Pazar**dır.

## Gösterim

Oran bir ondalıkla ve Türkçe biçimde gösterilir: `%77,8`, `%80,0`, `%100,0`. Oran yoksa `—` gösterilir.

## Örnekler (testlerde var)

| Durum                                                                         | Hesap   | Sonuç  |
| ----------------------------------------------------------------------------- | ------- | ------ |
| 10 program günü: 7 Katıldı, 2 Katılmadı, 1 Kayıt eksik                        | 7 / 9   | %77,8  |
| 10 program günü: 5 Katıldı, 2 Online, 1 Katılmadı, 1 Mazeretli, 1 Kayıt eksik | 7 / 9   | %77,8  |
| 10 program günü: 9 Katıldı, 1 Mazeretli                                       | 9 / 10  | %90,0  |
| 10 program günü: 10 Online                                                    | 10 / 10 | %100,0 |
| 3 aktif üyeli ekip, 10 gün, toplam 24 Katıldı                                 | 24 / 30 | %80,0  |
| Aynı ekibe pasif bir üye ve eşleşmemiş kayıtlar eklenir                       | 24 / 30 | %80,0  |
| Program günü yok                                                              | —       | —      |

## Açık sorular (Tech Lead / PO)

1. **AC-20.4'ün paydası:** Görevde "AC-20.4 paydası düzeltilmeli" notu var. Bu kural paydayı `aktif üye sayısı × program günü` olarak kullanıyor (Kayıt eksik günler hariç). AC metni de buna göre güncellenmeli.
2. **Kayıt eksik ve ekip ortalaması:** Kayıt eksik günler her üyenin kendi paydasından düşülüyor ve ekip paydası bu paydaların toplamı. Ekip için başka bir yöntem isteniyor mu?
3. **Çelişen kayıtlar:** Aynı katılımcı ve gün için hem katıldı sayılan (Katıldı, Online) hem katılmadı sayılan (Katılmadı, Mazeretli) kayıt gelirse gün katıldı sayılıyor. Günlük'ten gelen veride bu durum olabilir mi, olursa hangisi geçerli olmalı (ör. en son güncellenen)?
4. **Pasif olma tarihi:** Pasif üye bütün hesaplardan çıkarılıyor. Pasif olmadan önceki günleri geçmiş haftaların oranında sayılmalı mı? (`users.ekip_uyelik` tablosundaki `baslangic` / `bitis` aralığı kullanılabilir.)
5. ~~**Senkron kaynağı:**~~ Görünüm ekran açılınca ve "Yenile"de okunur (T-1.1); okuma başarılıysa görünümdeki her etkinliğin senkronu başarılı sayılır (`lib/gunluk-katilim.ts` · `etkinlikleriCikar`). Okuma başarısızsa ekran hata gösterir ve son okunan veri kalır.
6. **Bugün sayılmalı mı:** Bugün de gerçekleşmiş gün sayılıyor. Kaynağın bugün için başarılı bir senkronu varsa, henüz kaydı girilmemiş katılımcı gün bitmeden Katılmadı görünür. Bugün yalnızca kaydı olanlar için mi sayılmalı, yoksa hesap bir önceki günde mi kesilmeli?
