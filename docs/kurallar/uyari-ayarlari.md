# Uyarı türü ayarları ve eşik düzenleme (E7-T06)

- **Task:** [CU-z8r3febqr7 · 159 · E7-T06 · Uyarı türü aç / kapat ve eşik düzenleme ayarlarını kur](https://app.clickup.com/t/z8r3febqr7)
- **AC:** AC-06.1–06.4, 07.1–07.7
- **Kod:** [`lib/uyari-ayarlari.ts`](../../lib/uyari-ayarlari.ts) (liste, doğrulama, kaydetme akışı) · [`lib/supabase/uyari-deposu.ts`](../../lib/supabase/uyari-deposu.ts) (alert_types okuma / güncelleme) · ekran [`features/uyarilar/AyarlarBolumu.tsx`](../../features/uyarilar/AyarlarBolumu.tsx), [`AyarFormlari.tsx`](../../features/uyarilar/AyarFormlari.tsx), [`actions.ts`](../../features/uyarilar/actions.ts)
- **Veritabanı:** divizyon-veri#259 (`izleme.alert_types`, `alert_type_changes`); biçim `docs/izleme/uyari-bicimi.md` (divizyon-veri)

## Yer ve yetki

- Hesap menüsü › Ayarlar › Veri › **Uyarı Ayarları** (`/uyari-ayarlari`). Görmek için `izleme · alert_types · read`, değiştirmek için `update` (ikisi de `direktor`'de). İzin kullanıcının oturumuyla `ortak.has_permission`; tablo `service_role` ile okunur ve yazılır.
- Görme izni yoksa bölüm çizilmez; değiştirme izni yoksa değerler görünür, düğmeler görünmez. Server Action rolü ve izni yeniden kontrol eder.

## Aç / kapat

- 12 tür `UYARI_TURLERI` sırasıyla, kuralı ve eşiğiyle listelenir. Kayıtta satırı olmayan tür listeye girmez.
- **Kapatınca** türün açık uyarılarını veritabanı tetikleyicisi o an kapatır (`type_disabled`) ve Geçmiş uyarılar'a geçer; uygulama kapatmaz.
- **Açınca** kayıttan sonra sayfa yenilenir; açılıştaki hesaplama süren durumlar için **yeni** uyarı açar. Kapanan eski uyarı yeniden açılmaz.

## Eşikler

| Eşik               | Nerede                                     | Kural            | Varsayılana dön                              |
| ------------------ | ------------------------------------------ | ---------------- | -------------------------------------------- |
| Devam eşiği (%)    | `critical_thresholds` (T-25.1), yeni satır | 0–100 tam sayı   | `VARSAYILAN_KRITIK_ESIK` (80)                |
| Talep süresi (gün) | `alert_types.threshold_value`              | en az 1 tam sayı | `threshold_default` (10)                     |
| Dönem sayısı       | `alert_types.threshold_value`              | en az 1 tam sayı | `threshold_default` (2)                      |
| Ürün hedefi (%)    | `alert_types.threshold_value`              | 0–100 tam sayı   | `threshold_default` (50)                     |
| İlerleme yok eşiği | `competency_thresholds` (E5-T06)           | yetkinlik başına | Eşikler ekranında (`/degerlendirme/esikler`) |

- Yalnızca rakamlar kabul edilir; `12,5`, `-1`, `%50`, `1e2` ve boş değer reddedilir. Geçersiz değer kaydedilmez, uyarı alanın yanında görünür.
- Sabit eşikler görünür, düzenlenmez: Sürekli düşüş (3 program haftası), Ekip geride (en az 1 gecikmiş kart), Geriledi (değişim 0'ın altı), Düşük katılımlı etkinlik (%20).
- Kayıttan sonra `refresh()`: sayfa sunucuda yeniden çizilir, hesaplama (E7-T01) yeni eşikle çalışır. Koşulu artık sağlamayan açık uyarılar kapanır, yeni koşulu sağlayanlar açılır. Eşiği kullanan ekranlar her açılışta eşiği yeniden okur.

## Değişiklik kaydı

- `alert_types` güncellemesinde `updated_by` her zaman oturumdaki kullanıcıdır; eski ve yeni değeri `alert_type_changes`'e tetikleyici yazar.
- Devam eşiği yalnızca eklenir; kim (`set_by`) ve ne zaman (`set_at`) satırdadır, önceki değer bir önceki satırdır.
