# Sızma rehberi

Bir gizli değer sızdığında ne yapılacağı, değer değer. Genel kurallar ve bildirim yolu [SECURITY.md](../../SECURITY.md)'de; bu rehber onun "Secret key sızarsa" bölümünün ayrıntısıdır.

Bu dosya herkese açıktır. Bu yüzden içinde gizli değer, kişi adı, e-posta, hesap adı ya da proje kimliği yoktur; yalnızca roller ve ekranlar vardır. Kimin hangi rolde olduğu ve kimin neye erişimi olduğu, yalnızca Tech Lead ve DevOps'a açık erişim listesindedir.

## Önce bunlar

1. **Tech Lead'e hemen haber verin.** Sızıntıyı fark eden kişi beklemeden bildirir; kimse suçlanmaz. Değeri bildirim mesajına yazmayın, yalnızca nerede göründüğünü yazın.
2. **Zamanı not edin:** değer ne zaman sızdı (commit, mesaj, ekran görüntüsü), ne zaman fark edildi.
3. **Değeri silmek yetmez.** Commit'i geri almak ya da mesajı silmek değeri ortadan kaldırmaz; repo herkese açık olduğu için kopyalanmış olabilir. Sızan her değer, yenilenene kadar ele geçirilmiş sayılır.
4. Aşağıdaki tablodan değeri bulun ve kendi bölümündeki adımları sırayla uygulayın: **yeni değer → yeni değeri kullanan yerler → yeniden deploy → doğrulama → eski değerin iptali → kayıt.** Eski değer, yeni değerle çalıştığı doğrulandıktan sonra iptal edilir; böylece uygulama arada durmaz.

## Roller

| Rol                              | Ne yapar                                                                                 |
| -------------------------------- | ---------------------------------------------------------------------------------------- |
| Tech Lead                        | Sızıntıyı yönetir, yenilemeye karar verir, kaydı tutar                                   |
| DevOps                           | Yenileme adımlarını yürütür; GitHub ortam secret'larını günceller                        |
| Vercel proje yöneticisi          | Vercel ortam değişkenlerini ve token'ları yönetir                                        |
| Supabase proje yöneticisi        | Supabase API anahtarlarını, Edge Function secret'larını ve kullanıcı hesaplarını yönetir |
| ClickUp çalışma alanı yöneticisi | ClickUp yönetici anahtarını üretir                                                       |
| Geliştirici                      | Kendi kişisel token'larını yeniler                                                       |

## Hangi değer nerede?

| Değer                                                         | Nerede durur                                                 | Kim yeniler                                 | Sızarsa                                                                             |
| ------------------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------- | ----------------------------------------------------------------------------------- |
| Supabase secret key (Production)                              | Vercel, Production ortam değişkeni `SUPABASE_SECRET_KEY`     | Supabase ve Vercel proje yöneticisi         | RLS atlanır; anahtarın erişebildiği bütün veri okunup yazılabilir. En kritik değer  |
| Supabase secret key (önizleme)                                | Vercel, Preview ortam değişkeni `SUPABASE_SECRET_KEY`        | Supabase ve Vercel proje yöneticisi         | Önizleme anahtarının erişebildiği veri RLS'siz okunup yazılabilir                   |
| `VERCEL_TOKEN`                                                | GitHub, `onizleme` ortamı                                    | Vercel proje yöneticisi, DevOps             | Vercel'e deploy açılabilir, ortam değişkenleri okunabilir (önizleme anahtarı dahil) |
| ClickUp yönetici anahtarı, senkron anahtarı, webhook secret'ı | `divizyon-veri`: Supabase Edge Function secret'ları ve Vault | Tech Lead, ClickUp çalışma alanı yöneticisi | ClickUp verisi okunup yazılabilir; sahte ClickUp olayı gönderilebilir               |
| Kişisel ClickUp token'ı                                       | Geliştiricinin bilgisayarı                                   | Geliştirici                                 | Kişinin ClickUp yetkileriyle işlem yapılabilir                                      |
| Kişisel GitHub token'ı                                        | Geliştiricinin bilgisayarı                                   | Geliştirici, Tech Lead                      | Kişinin repo yetkileriyle push, PR, ayar değişikliği                                |
| E2E test hesabı parolaları                                    | E2E çalıştıranın `.env.local`'ı                              | Hesap sahibi, Supabase proje yöneticisi     | Hesabın rolüyle uygulamaya girilebilir                                              |

