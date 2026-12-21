# Talep sayıları ve yanıt süresi (E4-T03)

- **Task:** [CU-z8r3feb6na · 127 · E4-T03 · Katılım görünümünde talep sayılarını ve yanıt süresini göster](https://app.clickup.com/t/z8r3feb6na)
- **AC:** AC-05.1–05.9
- **Adres:** `/katilim/gunluk` (Katılım görünümü · Günlük aktifliği), aktiflik bölümünün altında ayrı bölüm; yalnızca Direktörlük
- **Kod:** [`talep-sayilari.ts`](../../features/gunluk-aktiflik/talep-sayilari.ts) (kurallar, saf) · [`TalepBolumu.tsx`](../../features/gunluk-aktiflik/TalepBolumu.tsx) (bölüm) · [`TalepGrafigi.tsx`](../../features/gunluk-aktiflik/TalepGrafigi.tsx) (grafik)
- **Veri:** T-18.6 ve T-18.7'nin tek okuması `gunlukTalepVerisiniGetir()` (`lib/supabase/gunluk-talep-deposu.ts`). Yanıt durumu ve süresi ortak hesaptan (`lib/yanit-suresi.ts`); burada yeniden hesaplanmaz. Sayım ve ortalama `lib/talep-yanit-ortalamasi.ts` · `talepSayilariniHesapla`'dan gelir; ekip talep özeti (E6-T08) ve Direktörlük özeti (E8-T04) de aynı fonksiyonu çağırır (TL Selçuk, 16 Aralık; davranış değişmedi, yalnız hesap tek yere toplandı). Dashboard'ın "Destek yanıt süresi" kartı yalnız Destek türünü sayar; tür seçimi bu fonksiyonun dışında, çağıranda kalır. Görünüm okunmaz.

## Kurallar

| Konu          | Kural                                                                                                                                                                                                            |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Gelen         | Öneri ve Destek'teki her talep. Geri alınan (`cancelled`) talep okumada düşer, burada da sayılmaz.                                                                                                               |
| Yanıtlanan    | İlk yanıtı olan talep; çözülmüş ya da kapatılmış olması gerekmez. Bekleyen: ilk yanıtı olmayan. Yanıtlanan + bekleyen = gelen.                                                                                   |
| Ortalama süre | Yanıtlananların açılış → ilk yanıt süresinin ortalaması; bekleyen girmez. Yeniden açılan talepte ilk yanıt esas.                                                                                                 |
| Kümülatif     | Programın başından bu yana; tarih aralığından etkilenmez.                                                                                                                                                        |
| Hafta         | Açılış gününün (Türkiye saati) Pazartesi–Pazar haftası. Talep geldiği haftada sayılır; sonradan yanıtlanınca o haftanın "yanıtlanan" sayısına geçer. Önceki haftaların talepleri düşmez. Talebi olmayan hafta 0. |
| Tür           | `?talep=oneri` ya da `?talep=destek`; varsayılan ikisi birlikte. Seçim ekranın öteki filtrelerini korur.                                                                                                         |
| Grafik        | Ekranın tarih aralığıyla (`?baslangic=&bitis=`) kesişen haftalar: gelen ve yanıtlanan çubuk, ortalama yanıt süresi çizgi (saat).                                                                                 |
| Son okuma     | Bölümün sağ üstünde, okumanın zamanı (Türkiye saati); yalnızca veri varken.                                                                                                                                      |
| Gösterilmez   | Talep içeriği, mesajları, talep sahibi.                                                                                                                                                                          |

## Durumlar

| Durum        | Bölümde                             |
| ------------ | ----------------------------------- |
| Görünüm yok  | "Talep verisi henüz yok."           |
| İzin yok     | "Talep verisini görme izniniz yok." |
| Okuma hatası | Okumanın hata mesajı                |

Bölümün hatası aktiflik bölümlerini etkilemez.
