# Karar notu ve karar durumu

- **Task:** [CU-z8r3febqr8 · 160 · E7-T07 · Karar notunu ve karar durumunu kur](https://app.clickup.com/t/z8r3febqr8)
- **Story:** Uyarıya Karar Notu Ekleme; Karar Notlarını ve Karar Durumunu Görme · **AC:** AC-08.1–08.5, 09.1–09.5
- **Bağımlılık:** E7-T04 (Uyarılar ekranı, Closed). Tablo divizyon-veri#259'da (`izleme.alerts` karar notu sütunları); veritabanı değişikliği yok.
- **Kod:** kurallar [`lib/uyari-karar.ts`](../../lib/uyari-karar.ts) · okuma [`lib/uyari-kayit.ts`](../../lib/uyari-kayit.ts) (`kararNotu`) · yazma [`lib/supabase/uyari-deposu.ts`](../../lib/supabase/uyari-deposu.ts) (`kararNotuYaz`, `uyariGuncellemeIzniVar`) · akış `features/uyarilar/karar-notu.ts` · Server Action `features/uyarilar/actions.ts` · form `KararNotuFormu.tsx` · ekran `UyarilarEkrani.tsx`
- **Testler:** `lib/uyari-karar.test.ts`, `features/uyarilar/karar-notu.test.ts`, `features/uyarilar/liste.test.ts` (karar notu), `lib/uyari-kayit.test.ts` (karar notu okuması)

## Kayıt

| Sütun (`izleme.alerts`) | Anlamı                                                                     |
| ----------------------- | -------------------------------------------------------------------------- |
| `decision_note`         | Notun yalnız son hali. Boş not tabloda da reddedilir (`btrim(...) <> ''`). |
| `decision_note_by`      | Notu en son ekleyen ya da düzenleyen (`ortak.users.id`).                   |
| `decision_note_at`      | Son eklenme / düzenlenme zamanı.                                           |
| `decision_status`       | `pending` (Karar alınmadı) / `decided` (Karar alındı); nottan türetilir.   |

Kapanan uyarı değişmez, **yalnız karar notu yazılabilir** (tablodaki tetikleyici). Tablo istemciye kapalıdır; sunucu `service_role` ile yazar (K4).

## Ekleme ve düzenleme (AC-08.1–08.5)

1. Uyarılar ekranında her uyarının "Karar" sütununda "Not ekle" ya da "Notu düzenle". Açık ve kapanmış uyarıda aynı.
2. Server Action rolü (`direktor`, Uyarılar ekranıyla aynı karar) ve izni yeniden kontrol eder: `has_permission('izleme', 'alerts', 'update')`, kullanıcının oturumuyla. İzin yoksa hiçbir şey yazılmaz (403).
3. Not Zod ile doğrulanır: baştaki ve sondaki boşluk atılır; **boş not kaydedilmez** ("Boş not kaydedilmez."), önceki not korunur. En çok 2000 karakter (ekranda okunur kalsın diye; kartta sınır yok).
4. Not, yazan (oturumdaki kullanıcı) ve zaman birlikte yazılır. Yalnız son hali saklanır; ilk ekleyen ayrıca tutulmaz (tablo öyle kurulu).
5. Notun altında "Son düzenleme: Ad Soyad · GG.AA.YYYY SS:DD" (Europe/Istanbul). Yazanın adı `ortak.users`'tan okunur; okunamazsa yalnız zaman.
6. Kapanan uyarının notu "Geçmiş uyarılar"da görünür ve düzenlenebilir.

Yazan Direktörlük kullanıcısıdır, katılımcı değil; adı erişim kaydına bağlı değildir (katılımcı adları için yazılan erişim kaydı kuralı değişmedi).

## Karar durumu (AC-09.1–09.5)

- Notu olan uyarı **Karar alındı**, olmayan **Karar alınmadı** (`decision_status`). Süzme ("Karar durumu") E7-T04'te vardı.
- Uyarılar ekranında **karar alınmamış açık uyarı sayısı** ayrıca görünür (`kararBekleyenAcikSayisi`). Süzmeden bağımsızdır: bütün açık uyarılar üzerinden.
- **Epic 9 sprint özeti:** `sprintUyariSayilari(uyarilar, sprint)` → `{ olusan, kararAlinan }`. Oluşan = ilk görülme günü (Türkiye) sprintin başlangıcı ile bitişi arasında (ikisi dahil), açık ya da kapanmış. Yalnız iki sayı döner; not metni ve kişi adı verilmez. Uyarılar `uyarilariOku()`'dan gelir.
- **Epic 6 kontrol listesi (E6-T06):** "Karar alındı" durumu `uyarilariOku()`'daki `kararDurumu` alanıdır; `kararAlindiMi(u)` yardımcıdır. Not metni gerekiyorsa `kararNotu` aynı okumada gelir.

## Bu işte olmayanlar

- Notun geçmişi (eski halleri): kartta "yalnızca son hali saklanır".
- Veritabanı ya da izin değişikliği.
