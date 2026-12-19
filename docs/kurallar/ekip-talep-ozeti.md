# Ekip bazında talep özeti (E6-T08)

- **Task:** [CU-z8r3feb6p1 · 149 · E6-T08 · Ekip bazında talep özetini göster](https://app.clickup.com/t/z8r3feb6p1)
- **AC:** F6.3 AC-02, AC-03, AC-04, AC-05
- **Adres:** `/program/ilerleme` ekip tablosunun altı, yalnızca Direktörlük
- **Kod:** [`features/program-ilerlemesi/talep-ozeti.ts`](../../features/program-ilerlemesi/talep-ozeti.ts) (kurallar, saf) · [`TalepOzeti.tsx`](../../features/program-ilerlemesi/TalepOzeti.tsx) (bölüm) · [`talep-veri.ts`](../../features/program-ilerlemesi/talep-veri.ts) (okuma ucu, server-only)

## Kurallar (Sıla Ergezen, 12 Aralık 2026 · T-18.7)

| Konu           | Kural                                                                                                                                                                                                                                                                                                                                                                  |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Talep          | Öneri ve Destek'teki her kayıt; türler tek toplamda.                                                                                                                                                                                                                                                                                                                   |
| Sayılmayan     | Geri alınan / silinen talep (`cancelled`); ekibi boş (mentorun açtığı) talep.                                                                                                                                                                                                                                                                                          |
| Yanıtlandı     | İlk yanıt zamanı dolu. Boşsa yanıt bekliyor. Durum bu ayrımda kullanılmaz (Üstlendi ama yanıtsız: bekliyor).                                                                                                                                                                                                                                                           |
| Süre           | Ortalama ilk yanıt süresi: açılış → ilk yanıt. Bekleyen girmez. Medyan kaldırıldı. Süre, yanıt durumu ve süre metni T-18.7'nin ortak hesabından (`lib/yanit-suresi.ts`), 127 ile aynı. Ekip başına sayım ve ortalama `lib/talep-yanit-ortalamasi.ts` · `talepSayilariniHesapla`'dan gelir (127 ve Direktörlük özeti de aynısını çağırır; E8-T04, TL kararı 16 Aralık). |
| Yeniden açılan | İlk yanıt esas alınır; süre değişmez.                                                                                                                                                                                                                                                                                                                                  |
| Sprint         | Açılma gününün (Türkiye saati) düştüğü sprint; seçili sprint ekip tablosuyla aynı (`?sprint=`).                                                                                                                                                                                                                                                                        |
| Sıra           | Ekip tablosuyla aynı; talebi olmayan aktif ekip 0 ile görünür.                                                                                                                                                                                                                                                                                                         |
| Gösterilmez    | Talep içeriği, mesajlar, talep sahibi, kapanış süresi.                                                                                                                                                                                                                                                                                                                 |

## Durumlar

| Durum                           | Bölümde                             |
| ------------------------------- | ----------------------------------- |
| Günlük'e ulaşılamadı / veri yok | "Veri yok"; ekip tablosu etkilenmez |
| Sprint seçili değil             | "Talep özeti için sprint seçin."    |
| Yanıtlanan talep yok            | Ortalama "—"                        |

~~Son güncelleme bölümün sağ üstünde~~: 197'de kalktı. Eski kural: `import_log`, kaynak `gunluk`; yalnızca talep verisi varken. "Veri yok" durumunda gizlenir, çünkü Günlük'ün zamanı talebin okunduğunu göstermez (#194, Selçuk).

## Açık

- **Bağlantı:** E6-T07 (#203) ile `talepleriOku()` gerçek veri döndürüyor; yanıt süresi #203 sonrası ortak hesaba (`lib/yanit-suresi.ts`) geçti.
- **Okuma (PO ve TL kararı, 12 Aralık):** Bu task yalnızca gösterir, görünüm okumaz. Talep listesi, ilk yanıt ve durum T-18.6 (pi#175) ve T-18.7'den, ekip ve sprint eşlemesi E6-T07'den gelir. O zamana kadar `talepleriOku()` "veri_yok" döner; bağlantı gelince yalnızca bu fonksiyon değişir.
- Kartta beş durum adı (Açık, Üstlenildi, Yanıtlandı, Kapandı, İptal edildi) geçiyor; T-18.7'deki kodlar `open`, `claimed`, `answered`, `closed`, `cancelled`. Sayım duruma değil ilk yanıt zamanına baktığı için sonuç aynı; kart metni güncellenmeli.
