# Kritik eşik

- **Task:** [CU-z8r3fe99ff · 012 · T-25.1 · Kritik eşik değerini tanımla ve kaydet](https://app.clickup.com/t/z8r3fe99ff)
- **Story:** US-25 · **Karşıladığı AC'ler:** AC-25.1, AC-25.2, AC-25.4
- **Bu değeri kullananlar:** T-26.0 (durum sınıflandırma; US-26, 27, 28, 29), T-25.2 (eşik değişince yeniden hesaplama)
- **Bağlı olduğu kural:** [Rol ve ekran yetkileri](rol-ve-ekran-yetkileri.md) (T-21.0)
- **Kod:** [`lib/kritik-esik.ts`](../../lib/kritik-esik.ts) · testler: [`lib/kritik-esik.test.ts`](../../lib/kritik-esik.test.ts)
- **Durum:** Saklama `izleme.critical_thresholds`'ta (dev'de var). Direktörlükten varsayılan değer bekleniyor.

## Tanım

Kritik eşik, sistemin "devamı düşük" kabul ettiği en düşük devam oranıdır (yüzde). Programda **tek bir** eşik vardır; ekip ya da katılımcı başına ayrı eşik yoktur.

## Geçerli değer

| Kural      | Ayrıntı                                                                                    |
| ---------- | ------------------------------------------------------------------------------------------ |
| Tür        | Tam sayı, yüzde                                                                            |
| Aralık     | 0 ile 100 arası, iki uç dahil                                                              |
| Reddedilir | Ondalıklı (`85,5`, `85.5`), negatif (`-1`), 100'den büyük (`101`), boş, harf, `%80`, `1e2` |
| Uyarı      | "Kritik eşik 0 ile 100 arasında bir tam sayı olmalıdır."                                   |

Geçersiz değer kaydedilmez; önceki değer korunur ve uyarı alanın yanında gösterilir.

## Varsayılan

- Hiç kayıt yokken (ilk açılış) varsayılan değer kullanılır.
- Kayıt bozuksa (aralık dışı, tam sayı değil) da varsayılan kullanılır; hesaplar hiçbir zaman eşiksiz kalmaz.
- **Varsayılan değeri Direktörlük belirler (AC-25.2).** Değer henüz gelmediği için kodda geçici olarak **80** yazılı (T-26.0'daki örnek). Direktörlüğün cevabıyla yalnızca `VARSAYILAN_KRITIK_ESIK` değişir; tabloda kolon varsayılanı yoktur, hiç satır yoksa bu değer kullanılır.

## Kim görür, kim düzenler

Uygulamada tek rol var: Direktörlük (`direktor`; PO kararı, 5 Aralık 2026). Programı yürüten ekip Direktörlük sayılır; mentor ve katılımcı erişimi yok.

| Rol                    | Görür | Değiştirir |
| ---------------------- | :---: | :--------: |
| Direktörlük `direktor` |   ✓   |     ✓      |
| Rolü yok               |   ✗   |     ✗      |

Değiştirme sunucuda `kritikEsigiDuzenleyebilir()` ile, veritabanında RLS ile iki kez kontrol edilir.

## Saklama: `izleme.critical_thresholds`

Tablo `divizyon-veri`'de kurulu ve dev'de var. Yalnızca **ekleme** yapılır: eşik değişince yeni satır eklenir, eski satırlar güncellenmez ve silinmez. Böylece eşiğin geçmişi kendiliğinden tutulur.

| Kolon    | Tür           | Anlamı                                                               |
| -------- | ------------- | -------------------------------------------------------------------- |
| `id`     | `bigint`      | Kimlik                                                               |
| `value`  | `numeric`     | Eşik. `check`: 0 ile 100 arası **tam sayı** (`value = trunc(value)`) |
| `set_by` | `uuid`        | Değeri giren kişi; politika gereği `auth.uid()` olmalı               |
| `set_at` | `timestamptz` | Giriş zamanı (`now()`)                                               |

- **Geçerli eşik:** `set_at`'e göre en son satırın `value`'su; `set_at` eşitse `id`'si büyük olan. Hiç satır yoksa ya da değer bozuksa varsayılan (`gecerliKritikEsik`).
- **Okuma:** `ortak.has_permission('izleme', 'critical_thresholds', 'read')`, kullanıcının oturumuyla.
- **Ekleme:** izni olan kişi kendi adına ekler (`set_by = auth.uid()`); `authenticated`'ın ekleme yetkisi yalnızca `value` ve `set_by` kolonlarında. Güncelleme ve silme politikası yok.
- Değer `smallint` değil `numeric`: `smallint` 85,5'i sessizce 86'ya yuvarlardı; `numeric` + `check` ondalıklı değeri reddeder.

## Tamamlanma koşulları

| Koşul                                                                  | Nerede                                                                    | Durum                                   |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------- | --------------------------------------- |
| 101, -1 ve 85,5 reddediliyor ve geçerli aralığı belirten uyarı çıkıyor | `kritikEsikDogrula` testleri                                              | ✓ Bu PR                                 |
| İlk açılışta varsayılan değer geliyor                                  | `gecerliKritikEsik(null)` testi; veritabanında satır `default` ile oluşur | ✓ Kod · değer Direktörlükten bekleniyor |
| Kaydedilen değer yeni oturumda aynı                                    | `izleme.critical_thresholds`; eşik ekranı (`/katilim/kritik-esik`)        | ✓ Eşik ekranı                           |

## Eşik ekranı

- **Adres:** `/katilim/kritik-esik` (menüde Katılım → Kritik eşik; ekip özetinde "Eşiği değiştir"). Kod: `features/kritik-esik/`.
- Geçerli eşik `kritikEsigiOku()` ile okunur; kayıt yoksa varsayılan gelir.
- Form değeri Server Action'da `kritikEsikFormSemasi` ile doğrulanır. Geçersiz değerde uyarı alanın yanında görünür, hiçbir şey yazılmaz.
- Geçerli değer kullanıcının oturumuyla yeni satır olarak eklenir (`set_by` = oturumdaki kullanıcı). Rol Server Action'da `kritikEsigiDuzenleyebilir()` ile, veritabanında RLS ile kontrol edilir.
- Kayıttan sonra `refresh()` çağrılır; eşiği kullanan ekranlar sayfa baştan yüklenmeden yeni eşikle çizilir (T-25.2).

## Açık sorular (PO / Tech Lead / Direktörlük)

1. **Varsayılan değer:** Direktörlük hangi değeri istiyor? Kodda geçici 80 var.
2. **Kaydetme:** Kapandı. Tablo `izleme.critical_thresholds` olarak `divizyon-veri`'de kuruldu; yetki `ortak.has_permission` ile.
3. **Sınırlar:** 0 ve 100 kabul ediliyor. 0'da hiçbir ekip Kritik olmaz, 100'de %100 olmayan herkes Kritik olur. Bu iki uç anlamlı mı, yoksa aralık daraltılmalı mı (ör. 1–99)?
4. **Geçmiş:** Kapandı. Tablo yalnızca ekleme kabul ettiği için her değişiklik ayrı satır olarak kalıyor (`set_by`, `set_at`).
5. **Program ekibi:** Kapandı. Tek rol `direktor` (PO, 5 Aralık 2026).
