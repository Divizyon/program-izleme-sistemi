# Gerçekleşen ürün sayımı

- **Task:** [CU-z8r3feb6p3 · 151 · E6-T10 · Gerçekleşen ürün sayımını kur](https://app.clickup.com/t/z8r3feb6p3) (yalnızca sayım kısmı; saf fonksiyon)
- **Story:** Dönemin ürün hedefine göre durum · **Karşıladığı AC:** F6.4 AC-02, AC-04
- **Bu değeri kullananlar:** E6-T11 (hedef–gerçekleşen ve ürün dağılımları; ekranda bu fonksiyonu kullanır)
- **Bağlı olduğu kurallar:** [Ürün listesi ve olgunluk dağılımı](uretim-urun-listesi.md) (Epic 4), [Marketplace eşleştirme](marketplace-eslestirme.md), [Ürün hedefi](urun-hedefi.md)
- **Kod:** [`lib/gerceklesen-urun-sayimi.ts`](../../lib/gerceklesen-urun-sayimi.ts) · ortak ürün kuralı [`lib/urun-kurallari.ts`](../../lib/urun-kurallari.ts) · testler: [`lib/gerceklesen-urun-sayimi.test.ts`](../../lib/gerceklesen-urun-sayimi.test.ts), [`features/uretim-urunleri/sayim-uyumu.test.ts`](../../features/uretim-urunleri/sayim-uyumu.test.ts)

## Tanım

**Gerçekleşen**, ilk yayın tarihi program dönemine düşen yayımlanmış ürünlerin adedidir. Ürünler ve kuralları Epic 4'teki ürün görünümüyle aynıdır; **Epic 6 yeni bir ürün kuralı tanımlamaz.** (PO, 13 Aralık; kart metni ClickUp'ta güncel.)

Bu iş yalnızca **saf sayım fonksiyonudur**: veritabanı, ekran ve yeni okuma içermez. Ürünler Epic 1'in Marketplace okumasından gelir ([`lib/marketplace-urunleri.ts`](../../lib/marketplace-urunleri.ts)).

## Girdi ve çıktı

- **Girdi:** okuma modelinden ürünler (`id`, `durum`, `ilkYayinTarihi`, `gecmisDonem`, `olgunluk`, `sprintEslesme`, `sprintId`) ve program dönemi (`baslangic`, `bitis`; `programKapsami`'nın bitişik iterasyon zinciri, ilk ve son gün dahil).
- **Çıktı:** `toplam` (gerçekleşen), `urunler` (sayılan ürün ve ilk yayın günü), `sprintBazinda`, `sprintEslesmeyen`, `sprintsiz`, `olgunlukBazinda`, `olgunluksuz`, `tarihsizUrunler`; ekip dağılımı ayrı fonksiyondur (`ekipDagilimi`, aşağıda).

## Kurallar

| Kural              | Ayrıntı                                                                                                                                                                                                                                              |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Yayımlanmış        | Ürünün yayın durumudur: `published` ve `archived`. Taslak ve İnceleme Bekliyor sayılmaz.                                                                                                                                                             |
| Arşivlenen         | Sayımda kalır.                                                                                                                                                                                                                                       |
| Olgunluk           | Demo, Beta, Yayında, Durduruldu sayıma girip girmemeyi etkilemez. Beta olan yayımlanmış ürün de sayılır.                                                                                                                                             |
| Yeniden yayımlanan | Bir kez sayılır; ilk yayın tarihi esas alınır. Aynı ürün kimliği birden çok satırda gelirse en erken tarihli satır kullanılır; yeniden yayımlama tarihi değiştirmez.                                                                                 |
| Geçmiş dönem       | Sayılmaz. Hesabı Marketplace yapar (`is_past_period` → `gecmisDonem`: 2024–2025 Direktörlük listesi; sonraki dönemlerde ilk yayın < aktif programın başlangıcı). Yeniden hesaplanmaz; süzme `sayimaGirenUrunler` ile yapılır.                        |
| Dönem              | İlk yayın tarihi **Türkiye gününe** çevrilir (`istanbulGunu`) ve dönemin ilk ve son günü dahil karşılaştırılır. Gece yarısına yakın yayınlar UTC değil Türkiye gününe göre sayılır.                                                                  |
| Veri kaynağı       | Marketplace görünümündeki yayımlanmış ve arşivlenmiş ürünler. Ürün sahibi ve sahiplik devri kullanılmaz.                                                                                                                                             |
| Sprint             | Epic 4'teki gibi Marketplace'ten gelen sprint bilgisi (`urunSprinti`): eşleşen sprint kimliğiyle; Sprint case olup sprinti boş ya da ortak listede olmayan ürün `sprintEslesmeyen`; kaynağı Sprint case olmayan ürünün sprinti boştur (`sprintsiz`). |
| Olgunluk           | Epic 4'teki seviyeler ve sırası (`OLGUNLUK_SEVIYELERI`). Olgunluğu boş ya da bilinmeyen ürün ayrı gösterilir (`olgunluksuz`, ekranda "Belirtilmemiş").                                                                                               |
| Tutarlılık         | Sprint kırılımının (eşleşenler + eşleşmeyen + sprintsiz) ve olgunluk kırılımının (dört seviye + belirtilmemiş) toplamı `toplam`'a eşittir.                                                                                                           |

Görünüm yalnızca `published` ve `archived` ürün verir; taslak ve inceleme bekleyen ürün modelde bulunamaz. Fonksiyon yine de durum alanına göre süzer (savunma).

## Ortak kod

Epic 4'ün olgunluk sözlüğü ve sprint kuralı `features/uretim-urunleri/`'ndeydi. Bir özellik başka özelliği içe aktaramadığı için davranışı değiştirmeden [`lib/urun-kurallari.ts`](../../lib/urun-kurallari.ts)'e taşındı (E6-T02'deki `lib/ekip-listesi.ts` gibi). Epic 4 aynı adlarla yeniden dışa aktarır; mevcut testleri değişmeden geçer. `sayim-uyumu.test.ts` iki tarafın aynı ürünlerde aynı sprint ve olgunluğu verdiğini doğrular.

