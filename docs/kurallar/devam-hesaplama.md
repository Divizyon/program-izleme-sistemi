# Ortak devam hesaplama kuralı

- **Task:** [CU-z8r3fe99fa · 008 · T-20.0 · Ortak devam hesaplama kuralını yaz](https://app.clickup.com/t/z8r3fe99fa)
- **Kullanan story'ler:** US-20, 21, 22, 23, 27, 30, 31, 33, 34, 36, 39
- **Karşıladığı AC'ler:** AC-20.4, AC-27.4, AC-27.5, AC-39.1
- **Kod:** [`lib/devam.ts`](../../lib/devam.ts) · testler: [`lib/devam.test.ts`](../../lib/devam.test.ts)
- **Durum:** Dört katılım durumu PO kararıyla eklendi (5 Aralık 2026); Tech Lead onayı bekliyor

Devam oranı gösteren her ekran bu kuralı kullanır; oranı kendi içinde ayrıca hesaplamaz.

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

PO kararı (5 Aralık 2026): katılım durumu dört değer alır. Veritabanındaki kod `izleme.attendance.status` kısıtındaki değerdir.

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
5. **Senkron kaynağı:** "Kaynağın o gün başarılı senkronu" bilgisi hangi tablo ya da görünümden okunacak? `pizle_katilim_v1` sözleşmesinde böyle bir alan henüz yok.
6. **Bugün sayılmalı mı:** Bugün de gerçekleşmiş gün sayılıyor. Kaynağın bugün için başarılı bir senkronu varsa, henüz kaydı girilmemiş katılımcı gün bitmeden Katılmadı görünür. Bugün yalnızca kaydı olanlar için mi sayılmalı, yoksa hesap bir önceki günde mi kesilmeli?
