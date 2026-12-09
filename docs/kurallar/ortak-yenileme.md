# Ortak yenileme ve hata davranışı

- **Task:** [CU-z8r3fe99jt · 081 · T-52.2 · Ortak yenileme ve hata davranışını ekle](https://app.clickup.com/t/z8r3fe99jt)
- **Karşıladığı AC'ler:** AC-52.3, AC-58.4
- **Kod:** [`lib/yenileme.ts`](../../lib/yenileme.ts), [`components/OrtakYenileme.tsx`](../../components/OrtakYenileme.tsx), [`lib/son-guncelleme-oku.ts`](../../lib/son-guncelleme-oku.ts) · `sonBasariliGuncellemeyiOku`
- **Kullanan ekran:** ekip listesi (`/program`, US-52). US-58 aynı bileşeni kullanır.

## Kural

1. **Son başarılı güncelleme:** Ekranın üstünde, kaynağın `izleme.import_log`'daki son `result` değeri `success` ya da `partial` olan satırın zamanı yazar (GG.AA.YYYY SS:dd, Türkiye saati). Kayıt yoksa "Henüz güncelleme kaydı yok".
   - ClickUp için yalnızca saatlik (`hourly`) ve gece tam (`full`) senkronu sayılır; webhook satırları karışmaz (`lib/kaynak-durumu.ts` · `SAYILAN_MODLAR`, kaynak durumu ekranıyla aynı).
   - Günlük, Marketplace ve 360 için mod süzgeci yok; o kaynakların satırları görünümler okundukça kendiliğinden eklenir.
2. **Yenile:** Ekranın tamamı tek düğmeyle sunucudan yeniden okunur (`router.refresh`).
3. **Veri alınamazsa:** "Veri alınamadı. Önceki veri gösteriliyor." ve **Tekrar dene**. Son başarılı okumanın içeriği ekranda kalır.
4. **İlk yükleme hatası** (önceki veri yok): "Veri alınamadı. Sayılar gösterilemiyor.", **Tekrar dene** ve tablo sayılar **—** ile görünür.

## Notlar

- Önceki veri tarayıcıda tutulur: sayfa tamamen yeniden yüklenirse (F5) önceki veri yoktur, ilk yükleme kuralı geçerlidir.
- **Kısmi başarılı** (`partial`: bazı kayıtlar reddedildi ama veri geldi) da son güncelleme sayılır; yanında "Bazı kayıtlar alınamadı." uyarısı görünür (Selçuk, 10 Aralık). `failed` sayılmaz.
