# Ortak filtre davranışı

- **Task:** [CU-z8r3fe99j0 · 057 · T-35.0 · Ortak filtre davranışını kur](https://app.clickup.com/t/z8r3fe99j0)
- **Story:** US-35 · **Karşıladığı AC'ler:** AC-35.3, AC-36.3, AC-38.2
- **Kullanan story'ler:** US-28, US-29, US-35–39
- **Kod:** [`lib/ortak-filtre.ts`](../../lib/ortak-filtre.ts) · testler: [`lib/ortak-filtre.test.ts`](../../lib/ortak-filtre.test.ts)
- **Durum:** Ortak durum ve kurallar hazır · ekranlara bağlama, kullanan task'larda

## Kural

Ekip, tarih, devam filtresi ve sıralama tek bir filtre durumunda tutulur. Sayfadaki bütün kart, tablo ve grafikler bu durumdan beslenir; hiçbir bileşen kendi filtre durumunu tutmaz.

Durumun tek kaynağı sayfa adresidir. Sayfa adresi bir kez `ortakFiltreyiOku()` ile çözer ve aynı sonucu bütün bileşenlere verir. Filtre değişince adres değişir, sayfa sunucuda yeniden render edilir ve bütün bileşenler aynı anda güncellenir. Adres paylaşılınca karşı taraf aynı filtreyi görür.

Filtre değişimi tam sayfa yüklemesi yapmaz (T-0.18): filtre bağlantıları `next/link`, GET filtre formları `FiltreFormu` (`next/form`) ile aynı sayfaya istemci tarafında gider. Sunucuya yalnız sunucu bileşeni (RSC) isteği gider; kabuk ve menü yeniden yüklenmez, kaydırma korunur. Adresler değişmez; JavaScript kapalıyken düz bağlantı ve GET formu olarak çalışır. Form, adres değişince (sıralama hariç) yeniden kurulur; böylece "Filtreleri Sıfırla" gibi bağlantılardan sonra alanlar eski değeri göstermez.

**İstisna: sıralama tarayıcıda (T-0.16).** Sıralama yalnızca satırların sırasını değiştirdiği için sunucuya gidilmez: adres `window.history.replaceState` ile güncellenir, satırları `SiralanabilirTablo` yeniden dizer. Sıralamayı taşıyan istemci bileşenleri (sıralama başlığı, kritik filtresi, dönem kısayolları, Filtreleri Sıfırla, formun gizli alanları) güncel sıralamayı adresten okur (`useGuncelFiltre`); böylece sıralamadan sonra başka bir filtreye geçince sıralama korunur. Adres yine tek kaynaktır: açılınca ya da yenilenince sayfa sunucuda aynı sıralamayla gelir.

| Filtre         | Adres                              | Varsayılan (ilk açılış)    |
| -------------- | ---------------------------------- | -------------------------- |
| Ekip           | `?ekip=A&ekip=B` (tekrarlanabilir) | Tümü                       |
| Tarih          | `?baslangic=YYYY-AA-GG&bitis=…`    | Tüm Program                |
| Devam filtresi | `?devam=kritik`                    | Kapalı                     |
| Sıralama       | `?sirala=<alan>&yon=artan\|azalan` | Yok (ekranın kendi sırası) |

- **Ekip:** Tek ekip ya da birden fazla ekip seçilebilir. Ekranın seçeneklerinde olmayan ekip yok sayılır. Hiç geçerli ekip kalmazsa ya da bütün ekipler seçiliyse Tümü sayılır. Ekip Tümü değilken ekibi olmayan satır görünmez.
- **Tarih:** İki uç da geçerli bir gün ve başlangıç ≤ bitiş ise aralık (iki uç dahil); değilse Tüm Program. Tarih filtresi satırlara değil hesabın girdisine uygulanır: `programGunleriniSuz()` ile süzülen günler devam hesabına (`lib/devam.ts`) verilir, oranlar seçili aralığa göre hesaplanır.
- **Devam filtresi:** "Yalnızca Kritik Durumdakileri Göster" (T-28.1). Açıkken Kritik ve Sınırda satırlar kalır; kural [`kritik-filtresi.md`](kritik-filtresi.md)'de ve aynı fonksiyonla uygulanır.
- **Sıralama:** Ekran hangi alanlara göre sıralanabileceğini söyler; başka alan yok sayılır. Yön verilmezse artan. Metinler Türkçe alfabeye göre sıralanır; değeri olmayan satırlar ("—") her iki yönde de sonda kalır. Sıralama kararlıdır.
- Geçersiz bir değer yalnızca kendi filtresini varsayılana düşürür; diğer filtreler etkilenmez.
- Filtre veriyi değiştirmez, yalnızca gösterimi daraltır ve sıralar.

## Ekrana bağlama

```ts
const filtre = ortakFiltreyiOku(await searchParams, {
  ekipler: ekipSecenekleri,
  siralamaAlanlari: ["ad", "oran"],
});
const gunler = programGunleriniSuz(filtre, veri.programGunleri);
const satirlar = ortakFiltreyiUygula(hesaplananSatirlar, filtre, {
  ekip: (s) => s.ekip,
  durum: (s) => s.durum,
  siralama: { ad: (s) => s.ad, oran: (s) => s.oran },
});
// Kart, tablo ve grafik aynı `filtre` ve `satirlar`dan beslenir.
// Filtre bağlantıları: `?${ortakFiltreSorgusu(filtreyiDegistir(filtre, { … }))}`
```

## Tamamlanma koşulları

| Koşul                                                                 | Nerede                                      | Durum                                  |
| --------------------------------------------------------------------- | ------------------------------------------- | -------------------------------------- |
| Bir filtre değişince ekrandaki tüm bileşenler aynı anda güncelleniyor | "tek durumdan beslenen bileşenler" testleri | ✓ Mantık · ekranlarda bağlama bekliyor |
| İlk açılışta varsayılanlar seçili                                     | "ortakFiltreyiOku · varsayılanlar" testleri | ✓                                      |

## `geri` parametresi (E8-T10)

Direktörlük özetinden açılan ayrıntı ekranları adreste `?geri=/ozet` taşır ve "Özete dön" gösterir ([Direktörlük özeti](direktorluk-ozeti.md)). `geri` ortak filtrenin parçası değildir: `ortakFiltreyiOku` ve `ortakFiltreSorgusu` onu okumaz, yazmaz; bu yüzden bu yardımcılarla adres yeniden kurulunca (filtre formu, kritik filtre düğmesi, sıfırlama, dönem kısayolu) `geri` düşer. Doğrulama `lib/geri-adresi.ts`'tedir.

## Açık sorular (PO / Tech Lead)

1. **Tarih filtresinin seçenekleri:** Task yalnızca "Tüm Program" varsayılanını söylüyor. Serbest tarih aralığı mı, yoksa hafta / sprint gibi hazır seçenekler mi olacak? Şimdilik serbest aralık (`baslangic`–`bitis`) destekleniyor.
2. **Sıralama alanları ve varsayılanı:** Hangi ekranda hangi alanlara göre sıralanacak, varsayılan sıra ne olacak? Şimdilik her ekran kendi alanlarını verir; sıralama seçilmemişse ekranın kendi sırası kullanılır.
3. **Mevcut `?ekip=` davranışı:** Katılımcı devam listesi (T-21.1) birden fazla `ekip` değerini "Tüm program" sayıyor. Bu ekran ortak filtreye bağlanınca çoklu ekip seçimi desteklenecek; erişim kaydı da seçili ekiplerin katılımcıları için yazılmalı.
4. **Direktörün sorumlu olduğu squad'lar:** US-35 "sadece sorumlu olduğum squad'lar" diyor. Ekip seçenekleri rol/yetkiye göre daraltılacak mı, yoksa Direktörlük bütün ekipleri mi görür?
