# PR Test Kontrol Listesi

`dev`'e açılan her PR, merge edilmeden önce bu listeyle test edilir.
Test eden kişi sonucu PR'a yorum olarak yazar.

## Hazırlık

- [ ] PR açıklaması ve bağlı ClickUp task'i okundu
- [ ] Preview linki açılıyor

## Kabul kriterleri

- [ ] Task'teki kabul kriterleri tek tek denendi
- [ ] Her kriter için sonuç yazıldı (✅ geçti / ❌ kaldı)

## Genel kontroller

- [ ] Tarayıcı konsolunda hata (kırmızı) yok
- [ ] Mobil görünüm bozuk değil (tarayıcıda mobil moda geçerek)
- [ ] Türkçe metinler doğru: yazım hatası, bozuk karakter (ş, ğ, ı, İ) ya da çevrilmemiş metin yok
- [ ] Değişiklik, sayfanın başka bir yerini bozmamış

## Sonuç

- **Geçti:** PR'a "QA ✅" yorumu yazılır.
- **Kaldı:** Her hata için [hata bildirimi şablonuyla](../../.github/ISSUE_TEMPLATE/hata-bildirimi.md) issue açılır, linki PR'a yorum olarak eklenir.
