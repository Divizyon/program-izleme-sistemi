# Aylık gösterge listesi ve seçim (E9-T02)

- **Task:** [CU-z8r3fed2am · 174 · E9-T02 · Aylık gösterge listesini ve seçim kutularını yap; ilk gösterge: devam oranı](https://app.clickup.com/t/z8r3fed2am)
- **Story:** US-9.1.2 · **AC:** AC-1 (devam oranı), 2, 3, 4, 5
- **Kod:** tanımlar ve model [`features/raporlar/gostergeler.ts`](../../features/raporlar/gostergeler.ts) · liste [`GostergeListesi.tsx`](../../features/raporlar/GostergeListesi.tsx) · okuma [`gosterge-verisi.ts`](../../features/raporlar/gosterge-verisi.ts) · aylık devam [`lib/aylik-devam.ts`](../../lib/aylik-devam.ts)
- **Bağlı:** E9-T01 (Raporlar ekranı, ay seçici, ortak rapor kuralları) listeyi seçilen ayla çizer; E9-T03 göstergeleri ekler; E9-T05 "Dışarı al"ın eylemini verir.

## Liste

- Gösterge ad, değer ve birimle listelenir; kaynak görünüme göre gruplanır, grup adı başlıktır. Grup sırası: Katılım, Üretim, Gelişim, Program İlerlemesi. Göstergesi olmayan grup görünmez.
- Veri gelmeyen gösterge ortak "Veri yok" metnini yazar (`lib/kaynak-uyarisi.ts` · `VERI_YOK`); boş bırakılmaz, 0 yazılmaz. Öteki göstergeler yerinde kalır.
- Gösterge tanımları `AYLIK_GOSTERGELER` listesindedir; değerin okunuşu `GOSTERGE_OKUYUCULARI`'ndadır. Yeni gösterge için ikisine birer satır eklenir; liste bileşeni değişmez (AC-5).

## Seçim

- Ay seçilince bütün kutular seçili gelir. Ay değişince çağıran `key={ay}` verir, seçim baştan kurulur.
- "Tümünü seç" ve "Tümünü kaldır" vardır; hepsi zaten seçiliyse ya da hiçbiri seçili değilse ilgili düğme pasiftir.
- Hiç gösterge seçili değilse "Dışarı al" pasiftir ve "En az bir gösterge seçin" yazar.
- Seçili kutular formla `gosterge` alanında gönderilir.

## Devam oranı

- Değer, Katılım ekranının (`/katilim`, T-20.1) hesabıdır; E9 kural yazmaz:
  - katılımcılar ekip özetindeki gibi (`ekipKatilimcilari`),
  - ekip sonucu `ekipEtkinlikDevami` (etkinlik bazında; Katıldı ve Online katıldı, Mazeretli ve Katılmadı katılmadı),
  - program geneli = bütün ekiplerin Katıldı toplamı ÷ payda toplamı ([toplu görünüm kuralı](direktorluk-toplu-gorunum.md)); ekip oranlarının ortalaması değil.
- Kapsam seçilen takvim ayıdır: ayın 1'i ile son günü (dahil) arasındaki etkinlikler (etkinlik günü Türkiye günüdür). İçinde bulunulan ayda bugünden sonraki etkinlikler sayılmaz.
- Ayda sayılan etkinlik yoksa ya da katılım okunamadıysa (görünüm yok, izin yok, hata) "Veri yok".
- Okuma Katılım ekranıyla aynı kaynaklardan: `ortak.squad_members`, `ortak.iterations`, `ortak.events`, `gunlukKatiliminiOku` (izin ve `service_role` orada). Kişi düzeyi kayıtlar sunucuda program toplamına iner; ekrana yalnız oran gider.

## E9-T01 ile uyum (Niyazi, 16 Aralık)

- Değer tipi E9-T01'in `lib/rapor-kurallari.ts` · `GostergeOkumasi`'yla aynı biçimdedir (`{ durum: "var", deger }` · `{ durum: "yok" }`; değer biçimlenmiş metin). #258 merge olunca tanım ve `gostergeMetni` oradan içe aktarılır, buradaki kopyalar silinir.
- Liste `RaporlarEkrani.tsx` · `AylikBolum`'e bu PR'a eklenecek bir commit'le bağlanır (#258 merge olduktan sonra). Ay adresten `?ay=2026-12` olarak okunur; ay seçilmeden bölüm çizilmez. Veri olmayan göstergelerin uyarısı E9-T01'in `veriOlmayanUyarisi`'dır.
