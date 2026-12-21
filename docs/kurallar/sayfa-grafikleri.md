# Sayfa grafikleri

- **Task:** [CU-z8r3fedbze · 182 · Sayfalara eksik grafikleri ekle](https://app.clickup.com/t/z8r3fedbze)
- **Kod:** `components/CubukGrafik.tsx` (yatay çubuk; yığılmış, yan yana, eşik çizgisi, kompakt), `components/SutunGrafik.tsx` (sütun), `components/IlerlemeCubugu.tsx`, `components/GrafikBilgiKutusu.tsx` (Günlük aktiflikten ortak bileşene taşındı) · hesap `lib/cubuk-grafik.ts` · testler `lib/cubuk-grafik.test.ts`, `components/CubukGrafik.test.tsx`

## Ortak kurallar

- Grafik, sayfanın tablosundaki ve kartlarındaki sayılarla çizilir; sayı yeniden hesaplanmaz. Tablo ve kartlar yerinde kalır.
- Filtre, dönem ya da tarih değişince grafik de değişir: grafik, tablonun süzülmüş satırlarından çizilir.
- Kesin değer:
  - Geniş grafikte çubuğun üzerine gelince sağdaki kutuda görünür (DESIGN_RULES "Grafik").
  - Dar alanda (özet kartı, kırılım sütunu) değer çubuğun yanında hep yazar (`kompakt`).
  - Aynı veri ekran okuyucu için gizli tabloda.
- Olmayan değer sıfır gösterilmez: çubuk çizilmez, değer "—". Hiç değer yoksa grafik yerine ortak "Veri yok" (`lib/kaynak-uyarisi.ts` · `VERI_YOK`). Gerçek 0 (ör. 0 kart) veri sayılır; ama bütün değerler 0 ise boş çubuklar çizilmez, grafik yerine "Grafikte gösterilecek değer yok: bütün değerler 0." yazar (`SIFIR_METNI`).
- Renk (DESIGN_RULES §3.2):
  - Tek serili grafik marka sarısı.
  - Çok serili grafikte renkler paletten sırayla gelir; komşu seri farklı desen alır (dolu / içi boş kenarlı).
  - Seri adı lejantta; durum yalnızca renkle anlatılmaz.

## Sayfalar

| Öncelik | Sayfa                               | Grafik                                                                          | Sayılar                                                                                                                                                                                                                                          |
| ------- | ----------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1       | Program → Ekipler                   | Ekip bazında tamamlanan ve bekleyen iş (yığılmış)                               | Tablonun Tamamlanan ve Bekleyen sütunları; görünen satırlar                                                                                                                                                                                      |
| 1       | Program → Başlangıç planı           | Epic bazında zamanında, geç, gecikmiş (yığılmış)                                | Teslim durumu tablosunun Teslim sütunu (`teslimToplami`). Bugün teslim, açık ve doğrulanamayan kartlar grafikte yok.                                                                                                                             |
| 1       | Özet → Direktörlük özeti            | Katılım: önceki ay ve bu ay devam oranı. Üretim ve Ürün hedefi: ilerleme çubuğu | Kartın kendi sayıları: bu ay `metrikDegerleri`, önceki ay saklanan değer (E8-T09); Üretim tamamlanan / planlanan; Ürün hedefi gerçekleşen / hedef                                                                                                |
| 2       | Program → Plan ve gerçekleşme       | Ekip bazında planlanan ve tamamlanan (yan yana)                                 | Tablonun "Bugüne kadar planlanan" ve "Tamamlanan" sütunları; birden çok sprint varsa satır "Ekip · Sprint"                                                                                                                                       |
| 2       | Üretim → Ürünler                    | Olgunluk dağılımı                                                               | Seviye kartlarıyla aynı sayılar (`olgunlukDagilimi`); seviye ya da filtre değişince grafik de değişir                                                                                                                                            |
| 3       | Program → Program İlerlemesi        | Ürün hedefi kırılımları (sprint, ekip, olgunluk)                                | Kırılım tabloları (`dagilimlar`)                                                                                                                                                                                                                 |
| 3       | Etkinlik → Etkinlikler              | Haftalık etkinlik katılımı (sütun)                                              | Listedeki haftalar; haftada gerçekleşen etkinliklerin katılan toplamı (T10.3). Gerçekleşmiş etkinliği olmayan hafta sütun almaz. "Yalnızca düşük katılımlıları göster" grafiği değiştirmez (plan ve katılım özetleri gibi filtrenin tamamından). |
| 3       | Katılım → Ekip özeti, Toplu katılım | Ekip devam oranı ve eşik çizgisi                                                | Tablodaki oranlar. Eşik, ekranın kritik eşiğidir (`kritikEsigiOku`; varsayılan %80).                                                                                                                                                             |

## Açık sorular

- Kart "%80 eşik çizgisi" diyor. Grafik ekranın ayarlanabilir kritik eşiğini çiziyor (varsayılan %80), böylece Kritik / Sınırda durumlarıyla aynı kalıyor. Sabit %80 mi isteniyor?
- Katılım kartında aylık karşılaştırma iki ay (önceki ay ve bu ay). Daha uzun bir aylık seri isteniyorsa ay sonu değerlerinden (E8-T09) okunabilir.
