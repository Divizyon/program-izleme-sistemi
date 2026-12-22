# Sürekli düşüş eğilimi

- **Task:** [CU-z8r3fe99m3 · 098 · T-33.1 · Sürekli düşüş eğilimini işaretle](https://app.clickup.com/t/z8r3fe99m3)
- **Story:** US-33 · **AC:** AC-33.1, 33.2, 33.3, 33.4
- **Dayandığı kurallar:** ortak haftalık değişim kuralı (T-31.0, [`haftalik-degisim.md`](haftalik-degisim.md)), ortak devam kuralı (T-20.0)
- **Kod:** [`lib/surekli-dusus.ts`](../../lib/surekli-dusus.ts) · ekran: ekip özeti (`/katilim`, [`features/ekip-ozeti/ozet.ts`](../../features/ekip-ozeti/ozet.ts))

## Kural

Son üç program haftasında oranı üst üste iki kez düşen ekip (**H1 > H2 > H3**) **"Sürekli Düşüş Eğilimi"** etiketi alır. Etiketin yanında son iki haftanın oranı yazılır: `Son iki hafta: %75,0 → %25,0`.

1. **Program haftası**, içinde en az bir oturum (etkinlik) planlanmış Pazartesi–Pazar haftasıdır (Türkiye saati). Oturum planlanmamış hafta atlanır; H1, H2 ve H3'ün takvimde ardışık olması gerekmez. Etkinlikler programın kapsamındaki etkinliklerdir (`programKapsami`, T-1.1).
2. **H3 en son tamamlanmış program haftasıdır.** İçinde bulunulan hafta hesaba girmez.
3. Haftanın oranı, ekip özetindeki haftalık değişimle aynı hesaptır (o haftanın etkinlikleriyle ekip ortalaması).
4. Karşılaştırma T-31.0'daki gibi ekranda gösterilen, bir ondalığa yuvarlanmış oranlarla yapılır. **Eşitlik düşüş sayılmaz.**
5. Üç haftadan birinin oranı yoksa (payda 0) ya da üçten az tamamlanmış program haftası varsa etiket yoktur.
6. Etiket saklanmaz; ekran her açılışta yeniden hesaplar. Yeni bir program haftası bitince pencere kayar: **H4 ≥ H3 olursa etiket kalkar**, H4 < H3 ise H2 > H3 > H4 kontrol edilir.

## Gösterim

- (22 Aralık'tan beri ekranda yok; Ekip özeti V1 tuvali) Ekip özetinin "Haftalık Değişim" hücresinde, değişimin altında uyarı tonunda etiket (nokta + metin; renk tek başına anlam taşımaz) ve son iki haftanın oranları.