`NEXT_PUBLIC_SUPABASE_URL` ve `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` gizli değildir; tarayıcıya zaten gider. `VERCEL_ORG_ID` ve `VERCEL_PROJECT_ID` de gizli değildir, yenilenmez; yalnızca düzen için secret olarak durur.

## Supabase secret key (Production)

Ortak veritabanında her uygulamanın kendi anahtarı vardır; yalnızca Program İzleme'nin anahtarı yenilenir.

1. **Yeni anahtar (Supabase proje yöneticisi):** Supabase → Project Settings → API Keys → Secret keys → yeni bir secret key oluşturulur. Adı uygulamayı ve ortamı belirtir. Eski anahtar henüz silinmez.
2. **Yeni değer (Vercel proje yöneticisi):** Vercel → proje → Settings → Environment Variables → `SUPABASE_SECRET_KEY`, yalnızca **Production** satırı yeni değerle güncellenir. Değer başka bir yere (sohbet, not, dosya) yazılmaz.
3. **Yeniden deploy:** Vercel → Deployments → son Production deployment'ı → Redeploy. Ortam değişkeni yeni deploy'a kadar etkili olmaz.
4. **Doğrulama:** Canlı sitede Direktörlük rolüyle `/kaynak-durumu` açılır; kaynaklar okunuyorsa yeni anahtar çalışıyordur.
5. **Eski anahtarın iptali (Supabase proje yöneticisi):** API Keys ekranında sızan anahtar silinir.
6. **İz sürme:** Supabase → Logs → API'de sızma ile iptal arasındaki istekler gözden geçirilir; beklenmeyen bir yazma varsa Tech Lead'e bildirilir.

## Supabase secret key (önizleme)

Production adımlarının aynısı, şu farklarla:

- 2. adımda Vercel'de **Preview** satırı güncellenir (bütün Preview dalları; dala kısıtlanmaz, çünkü `vercel pull` dala kısıtlı değişkeni çekmez).
- 3. adımda `dev` dalının son deployment'ı yeniden deploy edilir; `dev` Vercel'de Preview sayılır. Birleşik önizleme bir sonraki çalışmasında yeni değeri kendisi çeker.
- 4. adımda doğrulama dev sitesinde yapılır.

Production ve önizleme anahtarı birbirinin yerine kullanılmaz; biri sızınca diğeri etkilenmez.

## `VERCEL_TOKEN`

Bu token Vercel'den ortam değişkenlerini okuyabildiği için **token sızdıysa önizleme Supabase anahtarı da sızmış sayılır** ve yukarıdaki adımlarla o da yenilenir.

1. **Eski token'ın iptali (Vercel proje yöneticisi):** Vercel → Account Settings → Tokens → sızan token silinir. Token yalnızca birleşik önizlemede kullanıldığı için önce iptal etmek uygulamayı durdurmaz.
2. **Yeni token:** Aynı ekranda yeni token üretilir; kapsamı yalnızca ilgili takım, son kullanma tarihi olan bir süre seçilir.
3. **Yeni değer (DevOps ya da Tech Lead):** GitHub → repo → Settings → Environments → `onizleme` → `VERCEL_TOKEN` güncellenir. Repo düzeyinde secret açılmaz.
4. **Doğrulama:** Bir sonraki birleşik önizleme başarıyla açılır. Birleşik önizlemeyi insan başlatır.
5. **İz sürme:** Vercel → Deployments ve proje ayarlarının geçmişinde, sızma ile iptal arasında beklenmeyen bir deploy ya da ortam değişkeni değişikliği aranır.
6. Önizleme Supabase anahtarı yenilenir (yukarıda).

