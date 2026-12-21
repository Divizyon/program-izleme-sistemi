# Eşik değişince durumları yeniden hesapla

- **Task:** [CU-z8r3fe99m0 · 095 · T-25.2 · Eşik değişince durumları yeniden hesapla](https://app.clickup.com/t/z8r3fe99m0)
- **Story:** US-25 · **Karşıladığı AC'ler:** AC-25.3, AC-26.5
- **Dayandığı kurallar:** [Kritik eşik](kritik-esik.md) (T-25.1), [Ortak durum sınıflandırma](durum-siniflandirma.md) (T-26.0)
- **Kod:** [`lib/esik-yeniden-hesap.ts`](../../lib/esik-yeniden-hesap.ts) · testler: [`lib/esik-yeniden-hesap.test.ts`](../../lib/esik-yeniden-hesap.test.ts)
- **Durum:** Hesap mantığı (saf fonksiyonlar) bu PR'da. Ekrana bağlama eşik ekranıyla birlikte.

## Kural

1. Ekip ve katılımcı durumu (Kritik / Sınırda / Normal) **saklanmaz**; her gösterimde oran ve **geçerli eşikten** yeniden hesaplanır (T-26.0, madde 5).
2. Sınıflandırma yalnızca `durumSiniflandir` (T-26.0) ile yapılır; bu kural onu satır listelerine uygular.
3. **Geçerli eşik:** `izleme.critical_thresholds`'ta `set_at`'e göre en son satırın `value`'su; `set_at` eşitse `id`'si büyük olan (sonra eklenen). Hiç satır yoksa ya da en son satırın değeri bozuksa varsayılan (`gecerliKritikEsik`, T-25.1). Tarihi okunamayan satır yok sayılır.
4. Oranı olmayan satırın (—) durumu her eşikte yoktur; eşik değişince de etiketi çıkmaz.

## Fonksiyonlar

| Fonksiyon                 | Ne yapar                                                                        |
| ------------------------- | ------------------------------------------------------------------------------- |
| `gecerliEsikKayitlardan`  | Tablo satırlarından geçerli eşiği seçer                                         |
| `durumlariHesapla`        | Ekip ya da katılımcı satırlarına verilen eşikle `durum` ekler; sırayı korur     |
| `esikDegisinceDegisenler` | Eski ve yeni eşikte durumu farklı olan satırları `onceki` / `yeni` ile listeler |

Fonksiyonlar saftır: veritabanına, oturuma ya da saate dokunmaz.

## Örnekler (testlerde var)

| Oran | Eşik 80 | Eşik 75 (düşürüldü) | Eşik 90 (yükseltildi) |
| ---- | ------- | ------------------- | --------------------- |
| 75   | Kritik  | Sınırda             | Kritik                |
| 79,4 | Kritik  | Normal              | Kritik                |
| 80   | Sınırda | Normal              | Kritik                |
| 90   | Normal  | Normal              | Sınırda               |
| yok  | —       | —                   | —                     |

## Tamamlanma koşulları

| Koşul                                                                    | Nerede                                         | Durum                                 |
| ------------------------------------------------------------------------ | ---------------------------------------------- | ------------------------------------- |
| Eşik düşürülünce önceden Kritik olan ekip Sınırda ya da Normal'e geçiyor | `esikDegisinceDegisenler` testi (80 → 75)      | ✓ Bu PR                               |
| Eşik değişince ekip ve katılımcı etiketleri sayfa yenilenmeden değişiyor | Eşik ekranı + listeler (T-25.1'in ekran kısmı) | Hesap hazır; ekrana bağlama ayrı işte |

Ekrana bağlarken: eşik kaydeden Server Action başarılı olunca ilgili sayfaları yeniden doğrular, listeler `durumlariHesapla(satirlar, gecerliEsikKayitlardan(kayitlar))` ile yeniden çizilir. Durum veritabanına yazılmaz.

## Açık sorular (PO / Tech Lead)

1. **Varsayılan eşik ve 0/100 uçları:** T-25.1'deki açık sorular burada da geçerli; cevap gelince yalnızca `lib/kritik-esik.ts` değişir.
2. **Değişiklik bildirimi:** Eşik değişince durumu değişen ekip/katılımcılar kullanıcıya ayrıca gösterilsin mi (ör. "3 ekibin durumu değişti")? `esikDegisinceDegisenler` buna hazır; ekranda kullanılıp kullanılmayacağı karar bekliyor.
