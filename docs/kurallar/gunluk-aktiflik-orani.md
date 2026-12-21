# Günlük aktiflik oranı

- **Task:** [CU-z8r3feb6n8 · 125 · E4-T01 · Katılım görünümünde Günlük aktifliğini program günü, ekip ve zaman bazında göster](https://app.clickup.com/t/z8r3feb6n8)
- **Story:** US-1 (program günü), US-2 (ekip), US-3 (zaman içinde) · **AC:** AC-01.1–01.7, 02.1–02.4, 03.1–03.3
- **Bağlı olduğu task'lar:** T-2.2 ve T-2.4 ([Günlük aktiflik okuması](gunluk-aktiflik.md)), T-19.1 (devre dışı katılımcı)
- **Kod:** hesap [`lib/gunluk-aktiflik-orani.ts`](../../lib/gunluk-aktiflik-orani.ts) · ekran [`features/gunluk-aktiflik/`](../../features/gunluk-aktiflik/) · sayfa [`app/katilim/gunluk/page.tsx`](../../app/katilim/gunluk/page.tsx)
- **Testler:** [`lib/gunluk-aktiflik-orani.test.ts`](../../lib/gunluk-aktiflik-orani.test.ts) · [`features/gunluk-aktiflik/gorunum.test.ts`](../../features/gunluk-aktiflik/gorunum.test.ts)

Kişi ve gün bazındaki aktiflik T-2.2'nin okumasından gelir; oran hesabı yalnızca burada yazılır.

## Oran

```
Oran = o gün kayıt bırakan katılımcı sayısı ÷ o gün programa başlamış katılımcı sayısı × 100
```

- **Programa başlama günü:** katılımcının ekip üyeliklerindeki (`ortak.squad_members`, "uye" rolü) en erken `joined_on` _(öneri)_. Ortak Veri'de ayrı bir başlangıç alanı yok; Katılımcılar ekranı da aynı kuralı kullanıyor.
- **Katılımcı:** "uye" rolünde ekip üyeliği olan kişi. Mentor ya da ekipsiz kullanıcı sayılmaz.
- **Devre dışı katılımcı** (`ortak.users.is_active = false`, T-19.1) ne paya ne paydaya girer; bütün günlerde _(öneri: devre dışı kalma günü `is_active_changed_at` kullanılmadı)_.
- Aynı kişinin aynı gündeki kayıtları bir kez sayılır. Gizli kayıtlar da sayılır; kayıt içeriği hiçbir yerde gösterilmez.
- **Silinen girdi** hiçbir sayıya ve orana girmez. Kişinin aynı gün silinmemiş başka girdisi varsa o gün sayılır (T-2.2/T-2.4 okuması).
- Payda yalnız o gün bir ekipte üyeliği geçerli olanları sayar (`joined_on ≤ gün < left_on`); ekipten ayrılan, ayrıldığı günden sonra paydaya girmez (20 Aralık QA).
- Payda 0 ise oran **—**.

## Program günü (US-1)

- Her program günü için kayıt bırakan kişi sayısı, programa başlamış katılımcı sayısı ve oran.
- Kaydı olmayan günde 0; henüz gelmemiş günde satır boş.
- **Eşleşmeyen kayıtlar** (ortak listede olmayan kişi) program genelinin kişi sayısına girer, paydaya girmez; ekip sayılarına hiç girmez.

## Ekip (US-2)

- Seçilen günde her ekip için kayıt bırakan / üye sayısı ve oran. Üye: o gün ekipte olan (`joined_on ≤ gün < left_on`), programa başlamış, devre dışı olmayan katılımcı. Ekip değiştiren katılımcı o gün hangi ekipteyse orada sayılır.
- Seçilen tarih aralığında ekibin **gün başına ortalama oranı**: aralıktaki gerçekleşmiş program günlerinin oranlarının ortalaması; oranı olmayan gün girmez.
- Ekip seçilince (ortak filtre `?ekip=`) program günü tablosu ve ekip tablosu o ekiplere daralır.
- Seçilen gün `?gun=`; varsayılan son gerçekleşmiş program günü.

## Zaman içinde (US-3)

- Oran program günlerine göre grafikle gösterilir. Varsayılan aralık programın başından bugüne; ortak filtredeki tarih aralığı grafiği de daraltır.
- Program geneli ve seçilen ekipler aynı grafikte karşılaştırılır (`?karsilastir=<ekip>&karsilastir=…`; birden çok ekip seçilebilir; adreste ekip yoksa ve tek ekip seçiliyse o ekip). Görev "program geneli ve bir ekip" diyor; birden çok ekip tasarım kararıyla eklendi _(PO onayı bekliyor)_.

## Açık sorular

1. **Programa başlama günü:** Ortak Veri'de katılımcının programa başlangıç tarihi alanı yok; ilk ekip üyeliği günü kullanıldı. Ayrı bir alan gelecekse yalnızca `baslangicGunu()` değişir.
2. **Devre dışı katılımcının geçmişi:** Devre dışı katılımcı bütün günlerden çıkarıldı. Devre dışı kaldığı güne kadar sayılması isteniyorsa `is_active_changed_at` ile yapılabilir.
3. **Grafikte birden çok ekip:** Görev metni "program geneli ve bir ekip" diyor; kullanıcı (tasarım) bunu "karşılaştırma yapılabilsin" olarak yorumladı ve çoklu seçim eklendi. PO onaylamazsa `gorunum.ts`'te ilk ekip alınır.
