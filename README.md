# 📊 Program İzleme Sistemi

> **Divizyon x Zerotoone Yazılım Geliştirme Programı** kapsamında oluşturulmuştur.

Program İzleme, katılımcıların günlük kayıtlarından ve 360° değerlendirmelerinden katılım, gelişim, üretim ve program sağlığını gösteren bir **karar destek panosudur**. Faaliyetleri değil, oluşturdukları değeri gösterir. Program ekibi ve mentorlar katılımcıların durumunu izlemek ve zamanında destek vermek için kullanır.

Mimari, kararlar ve çalışma akışının ayrıntısı **[dev docs](https://claude.ai/artifact/FeZmzLWJyJkhu2xKmgCvsT)**'ta durur.

## Teknolojiler

[Next.js 16](https://nextjs.org) (App Router) · React 19 · TypeScript · Tailwind CSS 4 · [Zod](https://zod.dev) · Supabase

## Hızlı başlangıç

Gereken: [nvm](https://github.com/nvm-sh/nvm) (Windows'ta [nvm-windows](https://github.com/coreybutler/nvm-windows)) ve Git.

```bash
# 1. Repoyu klonla ve dev dalına geç
git clone https://github.com/Divizyon/program-izleme-sistemi.git
cd program-izleme-sistemi
git switch dev

# 2. .nvmrc'deki Node sürümünü kullan
nvm install
nvm use

# 3. Bağımlılıkları package-lock.json'daki sürümleriyle kur
npm ci

# 4. Ortam değişkenlerini oluştur
cp .env.example .env.local

# 5. Geliştirme sunucusunu başlat
npm run dev
```

Sonra <http://localhost:3000> adresini aç.

> **nvm-windows notu:** `nvm install` ve `nvm use` `.nvmrc`'yi okumaz; sürümü elle ver: `nvm install 26` ve `nvm use 26`.

### Ortam değişkenleri

`.env.local` içindeki değerleri doldur. Değişkenlerin listesi ve açıklaması [`.env.example`](.env.example)'da:

| Değişken                               | Nereden alınır                                                   |
| -------------------------------------- | ---------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | Supabase dev projesi, TL'den                                     |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase dev projesi, TL'den                                     |
| `SUPABASE_SECRET_KEY`                  | Geliştiricilere verilmez; yerelde boş bırak                      |
| `MARKETPLACE_SITE_URL`                 | Marketplace sitesinin kök adresi; boşsa marketplace.divizyon.dev |

Eksik ya da hatalı bir değişken varsa `npm run dev` ve `npm run build`, değişkenin adını söyleyen bir hatayla durur ([`lib/env.ts`](lib/env.ts)).

`.env.local` git'e girmez. **Gerçek bir değeri asla repoya, `.env.example`'a, PR'a ya da ekran görüntüsüne koyma.** Sızarsa ne yapılacağı [SECURITY.md](SECURITY.md)'de.

## Komutlar

| Komut                  | Ne yapar                                                 |
| ---------------------- | -------------------------------------------------------- |
| `npm run dev`          | Geliştirme sunucusunu başlatır (<http://localhost:3000>) |
| `npm run build`        | Üretim derlemesi alır                                    |
| `npm run lint`         | ESLint ile kodu denetler                                 |
| `npm run format`       | Prettier ile bütün dosyaları biçimlendirir               |
| `npm run format:check` | Prettier biçimini denetler                               |
| `npm run typecheck`    | Rota tiplerini üretir ve TypeScript tip kontrolü yapar   |
| `npm test`             | Vitest birim testlerini çalıştırır                       |
| `npm run e2e`          | Playwright uçtan uca testlerini çalıştırır               |

### Uçtan uca testler (Playwright)

Playwright yalnızca Chromium kullanır. `npm ci`'dan sonra tarayıcıyı bir kez kur:

```bash
npx playwright install chromium
```

`npm run e2e` uygulamayı o anki koddan kurup (`next build && next start`) 3100 portunda kendisi başlatır (`E2E_PORT` ile değişir); bu yüzden `.env.local` dolu olmalı. Açık bir `npm run dev`'e bağlanmaz; 3100 doluysa açık bir hatayla durur. Testler `e2e/` altında `*.spec.ts` olarak durur.

PR açmadan önce `lint`, `format:check`, `typecheck`, `test`, `build` ve `e2e` yeşil olmalı.

## Klasör düzeni

```
app/            Rotalar, sayfalar ve layout (Next.js App Router)
components/ui/  Paylaşılan arayüz bileşenleri
features/       Özelliğe göre gruplanmış kod
lib/            Ortak yardımcılar (ör. env.ts)
e2e/            Uçtan uca testler
```

## Katkı akışı

1. Dalı `dev`'den aç: `feature/CU-<clickup-id>-<kisa-ad>`
2. Commit mesajlarını Türkçe yaz.
3. PR'ı **`dev`'e** aç; açıklamaya ClickUp task'ının linkini koy.
4. TL onaylayınca squash merge edilir. `main` canlı ortamdır; doğrudan `main`'e PR açılmaz.

Ayrıntılı kurallar [CONTRIBUTING.md](CONTRIBUTING.md)'de. Katkı veren herkes [Davranış Kuralları](CODE_OF_CONDUCT.md)'na uyar.

## Diğer belgeler

| Belge                                    | İçerik                                                          |
| ---------------------------------------- | --------------------------------------------------------------- |
| [AGENTS.md](AGENTS.md)                   | Yapay zekâ kod asistanları için kurallar (Next.js 16 uyarıları) |
| [SECURITY.md](SECURITY.md)               | Güvenlik açığı bildirme ve secret key sızıntısında yapılacaklar |
| [LICENSE](LICENSE)                       | MIT lisans metni                                                |
| [CLAUDE.md](CLAUDE.md)                   | Claude Code'a özel proje notları                                |
| [CONTRIBUTING.md](CONTRIBUTING.md)       | Katkı kuralları ve PR süreci                                    |
| [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) | Davranış kuralları                                              |
| [DESIGN_RULES.md](DESIGN_RULES.md)       | Tasarım kuralları; renk, yazı ve bileşenlerin tek doğru kaynağı |
| [DESIGN.md](DESIGN.md)                   | DESIGN_RULES'un Tailwind token'ları ve kullanım eşlemesi        |
| [ADR.md](ADR.md)                         | Mimari karar kayıtları                                          |

## Lisans

[MIT](LICENSE) © 2026 Divizyon x Zerotoone Yazılım Geliştirme Programı
