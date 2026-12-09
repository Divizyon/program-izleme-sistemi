# Kaynak durumu (T-12.3 · US-12)

`/kaynak-durumu` ekranı dört veri kaynağının son güncellemesini ve sonucunu gösterir. Kod: `lib/kaynak-durumu.ts` (saf), `lib/kaynak-durumu-oku.ts` (okuma), `features/kaynak-durumu/`.

## Kaynaklar

Her kaynak ayrı bir satırdadır; sıra sabittir.

| Ekranda            | `import_log.source` | Sayılan `mode`   |
| ------------------ | ------------------- | ---------------- |
| Dijital Günlük     | `gunluk`            | hepsi            |
| 360° Değerlendirme | `degerlendirme`     | hepsi            |
| Marketplace        | `marketplace`       | hepsi            |
| ClickUp            | `clickup`           | `hourly`, `full` |

ClickUp webhook'u yalnızca işlenemeyen olayda satır yazar (`mode = webhook`, `result = failed`; divizyon-veri#146). Bu satırlar sayılırsa tek bir webhook hatası ClickUp'ı "Başarısız" gösterir; bu yüzden ClickUp'ın son çalışması yalnızca saatlik ve gece senkronundan okunur.

Dijital Günlük ve Marketplace için "son güncelleme", verinin en son okunduğu andır (ekran açılışı ya da "Yenile"; `mode = screen`).

## Gösterim

- **Son güncelleme:** Kaynağın `started_at`'e göre en yeni satırı. Zaman `finished_at`, yoksa `started_at`; Türkiye saatiyle `GG.AA.YYYY SS:dd`. Gece 00:30 Türkiye saatindeki bir güncelleme o günün tarihiyle görünür.
- **Sonuç:** `success` → Başarılı, `partial` → Kısmi başarılı, `failed` → Başarısız. Sonuç yazılmamışsa (çalışma sürüyor) "Sonuç yazılmadı".
- **Hiç satır yoksa:** "Henüz güncellenmedi".
- **Okuma hatası:** Yalnızca o kaynakta "Durum okunamadı". Bir kaynağın başarısız olması ya da okunamaması diğer kaynakları değiştirmez (AC-12.5).
- Ekranda "Şimdi aktar" düğmesi ve 24 saat uyarısı yoktur.

## Yetki

Ekranda kişisel veri yok; veri türü toplu. Yalnızca Direktörlük açar (`docs/kurallar/rol-ve-ekran-yetkileri.md`). `import_log` kullanıcının oturumuyla (RLS) okunur.
