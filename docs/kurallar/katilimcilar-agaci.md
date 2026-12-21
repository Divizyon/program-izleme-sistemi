# Katılımcılar: filtreler, ağaç, kişi kartı, devam trendi

- **Task:** [CU-z8r3fedn9n · 196 · Katılımcılar ekranını yap](https://app.clickup.com/t/z8r3fedn9n)
- **Ekran:** Katılım → Katılımcılar, `/katilim/katilimcilar` · yetki anahtarı `katilimci_listesi` (değişmedi)
- **Bağımlılık:** 195 (yan menü, üst bar, hesap penceresi). 195'e bağlı hiçbir şeye dokunulmadı; üst bar başlığı bugünkü mekanizmayla ("Katılımcılar").
- **Kod:** [`features/katilim-listesi/`](../../features/katilim-listesi): `agac.ts` (hesap), `agac-yerlesimi.ts` (piksel hesapları), `agac-erisim.ts` (rol, erişim kaydı, model), `KatilimcilarEkrani.tsx`, `KatilimcilarFiltreleri.tsx`, `KatilimciAgaci.tsx`, `DevamTrendi.tsx`, `katilimcilar.css` · testler `*.test.ts(x)`, `e2e/katilimcilar.spec.ts`
- **Tasarım:** "Katılımcılar ekranı V2.1" panosu, dal görünümü. Tasarımdaki ham renk ve px değerleri koda alınmadı; renk, yazı ve boşluk token'lardan. Kartla çelişen yer olursa kart esas.

## Kararlar (PR notuna yazılacak)

1. **Gerçek veri.** Karttaki sayılar (14, 4 squad, 47 kişi, "18.12.2026 02:39") taslaktır. Ekran, eski listenin okumasını (`listeVerisiniOku`, RLS ve rol kontrolü aynen) kullanır. Ekip sayısı "n/N" (N gerçek ekip sayısı).
2. **Eşik.** Bu ekranın kendi "Devam oranı eşiği" vardır: %50 / %60 / %70, varsayılan %60, adreste `?esik=70`. Kırmızı çerçeve ve bar, kişi kartı çizgisi, "Kritik eşik %X" notu ve trend grafiğindeki eşik çizgisi bu eşiği gösterir. "Yalnızca kritik" açıkken eşiğin üstündeki kişiler soluklaşır; eşik seçimi anahtar açıkken görünür, kapalıyken de kırmızılar son seçili eşiğe göredir. **Sistem kritik eşiği (`lib/kritik-esik`, %80) bu ekranda kullanılmaz;** başka ekranlarda aynen kalır.
3. **Tablo kalktı.** Eski tablo, sütun sıralaması ve "Katılımcı devam listesi" ekranı yok. `/katilim/katilimcilar/[id]` rotası ve ona giden bağlantılar çalışır; kişi kartına "Ayrıntı" bağlantısı konmadı (kartta yok).
4. **Sprint.** Gerçek sprint verisi var (`ortak.sprints`, T-34.1 ile aynı kaynak), bu yüzden Sprint sekmesinde ve kişi kartındaki "Sprint katılımı"nda "Örnek veri" etiketi **yok**. Sprint verisi okunamazsa ya da program henüz sprint başlatmadıysa ekran açılır; sprint trendi boş mesaj verir, kişi kartında sprint barı "veri yok" yazar. Örnek veri üretilmez.
5. **Kişi kodu (S01, S02…).** Veride kod alanı yok. Ekibin aktif üyeleri ada göre (Türkçe alfabe) sıralanıp 1'den numaralanır; kod filtreden bağımsızdır (kişinin ekibindeki sırası). Bir kişi ekip değiştirirse ya da yeni biri eklenirse kodlar kayabilir.
6. **Fotoğraf.** `ortak.users.avatar_url`, `avatars` bucket'ından imzalı adres (1 saat; kullanıcının oturumuyla, RLS). Ortak parça `lib/avatar.ts` (bucket adı, imza süresi, baş harfler) ve `components/KisiFotografi.tsx`; `features/profil` aynı sabitleri artık oradan alır. Fotoğraf yoksa ya da adres alınamazsa baş harfler.
7. **Köşe 5px; daireler hariç, yalnız bu ekran.** `katilimcilar.css`, ekranın kök öğesinde (`[data-katilimcilar-ekrani]`) `--radius-sm/md/lg: 5px` tanımlar; ortak token'lar, DESIGN_RULES, DESIGN.md ve `check:tasarim` değişmedi. Ekranın içindeki açılır listeler portal kullanmaz, bu yüzden değişkeni miras alır.
8. **Trend kapsamı.** Devam trendi seçili ekipleri ve tarih filtresini izler: seçili (boşsa tüm) ekiplerin aktif katılımcıları tek grup, aralığa değen haftalar ve sprintler, oran aralıktaki etkinliklerle.

## Hesap kuralları

- Kişinin oranı seçili aralıktaki etkinliklerle ortak devam kuralından (`lib/devam.ts · bireyselEtkinlikDevami`); yeni hesap yok. Sayılan etkinlik yoksa oran yok → "veri yok" (kesik çizgili çerçeve), %0 değil.
- Ekibin "ort." değeri, üyelerin oranlarının ortalaması değil, katıldı toplamı / paydalar toplamıdır (`ekipEtkinlikDevami`; ekip özetiyle aynı).
- **Kritik:** oran eşiğin **altındaysa**; eşiğe eşitse kritik değil. Karşılaştırma sistemin diğer ekranlarıyla aynı yuvarlamayla yapılır (`lib/durum.ts`): ekranda %59,6 görünen oran tam sayıya yuvarlanınca %60 sayılır.
- Kişi kartı: "Etkinlik katılımı" seçili aralıktaki oran; "Sprint katılımı" bugün başlamış son sprintin kendi etkinlikleriyle (tarih filtresinden bağımsız). Barların üzerindeki çizgi eşiktir.
- Haftalar Pazartesi–Pazar (Türkiye saati), bugünün haftası "devam ediyor" ve kesik çizgili noktayla; eşik altı noktalar kritik çerçeveli ve satırda "kritik" yazılı (renk tek başına anlam taşımaz).

## Veri, yetki, erişim kaydı

- Rol sunucuda kontrol edilir (`katilimciListesiErisimi`); Direktörlük dışına ekran ve veri render edilmez.
- Ağaçta görünen **her aktif katılımcı** için tek istekle erişim kaydı yazılır (kişi adı ve oranı istemciye gider; kişi kartı açılmasa da). Yazılamazsa ekran gösterilmez (503). Bu ekranda sistemin kritik filtresi uygulanmaz, "Yalnızca kritik" kişileri çıkarmaz (soluklaştırır); bu yüzden ağaçtaki herkes kayıt altındadır.
- Bağımsız okumalar `Promise.all` ile paralel (ortak veri, Günlük katılımı, kritik eşik, kişiler, sprintler). Kişi verisi paylaşılan önbelleğe girmez (sayfa isteğe göre çizilir).

## Davranış

- Filtreler adreste tutulur (`?ekip=`, `?baslangic=&bitis=`, `?devam=kritik`, `?esik=`); bir seçim adresi değiştirir, sunucu yeniden hesaplar. Bir pencere açıkken başkası açılınca öncekinin yerini alır; dış tıklama ve Esc kapatır.
- Ağaç: başlangıçta dallar kapalı ve ipucu yazar. Ekibe tıklayınca seçili kart büyür, diğerleri geri çekilir, kişiler soldan kayarak açılır; tekrar tıklayınca kapanır. Satır ipucu devam ve devamsızlık oranını söyler.
- Kişi kartı fotoğraftan büyüyerek açılır; başka kişiye tıklayınca geçer; kapatma düğmesi, Esc ve aynı kişiye tekrar tıklama kapatır, odak kişi düğmesine döner. Kart ağaç tuvalinin içinde kalır.
- `prefers-reduced-motion` açıkken animasyonlar kapalıdır. Ekip ve kişi düğmeleri klavye ile odaklanır (Enter / Boşluk).

## Tasarım revizesi (V2.1'in aynısı)

Esad kararıyla ekran "PO-S Katılımcılar V2.1" tasarımının aynısıdır; kabul kriterleri esastır, çelişirse kriter kazanır.

- Filtreler "Katılımcı ağacı" başlığının altında, solda. Çipler 44 px; açık çip siyah dolgulu. "Yalnızca kritik" çipi anahtardır: açınca eşik penceresi de açılır.
- Ağaç tasarımdaki sabit tuvalde (1212 px; dar ekranda yatay kayar): merkez **daire** (açık turuncu hale, kesik halka, turuncu daire ve ikon), squad kartları yay şeklinde 130 px aralıkla. Seçili squad sağa 36 px kayıp 1,1 büyür, ötekiler sola kayıp 0,9 küçülür ve sönükleşir; merkezden seçili karta turuncu, noktaları akan bağlantı; kişiler yelpaze eğrilerle (kritik kırmızı, ötekiler turuncu) sağ sütunda açılır.
- **Daireler:** merkez düğüm, kişi fotoğrafı düğmesi ve kişi kartı kapatma düğmesi tam yuvarlaktır; bu yalnız `katilimcilar.css` içindeki `.katilimcilar-daire` ile verilir. Ortak token, DESIGN_RULES ve `check:tasarim` değişmedi. PR notu: "196: merkez düğüm ve kişi kartı kapatma düğmesi tasarım gereği daire, yalnız bu ekranda."
- **Kişi kartı tasarım gibi satırların üstünde açılır** (revize-3, Esad kararı): satırlar kaymaz, tuval uzamaz. Kart seçili satıra dikey ortalı, tuvalin içinde kalacak şekilde sınırlı (`kartKonumu`); satırdaki fotoğrafın üstünde 36 px'lik daire olarak başlar, konum/boyut/köşe geçişiyle büyür, kapanırken küçülür (560 ms sonra kaldırılır). Aynı kişiye tıklamak kapatır, başka kişiye tıklamak kartı oraya taşır; X, Esc de kapatır, odak kişi düğmesine döner. 196 kriterindeki "altındaki satırı örtmez" maddesi Esad'ın kararıyla tasarıma bırakıldı.
- **Filtre pencereleri tasarımla aynı:** Ekip: "Tümünü seç" + ekip adı/kişi sayısı (arama kutusu yok). Tarih: Bu Hafta / Geçen Hafta / Son 2 Hafta / Tüm Program + Başlangıç ve Bitiş girişi (Uygula düğmesi ve "Program:" satırı yok; iki tarih geçerliyse aralık hemen uygulanır). Yalnızca kritik: çip anahtardır, "Devam oranı eşiği" + %50/%60/%70 altı.
- **Yenile düğmesi kaldırıldı** (Esad kararı; kriter 4'ün "Yenile düğmesi" kısmı kalktı). "Son başarılı güncelleme … Başarılı" kalır (197'de o da kalktı; `yenileDugmesi` seçeneği de kaldırıldı, Yenile hiçbir ekranda yok). `components/OrtakYenileme` geriye uyumlu iki isteğe bağlı seçenek aldı: `basta` (üst satırın soluna öğe, sekmeler için) ve `yenileDugmesi` (varsayılan true). Başka ekranlar değişmedi. Hata durumundaki "Tekrar dene" kalır.
- Devam trendi kartı tasarımdaki gibi başlıksız: solda sekmeler (sağdaki son güncelleme 197'de kalktı); grafik 640×270 birim, noktalar 138 birim aralıkla, altı t2 dolgulu; liste 36 px sıra kutulu.
- Renkler token'lardan (turuncu = `brand`, kritik = `destructive`); durum yazı renginde değil nokta ve "(kritik)" metniyle.
- "Örnek veri" etiketleri gerçek veri olduğu için yok (karar 4).
