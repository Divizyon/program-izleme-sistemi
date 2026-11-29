# Mimari karar kayıtları (ADR)

Bu dosya Program İzleme reposunu etkileyen kararları ve gerekçelerini kodun yanında tutar.

- **Ortak kararlar** (dört ürünü birden etkileyenler) dev docs'ta yaşar. Burada yalnızca bağlantıları ve güncel revizyonları durur; metinleri kopyalanmaz.
- **Repoya özel kararlar** bu dosyanın sonundaki "Repo kararları" bölümüne, aşağıdaki şablonla eklenir.

Kaynak: [Dev docs → ADR kayıtları](https://claude.ai/artifact/FeZmzLWJyJkhu2xKmgCvsT#adr)

## Program İzleme'yi etkileyen ortak kararlar

| ADR      | Konu                                                                       | Güncel revizyon | Durum | Bağlantı                                                                             |
| -------- | -------------------------------------------------------------------------- | --------------- | ----- | ------------------------------------------------------------------------------------ |
| ADR-0004 | Veri sözleşmesi: `pizle_*_v1` görünümleri                                  | Rev. 2          | Kesin | [ADR kayıtları](https://claude.ai/artifact/FeZmzLWJyJkhu2xKmgCvsT#adr)               |
| ADR-0005 | Entegrasyon ve tazelik: ClickUp senkronu Edge Function ile saatlik         | Rev. 2          | Kesin | [ADR kayıtları](https://claude.ai/artifact/FeZmzLWJyJkhu2xKmgCvsT#adr)               |
| ADR-0007 | Giriş, roller, yetki: ürün başına giriş, Program İzleme'ye davetle girilir | Rev. 4          | Kesin | [Kimlik ve giriş](https://claude.ai/artifact/FeZmzLWJyJkhu2xKmgCvsT#kimlik-sso)      |
| ADR-0016 | Yetki stratejisi: RLS + sunucuda rol kontrolü                              | Rev. 4          | Kesin | [ADR kayıtları](https://claude.ai/artifact/FeZmzLWJyJkhu2xKmgCvsT#adr)               |
| ADR-0019 | Backend modeli: Next.js sunucu kodu + Edge Functions                       | Rev. 3          | Kesin | [Backend modeli](https://claude.ai/artifact/FeZmzLWJyJkhu2xKmgCvsT#backend-modeli)   |
| ADR-0020 | Repo stratejisi: dört ürün reposu + `divizyon-veri`                        | Rev. 3          | Kesin | [Repo stratejisi](https://claude.ai/artifact/FeZmzLWJyJkhu2xKmgCvsT#repo-stratejisi) |
| ADR-0024 | Kod akışı: `dev`'e PR, CI + TL onayı, squash merge                         | Rev. 3          | Kesin | [Kod akışı ve erişim](https://claude.ai/artifact/FeZmzLWJyJkhu2xKmgCvsT#kod-akisi)   |

Bir ortak ADR'nin revizyonu artarsa bu tablodaki "Güncel revizyon" sütunu aynı PR akışıyla güncellenir.

## Yeni karar nasıl eklenir

1. Kararı aşağıdaki şablonla "Repo kararları" bölümüne yazın. Numara sıradaki boş numaradır (`PI-0002`, `PI-0003`, ...); ortak ADR numaralarıyla karışmasın diye `PI-` öneki kullanılır.
2. `feature/CU-xxx-kisa-ad` dalından `dev`'e PR açın. Durum alanını "Önerildi" bırakın.
3. Repoya özel kararları TL onaylar; onaydan sonra durum "Kabul edildi" olur.
4. Karar başka ürünleri de etkiliyorsa (ortak bir konuysa) burada değil, ortak ADR olarak açılır ve dört TL'nin onayına gider.
5. Bir karar değişirse numarası korunur, revizyonu artar. Eski metin silinmez, "Revizyon geçmişi" tablosuna taşınır. Tamamen yeni bir konu yeni numara alır.

## Şablon

```markdown
### PI-00XX · <Konu> · Rev. N

- **Durum:** Önerildi | Kabul edildi | Yerine geçti (PI-00YY) | Reddedildi
- **Tarih:** YYYY-AA-GG · **Yazan:** <ad> · **Onaylayan:** <TL>

#### Bağlam

Neden şimdi karar gerekiyor? Hangi story veya kısıt?

#### Seçenekler

A · … B · … C · … (her biri için artı ve eksi)

#### Karar

Seçilen seçenek ve sınırları.

#### Sonuçlar

\+ kazanılan …
− ödenen bedel …

#### Revizyon geçmişi

| Rev | Tarih | Değişiklik | Gerekçe |
| --- | ----- | ---------- | ------- |
| 1   | …     | İlk karar  | …       |
```

## Repo kararları

### PI-0001 · Uygulama içi klasör düzeni (`features/`) · Rev. 1

- **Durum:** Önerildi
- **Tarih:** 2026-11-29 · **Yazan:** Esmanur Polattimur · **Onaylayan:** TL (onay bekliyor)

#### Bağlam

Next.js 16 iskeleti kuruldu; Dalga 2'de katılım, sprint ve davet ekranları eklenecek. Kodun nereye yazılacağı ve kimin neyi içe aktarabileceği baştan belli olmazsa özellikler birbirine bağımlı hale gelir ve aynı dosyalarda çakışma artar. Dev docs'taki "Repo Mimarisi" sayfası özellik tabanlı bir düzen öneriyor.

#### Seçenekler

- **A · Özellik tabanlı (`features/<ad>/`)**
  - \+ Bir özelliğin bileşeni, sorgusu ve testi aynı klasörde; squad'da iş bölmek ve PR'ları ayırmak kolay.
  - − Ortak parçanın `components/ui/` ya da `lib/`'e taşınması için disiplin gerekir.
- **B · Tür tabanlı (`components/`, `hooks/`, `services/` ...)**
  - \+ Küçük projede tanıdık ve basit.
  - − Özellik büyüdükçe bir değişiklik birçok klasöre dağılır; sahiplik belirsizleşir.
- **C · Her şey `app/` altında (route'ların yanına)**
  - \+ Ek klasör yok.
  - − Yönlendirme ile iş mantığı karışır; aynı kod birden çok sayfada kullanılınca nereye konacağı belirsiz.

#### Karar

**A** seçildi. Üst düzey klasörler ve içe aktarma kuralları:

| Klasör           | İçeriği                                                                               | Neyi içe aktarabilir                                           |
| ---------------- | ------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `app/`           | Yalnızca yönlendirme (sayfa, layout)                                                  | `features/`, `components/`, `lib/`                             |
| `features/<ad>/` | Bir özelliğin bileşenleri, sorguları, testleri (örn. `katilim/`, `sprint/`, `davet/`) | `components/ui/`, `lib/`. **Başka bir özelliği içe aktarmaz.** |
| `components/ui/` | Özellikten bağımsız arayüz parçaları                                                  | Yalnızca kendi içeriği                                         |
| `lib/`           | Ortak yardımcılar (`env.ts`, `supabase/`, `yetki.ts`, `database.types.ts`)            | Yalnızca kendi içeriği                                         |
| `tests/`         | Test kurulumu ve ortak test yardımcıları                                              | —                                                              |
| `e2e/`           | Uçtan uca testler                                                                     | —                                                              |

`lib/database.types.ts` üretilen bir dosyadır, elle düzenlenmez. Bu repoda monorepo gerekmez (program düzeyindeki karar: ADR-0020).

#### Sonuçlar

\+ Her özellik tek klasörde; PR'lar ve sahiplik net, özellikler arası beklenmedik bağımlılık oluşmaz.
\+ Yeni gelen geliştirici kodun nereye yazılacağını tek tablodan görür.
− İki özelliğin ihtiyaç duyduğu kod `components/ui/` ya da `lib/`'e taşınmalı; bu ek bir adım.
− Kural şimdilik incelemede kontrol ediliyor; ileride ESLint kuralıyla (ör. `import/no-restricted-paths`) zorlanabilir.

#### Revizyon geçmişi

| Rev | Tarih      | Değişiklik | Gerekçe                                          |
| --- | ---------- | ---------- | ------------------------------------------------ |
| 1   | 2026-11-29 | İlk karar  | Dev docs "Repo Mimarisi" önerisinin repoya kaydı |
