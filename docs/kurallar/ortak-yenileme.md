# Ortak yenileme ve hata davranışı

- **Task:** [CU-z8r3fe99jt · 081 · T-52.2 · Ortak yenileme ve hata davranışını ekle](https://app.clickup.com/t/z8r3fe99jt)
- **Karşıladığı AC'ler:** AC-52.3, AC-58.4
- **Kod:** [`lib/yenileme.ts`](../../lib/yenileme.ts), [`components/OrtakYenileme.tsx`](../../components/OrtakYenileme.tsx), [`lib/son-guncelleme-oku.ts`](../../lib/son-guncelleme-oku.ts) · `sonBasariliGuncellemeyiOku`
- **Kullanan ekranlar:** ekip listesi (`/program`, US-52); Tamamlanan ve Bekleyen işler listeleri (US-58, T-58.1); Dijital Günlük ekranları (T-13.1): ekip özeti (`/katilim`), katılımcı devam listesi (`/katilim/katilimcilar`), haftalık ve sprint bazlı devam (`/katilim/haftalik`), toplu katılım (`/katilim/toplu`). 360 paneli (`/degerlendirme`) aynı davranışı kendi "Yenile"siyle yapar (T-3.3).
- **Kaynak uyarı alanı (T-13.1, E4-T07):** ekran okunan kaynağı verirse (`kaynak="gunluk" | "marketplace" | "degerlendirme"`) uyarı kaynağı söyler. Metinler tek yerde: [`lib/kaynak-uyarisi.ts`](../../lib/kaynak-uyarisi.ts). "Yenile" yalnızca ekranın kaynağını yeniden okur; ClickUp aktarımı başlatmaz.
  - Başarısız okuma: "Dijital Günlük'e / Marketplace'e / 360° Değerlendirme'ye şu an ulaşılamıyor. Önceki veri gösteriliyor." ve **Tekrar dene**.
  - Hiç başarılı okuma yoksa: "… şu an ulaşılamıyor. Veri yok."
  - Kısmi okuma: "x kayıt alınamadı." x, `import_log.rejected`; eşleşmeyen kayıtlar bu sayıya girmez. Sayı bilinmiyorsa "Bazı kayıtlar alınamadı."
  - Okuma başarılı olunca uyarı kalkar. Her ekran yalnızca kendi kaynağını verir; bir kaynağın hatası öteki kaynağın görünümünü etkilemez.
  - Ortak boş metni `VERI_YOK` ("Veri yok"): boş durum gösteren kartlar ve ekranlar bunu kullanır.
- **Okuma log'u (T-13.1):** Günlük, Marketplace ve 360° her ekran okumasında (açılış ve "Yenile"), başarısız olsa da, `izleme.import_log`'a bir satır yazar (`mode = screen`). Başarısız okumada `result = failed` ve `errors`'ta `{ kod: "OKUMA", asama, neden }` olur; neden veritabanı hata kodu ve mesajıdır, anahtar ya da kişisel veri yazılmaz. Log yazılamaması okumayı durdurmaz, okunan veri ekranda kalır. İzin sorgusunun hatası kaynağın okunması sayılmaz, log yazmaz. Kural: divizyon-veri `docs/izleme/kaynak-okuma-zamani.md`. Kod: `lib/okuma-logu.ts`.

## Kural

> Tüm ekranlar düzeltmesi (197 · [CU-z8r3fedprw](https://app.clickup.com/t/z8r3fedprw), 19 Aralık 2026, PO Sıla Aktaş ve Sıla Ergezen): ekranlarda son güncelleme / son okuma zamanı gösterilmez ve normal **Yenile** düğmesi yoktur; sayfa yenilenince veri yeniden okunur. Hata durumundaki **Tekrar dene** kalır. Kaynak durumu ekranı (Ayarlar › Veri) ve Raporlar bu karardan etkilenmez.

1. ~~**Son başarılı güncelleme:**~~ Ekranda gösterilmez (197). Aşağıdaki okuma, kısmi başarı uyarısı için kullanılmaya devam eder: Ekranın üstünde, kaynağın `izleme.import_log`'daki son `result` değeri `success` ya da `partial` olan satırın zamanı yazar (GG.AA.YYYY SS:dd, Türkiye saati). Kayıt yoksa "Henüz güncelleme kaydı yok".
   - ClickUp için yalnızca saatlik (`hourly`) ve gece tam (`full`) senkronu sayılır; webhook satırları karışmaz (`lib/kaynak-durumu.ts` · `SAYILAN_MODLAR`, kaynak durumu ekranıyla aynı).
   - Günlük, Marketplace ve 360 için mod süzgeci yok; o kaynakların satırları görünümler okundukça kendiliğinden eklenir.
2. ~~**Yenile:**~~ Düğme kaldırıldı (197). **Tekrar dene** ekranın tamamını sunucudan yeniden okur (`router.refresh`).
3. **Veri alınamazsa:** "Veri alınamadı. Önceki veri gösteriliyor." ve **Tekrar dene**. Son başarılı okumanın içeriği ekranda kalır.
4. **İlk yükleme hatası** (önceki veri yok): "Veri alınamadı. Sayılar gösterilemiyor.", **Tekrar dene** ve tablo sayılar **—** ile görünür.

## Notlar

- Önceki veri tarayıcıda tutulur: sayfa tamamen yeniden yüklenirse (F5) önceki veri yoktur, ilk yükleme kuralı geçerlidir.
- **Kısmi başarılı** (`partial`: bazı kayıtlar reddedildi ama veri geldi) da son güncelleme sayılır; yanında "Bazı kayıtlar alınamadı." uyarısı görünür (Selçuk, 10 Aralık). `failed` sayılmaz.

## Tamamlanan ve Bekleyen listeleri (T-58.1)

- **Karşıladığı AC'ler:** AC-58.1, AC-58.2, AC-58.3
- İki liste de aynı `OrtakYenileme` bileşenini kullanır: hata ve **Tekrar dene** ekip listesindeki gibidir (son güncelleme ve Yenile 197'de kalktı). İlk yükleme hatasında tablo **—** ile görünür.
- Yenilemede liste ve sekmelerdeki sayılar sunucudan yeniden okunur:
  - Kart CLOSED yapılınca Bekleyen'den Tamamlanan'a geçer; toplam değişmez.
  - Sprinte kart eklenince toplam 1 artar, çıkarılınca 1 azalır.
- **Seçim korunur:** program, ekip, sprint ve arama adreste (`?program=…&ekip=…&sprint=…&ara=…`) durur; `router.refresh` adresi değiştirmez.
- **Kart ClickUp'ta açılır:** iki listede de başlığın yanındaki **ClickUp'ta aç ↗** bağlantısı kartı ClickUp'ta yeni sekmede açar (`ClickUpBaglantisi`, `gecikmis.ts` · `clickupAdresi`). Başlığın kendisi kart detayına gider (T-54.2).
- Testler: `features/ekip-listesi/yansitma.test.ts`.
