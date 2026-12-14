# AGENTS.md · program-izleme

Bu dosya insanlar ve yapay zekâ araçları için ortak kurallardır. Araca özel notlar (ör. `CLAUDE.md`) bu dosyayı içe aktarır; kuralları kopyalamaz.

## Proje

Program İzleme web uygulaması: program ekibi ve Direktörlük için panel.
Kayıt kapalı; hesaplar davetle açılır.
Mimari ve kararların ayrıntısı [dev docs](https://claude.ai/artifact/FeZmzLWJyJkhu2xKmgCvsT)'ta durur.

## Komutlar

```bash
nvm install && nvm use      # Node 26 (.nvmrc) · nvm-windows: nvm install 26 && nvm use 26
npm ci                      # package-lock.json'daki sürümlerle kurar
cp .env.example .env.local  # değerleri TL'den al; boşken dev, typecheck ve build durur
npm run dev                 # http://localhost:3000
npm run lint
npm run format:check        # düzeltmek için: npm run format
npm run check:tasarim       # DESIGN_RULES denetimi (ham renk, keyfi değer, köşe, odak halkası…)
npm run typecheck
npm run build
npm test                    # Vitest birim testleri · izleme modu: npm run test:watch
npx playwright install chromium  # Playwright tarayıcısı, bir kez
npm run e2e                 # Playwright uçtan uca testleri; güncel koddan build alıp 3100'de kendi sunucusunu açar
```

PR açmadan önce `lint`, `format:check`, `check:tasarim`, `typecheck`, `build`, `test` ve `e2e` yeşil olmalı.

## Kurallar

- Veri Supabase'ten, kullanıcının oturumuyla okunur; yetkiyi RLS verir. Tek istisna başka ürünlerin `pizle_*_v1` görünümleridir (aşağıda).
- Panel sayfalarında sunucuda rol kontrolü yapılır. Middleware yalnızca oturumu tazeler ve yönlendirir; yetki kontrolü orada yapılmaz.
- Oturum `getClaims()` ile doğrulanır (jeton imzası yerelde, Auth'a istek atılmaz); `getSession()` kullanılmaz. Kapatılan oturum jeton süresi dolana kadar (en çok 1 saat) geçerli kalır; rol ve izin kontrolü veritabanında olduğu için rol kaldırılınca erişim hemen kapanır.
- `service_role` / secret key yalnızca `server-only` dosyada; `NEXT_PUBLIC_` değişkenlerine girmez.
- `service_role` istemcisi (`lib/supabase/servis.ts`) yalnızca `lib/supabase/*-deposu.ts` ve `features/**/depo.ts` dosyalarından kullanılır; secret key yalnızca `lib/env.ts`'te okunur. ESLint (`eslint.config.mjs`) ve `scripts/servis-anahtari.test.ts` bunu denetler. Yeni bir depo dosyası açmak, bu kuralı ya da izin listesini değiştirmek CODEOWNERS gereği Tech Lead onayıyla merge olur; kural gevşetilmez, `eslint-disable` ile atlanmaz.
- Ortam değişkenleri `lib/env.ts` üzerinden okunur; yeni değişken hem orada hem `.env.example`'da tanımlanır.
- Server Action girdisi Zod ile doğrulanır.
- Kişiye özel veri paylaşılan önbelleğe girmez.
- Yalnızca Node runtime; Edge runtime ve Pages Router yok.
- Tipler `lib/database.types.ts`'ten gelir; bu dosya elle düzenlenmez.
- Başka ürünün verisi yalnızca `pizle_*_v1` görünümlerinden okunur. Veritabanı değişikliği bu repoda değil, `divizyon-veri`'de PR ile yapılır.
- `pizle_*_v1` görünümleri yalnızca `service_role`'e açıktır; sunucuda, `server-only` bir dosyada `service_role` ile okunur. Okumadan önce kişinin rolü `getClaims()` ve `ortak.has_permission` ile kontrol edilir; veri rol matrisine göre sunucuda süzülür, yetkisiz role kişi düzeyindeki veri gönderilmez. Okumada bulunan eşleşmeyen kayıtlar da aynı yerde `service_role` ile yazılır.
- Okuma deposu kuralı (performans): bağımsız okumalar `Promise.all` ile aynı anda yapılır; `await` dizi elemanının içinde yazılmaz (dizi kurulurken çalışır, öteki okumaları bekletir). Bir okuma ancak sonucuna gerçekten bağlıysa ötekini bekler. Okuma kaydı (`import_log`) `lib/okuma-logu.ts` · `loguDene` ile yanıttan sonra yazılır. Erişim kaydı yazılamazsa kişisel veri gösterilmez; okumalarla paralel yürüyebilir ama gösterimden önce beklenir. Yetki ve izin kontrolü okumadan önce kalır.
- Klasör yönü: `app/` → `features/` → `components/`, `lib/`. Bir özellik (`features/<ad>/`) başka bir özelliği içe aktarmaz.
- Birim testler test ettiği dosyanın yanında durur (`*.test.ts`); `tests/` yalnızca ortak kurulum içindir, uçtan uca testler `e2e/`'de.
- Renk, boşluk, yazı tipi ve köşe gibi görsel değerler [DESIGN.md](DESIGN.md)'deki design token'larından gelir; değer elle yazılmaz. Token'ların ve bileşen kurallarının tek doğru kaynağı [DESIGN_RULES.md](DESIGN_RULES.md)'dir; DESIGN.md onun Tailwind karşılığını gösterir. `npm run check:tasarim` bu kuralların koda dökülebilenlerini denetler (CI'da da çalışır); Claude Code'da aynı denetim her dosya düzenlemesinden sonra hook olarak çalışır.
- Tarihler `lib/tarih.ts` ile tr-TR ve Europe/Istanbul olarak gösterilir.
- Commit mesajı Türkçe. Dal: `feature/CU-xxx-kisa-ad`, `dev`'den açılır; PR `dev`'e. Bir PR, bir task.
- Bir iş kuralından emin değilsen uydurma; soruyu PR açıklamasına yaz.

## Yasaklar

- Gizli anahtar, gerçek kişi verisi, `.env` / `.env.local` commit'lemek.
- force push; `main` ya da `dev`'e doğrudan push.
- Uygulanmış bir migration'ı ya da paylaşılan veritabanını elle değiştirmek.
- Birleşik önizlemeyi başlatmak ya da Vercel'e deployment açmak (ortak Vercel kotası, önizleme secret'ları). Önizleme gerekiyorsa komutu yaz (`gh workflow run birlesik-onizleme.yml --ref dev -f prler=<PR_NO>`), insan çalıştırır.

## Next.js 16 uyarısı

Bu repodaki Next.js, eğitim verilerindeki sürümden farklıdır: API'ler, kurallar ve dosya yapısı değişmiş olabilir. Kod yazmadan önce `node_modules/next/dist/docs/` altındaki ilgili rehberi oku ve kullanımdan kalkma (deprecation) uyarılarına uy.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