## ClickUp yönetici anahtarı, senkron anahtarı ve webhook secret'ı

Bu değerler bu repoda değil, `divizyon-veri`'de durur: Supabase Edge Function secret'ları (`CLICKUP_API_TOKEN`, `CLICKUP_SENKRON_ANAHTAR`, `CLICKUP_WEBHOOK_SECRET`) ve Vault (`clickup_senkron_url`, `clickup_senkron_anahtar`). Yenileme adımları `divizyon-veri`'deki ClickUp kurulum dokümanındadır (`docs/izleme/clickup-kurulum.md`); burada tekrarlanmaz. Yenilemeyi Tech Lead yürütür; yönetici anahtarını ClickUp çalışma alanı yöneticisi üretir.

Özetle: yönetici anahtarı sızarsa ClickUp'ta iptal edilip yenisi alınır ve secret güncellenir; senkron anahtarı sızarsa yeni rastgele değer hem Edge Function secret'ına hem Vault'a yazılır; webhook secret'ı sızarsa webhook yeniden kaydedilir ve dönen yeni secret girilir. Her üçünde de ilgili Edge Function yeniden deploy edilir ve bir saatlik eşitleme ile bir webhook olayının aktarım log'una düştüğü kontrol edilir.

## Kişisel ClickUp token'ı

Geliştiricilerin dal ve PR'a göre kart durumunu değiştiren hook'u kişinin kendi ClickUp token'ını kullanır; token kişinin bilgisayarında, repo dışında durur.

1. Kişi ClickUp → Settings → Apps → API Token → Regenerate ile eski token'ı geçersiz kılar.
2. Yeni token'ı yalnızca kendi bilgisayarındaki token dosyasına yazar.
3. Ekipten ayrılan kişi de aynı gün token'ını yeniler ya da çalışma alanından çıkarılır.

## Kişisel GitHub token'ı

1. Kişi GitHub → Settings → Developer settings → token'ı siler; `gh` oturumu kullanıyorsa `gh auth logout` ile çıkıp yeniden girer.
2. Tech Lead, sızma ile iptal arasında repoya yapılan push'ları, açılan ve merge edilen PR'ları, Actions çalışmalarını ve (token admin yetkiliyse) kural seti ile ayar değişikliklerini kontrol eder.
3. Beklenmeyen bir değişiklik varsa geri alınır ve kayda düşülür.

## E2E test hesabı parolaları

`E2E_DIREKTOR_PAROLA` ve `E2E_ROLSUZ_PAROLA` yalnızca uçtan uca testleri çalıştıranın `.env.local`'ında durur; CI'da kullanılmaz.

1. Hesap sahibi uygulamada parolasını değiştirir ya da Supabase proje yöneticisi Authentication ekranından parolayı sıfırlar ve hesabın açık oturumlarını kapatır.
2. Yeni parola testleri çalıştıranlara sohbet kanalı dışında, birebir iletilir.
3. Hesabın sızma ile değişiklik arasındaki girişleri Authentication kayıtlarından kontrol edilir.

> Bugün Direktörlük test hesabı olarak gerçek bir kişinin dev hesabı kullanılıyor; parolası sızarsa o kişinin hesabı etkilenir. Yalnızca test için açılmış ayrı bir hesaba geçilecek (Selçuk, 13 Aralık).

## Kayıt

Her yenilemeden sonra Tech Lead ilgili ClickUp kartına şunları yazar: ne sızdı (değer değil, adı), nerede göründü, ne zaman sızdı, ne zaman fark edildi, ne zaman yenilendi, iz sürmede bir şey bulundu mu. GitHub secret scanning uyarısı varsa "Revoked" olarak kapatılır.
