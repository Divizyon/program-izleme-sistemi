# Ekiplerin haftalık devam karşılaştırması

- **Task:** [CU-z8r3fe99m2 · 097 · T-32.1 · Ekiplerin haftalık devamını karşılaştır](https://app.clickup.com/t/z8r3fe99m2)
- **Story:** US-32 · **Karşıladığı AC'ler:** AC-32.2, AC-32.3, AC-32.4, AC-32.6 (AC-32.1 ve AC-32.5 T-32.0 ile US-32'den ayrıldı)
- **Bağlı olduğu task:** T-30.1 ([haftalık devam grafiği](../../features/haftalik-grafik/))
- **Kod:** hesap [`lib/ekip-haftalik-devam.ts`](../../lib/ekip-haftalik-devam.ts) · çizim [`lib/haftalik-grafik.ts`](../../lib/haftalik-grafik.ts) (T-30.1 ile ortak) · ekran [`features/ekip-haftalik-karsilastirma/`](../../features/ekip-haftalik-karsilastirma/) · sayfa [`app/katilim/haftalik/ekipler/page.tsx`](../../app/katilim/haftalik/ekipler/page.tsx)
- **Testler:** [`lib/ekip-haftalik-devam.test.ts`](../../lib/ekip-haftalik-devam.test.ts) · [`features/ekip-haftalik-karsilastirma/karsilastirma.test.ts`](../../features/ekip-haftalik-karsilastirma/karsilastirma.test.ts)

> Direktör olarak, farklı ekiplerin haftalık devam oranlarını aynı grafik üzerinde karşılaştırmak istiyorum. Böylece ekiplerin devam eğilimlerini inceleyebilirim.

## Ekranda ne var

Ekran: `/katilim/haftalik/ekipler`, menüde **Katılım → Ekip karşılaştırması**. Yalnızca Direktörlük açar; rolü olmayan hesap 403, oturumu olmayan 401 alır.

- Tek grafikte her aktif ekip için bir çizgi. X ekseni program haftaları, Y ekseni %0–100 (T-30.1 ile aynı eksenler).
- Her ekip ayrı renk ve desenle çizilir; adı çizginin ucunda ve lejantta yazar.
- Lejanttaki kutuyla bir ekip gizlenir, tekrar işaretlenince geri gelir. Bir ekip gizlenince diğerlerinin rengi değişmez. "Bütün ekipleri göster" hepsini geri getirir. Gizleme yalnızca o sayfada, tarayıcıda tutulur.
- Noktanın üzerine gelince ekip, hafta, tarih aralığı ve kesin oran görünür.
- Verisiz hafta %0 değil boşluktur; devam eden hafta kesik çizgili noktadır (T-30.1 ile aynı).
- Ekran okuyucular için görünen ekiplerin haftalık oranları gizli bir tabloda.

Ekranda **yer almaz:** kişi adı, katılımcı kimliği, kişi bazlı sayı. Tarayıcıya yalnızca ekip kimliği, ekip adı ve haftalık oranlar gider; hesap sunucuda yapılır.

## Hesap

Hafta ve oran kuralı [haftalık devam grafiğiyle](../../lib/haftalik-devam.ts) ve [ortak devam kuralıyla](devam-hesaplama.md) aynıdır:

```
Ekibin haftalık oranı = o hafta ekipte sayılan katılımcıların Katıldı toplamı / paydaları toplamı × 100
```

- Hafta Pazartesi–Pazar, Türkiye saati. Program başlangıcının haftasından bugünün haftasına kadar.
- Yalnızca o haftanın gerçekleşmiş etkinlikleri (bugünden sonrası sayılmaz) ve bu programın takvimindeki etkinlikler (`ortak.events`).
- Paydası 0 olan hafta oran almaz (boşluk).

### Ekip üyeliği: etkinliğin gününe göre