## İlk yayın tarihi boş ürün

PO kararı (Ayşegül, 13 Aralık): **sayılmaz**, çünkü dönemi belirlenemez. Ama listede **"Yayın tarihi eksik"** olarak ayrıca görünür ki Marketplace tarafında düzeltilebilsin. Fonksiyon bu ürünlerin kimliklerini `tarihsizUrunler`'de (sıralı) döner; ekran adı `GERCEKLESEN_METINLERI.yayinTarihiEksik`. Okunamayan (geçersiz) ilk yayın tarihi de boş sayılır. Geçmiş dönem ürünü bu listeye girmez.

## Ekip dağılımı

PO kararı (Sıla Ergezen, 13 Aralık). `ekipDagilimi(sayilanUrunler, uyelikler, bugun)` saf fonksiyondur; üyelikler (`ortak.squad_members`: `squad_id`, `user_id`, `member_role`, `joined_on`, `left_on`) parametre olarak gelir, okuma yapmaz. Ekip adı `ortak.squads`'tan ekranda eklenir; fonksiyon ekip kimliği döner.

| Kural                | Ayrıntı                                                                                                                                          |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Ekip ürünü           | Kaynağı **Sprint case** olan ürün.                                                                                                               |
| Bireysel             | **Ekip projesi** ve **Partner projesi**. Hiçbir ekibe yazılmaz, "Bireysel" görünür.                                                              |
| Ekip ürününün ekibi  | Eşleşmiş üyelerinin (`uyeKimlikleri`) **bugün geçerli** üyeliklerindeki ekip. Tek ekip → o ekip; üyeler ekip değiştirirse ürün yeni ekibe geçer. |
| Birden fazla ekip    | Üyeleri farklı güncel ekiplerdeyse "Birden fazla ekip".                                                                                          |
| Ekibi belirlenemeyen | Sayılır, hiçbir ekibe ya da Bireysel'e yazılmaz (`ekibiBelirlenemeyen`). Aşağıdaki üç durum.                                                     |
| Toplam               | Bir ürün yalnızca bir yerde sayılır. Ekipler + Bireysel + Birden fazla ekip + Ekibi belirlenemeyen = gerçekleşen.                                |

**"Ekibi belirlenemeyen"** (PO kararı, Ayşegül, 13 Aralık). Bu ürünler toplam sayıma girer, ekip kırılımında bu grupta görünür:

- Sprint case ürünü, ortak listede eşleşmiş üyesi yok (üyesiz ya da üyeleri eşleşmedi).
- Sprint case ürünü, eşleşmiş üyeleri var ama hiçbirinin güncel ekibi yok (ör. herkes ekipten ayrılmış).
- Kaynağı boş ya da `sprint_case`, `team_project`, `partner_project` dışında bir değer: kaynağı bilinmediği için "Bireysel" denemez. Sprinti boş kalır (okuma katmanında yalnızca Sprint case ürünü sprintsizken "Eşleşmedi" olur; diğerleri `sprintsiz`).

Ekrandaki grup adları `GERCEKLESEN_METINLERI`'nde: "Bireysel", "Birden fazla ekip", "Ekibi belirlenemeyen", "Yayın tarihi eksik".

### Varsayımlar (ekip)

- **Güncel üyelik:** `left_on` boş ya da bugünden sonra (`uyelikGecerli`, `lib/ekip-devam-girdisi.ts`). Rol olarak mentor dışındaki üyelik sayılır (`ekipKatilimcilari` ile aynı kural; E6-T01'in aktif ekip kuralıyla tutarlı).
- Ürünün bazı üyelerinin güncel ekibi varsa ürün onların ekibine yazılır; güncel ekibi olmayan üye ekip sayısını etkilemez.
- Ürünün ekibi, yayın anındaki değil **bugünkü** üyeliğe göre belirlenir; `bugun` fonksiyona parametredir.
- **Kişi düzeyi veri:** `uyeKimlikleri` yetkisiz rolde sunucuda boşaltılır (`kisiVerisiniSuz`). Ekip dağılımı bu süzmeden **önce** hesaplanmalıdır, yoksa her ekip ürünü "Ekibi belirlenemeyen"e düşer. Sonuç yalnızca ekip kimliği ve sayı içerir; kişi verisi taşımaz.
- **Görünüm değişikliği gerekmiyor:** üyeler Marketplace görünümünde (`member_user_ids`) zaten var, ekip `ortak.squad_members`'tan gelir. `divizyon-veri`'de değişiklik yok.

## Bu işte olmayanlar

- Ekran, yeni okuma, veritabanı değişikliği yok (E6-T11). Üyeliklerin ve ekip adlarının okunması E6-T11'in işidir.

## Kararlar

- İlk yayın tarihi boş ürün, eşleşmiş üyesi olmayan ya da üyelerinin güncel ekibi olmayan Sprint case ürünü ve kaynağı bilinmeyen ürün için PO kararı: Ayşegül, 13 Aralık 2026 (Slack). E6-T10'un ilk PR'ında (#222) bu durumlar ayrı gruplarda açık soru olarak tutulmuştu.
