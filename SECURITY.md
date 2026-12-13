# Güvenlik Politikası

Bu politika `Divizyon/program-izleme-sistemi` reposunu ve bu repodan yayımlanan Program İzleme uygulamasını kapsar.

## Güvenlik açığı nasıl bildirilir?

**Güvenlik açıklarını herkese açık bir issue, PR, tartışma ya da sohbet kanalı üzerinden paylaşmayın.** Açık kapatılmadan herkesin görebileceği bir yerde paylaşılırsa kötüye kullanılabilir.

Bunun yerine açığı özel olarak bildirin:

1. Reponun **Security** sekmesine gidin.
2. **Report a vulnerability** düğmesine tıklayın: <https://github.com/Divizyon/program-izleme-sistemi/security/advisories/new>
3. Formu doldurun. Bildiriminiz yalnızca repo yöneticilerine ulaşır.

Bildirimde mümkünse şunlar bulunsun:

- Açığın nerede olduğu (dosya, sayfa ya da uç nokta)
- Adım adım nasıl tekrarlanacağı
- Olası etkisi (hangi veriye erişilebiliyor, kim etkileniyor)
- Varsa önerdiğiniz çözüm

Program ekibindenseniz ayrıca squad'ın Tech Lead'ine de doğrudan haber verin.

## Bildirimden sonra ne olur?

- Bildirim Tech Lead ve DevOps tarafından incelenir.
- Açık doğrulanırsa düzeltme önceliklendirilir; düzeltme yayına alınmadan ayrıntılar herkese açık paylaşılmaz.
- Bildirimi yapan kişiye süreç hakkında bilgi verilir.

## Secret key sızarsa ne yapılır?

Secret key, `service_role` anahtarı, API token'ı ya da benzeri gizli bir değer repoya, bir PR'a, ekran görüntüsüne veya sohbet kanalına düştüyse:

1. **Hemen Tech Lead'e haber verin.** Sızıntıyı fark eden kişi beklemeden bildirir; kimse suçlanmaz.
2. **Anahtar yenilenir (rotate).** Sızan anahtar ilgili serviste (Supabase, Vercel, GitHub vb.) iptal edilir ve yenisi üretilir. Bu işlemi anahtarın sahibi olan rol yapar (Program ekibi ya da DevOps).
3. **Yeni değer güncellenir.** Yeni anahtar yalnızca Vercel ortam değişkenlerine ve GitHub Secrets'a yazılır; repoya, `.env.example`'a ya da koda yazılmaz.
4. **Kayıt düşülür.** Ne sızdı, ne zaman fark edildi, ne zaman yenilendi; Tech Lead ilgili ClickUp task'ına not eder.

> Anahtarı commit'ten silmek ya da dosyayı geri almak **yeterli değildir**. Değer git geçmişinde kalır ve repo herkese açık olduğu için kopyalanmış olabilir. Sızan her anahtar, yenilenene kadar ele geçirilmiş sayılır.

Her gizli değerin nerede durduğu, kimin yenilediği ve adım adım nasıl yenileneceği [Sızma rehberi](docs/guvenlik/sizma-rehberi.md)'ndedir.

## Uyarılar kime gider, kaç günde kapanır?

| Kaynak                                                  | İlk bakan | Karar                                                                                    |
| ------------------------------------------------------- | --------- | ---------------------------------------------------------------------------------------- |
| Özel açık bildirimi (Security → Report a vulnerability) | DevOps    | Tech Lead                                                                                |
| GitHub secret scanning uyarısı                          | DevOps    | Tech Lead; değer hemen [Sızma rehberi](docs/guvenlik/sizma-rehberi.md)'ne göre yenilenir |
| Dependabot uyarıları ve güncelleme PR'ları              | DevOps    | Tech Lead                                                                                |
| Code scanning (OpenSSF Scorecard)                       | DevOps    | Tech Lead                                                                                |
| CI'daki `npm audit` raporu ve Bağımlılık incelemesi     | PR sahibi | PR'ın incelemecisi                                                                       |

DevOps yeni uyarıya bir iş günü içinde bakar: doğrular, önem derecesini belirler ve Tech Lead'e iletir. Kapanma süresi uyarının görüldüğü andan sayılır:

| Önem     | Kapanma süresi       |
| -------- | -------------------- |
| Critical | 2 gün                |
| High     | 7 gün                |
| Medium   | 30 gün               |
| Low      | Bir sonraki uygun PR |

Bilerek kapatılmayan bir uyarı (projeye uymayan bir Scorecard kontrolü gibi) Tech Lead kararıyla, nedeni yazılarak kapatılır. Sızan bir gizli değer önem derecesine bakılmadan hemen yenilenir.

## Erişim

Kimin hangi serviste (GitHub, Vercel, Supabase, ClickUp) hangi yetkiyle olduğu, yalnızca Tech Lead ve DevOps'a açık bir erişim listesinde tutulur; bu repoda yazılmaz. DevOps listeyi her ayın ilk pazartesisi servislerdeki gerçek durumla karşılaştırır ve farkları Tech Lead'e bildirir. Ekipten ayrılan kişinin erişimi aynı gün kaldırılır.

## Önleyici kurallar

- Secret key geliştiricilere verilmez; yalnızca Vercel ve GitHub Secrets'ta durur.
- Repoya yalnızca `.env.example` konur; `.env.local` ve benzeri dosyalar `.gitignore`'dadır.
- GitHub secret scanning ve push protection bu repoda açıktır.
- Dependency graph ve Dependabot uyarıları açıktır; PR'larda Bağımlılık incelemesi high ve üstü açıkta PR'ı kırmızı yapar.
- OpenSSF Scorecard haftada bir ve `dev`'e her push'ta çalışır; sonuçlar Security sekmesindedir.
- Repoda gerçek kişi verisi bulunmaz; seed ve test verileri sentetiktir.
