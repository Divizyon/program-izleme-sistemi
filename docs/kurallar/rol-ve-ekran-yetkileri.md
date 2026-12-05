# Ortak rol ve ekran yetkileri

- **Task:** [CU-z8r3fe99f7 · 005 · T-21.0 · Ortak rol ve ekran yetkilerini yaz](https://app.clickup.com/t/z8r3fe99f7)
- **Kullanan story'ler:** US-21, 22, 23, 27, 30, 31 (US-20 ekranı da matriste); US-1 CSV yükleme ekranı (T-1.4, AC-01.7)
- **Karşıladığı AC'ler:** AC-21.3, AC-23.2, AC-23.3, AC-27.3, AC-30.3
- **Dayanak:** Ortak Kararlar, Kural 2, 5 ve 6 · [ADR-0007](../../ADR.md) (davetli giriş, rol `users.kullanici_rol`'den) · [ADR-0016](../../ADR.md) (RLS + sunucuda rol kontrolü)
- **Kod:** [`lib/yetki.ts`](../../lib/yetki.ts) · testler: [`lib/yetki.test.ts`](../../lib/yetki.test.ts)
- **Durum:** PO ve Tech Lead onayı bekliyor

Bir ekran "kim görebilir?" sorusunu kendi içinde cevaplamaz; bu matrisi kullanır.

## Kurallar

| Kural   | Metin                                                              |
| ------- | ------------------------------------------------------------------ |
| Kural 2 | Program İzleme'ye yalnızca program ekibi ve Direktörlük girer.     |
| Kural 5 | Kişiye ait veri yalnızca program ekibine ve ilgili mentora açılır. |
| Kural 6 | Direktörlük yalnızca toplu sonucu görür.                           |

Bireysel ekranlara yetkisiz erişim **403** döner.

## Roller

Rol, `users.kullanici_rol` tablosundan okunur; token'a yazılmaz. Kod bu değerleri tanır:

| Değer           | Kim                           | Program İzleme'ye girer mi?   |
| --------------- | ----------------------------- | ----------------------------- |
| `program_ekibi` | Program ekibi                 | Evet                          |
| `direktorluk`   | Direktörlük                   | Evet, yalnızca toplu ekranlar |
| `mentor`        | Mentor                        | Hayır (Kural 2)               |
| başka her değer | Katılımcı, rolü olmayan hesap | Hayır                         |

Bilinmeyen, boş ya da farklı yazılmış değer rol sayılmaz: şüphede yetki kapalı kalır.

## Veri türü

- **Toplu:** ekip, squad ya da program düzeyinde sonuç. Kişi adı, kişi bazlı sayı ve kişi bazlı uyarı **içermez**.
- **Bireysel:** bir katılımcıya ait herhangi bir değer içerir (ad, oran, gün listesi, uyarı, değişim).

Bir ekranda tek bir bireysel alan varsa ekran bireyseldir.

## Matris

✓ açılır · ✗ 403

| Ekran                                    | Story | Veri     | Program ekibi | Direktörlük | Mentor | Rolü yok |
| ---------------------------------------- | ----- | -------- | :-----------: | :---------: | :----: | :------: |
| Ekip özet tablosu                        | US-20 | Toplu    |       ✓       |      ✓      |   ✗    |    ✗     |
| Katılımcı devam listesi                  | US-21 | Bireysel |       ✓       |      ✗      |   ✗    |    ✗     |
| Katılımcının program günü detayı         | US-22 | Bireysel |       ✓       |      ✗      |   ✗    |    ✗     |
| Program geneli ve squad bazlı toplu oran | US-23 | Toplu    |       ✓       |      ✓      |   ✗    |    ✗     |
| Kritik devamsız katılımcılar             | US-27 | Bireysel |       ✓       |      ✗      |   ✗    |    ✗     |
| Haftalık ortalama devam grafiği          | US-30 | Toplu    |       ✓       |      ✓      |   ✗    |    ✗     |
| Ekiplerin haftalık değişimi              | US-31 | Toplu    |       ✓       |      ✓      |   ✗    |    ✗     |
| Katılımcıların haftalık değişimi         | US-31 | Bireysel |       ✓       |      ✗      |   ✗    |    ✗     |
| CSV ile toplu katılım yükleme            | US-1  | Bireysel |       ✓       |      ✗      |   ✗    |    ✗     |

Kişisel veri (Kural 5) ekrandan bağımsız olarak şöyle sorulur: program ekibi herkesi görür, mentor yalnızca kendi mentee'sini görür, Direktörlük kimseyi görmez. Bugün mentor Program İzleme'ye giremediği için bu yalnızca kuralın tek kaynağı olsun diye kodda var (`kisiselVeriyiGorebilir`).

## Erişim sonucu

| Durum                                      | Sonuç                                         |
| ------------------------------------------ | --------------------------------------------- |
| Oturum yok                                 | 401 · giriş ekranına yönlendirilir            |
| Oturum var, rol Program İzleme'ye girmiyor | 403 · "erişiminiz yok", adres ne olursa olsun |
| Rol giriyor ama ekran bu role kapalı       | 403 · "403 Yetkisiz Erişim"                   |
| Rol giriyor, adres bilinen bir ekran değil | 404                                           |
| İzin var                                   | 200                                           |

Kontrol iki katmanda yapılır ve biri diğerinin yerine geçmez:

1. **Sunucuda:** sayfa ve servis, `getUser()` ile bulunan kullanıcının rolünü `erisimDurumu()`'na verir; 403'te ekran hiç render edilmez, servis 403 döner. Middleware'de yetki kontrolü yapılmaz.
2. **Veritabanında:** RLS, bireysel satırları Direktörlüğe hiç döndürmez; toplu ekranlar kişi bilgisi içermeyen ayrı görünümden okur (T-23.1).

## Ekran adresleri (öneri)

Ekran rotaları henüz yazılmadı. `lib/yetki.ts`'teki adresler öneridir; rotalar açılırken farklı bir adres seçilirse yalnızca `EKRANLAR` güncellenir.

| Ekran                         | Adres                           |
| ----------------------------- | ------------------------------- |
| Ekip özet tablosu             | `/katilim`                      |
| Katılımcı devam listesi       | `/katilim/katilimcilar`         |
| Katılımcı detayı              | `/katilim/katilimcilar/[id]`    |
| Direktörlük toplu görünümü    | `/katilim/toplu`                |
| Kritik devamsızlık            | `/katilim/kritik`               |
| Haftalık grafik               | `/katilim/haftalik`             |
| Ekip haftalık değişimi        | `/katilim/degisim`              |
| Katılımcı haftalık değişimi   | `/katilim/degisim/katilimcilar` |
| CSV ile toplu katılım yükleme | `/katilim/csv-yukleme`          |

## Tamamlanma koşulları ve testler

| Koşul                                                     | Test (`lib/yetki.test.ts`)                                                 |
| --------------------------------------------------------- | -------------------------------------------------------------------------- |
| Direktörlük rolüyle bireysel katılımcı adresi 403 dönüyor | `erisimDurumu` · "Direktörlük rolüyle bireysel katılımcı adresi 403 döner" |
| Yetkisiz roller Program İzleme'yi açamıyor                | `erisimDurumu` · "yetkisiz roller Program İzleme'yi açamıyor"              |
| Her rol için testi var                                    | `ekraniGorebilir` · rol × ekran matrisinin her hücresi                     |
| Matris yazılı; PO ve Tech Lead onayladı                   | Bu belge · onay bekliyor                                                   |

Sayfa ve servise bağlama (ekranda "403 Yetkisiz Erişim" uyarısı) T-23.2'nin işi; bu PR yalnızca kararı ve testlerini getirir.

## AC düzeltme önerileri

Görevde "AC-21.3, AC-23.2 ve AC-27.3 düzeltilmeli" notu var. Bu matrise göre önerilen düzeltme:

- **AC-21.3** (US-21, katılımcı listesi): Story "Direktör olarak" yazılmış ama liste bireysel. Öneri: "Liste yalnızca program ekibi rolüyle açılır; Direktörlük rolü 403 alır."
- **AC-23.2** (US-23, toplu görünüm): T-23.1'deki nota göre ifade "yer almamalıdır" olmalı. Öneri: "Direktörlük görünümünde kişi adı, bireysel sayı ve kişi bazlı uyarı yer almamalıdır."
- **AC-27.3** (US-27, kritik devamsızlık): Bireysel uyarılar Direktörlüğe açılamaz. Öneri: "Kritik devamsızlık listesi ve mentor bilgisi yalnızca program ekibi rolüyle görünür."

AC metinleri ClickUp'ta olmadığı için öneriler task tanımlarındaki notlardan çıkarıldı; PO'nun asıl metinle karşılaştırması gerekiyor.

## Açık sorular (PO / Tech Lead)

1. **Mentor ve Program İzleme:** Kural 2 mentoru dışarıda bırakıyor, Kural 5 ise kişisel veriyi "ilgili mentora" açıyor; README de mentorları Program İzleme kullanıcısı olarak anıyor. Mentor kendi mentee'leriyle sınırlı olarak Program İzleme'ye girecek mi, yoksa mentee verisini başka bir üründen mi görecek? Bu PR Kural 2'yi esas aldı.
2. **US-21, 22 ve 27'nin rolü:** Bu story'ler "Direktör olarak" yazılmış ama bireysel veri gösteriyor. Rol "Program ekibi olarak" diye mi düzeltilecek?
3. **Rol değerleri:** `program_ekibi`, `direktorluk`, `mentor` adları `users.kullanici_rol`'deki gerçek değerlerle aynı mı? Ortak katman ekibinin şemasıyla eşleştirilmeli.
4. **Hem program ekibi hem Direktörlük olan kişi:** Bir kullanıcının birden çok rolü olabilir mi? Olursa en geniş yetki mi geçerli?
5. **Program ekibi Direktörlük toplu görünümünü açabilir mi?** Matriste açık bırakıldı (toplu veri olduğu için).
