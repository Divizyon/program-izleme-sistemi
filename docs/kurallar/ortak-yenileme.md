# Ortak yenileme ve hata davranışı

- **Task:** [CU-z8r3fe99jt · 081 · T-52.2 · Ortak yenileme ve hata davranışını ekle](https://app.clickup.com/t/z8r3fe99jt)
- **Karşıladığı AC'ler:** AC-52.3, AC-58.4
- **Kod:** [`lib/yenileme.ts`](../../lib/yenileme.ts), [`components/OrtakYenileme.tsx`](../../components/OrtakYenileme.tsx), [`lib/son-guncelleme-oku.ts`](../../lib/son-guncelleme-oku.ts) · `sonBasariliGuncellemeyiOku`
- **Kullanan ekranlar:** ekip listesi (`/program`, US-52); Tamamlanan ve Bekleyen işler listeleri (US-58, T-58.1); Dijital Günlük ekranları (T-13.1): ekip özeti (`/katilim`), katılımcı devam listesi (`/katilim/katilimcilar`), haftalık ve sprint bazlı devam (`/katilim/haftalik`), toplu katılım (`/katilim/toplu`). 360 paneli (`/degerlendirme`) aynı davranışı kendi "Yenile"siyle yapar (T-3.3).
- **Kaynak adı (T-13.1):** ekran kaynak adını verirse hata metni kaynağı söyler: "Dijital Günlük verisi alınamadı. Önceki veri gösteriliyor." "Yenile" yalnızca ekranın kaynağını yeniden okur; ClickUp aktarımı başlatmaz.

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

## Tamamlanan ve Bekleyen listeleri (T-58.1)

- **Karşıladığı AC'ler:** AC-58.1, AC-58.2, AC-58.3
- İki liste de aynı `OrtakYenileme` bileşenini kullanır: son başarılı güncelleme, **Yenile**, hata ve **Tekrar dene** ekip listesindeki gibidir. İlk yükleme hatasında tablo **—** ile görünür.
- Yenilemede liste ve sekmelerdeki sayılar sunucudan yeniden okunur:
  - Kart CLOSED yapılınca Bekleyen'den Tamamlanan'a geçer; toplam değişmez.
  - Sprinte kart eklenince toplam 1 artar, çıkarılınca 1 azalır.
- **Seçim korunur:** program, ekip, sprint ve arama adreste (`?program=…&ekip=…&sprint=…&ara=…`) durur; `router.refresh` adresi değiştirmez.
- **Kart ClickUp'ta açılır:** iki listede de başlığın yanındaki **ClickUp'ta aç ↗** bağlantısı kartı ClickUp'ta yeni sekmede açar (`ClickUpBaglantisi`, `gecikmis.ts` · `clickupAdresi`). Başlığın kendisi kart detayına gider (T-54.2).
- Testler: `features/ekip-listesi/yansitma.test.ts`.
