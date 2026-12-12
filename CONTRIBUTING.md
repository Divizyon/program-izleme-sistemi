# Katkı Rehberi

Program İzleme'ye katkı vermek istediğin için teşekkürler. Bu sayfa kuralların kısa özetidir; ayrıntıların tek kaynağı dev docs'taki **[Kod akışı ve erişim](https://claude.ai/artifact/FeZmzLWJyJkhu2xKmgCvsT#kod-akisi)** sayfasıdır. İkisi çelişirse dev docs geçerlidir.

Katkı veren herkes [Davranış Kuralları](CODE_OF_CONDUCT.md)'na uymayı kabul eder.

## Başlamadan önce

- Kurulum için [README](README.md)'deki "Hızlı başlangıç" adımlarını izle.
- Her iş bir ClickUp task'ıyla başlar. Task'ı okumadan, ilgili dev docs sayfasına bakmadan koda başlama.
- Bir iş kuralından emin değilsen uydurma; soruyu PR açıklamasına yaz ve TL'yi etiketle.

## Dallar

| Dal                      | Rolü                       | Kim yazar                           |
| ------------------------ | -------------------------- | ----------------------------------- |
| `main`                   | Canlı ortam                | `dev`'den; geçiş kuralı konuşulacak |
| `dev`                    | Geliştirme, varsayılan dal | Task dallarından PR ile             |
| `feature/CU-xxx-kisa-ad` | Bir task'ın çalışma dalı   | Task'ın sahibi                      |

Ayrı bir test dalı yoktur: test, `dev`'e açılan PR'da yapılır. İki ana dal (`main`, `dev`) korumalıdır: doğrudan push, force push ve dal silme kapalıdır.

## Adım adım

1. **Dalı `dev`'den aç.** Dal adı `feature/CU-<clickup-id>-<kisa-ad>` biçimindedir. `<clickup-id>`, task'ın adresindeki kimliktir (ör. `feature/CU-z8r3fe7xzc-katki-rehberi`).
   ```bash
   git switch dev && git pull
   git switch -c feature/CU-xxx-kisa-ad
   ```
2. **Çalış ve commit'le.** Commit mesajları **Türkçe** yazılır ve ne yapıldığını söyler (ör. `Davet formuna e-posta doğrulaması eklendi`).
3. **Bir task, bir PR.** Birden çok task'ı aynı PR'a koyma; büyük bir task'ı gerekirse alt task'lara böl.
4. **PR'ı `dev`'e aç.** Hiçbir zaman doğrudan `main`'e PR açma. PR başlığı `CU-<clickup-id> · <Türkçe özet>` biçimindedir; squash merge'de `dev`'deki commit mesajı olur.
5. **PR şablonunu doldur.** PR açınca [şablon](.github/pull_request_template.md) kendiliğinden gelir:
   - Değişiklik (kısa özet)
   - ClickUp task'ının linki
   - Nasıl test edildi; QA için [PR test kontrol listesi](docs/qa/pr-test-kontrol-listesi.md)
   - AI notu (yapay zekâ aracı kullanmadıysan "Kullanılmadı")
   - Ekran görüntüsü (arayüz değişmediyse "Yok")
   - Varsa açık sorular
6. **Kontrolleri yeşile çek.** PR açmadan önce yerelde `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test` ve `npm run build` hatasız geçmeli. Kırmızı CI'lı PR merge edilmez.
7. **Onay ve merge.** Şimdilik yalnızca TL onayı zorunludur; QA, PR'ı önizleme linkinde test edip yorum bırakabilir, QA onayı karar netleşince eklenecek. Yeni commit gelince eski onaylar düşer. Merge'ü yalnızca TL yapar (TL yoksa DevOps); `dev`'e **squash merge** edilir.
8. **ClickUp'ı güncelle.** Durumlar şu sırayla ilerler:

   | Ne zaman                     | Kim         | Durum         |
   | ---------------------------- | ----------- | ------------- |
   | İşe başlayınca (dalı açınca) | Geliştirici | `in progress` |
   | PR'ı açınca                  | Geliştirici | `completed`   |
   | PR'ı incelemeye alınca       | TL          | `in review`   |
   | PR merge edilince            | TL          | `accepted`    |
   | PR reddedilince              | TL          | `rejected`    |

   `completed`, işi bitirip incelemeye sunduğunu gösterir; işin incelendiği ya da kabul edildiği anlamına gelmez. Kabul `accepted`'tır.

   PR açınca kanıtı (PR linki) task'a yorum olarak ekle. Claude Code kullanıyorsan ilk iki adımı ve yorumu hook yapar (aşağıda); TL'nin adımları elle yapılır.

## Claude Code ile ClickUp otomasyonu

Repoda bir Claude Code hook'u var (`.claude/settings.json` → `scripts/claude/clickup-durum.mts`). Claude ile çalışırken:

| Claude'un çalıştırdığı komut                         | ClickUp'ta olan                                      |
| ---------------------------------------------------- | ---------------------------------------------------- |
| `git switch -c` / `git checkout -b feature/CU-xxx-…` | Kart `in progress` olur                              |
| `gh pr create` (dal `feature/CU-xxx-…`)              | Kart `completed` olur, PR linki yorum olarak eklenir |

- Kart **senin kendi ClickUp hesabınla** taşınır. Program İzleme bu geçişi senin adınla ve zamanıyla kaydeder; görevlerin yolculuğu bu kayıttan çıkar.
- Kart yalnızca ileri taşınır: `completed` ya da `in review`'daki bir kart, aynı dal yeniden açılınca `in progress`'e dönmez. TL'nin durumlarına (`in review`, `accepted`, `rejected`) hook dokunmaz.
- Program ekiplerinin listelerinde `completed` farklı yazılmış olabilir (Marketplace `complete`, 360° `complated`); hook bunları da tanır.
- Hook Claude'u hiçbir zaman durdurmaz. Token yoksa ya da ClickUp'a ulaşılamazsa yalnızca kısa bir uyarı gösterir; o durumda kartı elle taşı. Hook en çok 4 istek atar, her biri 5 saniyede zaman aşımına uğrar; hook'un toplam süresi 30 saniyedir.

**Kurulum (bir kez):**

1. ClickUp'ta **Settings → Apps → API Token → Generate** ile kendi kişisel token'ını üret (`pk_` ile başlar). Bu token yalnızca senindir; kimseyle paylaşma, repoya yazma.
2. Token'ı ev klasöründeki `~/.config/divizyon/clickup-token` dosyasına yaz. Dosyada yalnızca token olsun.

   macOS / Linux (token'ı yapıştır, Enter'a bas; ekranda ve komut geçmişinde görünmez):

   ```bash
   mkdir -p ~/.config/divizyon
   read -rs T && printf %s "$T" > ~/.config/divizyon/clickup-token && unset T
   chmod 600 ~/.config/divizyon/clickup-token
   ```

   Windows: `%USERPROFILE%\.config\divizyon\clickup-token` dosyasını oluşturup içine token'ı yaz.

3. Claude Code'u yeniden başlat. Bir sonraki `feature/CU-…` dalında kartın taşındığını gör.

Hook'u istemiyorsan token dosyasını oluşturma; hook her seferinde kartı elle taşımanı hatırlatır.

**Neden dosya:** Claude ayarlarının `env` bloğuna yazılan değer, Claude'un çalıştırdığı her terminal komutunun ortamına geçer. Dosyayı ise yalnızca hook okur; repodaki `.claude/settings.json` Claude'un bu dosyayı okumasını da engeller (`permissions.deny`). Yine de dosya senin kullanıcınla okunabilir: Claude'dan bu dosyayı göstermesini isteme, içeriğini PR'a, issue'ya ya da sohbete yapıştırma. Token sızdığını düşünürsen ClickUp'ta **Settings → Apps → API Token → Regenerate** ile hemen yenile ve dosyaya yenisini yaz.

**Eski kurulum:** Token'ı daha önce Claude ayarlarındaki `env` bloğuna `CLICKUP_KISISEL_TOKEN` olarak yazdıysan hook onu da okur, ama her kart geçişinde dosyaya taşımanı hatırlatır. Dosyayı oluşturduktan sonra `CLICKUP_KISISEL_TOKEN` satırını `settings.json`'dan sil (`CLAUDE_CONFIG_DIR` kullanıyorsan o klasördeki `settings.json`; boşsa `~/.claude/settings.json`) ve Claude Code'u yeniden başlat.

## CI ve Vercel önizlemesi

Takımın Vercel planında günlük deployment hakkı sınırlı ve bütün squad'lar aynı hakkı kullanıyor. Bu yüzden önizleme her push'ta değil, yalnızca gerektiğinde oluşur (T-0.6):

- **CI** (`.github/workflows/ci.yml`) her PR'da (taslak dahil) ve `dev`'e her push'ta lint, format:check, typecheck, test ve build'i çalıştırır. Kırmızı CI'lı PR merge edilmez.
- **Önizleme** (`.github/workflows/onizleme.yml`) yalnızca PR'a **`preview` etiketi eklenince** oluşur. Ekran dosyası değişse de etiket yoksa önizleme açılmaz. Kapsam: `dev`'e açılan `feature/…` ve `hotfix/…` PR'ları ile `dev` → `main` PR'ı; taslak, fork ve Dependabot PR'larında önizleme yoktur.
- Önizleme isteniyorsa (PO ya da QA ekrana bakacaksa) PR'a `preview` etiketini ekle: `gh pr edit <PR_NO> --add-label preview`. İş, PR'ın `Kontroller` işinin yeşil olmasını bekler, Vercel'de tek bir önizleme açar, linki PR'a yorum olarak yazar ve **etiketi kendisi kaldırır**. Yeni commit'ten sonra yeni önizleme istiyorsan etiketi yeniden ekle. Önizleme açılmazsa nedeni (yetki, kırmızı kontrol, kota) aynı yoruma yazılır.
- Etiketi yalnızca repoda yazma yetkisi olanlar ekleyebilir. Yapay zekâ araçları (Claude Code, Cursor vb.) etiketi eklemez ve Vercel'e yükleme yapmaz; komutu yazar, insan çalıştırır.
- **Birleşik önizleme** (`.github/workflows/birlesik-onizleme.yml`): birbirine bağlı birden fazla PR'ı tek önizlemede görmek için Actions → **Birleşik önizleme** → **Run workflow**, PR numaralarını `179,180,181` biçiminde gir. PR'lar dev'in üstünde verilen sırayla birleştirilir (hiçbir dala push edilmez), birleşik kodda tip ve test koşar, adres her PR'a ayrı bir yorum olarak yazılır. Çakışma varsa iş durur ve hangi PR'ın hangi dosyada çakıştığını yazar. Bir çalıştırma bir deployment hakkı harcar.
- **Kota:** Bu repodan son 24 saatte açılan PR önizlemeleri `ONIZLEME_PROJE_SINIRI`'ne (varsayılan 20) ya da takımın bütün deployment'ları `ONIZLEME_TAKIM_SINIRI`'ne (varsayılan 80) ulaştıysa önizleme açılmaz; kalan hak `dev` ve `main` içindir. Sınırlar repo değişkeniyle değişir (Settings → Secrets and variables → Actions → Variables).
- **Güvenlik:** Önizleme `pull_request_target` ile çalışır; çalışan iş akışı PR dalındaki değil, taban daldaki dosyadır, PR'ın kodu GitHub runner'ına alınmaz. Build Vercel'de, PR'ın commit'inden alınır; build kırılırsa önizleme açılmaz. Vercel secret'ları `vercel-onizleme` ortamındadır ve ortam yalnızca `dev` ve `main` dallarında çalışan işlere açılır.
- Build (`npm run build`) istemci paketini gizli anahtar taramasından da geçirir (`check:gizli`); bu hem CI'da hem Vercel'deki her build'de çalışır. `SUPABASE_SECRET_KEY`'in adı, onu okuyan kod ya da (ortamda tanımlıysa) gerçek değeri bulunursa build kırılır.
- Dependabot PR'larında önizleme yoktur. Vercel'in kendi Git entegrasyonu (`vercel.json`) yalnızca `dev` ve `main` için açıktır; `feature/…` dalları Vercel'de kendiliğinden deployment açmaz.

## Uçtan uca testler (e2e)

- `npm run e2e` her çalışmada uygulamayı o anki koddan kurar ve kendi sunucusunu **3100** portunda açar (`next build && next start`; port `E2E_PORT` ile değişir). 3000'deki `npm run dev`'in açık kalabilir, e2e ona bağlanmaz. Testler bitince sunucu kapanır.
- 3100 doluysa testler başlamaz: "3100 dolu: eski bir sunucu açık, kapat." `lsof -i :3100` ile bul, kapat. Dev hesabı testleri için `.env.local`'de `E2E_DIREKTOR_*` dolu olmalı; boşsa o testler atlanır.

## Dal temizliği

- Merge edilen PR'ın dalını GitHub kendisi siler.
- Merge edilmeden kapatılan PR'ın dalını **Dal temizliği** iş akışı (`.github/workflows/dal-temizligi.yml`) siler: her Pazartesi çalışır, PR'ı 7 günden uzun süredir kapalı olan dalları siler. Gecikme, yanlışlıkla kapatılan PR'ı yeniden açmaya zaman bırakır.
- Silinmez: `dev`, `main`, `ekran-goruntuleri/*`; `dali-koru` etiketli PR'ların dalları; fork'tan gelen PR'lar; aynı dalda açık PR varsa; PR kapandıktan sonra dala yeni commit atılmışsa.
- Dalı saklamak istiyorsan PR'a `dali-koru` etiketini ekle.
- Silinen dal, kapalı PR'ın sayfasındaki **Restore branch** düğmesiyle bütün commit'leriyle geri gelir.
- Elle denemek için: Actions → Dal temizliği → Run workflow. `kuru` seçiliyse (varsayılan) hiçbir şey silinmez, silinecekler listelenir.

## Güvenlik ve veri

- Gerçek bir secret key'i, token'ı ya da `.env.local` dosyasını asla commit'leme. Sızarsa ne yapılacağı [SECURITY.md](SECURITY.md)'de.
- Repoda gerçek kişi verisi bulunmaz; seed ve test verileri sentetik olmalıdır.
- Güvenlik açıklarını issue olarak değil, [SECURITY.md](SECURITY.md)'deki yoldan bildir.

## Veritabanı değişiklikleri

Tablo, görünüm ya da RLS değişikliği bu repoda yapılmaz. İhtiyacını squad'ımızdaki ortak katman ekibi üyesine ilet; değişiklik `divizyon-veri` reposunda PR olarak açılır.
