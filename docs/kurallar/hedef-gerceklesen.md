# Hedef–gerçekleşen ve ürün dağılımları (E6-T11)

- **Task:** [CU-z8r3feb6p4 · 152 · E6-T11 · Hedef–gerçekleşen ve ürün dağılımlarını göster](https://app.clickup.com/t/z8r3feb6p4)
- **AC:** F6.4 AC-02, AC-03, AC-05
- **Kod:** [`lib/urun-hedef-gerceklesen.ts`](../../lib/urun-hedef-gerceklesen.ts) (kurallar, saf) · [`lib/hedef-gerceklesen-oku.ts`](../../lib/hedef-gerceklesen-oku.ts) (okuma, sunucuda; E8-T05 Ürün hedefi kartı da bunu okur) · [`HedefGerceklesenBolumu.tsx`](../../features/program-ilerlemesi/HedefGerceklesenBolumu.tsx) (ekran) · testler yanlarında
- **Ekran:** Program İlerlemesi (`/program/ilerleme`), Talep özetinin altında "Ürün hedefi" bölümü. Bütün program dönemi içindir; sayfadaki sprint seçimi bu bölümü değiştirmez.

## Girdi

- **Program dönemi:** bugünkü program dönemi (`guncelProgramDonemi`; son iterasyonun bitişine kadar, Showcase sayılmaz).
- **Hedef:** bu dönemin ürün hedefi (E6-T09 · `urunHedefiSatirlariniOku(donem.anahtar)` → `gecerliUrunHedefi`); girilmemişse `null`, okunamadıysa "Hedef okunamadı".
- **Gerçekleşen ürünler:** E6-T10'un sayımı (`gerceklesenUrunSayimi`) bütün program dönemi için: ilk yayın tarihi dönemin başlangıç ve bitiş günleri arasına düşen yayımlanmış ürünler.
- **Ekip dağılımı:** E6-T10'un ekip kuralı (`ekipDagilimi`): ürün üyelerinin bugünkü ekibi. Ürünler kişi verisi süzülmeden okunur (üye kimlikleri gerekli); kimlikler yalnızca sunucuda kullanılır, ekrana yalnızca sayılar gider. Kişi gösterilmediği için erişim kaydı (Kural 5) yazılmaz.
- **Adlar:** `ortak.squads`, `ortak.sprints`.

## Kurallar

| Konu              | Kural                                                                                                                                                 |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tamamlanma        | Gerçekleşen ÷ hedef, tam yüzdeye yuvarlanır; 100'ü aşabilir (çubuk %100'de durur). Hedef yoksa yüzde gösterilmez.                                     |
| Hedef yok         | "Hedef girilmedi"; gerçekleşen sayı ve dağılımlar yine görünür. Hedef okunamadıysa "Hedef okunamadı" (girilmedi sanılmasın).                          |
| Veri yok          | Marketplace ya da ekip üyelikleri okunamazsa yalnızca bu bölüm "Veri yok" der; ekranın diğer bölümleri çalışır.                                       |
| Program yok       | Bugün bir program dönemi yoksa "Bugün bir program dönemi yok."                                                                                        |
| Sprint dağılımı   | Sprint başlangıcı eskiden yeniye; ardından "Eşleşmedi" (Sprint case, sprinti boş ya da ortak listede yok) ve "Sprint yok" (Sprint case olmayan ürün). |
| Ekip dağılımı     | Ekipler adına göre; ardından "Bireysel" (Ekip projesi, Partner projesi), "Birden fazla ekip" ve "Ekibi belirlenemeyen" ayrı satırlarda.               |
| Olgunluk dağılımı | Demo · Beta · Yayında · Durduruldu her zaman (0 olsa da); boş ya da bilinmeyen seviye "Belirtilmemiş".                                                |
| Toplam            | Her dağılımın toplamı gerçekleşen ürün sayısına eşittir.                                                                                              |
| Tarihsiz ürün     | Yayın tarihi boş ürün sayılmaz; bölümün altında kaç ürün olduğu yazılır (E6-T10, PO Ayşegül 13 Aralık).                                               |
| Son güncelleme    | Marketplace'in son güncellemesi (`okumaGuncellemesi("marketplace")`); veri yoksa gösterilmez.                                                         |
