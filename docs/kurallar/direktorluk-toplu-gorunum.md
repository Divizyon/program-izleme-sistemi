# Direktörlük toplu katılım görünümü

- **Task:** [CU-z8r3fe99ky · 093 · T-23.1 · Direktörlük toplu katılım görünümünü göster](https://app.clickup.com/t/z8r3fe99ky)
- **Story:** US-23 · **Karşıladığı AC'ler:** AC-23.1, AC-23.2
- **Bağlı olduğu task'lar:** T-20.0 ([ortak devam kuralı](devam-hesaplama.md)), T-21.0 ([rol ve ekran yetkileri](rol-ve-ekran-yetkileri.md))
- **Kod:** [`lib/direktorluk-toplu.ts`](../../lib/direktorluk-toplu.ts) · testler: [`lib/direktorluk-toplu.test.ts`](../../lib/direktorluk-toplu.test.ts)
- **Durum:** Hesap ve doğrulama hazır · görünüm `divizyon-veri`'de, ekran Supabase istemcisi ve rotalar gelince bağlanır

> Direktör olarak, bireysel katılımcı verilerine girmeden program genelindeki ve squad bazındaki toplu devam oranlarını görmek istiyorum. Böylece programın genel sağlığını gizlilik kurallarına uygun şekilde izleyebilirim.

**Squad = ekip.** US-23'teki "squad", US-20'deki ve [ortak devam kuralındaki](devam-hesaplama.md) ekiptir. Ekrandaki başlık görevdeki gibi "Squad Bazlı Toplu Oranlar" kalır; kodda ve görünümde repodaki diğer kurallar gibi "ekip" denir.

## Ekranda ne var

Ekran: `/katilim/toplu` (T-21.0'daki `direktorluk_ozeti`). Direktörlük ve program ekibi açabilir; diğer roller 403 alır.

| Bölüm                         | İçerik                                    | Örnek            |
| ----------------------------- | ----------------------------------------- | ---------------- |
| Program Geneli Ortalama Devam | Tek oran                                  | `%76,7`          |
| Squad Bazlı Toplu Oranlar     | Her ekip için ad ve oran, ada göre sıralı | `Ekip A · %80,0` |

Ekranda **yer almaz:** kişi adı, katılımcı kimliği, kişi bazlı sayı (gün, oran, değişim), kişi bazlı uyarı (kritik, kayıt eksik), katılımcı detayına bağlantı.

## Hesap

Oranlar [ortak devam kuralı](devam-hesaplama.md) ile hesaplanır; ekran oranı kendi içinde ayrıca hesaplamaz.

```
Ekip oranı              = ekibin aktif üyelerinin Katıldı toplamı / paydalarının toplamı × 100
Program geneli ortalama = bütün ekiplerin Katıldı toplamı / bütün ekiplerin payda toplamı × 100
```

- Ekip oranı, US-20'deki ekip ortalamasıyla aynı sayıdır; iki ekranda aynı ekip için farklı oran görünmez.
- Program geneli ortalama **ekip oranlarının ortalaması değildir**; günler üzerinden hesaplanır. Örnek: A ekibi 9/10 (%90), B ekibi 30/60 (%50) → program 39/70 = **%55,7** (oranların ortalaması %70 olurdu).
- Pasif üyeler, eşleşmemiş kayıtlar ve Kayıt eksik günler ortak kuraldaki gibi sayılmaz.
- Payda 0 ise oran **—** gösterilir. Böyle bir ekip program ortalamasını değiştirmez.
- Gösterim: bir ondalık, Türkçe (`%80,0`).

## Görünüm sözleşmesi (öneri · `divizyon-veri`)

Veri, kişi bilgisi içermeyen ayrı bir görünümden okunur. Görünüm bu repoda değil, `divizyon-veri`'de PR ile açılır. Her satır bir ekibin toplamıdır:

| Kolon      | Tip    | Anlamı                                                 |
| ---------- | ------ | ------------------------------------------------------ |
| `ekip_id`  | `text` | Ekip kimliği                                           |
| `ekip_adi` | `text` | Ekranda görünen ad                                     |
| `katildi`  | `int`  | Aktif üyelerin Katıldı günleri toplamı                 |
| `payda`    | `int`  | Aktif üyelerin paydaları toplamı (Katıldı + Katılmadı) |

Kurallar:

- Görünümde katılımcı kimliği, adı ya da kişi bazlı herhangi bir değer **olmaz**; kolonlar yalnızca bunlardır.
- Direktörlük rolü bu görünümü okuyabilir; bireysel tablolara ve görünümlere RLS ile hiç erişemez (T-21.0, Kural 6).
- Hesap, `lib/direktorluk-toplu.ts`'teki `ekipToplami` ile aynı sonucu vermelidir. Bu fonksiyon görünümün referansıdır; testleri ortak devam kuralındaki ekip ortalamasıyla aynı sayımı yaptığını gösterir.

Uygulama tarafında `topluSatirlariDogrula` görünümden gelen satırı **sıkı şemayla** doğrular: tabloda olmayan bir kolon (ör. `katilimci_id`, `ad_soyad`) gelirse ekran açılmaz ve hata döner. Böylece görünüme yanlışlıkla kişi alanı eklenirse veri Direktörlüğe ulaşmaz. Katıldı paydadan büyükse ya da aynı ekip iki kez gelirse de satırlar reddedilir.

## Tamamlanma koşulları

| Koşul                                                                                         | Nerede                                                                                       | Durum                                         |
| --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | --------------------------------------------- |
| Direktörlük girişinde 'Program Geneli Ortalama Devam' ve 'Squad Bazlı Toplu Oranlar' açılıyor | `direktorlukOzeti` testleri · erişim: "toplu görünüm Direktörlüğe açık"                      | ✓ Hesap ve erişim · ekran bağlanmayı bekliyor |
| Ekranda ve görünümde kişi adı, bireysel sayı ve kişi bazlı uyarı yok                          | "çıktıda yalnızca program ve ekip düzeyinde alan var", "kişiye ait … alanı gelirse reddeder" | ✓ · görünümün kendisi `divizyon-veri`'de      |

Ekranın bağlanması için gerekenler: `lib/supabase/server.ts` (sunucu istemcisi), `lib/database.types.ts` ve görünümün kendisi. Sayfa `app/katilim/toplu/page.tsx` olarak açılır, rolü `erisimDurumu()` ile kontrol eder (403 gösterimi T-23.2'de), görünümü okur, `topluSatirlariDogrula` → `direktorlukOzeti` ile ekrana verir.

## AC düzeltmesi

Görevdeki nota göre **AC-23.2** "yer almamalıdır" olarak düzeltilmeli. Öneri (T-21.0 ile aynı): "Direktörlük görünümünde kişi adı, bireysel sayı ve kişi bazlı uyarı yer almamalıdır."

## Açık sorular (PO / Tech Lead)

1. **Küçük ekip:** Aktif üyesi çok az olan bir ekibin oranı fiilen kişiyi gösterir (1 üyeli ekip = bireysel oran). Bir alt sınır (ör. 3 üyeden azsa oran yerine "—") gerekli mi? Kural olmadığı için bu PR sınır koymadı.
2. **Program ortalamasının yöntemi:** Günler üzerinden toplam (bu PR) mı, ekip oranlarının ortalaması mı? Ekipler farklı büyüklükteyse sonuç farklıdır.
3. **İki ekipte olan katılımcı:** Bir katılımcı aynı anda iki ekipte olabilir mi? Olursa program toplamında iki kez sayılır.
4. **Görünümün adı ve şeması:** `pizle_*_v1` öneki başka ürünün verisi içindir. Bu görünüm Günlük verisinden türüyor; adı `pizle_katilim_toplu_v1` mi, yoksa `program_izleme` şemasında ayrı bir ad mı olmalı?
5. **Tarih aralığı:** Oran programın başından bugüne mi, yoksa seçilen bir haftaya/sprinte göre mi? Görevde filtre yok; bu PR programın başından bugüne aldı.