Karar (Muzaffer, 10 Aralık 2026): **katılımcı bir etkinliğin gününde hangi ekipteyse o etkinlik o ekibin oranına girer.**

- Üyelik `joined_on` günü başlar, `left_on` günü biter; ayrılış günü artık o ekipte sayılmaz (ekip özetindeki `left_on > bugün` kuralıyla aynı).
- Örnek: Ali 1 Kasım'da A'ya katılıp 1 Aralık'ta B'ye geçti. Kasım etkinlikleri A'nın, Aralık etkinlikleri B'nin oranına girer. A'nın Aralık haftalarında ve B'nin Kasım haftalarında Ali hiç sayılmaz.
- Hafta ortasında geçişte etkinlik gününe bakılır: Çarşamba geçen katılımcının Pazartesi–Salı etkinlikleri eski ekibe, Çarşamba ve sonrası yeni ekibe sayılır.
- Yalnızca `uye` rolü sayılır; mentorlar sayılmaz.

Bu kural, ekip özetinin (T-20.1) ve toplu görünümün (T-23.1) "bugün ekipte olanlar" yaklaşımından farklıdır: o ekranlar bugünkü durumu, bu grafik zaman içindeki eğilimi gösterir. Böylece birinin ekipten ayrılması o ekibin geçmiş haftalarını değiştirmez.

### Hangi ekipler

- Ekipler ve adları `ortak.squads`'tan okunur. Ortak Veri'ye eklenen ekip, üyesi olunca grafikte kendiliğinden çıkar.
- Yalnızca **aktif ekipler** çizilir: bugün en az bir aktif katılımcısı olan ekip (PO kararı, 7 Aralık 2026; [ekip seçicisiyle](ekip-secimi.md) aynı).
- Sıra ekip kimliğine göredir; yeni ekip sona eklenir, mevcut ekiplerin yeri ve rengi değişmez.

## Renk ve desen

- Renkler `DESIGN_RULES.md`'deki grafik serisi paletinden gelir (`--color-chart-1…8`). Sekizden fazla ekipte renkler başa döner; desen farkı ayrımı sürdürür.
- Desenler: düz, kesik, noktalı, kesik-noktalı. Komşu ekipler farklı desen alır.
- Renk tek başına bilgi taşımaz (DESIGN_RULES §2, §9): ekip adı çizginin ucunda, lejantta, ipucunda ve tabloda da yazar. Uç etiketleri metin renginde yazılır.

## Tamamlanma koşulları

| Koşul                                        | Nerede                                                                                            |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Her ekip ayrı renk ve adla çiziliyor         | "ilk sekiz ekip ayrı renk alır", "her ekip ayrı renk ve adla çiziliyor", "uç etiketleri"          |
| Ortak Veri'ye eklenen ekip grafikte çıkıyor  | "Ortak Veri'ye eklenen ekip grafikte çıkar; mevcut ekiplerin sırası değişmez"                     |
| Bir ekip gizlenip tekrar gösterilebiliyor    | "kutu ekibi gizler, ikinci kez tıklanınca tekrar gösterir", "gizlenen ekibin uç etiketi çizilmez" |
| Direktörlük toplu karşılaştırmayı açabiliyor | "Direktörlük açar…", menü testi, `lib/yetki.test.ts` matrisi                                      |

## Açık sorular (PO / Tech Lead)

1. **Ekip üyeliği kuralı:** Etkinlik gününe göre üyelik (yukarıda) geliştirici kararıyla seçildi. Ekip özetindeki "bugün ekipte olanlar" kuralından farklı; onaylanması isteniyor.
2. **Küçük ekip:** T-23.1'deki gibi, çok az üyeli bir ekibin haftalık oranı fiilen kişiyi gösterebilir. Bir alt sınır gerekli mi?
3. **Bugün aktif olmayan ama geçmişte verisi olan ekip:** PO kararına göre çizilmiyor. Geçmiş haftalar için de gösterilmesi istenir mi?
