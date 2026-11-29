# Katkı Rehberi

Program İzleme'ye katkı vermek istediğin için teşekkürler. Bu sayfa kuralların kısa özetidir; ayrıntıların tek kaynağı dev docs'taki **[Kod akışı ve erişim](https://claude.ai/artifact/FeZmzLWJyJkhu2xKmgCvsT#kod-akisi)** sayfasıdır. İkisi çelişirse dev docs geçerlidir.

Katkı veren herkes [Davranış Kuralları](CODE_OF_CONDUCT.md)'na uymayı kabul eder.

## Başlamadan önce

- Kurulum için [README](README.md)'deki "Hızlı başlangıç" adımlarını izle.
- Her iş bir ClickUp task'ıyla başlar. Task'ı okumadan, ilgili dev docs sayfasına bakmadan koda başlama.
- Bir iş kuralından emin değilsen uydurma; soruyu PR açıklamasına yaz ve TL'yi etiketle.

## Dallar

| Dal                      | Rolü                           | Kim yazar                  |
| ------------------------ | ------------------------------ | -------------------------- |
| `main`                   | Canlı ortam                    | Yalnızca `test`'ten PR ile |
| `test`                   | QA'nın doğruladığı test ortamı | Yalnızca `dev`'den PR ile  |
| `dev`                    | Geliştirme, varsayılan dal     | Task dallarından PR ile    |
| `feature/CU-xxx-kisa-ad` | Bir task'ın çalışma dalı       | Task'ın sahibi             |

Üç ana dal korumalıdır: doğrudan push, force push ve dal silme kapalıdır.

## Adım adım

1. **Dalı `dev`'den aç.** Dal adı `feature/CU-<clickup-id>-<kisa-ad>` biçimindedir. `<clickup-id>`, task'ın adresindeki kimliktir (ör. `feature/CU-z8r3fe7xzc-katki-rehberi`).
   ```bash
   git switch dev && git pull
   git switch -c feature/CU-xxx-kisa-ad
   ```
2. **Çalış ve commit'le.** Commit mesajları **Türkçe** yazılır ve ne yapıldığını söyler (ör. `Davet formuna e-posta doğrulaması eklendi`).
3. **Bir task, bir PR.** Birden çok task'ı aynı PR'a koyma; büyük bir task'ı gerekirse alt task'lara böl.
4. **PR'ı `dev`'e aç.** Hiçbir zaman doğrudan `main`'e ya da `test`'e PR açma.
5. **PR açıklamasını doldur:**
   - Ne yapıldı (kısa özet)
   - ClickUp task'ının linki
   - Nasıl test edildi; [PR test kontrol listesi](docs/qa/pr-test-kontrol-listesi.md)'ne göre
   - Varsa açık sorular
6. **Kontrolleri yeşile çek.** PR açmadan önce yerelde `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test` ve `npm run build` hatasız geçmeli. Kırmızı CI'lı PR merge edilmez.
7. **Onay ve merge.** PR'ı TL ya da TL'nin atadığı reviewer inceler. Merge'ü yalnızca TL yapar (TL yoksa DevOps); `dev`'e **squash merge** edilir.
8. **ClickUp'ı güncelle.** İşe başlayınca task'ı `in progress`, PR açınca `in review` yap; kanıtı (ör. PR linki) task'a yorum olarak ekle. TL merge edince task `completed` olur.

## Güvenlik ve veri

- Gerçek bir secret key'i, token'ı ya da `.env.local` dosyasını asla commit'leme. Sızarsa ne yapılacağı [SECURITY.md](SECURITY.md)'de.
- Repoda gerçek kişi verisi bulunmaz; seed ve test verileri sentetik olmalıdır.
- Güvenlik açıklarını issue olarak değil, [SECURITY.md](SECURITY.md)'deki yoldan bildir.

## Veritabanı değişiklikleri

Tablo, görünüm ya da RLS değişikliği bu repoda yapılmaz. İhtiyacını squad'ımızdaki ortak katman ekibi üyesine ilet; değişiklik `divizyon-veri` reposunda PR olarak açılır.
