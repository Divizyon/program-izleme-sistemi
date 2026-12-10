# Dijital Günlük etkileşim sayısı kuralı

- **Task:** [CU-z8r3fe99hh · 050 · T-2.3 · Etkileşim aktarım fonksiyonunu yaz](https://app.clickup.com/t/z8r3fe99hh)
- **Story:** US-2-DG (Günlük etkileşim verisinin okunması) · **AC:** 02.2, 02.3, 02.6
- **Kod:** [`features/gunluk-etkilesim/etkilesim.ts`](../../features/gunluk-etkilesim/etkilesim.ts) · testler: [`features/gunluk-etkilesim/etkilesim.test.ts`](../../features/gunluk-etkilesim/etkilesim.test.ts)
- **Dayandığı okuma:** [Günlük aktiflik okuma kuralı](gunluk-aktiflik.md) (T-2.2)
- **Durum:** Tech Lead onayı bekliyor

**Etkileşim sayısı**, bir program gününde Dijital Günlük'te kayıt oluşturan farklı kişi sayısıdır. Sayı tabloya yazılmaz; `izleme`'de etkileşim tablosu yoktur (`journal_interactions` T-0.4 ile kaldırıldı, K4, AC-00.6). Ekran açılınca ve "Yenile"de T-2.2'nin okumasıyla (`gunlukAktifliginiGetir()`) yeniden hesaplanır:

```ts
const sonuc = await gunlukAktifliginiGetir();
if (sonuc.durum === "tamam") {
  etkilesimSayilari(sonuc.gunler, sonuc.programGunleri, sonuc.bugun);
}
```

## Sayma

Sayma kuralı T-2.2'nindir; bu fonksiyon onu yeniden yazmaz:

- Aynı kişinin aynı gündeki birden çok kaydı bir sayılır.
- Yalnızca kişinin kendisine açık (gizli) kayıtlar da sayılır; kayıt içeriği okunmaz.
- Gelecek tarihli kayıt (E13), takvim dışı gün (E12) ve zorunlu alanı eksik kayıt (E01–E03) sayıya girmez; hata raporunda görünür.
- Günlük'te silinen kayıt görünümde olmadığı için sonraki okumada sayıdan düşer.
- Ortak listede eşleşmeyen kişi de sayılır (T-2.2).

## Program günlerine yerleştirme

- Bugünkü programın ([program günü](gunluk-aktiflik.md#program-günü): bitişik iterasyon zinciri; seed iterasyonları ve iterasyonsuz etkinlikler girmez) her **gerçekleşmiş** program günü, bugün dahil, listede yer alır. Liste eskiden yeniye sıralıdır.
- O gün kaydı olmayan program gününün sayısı **0**'dır.
- Henüz gelmemiş program günü listede yoktur.

## Çıktı

`{ gun, kisiSayisi }[]`. Kişi bilgisi içermez; kişi verisini göremeyen rolde de gider.

## Açık sorular

1. **Kaydı olmayan gün:** 0 olarak listelendi. Ekran bu günleri göstermeyecekse süzmek ekranın işidir.
2. **Gelmemiş program günü:** listeden çıkarıldı (0 göstermek yanıltıcı olur). Ekranda takvimin tamamı istenirse değişir.
3. **Kartın başlığı** hâlâ "aktarım fonksiyonu" diyor; 8 Aralık'ta kart okuma kararına göre yeniden yazıldı, aktarım (kopyalama) yok.
