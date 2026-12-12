# Ortak doğrulama hata kodları

- **Task'lar:** [CU-z8r3fe99h3 · 038 · T-1.2 · Doğrulama kurallarını ve hata kodlarını yaz](https://app.clickup.com/t/z8r3fe99h3) · [CU-z8r3fe99jg · 072 · T-11.1 · Görev doğrulama kurallarını ekle](https://app.clickup.com/t/z8r3fe99jg) · [CU-z8r3fe99hf · 048 · T-1.4 · CSV ile toplu yüklemeyi ve hata raporunu yap](https://app.clickup.com/t/z8r3fe99hf)
- **Kullanan story'ler:** US-1-O (Dijital Günlük'ten katılım okuma, T-1.1), US-11-CP (ClickUp görevleri); US-2, US-3 ve US-4 de eksik ya da hatalı alanlar için bu kodları kullanır
- **Karşıladığı AC'ler:** AC-01.1, AC-11.1, AC-11.2
- **Kod:** [`lib/dogrulama.ts`](../../lib/dogrulama.ts), [`lib/gunluk-katilim.ts`](../../lib/gunluk-katilim.ts) · testler: [`lib/dogrulama.test.ts`](../../lib/dogrulama.test.ts), [`lib/gunluk-katilim.test.ts`](../../lib/gunluk-katilim.test.ts)
- **Durum:** Tech Lead onayı bekliyor

Dışarıdan gelen her kayıt (Dijital Günlük ve 360° görünümleri, ClickUp ve diğer kaynaklar) aynı kurallarla doğrulanır. Aynı hata hangi kaynaktan gelirse gelsin aynı kodla raporlanır. Kaynak kendi hata mesajını uydurmaz.

## Kurallar

- **Kodlar sabittir.** Bir kodun anlamı değişmez ve kod silinmez. Yeni bir hata türü yeni kod alır.
- Bir kayıt doğrulanırken ilk hatada durulmaz. Kaydın bütün hatalı alanları birlikte raporlanır.
- Hata raporundaki her satır şu üç bilgiyi taşır: `alan` (hatalı alanın adı; kaydın tamamı için boş), `kod` ve `mesaj` (aşağıdaki tablodaki açıklama).
- Boş metin (`""`) ve yalnızca boşluktan oluşan değer **eksik** sayılır.
- Kod içermeyen beklenmedik bir sorun (ör. kaydın nesne olmaması) E02 olarak raporlanır.

## Kodlar

| Kod | Açıklama                                   | Ne zaman döner                                                                                                                                                                               | Kural                                                                    |
| --- | ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| E01 | Zorunlu alan eksik                         | Zorunlu alan hiç yok, boş ya da yalnızca boşluk                                                                                                                                              | `zorunluMetin()`, `kimlik()`, `tarih()`, `izinliDeger()`, `semaSurumu()` |
| E02 | Alanın biçimi hatalı                       | Alan var ama türü ya da biçimi uymuyor (UUID değil, `YYYY-AA-GG` değil, metin değil)                                                                                                         | `zorunluMetin()`, `kimlik()`, `tarih()`                                  |
| E03 | Takvimde olmayan tarih                     | Biçim doğru ama gün takvimde yok (ör. `2026-02-30`)                                                                                                                                          | `tarih()`                                                                |
| E04 | İzin verilmeyen değer                      | Değer izin verilen listede yok (ör. katılım durumu). Büyük/küçük harf farkı da hata sayılır                                                                                                  | `izinliDeger()`                                                          |
| E05 | Desteklenmeyen şema sürümü                 | Kaydın şema sürümü desteklenenler arasında değil                                                                                                                                             | `semaSurumu()`                                                           |
| E06 | Satırın sütun sayısı başlıkla uyuşmuyor    | CSV satırında başlıktan az ya da fazla sütun var. Yalnızca o satır reddedilir                                                                                                                | kullanılmıyor (CSV kaldırıldı, T-1.1)                                    |
| E07 | Başlıkta zorunlu sütun eksik               | CSV başlığında şemanın bir sütunu yok ya da dosya boş. Hiçbir satır işlenmez                                                                                                                 | kullanılmıyor (CSV kaldırıldı, T-1.1)                                    |
| E08 | Dosya okunamadı                            | CSV okunamıyor (ör. kapanmamış tırnak). Hiçbir satır işlenmez                                                                                                                                | kullanılmıyor (CSV kaldırıldı, T-1.1)                                    |
| E09 | Görev kimliği eksik                        | ClickUp görevinde `id` yok, boş ya da yalnızca boşluk                                                                                                                                        | `clickupGorevSemasi`                                                     |
| E10 | Görev adı eksik                            | ClickUp görevinde `name` yok, boş ya da yalnızca boşluk                                                                                                                                      | `clickupGorevSemasi`                                                     |
| E11 | Aynı katılımcı ve gün dosyada birden fazla | CSV dosyasında aynı katılımcı ve program günü birden çok satırda var. O satırların hepsi reddedilir, diğerleri kaydedilir                                                                    | kullanılmıyor (CSV kaldırıldı, T-1.1)                                    |
| E12 | Kaydın günü program takviminde yok         | Biçimi doğru gün, bugünkü programın (`programKapsami`) etkinlik günlerinden biri değil. Günlük okumasında kayıt aktifliğe girmez (T-2.2), girdi sayısına "program dışı" olarak girer (T-2.4) | `programTakvimiKontrolu()` (`lib/gunluk-aktiflik.ts`)                    |
| E13 | Kaydın günü bugünden sonra                 | Kaydın günü, Türkiye saatiyle bugünden sonra. Günlük aktiflik okumasında (T-2.2) kayıt hesaba girmez                                                                                         | `programTakvimiKontrolu()` (`lib/gunluk-aktiflik.ts`)                    |

E06, E07, E08 ve E11 CSV yükleme içindi. CSV kodu T-1.1 ile kaldırıldı (PO, 6 Aralık: katılım Program İzleme'de tutulmaz); kodlar kurala göre silinmez, yeniden kullanılmaz.

Dijital Günlük katılım görünümünde (`gunluk.pizle_gunluk_katilim_v1`, T-1.1) geçersiz durum E04, eksik zorunlu alan (etkinlik, gün, başlangıç, kullanıcı, durum) E01, biçimi hatalı alan E02, takvimde olmayan gün E03 alır. Hatalı satır atlanır, diğer satırlar okunur (`satirlariDogrula()`). Türü eksik etkinlik hata almaz; listede türü "Belirtilmemiş" görünür (T10.1).

ClickUp görevinde kimlik ya da ad var ama metin değilse E02 döner. Görevde ikisi de eksikse E09 ve E10 birlikte raporlanır.

## Örnek

```
dogrula(sema, { program_gunu: "2026-02-30" })
→ basarili: false
  hatalar:
    { alan: "katilimci_id", kod: "E01", mesaj: "Zorunlu alan eksik" }
    { alan: "program_gunu", kod: "E03", mesaj: "Takvimde olmayan tarih" }
```

## Yeni kod eklemek

1. `HATA_KODLARI`'na sıradaki boş numarayla ekle; mevcut bir kodu değiştirme.
2. Bu tabloya aynı açıklamayla bir satır ekle.
3. Kodun döndüğü durum için test yaz.
