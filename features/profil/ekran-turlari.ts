import type { Adim } from "./tur";

// Ekran turları (z8r3feet64): üst bardaki soru işareti, görüntülenen ekranın
// adımlarını TanitimTuru ile gösterir. Hedefler ekranda görünen adla bulunur
// (bölüm başlığı, düğme adı); ekranda olmayan hedefin adımı atlanır. Bir
// başlık ya da düğme adı değişirse buradaki ad da değişir
// (ekran-turlari.test.ts kaynakta arar).

const BASLIK = { css: "header h1" };
const TABLO = { css: "main table" };
const TABLO_BASLIGI = { css: "main thead" };
const ILK_SATIR = { css: "main tbody tr" };
const bolum = (ad: string) => ({ bolum: ad });
const dugme = (ad: string) => ({ dugme: ad });
const etiket = (ad: string) => ({ css: `main [aria-label="${ad}"]` });

const DEGERLENDIRME_DONEMI: Adim = {
  hedef: etiket("Dönem"),
  baslik: "Dönem seçimi",
  metin:
    "Hangi dönemin sonuçlarına bakacağınızı buradan seçin. Sayfadaki bütün puanlar seçtiğiniz döneme göre değişir.",
};

const SONUCLAR: readonly Adim[] = [
  {
    hedef: BASLIK,
    baslik: "Değerlendirme Sonuçları",
    metin:
      "Programın 360 değerlendirme sonuçlarının özeti. Ekiplerin yetkinliklerini program geneliyle karşılaştırırsınız.",
  },
  DEGERLENDIRME_DONEMI,
  {
    hedef: dugme("Filtrele"),
    baslik: "Ekip seçimi",
    metin:
      "Filtrele'ye basıp bir ekip seçin. Alttaki tabloda çubuklar ve Fark sütunu seçtiğiniz ekibe göre çizilir.",
  },
  {
    hedef: etiket("Dönem özeti"),
    baslik: "Dönemin özeti",
    metin:
      "Genel dönem puanı 5 üzerindendir. Yanındaki kutularda değerlendirilen kişi sayısı, envanter ilerlemesi, uyumlu öz değerlendirme ile ilerlemeyen ve gerileyen katılımcılar var.",
  },
  {
    hedef: bolum("değerlendirme sonuçları"),
    baslik: "Yetkinlik ortalamaları",
    metin:
      "Her satır bir yetkinliktir. Çubuk seçili ekibin ortalamasını, dikey çizgi program genelini gösterir. Çubuk çizgiyi geçiyorsa ekip programın üstündedir.",
  },
];

/** Adres kalıbı → adımlar; `[...]` tek adres parçasıdır (lib/yetki.ts gibi). */
export const EKRAN_TURLARI: Record<string, readonly Adim[]> = {
  "/": [
    {
      hedef: BASLIK,
      baslik: "Direktörlük Özeti",
      metin:
        "Üç programın genel durumu tek ekranda: aktif katılımcılar, çıkan ürünler, etkinlik katılımı ve takvim.",
    },
    {
      hedef: bolum("Programın özeti"),
      baslik: "Programın özeti",
      metin:
        "Aktif katılımcı, son program günlerinde Günlük'e kayıt bırakan kişi sayısıdır. Çıkan ürün kutusu ürünlerin programlara dağılımını gösterir.",
    },
    {
      hedef: etiket("Programların etkinlik katılımı"),
      baslik: "Programların etkinlik katılımı",
      metin:
        "Her program bir dosya gibi üst üste durur. Arkadaki programın adına basınca o dosya öne gelir.",
    },
    {
      hedef: etiket("Dönem türü"),
      baslik: "Haftalık ya da Sprint",
      metin:
        "Grafiği haftalara ya da sprintlere göre görmek için buradan seçin. Sprint yalnız Yazılım Programı'nda var.",
    },
    {
      hedef: etiket("Ekip seçimi"),
      baslik: "Ekip seçimi",
      metin:
        "Bir ekibe basınca büyük oran ve grafik o ekibe geçer. Kesik çizgi program ortalamasıdır. Grafikte bir noktaya basınca o haftanın oranı yazılır.",
    },
    {
      hedef: etiket("Programların etkinlik takvimleri"),
      baslik: "Etkinlik takvimi",
      metin:
        "Program adına basınca o programın takvimi öne gelir, oklarla ay değişir. Renkli bir güne basınca o günün etkinlikleri takvimin altındaki listede görünür.",
    },
    {
      hedef: bolum("Planlanan ve gerçekleşen"),
      baslik: "Planlanan ve gerçekleşen",
      metin:
        "Takvimde açık olan ayda kaç etkinlik planlandı, kaçı gerçekleşti. Üç programı birlikte sayar.",
    },
    {
      hedef: { css: 'main [aria-labelledby="etkinlik-listesi"]' },
      baslik: "Yaklaşan etkinlikler",
      metin:
        "Sıradaki etkinlikler burada. Takvimden bir gün seçtiyseniz o günün etkinlikleri görünür, Yaklaşanlar'a basınca listeye dönersiniz.",
    },
  ],

  "/katilim/liste": [
    {
      hedef: BASLIK,
      baslik: "Katılımcı Listesi",
      metin:
        "Programlardaki bütün katılımcılar ve katılım oranları. Bu ekranın her açılışı erişim kaydına yazılır.",
    },
    {
      hedef: etiket("Program ve ekip filtresi"),
      baslik: "Program ve ekip",
      metin:
        "Önce programı, sonra ekibi seçin. Liste seçiminize göre hemen daralır.",
    },
    {
      hedef: { css: 'main input[placeholder="İsimle ara"]' },
      baslik: "İsimle ara",
      metin: "Adın ya da soyadın birkaç harfini yazmanız yeterli.",
    },
    {
      hedef: TABLO_BASLIGI,
      baslik: "Tablo ne gösteriyor?",
      metin:
        "Etkinlik katılımı, katıldığı sprint sayısı, ortalama devam ve iterasyon katılım oranı kişi başına yazılır.",
    },
    {
      hedef: ILK_SATIR,
      baslik: "Kişinin kartı",
      metin:
        "Satıra basınca kişinin kartı açılır: özellikleri ve yetkinliklerini gösteren genel profili.",
    },
    {
      hedef: dugme("Karşılaştır"),
      baslik: "Kişileri karşılaştırın",
      metin:
        "Karşılaştır'a basın, listeden 2–4 kişi seçin ve düğmeye yeniden basın. Kişiler yan yana açılır.",
    },
    {
      hedef: etiket("Sayfalar"),
      baslik: "Sayfalar",
      metin: "Listenin devamı için okları kullanın.",
    },
  ],

  "/etkinlikler": [
    {
      hedef: BASLIK,
      baslik: "Etkinlikler",
      metin:
        "Programların etkinlikleri, planı ve katılımı. Bitiş saati geçen etkinlik gerçekleşti sayılır.",
    },
    {
      hedef: etiket("Program filtresi"),
      baslik: "Program seçimi",
      metin: "Seçtiğiniz programa göre takvim ve bütün kartlar değişir.",
    },
    {
      hedef: etiket("Görünüm"),
      baslik: "Takvim ya da Liste",
      metin:
        "Aynı ayı takvim ya da liste olarak görürsünüz. Listede etkinliğin saati, durumu ve katılanı satırında yazar.",
    },
    {
      hedef: etiket("Etkinlik takvimi"),
      baslik: "Etkinlik takvimi",
      metin:
        "Oklarla ay değişir. Renkli bir güne basınca o günün etkinliği ile kayıt ve katılım sayıları açılır. İşaretlerin anlamı takvimin altında yazar.",
    },
    {
      hedef: bolum("Haftalık katılım"),
      baslik: "Haftalık katılım",
      metin:
        "Bir önceki haftanın etkinlikleri günlerine göre dizilir. Çubuktaki sayı o etkinliğe katılan kişi sayısıdır.",
    },
    {
      hedef: bolum("Planlanan ve gerçekleşen"),
      baslik: "Planlanan ve gerçekleşen",
      metin:
        "Takvimde açık olan ayda planlanan etkinliklerin kaçı gerçekleşti.",
    },
    {
      hedef: bolum("Katılım özeti"),
      baslik: "Katılım özeti",
      metin:
        "Etkinlik türüne göre katılım. Oran, katılanların kayıt yaptıranlara bölümüdür. Kayıt dışı gelen olursa %100'ü geçebilir.",
    },
    {
      hedef: bolum("Ekip kırılımı"),
      baslik: "Ekip kırılımı",
      metin:
        "Yayı uzun olan ekipten daha çok kişi katılmıştır. Fareyle bir ekibin üstüne gelince sayısı ortada yazar.",
    },
  ],

  "/program/plan": [
    {
      hedef: BASLIK,
      baslik: "Program Planı",
      metin:
        "Her ekibin yol haritası ve iterasyonların başında teslimi planlanan işler.",
    },
    {
      hedef: { css: 'main [aria-label$="yol haritası"]' },
      baslik: "Ekibin yol haritası",
      metin:
        "Her kutu bir ekiptir. Çizginin üstünde programın iterasyonları ve tarihleri sırayla durur.",
    },
    {
      hedef: { css: 'main a[href^="?sprint="]' },
      baslik: "Bir iterasyonun planı",
      metin:
        "İterasyona basınca o dönemin planı yol haritalarının altında açılır. Plan kaydı alınmamış dönemde bunu yazan bir not görürsünüz.",
    },
    {
      hedef: bolum("Teslim durumu"),
      baslik: "Teslim durumu",
      metin:
        "Epic başına kart sayısı, kapananlar ve teslimin zamanında olup olmadığı. Kartları görüntüle'ye basınca kartlar açılır.",
    },
  ],

  "/program/ilerleme": [
    {
      hedef: BASLIK,
      baslik: "Program İlerlemesi",
      metin:
        "Squad'ların planladığı ve tamamladığı işler. Tamamlanan, ClickUp'ta Closed olan kartlardır.",
    },
    {
      hedef: etiket("Squad seç"),
      baslik: "Squad seçimi",
      metin:
        "Oka basıp bir squad seçin. Alttaki dört sayı seçtiğiniz squad'a göre değişir.",
    },
    {
      hedef: { css: "main .sp-akis" },
      baslik: "İterasyon seçimi",
      metin:
        "Bir iterasyona basınca bütün ekran o iterasyonun sonundaki duruma geçer.",
    },
    {
      hedef: etiket("Toplam iş"),
      baslik: "Dört sayı",
      metin:
        "Seçili squad'ın toplam, tamamlanan, bekleyen ve geride kalan işleri yan yana durur. Squad'ın adı bu kutuda yazar.",
    },
    {
      hedef: { css: 'main svg[aria-label*="iş tamamlandı"]', kap: "section" },
      baslik: "Squad kartı",
      metin:
        "Halka işlerin ne kadarının bittiğini gösterir. Alttaki sütunlarda gri plan, renkli tamamlanandır. Çizgili sütun o haftanın plandan geride kaldığını anlatır.",
    },
    {
      hedef: etiket("Geride olan squadlar"),
      baslik: "Geride olan squadlar",
      metin:
        "Seçili haftada planının %90'ının altında kalan squad'lar, en çok geride olan üstte.",
    },
    {
      hedef: etiket("Planda olan squadlar"),
      baslik: "Planda olan squadlar",
      metin: "Seçili haftada planının en az %90'ına ulaşan squad'lar.",
    },
  ],

  "/program/ilerleme/ekip/[id]": [
    {
      hedef: BASLIK,
      baslik: "Ekibin ayrıntısı",
      metin: "Ekipteki üyelerin 360 değerlendirme puanları.",
    },
    {
      hedef: bolum("Açık uyarılar"),
      baslik: "Açık uyarılar",
      metin: "Bu ekip için dikkat isteyen durumlar.",
    },
    {
      hedef: TABLO,
      baslik: "Üyelerin puanları",
      metin:
        "Her üyenin kendisinden, akranlarından, mentordan ve program yürütücüsünden aldığı puanlar ile genel dönem puanı.",
    },
    {
      hedef: bolum("Rol bazlı seviye"),
      baslik: "Rol bazlı seviye",
      metin: "Puanların, değerlendirenin rolüne göre karşılık geldiği seviye.",
    },
  ],

  "/program/kapanis": [
    {
      hedef: BASLIK,
      baslik: "Program Sonucu",
      metin:
        "Program bittiğinde hangi squad'ın ne kadar iş tamamladığını gösterir.",
    },
    {
      hedef: etiket("Sprint sonunda tamamlanan"),
      baslik: "Sprint sonundaki sayılar",
      metin:
        "Üstteki dört kutu toplam işi, sprint sonunda tamamlananı, bitmeyeni ve sonradan tamamlananı gösterir.",
    },
    {
      hedef: bolum("Squad bazında iş sonucu"),
      baslik: "Squad bazında sonuç",
      metin:
        "Her satırda squad'ın tamamlanan, sonradan tamamlanan ve açık kalan işleri ile toplamı var.",
    },
    {
      hedef: bolum("Başarı oranı karşılaştırması"),
      baslik: "Başarı oranı",
      metin:
        "Nihai başarı, sonradan tamamlananları da sayar. %90 ve üstü İyi, %80–89 Takipte, %80'in altı Eşik altı'dır.",
    },
    {
      hedef: bolum("Genel sonuç"),
      baslik: "Genel sonuç",
      metin:
        "Bütün squad'ların işleri tek halkada: sprint sonunda tamamlanan, sonradan tamamlanan ve hâlâ açık olan.",
    },
  ],

  "/program/rapor": [
    {
      hedef: BASLIK,
      baslik: "Program Raporu",
      metin: "Bir sprintin paylaşmaya hazır raporu.",
    },
    {
      hedef: dugme("Rapor arşivi"),
      baslik: "Geçmiş raporlar",
      metin:
        "Önceki sprintlerin listesi açılır. Birine basınca ekrandaki rapor o sprinte geçer.",
    },
    {
      hedef: dugme("PDF indir"),
      baslik: "PDF indirme",
      metin: "Ekrandaki raporu PDF dosyası olarak bilgisayarınıza indirir.",
    },
    {
      hedef: bolum("Sprint hedefi ve plan"),
      baslik: "Hedef ve plan",
      metin:
        "Sprintin başındaki ve bugünkü plan, arada eklenen ve çıkarılan işler. Plan uyumu, tamamlananın güncel plana oranıdır.",
    },
    {
      hedef: bolum("Tamamlanma durumu"),
      baslik: "Tamamlanma durumu",
      metin:
        "Tamamlanan ve bekleyen işler, kartların durumlara dağılımı ve epic bazında ilerleme.",
    },
    {
      hedef: bolum("Zaman performansı"),
      baslik: "Zaman performansı",
      metin:
        "Kaç iş gecikti, kaçı zamanında, erken ya da geç kapandı. En uzun gecikme gün olarak yazar.",
    },
    {
      hedef: bolum("Ekip görünümü"),
      baslik: "Ekip görünümü",
      metin: "Ekiplerin ilerlemesi, devam oranı ve durumu yan yana.",
    },
    {
      hedef: bolum("Sprint kapanışı"),
      baslik: "Sprint kapanışı ve yorumunuz",
      metin:
        "Direktör yorumu alanına yazdığınız not PDF'e eklenir. Kaydedilmez, sayfadan çıkınca silinir.",
    },
  ],

  "/katilim": [
    {
      hedef: BASLIK,
      baslik: "Ekip Özeti",
      metin:
        "Yazılım Programı ekiplerinin devamı, ürünleri ve sprint aktivasyonu. Kişi adı gösterilmez.",
    },
    {
      hedef: bolum("Ortalama devam"),
      baslik: "Ortalama devam",
      metin:
        "Etkinliklere gelme oranı. Altında katılanlar, online katılanlar, mazeretliler ve gelmeyenler ayrı yazar.",
    },
    {
      hedef: bolum("Üretilen ürün"),
      baslik: "Üretilen ürün",
      metin: "Marketplace'teki ürünler, durumlarına göre.",
    },
    {
      hedef: bolum("Kritik devamsızlık"),
      baslik: "Kritik devamsızlık",
      metin:
        "Devamı kritik eşiğin altında kalan kişi sayısı. Sınırda olanlar ayrıca yazar.",
    },
    {
      hedef: bolum("Sprint aktivasyonu"),
      baslik: "Sprint aktivasyonu",
      metin:
        "Son sprintteki etkinliklerin en az yarısına gelen aktif, daha azına gelen düşük aktif, hiç gelmeyen pasiftir.",
    },
    {
      hedef: bolum("Ekiplerin devam oranı"),
      baslik: "Ekiplerin devam oranı",
      metin:
        "Her ekibin haftalık devam çizgisi. Son sprint sütunu önceki sprinte göre değişimi, Kritik sütunu eşiğin altındaki kişi sayısını gösterir.",
    },
    {
      hedef: { css: 'main a[title="Eşiği değiştir"]' },
      baslik: "Kritik eşik",
      metin: "Kırmızı kesik çizgi bu eşiktir. Değiştirmek için buraya basın.",
    },
  ],

  "/degerlendirme": SONUCLAR,
  "/degerlendirme/[program]/sonuclar": SONUCLAR,

  "/degerlendirme/[program]/envanter": [
    {
      hedef: BASLIK,
      baslik: "Envanter Değerlendirmesi",
      metin: "Kişi başına 360 ve envanter puanları.",
    },
    DEGERLENDIRME_DONEMI,
    {
      hedef: TABLO_BASLIGI,
      baslik: "Sütunlar",
      metin:
        "Önce 360 puanları gelir: öz, akran, mentor, yürütücü ve teknik. Envanter bölümünde dönem başı, dönem sonu ve aradaki fark var.",
    },
    {
      hedef: { css: 'main button[aria-label$="cevapları gör"]' },
      baslik: "Açık uçlu cevaplar",
      metin:
        "Cevapları gör'e basınca kişinin açık uçlu cevapları ayrı bir pencerede açılır.",
    },
    {
      hedef: etiket("Sayfalar"),
      baslik: "Sayfalar",
      metin: "Listenin devamı için Önceki ve Sonraki'ye basın.",
    },
  ],

  "/degerlendirme/[program]/detay": [
    {
      hedef: BASLIK,
      baslik: "Değerlendirme Detayı",
      metin: "Kimin kime hangi puanı verdiğini kişi kişi gösterir.",
    },
    DEGERLENDIRME_DONEMI,
    {
      hedef: etiket("Değerlendirme özeti"),
      baslik: "Dönemin özeti",
      metin:
        "Programdaki katılımcı sayısı ve yapılan değerlendirme, beklenen sayıyla birlikte.",
    },
    {
      hedef: etiket("Ekip"),
      baslik: "Ekibe göre daraltın",
      metin: "Kişi listesini tek ekibe indirir. Tümü bütün ekipleri getirir.",
    },
    {
      hedef: { css: 'main section[aria-labelledby="ekip-uyeleri"]' },
      baslik: "Kişi seçimi",
      metin:
        "Listeden ya da aramadan bir kişiye basın. Puan tablosu o kişiye geçer.",
    },
    {
      hedef: { css: 'main section[aria-labelledby="kisi-puanlari"]' },
      baslik: "Kişinin puanları",
      metin:
        "Üstte öz puan, diğerlerinin ortalaması ve fark. Altta her değerlendirenin yetkinliklere verdiği puanlar satır satır.",
    },
    {
      hedef: dugme("Filtrele"),
      baslik: "Değerlendirici ve yön",
      metin:
        "Puanları değerlendiren türüne göre süzün. Yön ile kişinin aldığı ve verdiği puanlar arasında geçersiniz.",
    },
  ],

  "/degerlendirme/[program]/seviyeler": [
    {
      hedef: BASLIK,
      baslik: "Yetkinlik Seviyeleri",
      metin:
        "Seçtiğiniz yetkinlikte herkesin öz, akran ve mentor puanı yan yana.",
    },
    DEGERLENDIRME_DONEMI,
    {
      hedef: { css: 'main [role="group"][aria-label="Ekip"]' },
      baslik: "Ekip seçimi",
      metin:
        "Tek bir ekibe bakmak için adına basın. Adın yanındaki sayı ekipteki kişi sayısıdır.",
    },
    {
      hedef: { css: 'main [role="group"][aria-label="Yetkinlik"]' },
      baslik: "Yetkinlik seçimi",
      metin: "Bir yetkinliğe basınca tablodaki bütün puanlar ona geçer.",
    },
    {
      hedef: TABLO,
      baslik: "Renkler ne anlatıyor?",
      metin:
        "Yeşil güçlü, gri yeterli, kırmızı gelişmeli puandır. Kesik çerçeveli kutuda puan yoktur. Ölçek tabloların üstünde yazar.",
    },
  ],

  "/degerlendirme/esikler": [
    {
      hedef: BASLIK,
      baslik: "İlerleme Yok Eşikleri",
      metin:
        "Bir yetkinlikteki ilerleme eşiğin altında kalırsa “ilerleme yok” diye işaretlenir. Eşikleri buradan belirlersiniz.",
    },
    {
      hedef: TABLO_BASLIGI,
      baslik: "Tablo",
      metin:
        "Her yetkinliğin güncel eşiği ve son değişikliği yazar. Eşiği girilmemiş yetkinlikte 0 kullanılır.",
    },
    {
      hedef: { css: "main tbody form" },
      baslik: "Yeni eşik",
      metin:
        "Değeri yazıp Kaydet'e basın. İşaretler yeni eşikle yeniden hesaplanır.",
    },
  ],

  "/uretim": [
    {
      hedef: BASLIK,
      baslik: "Ürünler",
      metin:
        "Programlardan çıkan ürünler ve Marketplace'teki olgunluk seviyeleri. Kutunun büyüklüğü ürün sayısını gösterir.",
    },
    {
      hedef: { css: "main .ddKap" },
      baslik: "Dönem seçimi",
      metin:
        "Seçtiğiniz döneme kadar başlayan bütün ürünler sayılır. Eski dönemlere dönünce sayılar azalır.",
    },
    {
      hedef: bolum("Gelişim programları"),
      baslik: "Programlar",
      metin:
        "Bir programa basınca o programın kategorileri açılır. Kategoriye basınca içindeki ürünler listelenir.",
    },
    {
      hedef: etiket("Konum"),
      baslik: "Neredesiniz?",
      metin:
        "Seçtiğiniz program burada yazar. Tümü'ye basınca bütün programlara dönersiniz.",
    },
    {
      hedef: bolum("olgunluk seviyesi"),
      baslik: "Olgunluk seviyesi",
      metin:
        "Yayında, Beta, Demo ve Durduruldu ürünleri. Kutuya basınca ürünler listelenir, Ürüne git yeni sekmede ürünü açar.",
    },
  ],

  "/uretim/[id]": [
    {
      hedef: BASLIK,
      baslik: "Ürünün ayrıntısı",
      metin: "Marketplace'teki ürünün bilgileri.",
    },
    {
      hedef: etiket("Kategori, platformlar ve teknolojiler"),
      baslik: "Kategori ve teknolojiler",
      metin: "Ürünün kategorisi, çalıştığı platformlar ve teknolojileri.",
    },
    {
      hedef: { css: 'main [aria-labelledby="olgunluk-gecmisi"]' },
      baslik: "Olgunluk geçmişi",
      metin: "Ürünün seviyesi zamanla nasıl değişti.",
    },
  ],

  "/raporlar": [
    {
      hedef: BASLIK,
      baslik: "Raporlar",
      metin: "Üç programı birlikte gösteren aylık rapor.",
    },
    {
      hedef: dugme("Rapor arşivi"),
      baslik: "Geçmiş aylar",
      metin:
        "Önceki ayların listesi açılır. Birine basınca ekrandaki rapor o aya geçer.",
    },
    {
      hedef: dugme("PDF indir"),
      baslik: "PDF indirme",
      metin: "Ekrandaki raporu PDF dosyası olarak bilgisayarınıza indirir.",
    },
    {
      hedef: bolum("Katılım seyri"),
      baslik: "Katılım seyri",
      metin:
        "Programların haftalık etkinlik katılımı. Kesik çizgi program ortalamasıdır.",
    },
    {
      hedef: bolum("Aktif katılımcı"),
      baslik: "Aktif katılımcı",
      metin:
        "Her sütun bir haftadır. Üstteki kesik çizgi toplam katılımcı sayısını gösterir.",
    },
    {
      hedef: bolum("Planlanan ve gerçekleşen"),
      baslik: "Planlanan ve gerçekleşen",
      metin: "Ayın etkinlik planı, altında etkinlik türlerine göre dağılımı.",
    },
    {
      hedef: bolum("Etkinlik dökümü"),
      baslik: "Etkinlik dökümü",
      metin:
        "Ayın bütün etkinlikleri tarih, saat ve durumuyla. Filtrele ile listeyi daraltın.",
    },
  ],

  "/talep-destek": [
    {
      hedef: BASLIK,
      baslik: "Talep ve Destek",
      metin:
        "Dijital Günlük'ten gelen destek ve geri bildirim talepleri. Talebin içeriği ve sahibi gösterilmez.",
    },
    {
      hedef: { css: 'main section[aria-label^="Özet"]' },
      baslik: "Gelen, yanıtlanan, bekleyen",
      metin:
        "Bekleyen, henüz ilk yanıtı verilmemiş taleptir. Geri alınan talepler sayılmaz.",
    },
    {
      hedef: bolum("Haftalık gelen talepler"),
      baslik: "Haftalık gelen talepler",
      metin:
        "Destek ve geri bildirim ayrı çizgidir. Bir haftaya basınca o haftanın sayıları grafiğin üstünde ve altında yazar.",
    },
  ],

  "/yeni-medya": [
    {
      hedef: BASLIK,
      baslik: "Yeni Medya Programı",
      metin:
        "Bu sayfa henüz boş. Programın etkinlikleri, katılımcıları ve değerlendirmeleri menüdeki ekranlarda.",
    },
  ],

  "/animasyon": [
    {
      hedef: BASLIK,
      baslik: "Animasyon Programı",
      metin:
        "Bu sayfa henüz boş. Programın etkinlikleri, katılımcıları ve değerlendirmeleri menüdeki ekranlarda.",
    },
  ],

  "/katilim/katilimcilar/[id]": [
    {
      hedef: BASLIK,
      baslik: "Katılımcının ayrıntısı",
      metin:
        "Kişinin devamı ve Günlük aktifliği. Bu ekranın her açılışı erişim kaydına yazılır.",
    },
    {
      hedef: TABLO,
      baslik: "Kayıtlar",
      metin: "Kişinin kayıtları tarihi ve durumuyla satır satır yazar.",
    },
  ],

  "/katilim/toplu": [
    {
      hedef: BASLIK,
      baslik: "Toplu Katılım",
      metin:
        "Programın başından bugüne ortalama devam. Kişi bazlı veri gösterilmez.",
    },
    {
      hedef: bolum("Program Geneli Ortalama Devam"),
      baslik: "Program geneli",
      metin: "Bütün squad'ların ortalama devam oranı.",
    },
    {
      hedef: bolum("Squad Bazlı Toplu Oranlar"),
      baslik: "Squad'lar",
      metin: "Her squad'ın kendi ortalama devam oranı.",
    },
  ],

  "/katilim/gunluk": [
    {
      hedef: BASLIK,
      baslik: "Günlük Aktifliği",
      metin:
        "Dijital Günlük'e kayıt bırakan katılımcıların oranı. Kayıtların içeriği gösterilmez.",
    },
    {
      hedef: dugme("Filtrele"),
      baslik: "Tarih aralığı",
      metin:
        "Filtrele'ye basıp aralığı seçin. Ekiplerin yanındaki ikinci Filtrele yalnız ekip tablosunu daraltır.",
    },
    {
      hedef: { css: 'main svg[aria-label*="aktiflik oranı"]' },
      baslik: "Zaman içinde",
      metin:
        "Program günlerine göre oran. Aynı kişinin aynı gündeki kayıtları bir kez sayılır.",
    },
    {
      hedef: bolum("Program günleri"),
      baslik: "Program günleri",
      metin: "Her gün için kayıt bırakan, programa başlamış katılımcı ve oran.",
    },
    {
      hedef: bolum("Ekipler"),
      baslik: "Ekipler",
      metin: "Seçili aralıkta ekiplerin aktifliği.",
    },
  ],

  "/katilim/gunluk/talepler": [
    {
      hedef: BASLIK,
      baslik: "Talepler",
      metin:
        "Dijital Günlük'teki geri bildirim ve destek talepleri. İçerik ve sahibi gösterilmez.",
    },
    {
      hedef: dugme("Filtrele"),
      baslik: "Filtrele",
      metin: "Sayıları seçtiğiniz aralığa göre daraltır.",
    },
    {
      hedef: { css: 'main svg[aria-label^="Haftalık gelen"]' },
      baslik: "Haftalık grafik",
      metin: "Haftalara göre gelen ve yanıtlanan talep sayısı.",
    },
    {
      hedef: dugme("Ortalama yanıt süresi"),
      baslik: "Ortalama yanıt süresi",
      metin:
        "Talebin açılışından ilk yanıta kadar geçen süre. Yalnız yanıtlanan talepler sayılır.",
    },
  ],

  "/katilim/haftalik": [
    {
      hedef: BASLIK,
      baslik: "Haftalık Devam",
      metin: "Programın başından bugüne haftalık ortalama devam oranı.",
    },
    {
      hedef: etiket("Devam görünümü"),
      baslik: "Haftalık ya da Sprint",
      metin: "Oranları haftalara ya da sprintlere göre görün.",
    },
    {
      hedef: { css: 'main svg[aria-label*="ortalama devam oranı"]' },
      baslik: "Devam grafiği",
      metin: "Her nokta bir haftadır. Haftalar Pazartesi başlar.",
    },
    {
      hedef: { css: 'main ul[aria-label$="ortalama devam"]' },
      baslik: "Haftaların listesi",
      metin: "Aynı oranlar hafta hafta yazılı.",
    },
  ],

  "/katilim/haftalik/ekipler": [
    {
      hedef: BASLIK,
      baslik: "Ekiplerin Haftalık Devamı",
      metin: "Ekiplerin devamını aynı grafikte karşılaştırırsınız.",
    },
    {
      hedef: etiket("Son biten haftanın özeti"),
      baslik: "Son hafta",
      metin: "Son biten haftanın kısa özeti.",
    },
    {
      hedef: { css: 'main input[aria-label$="grafikte görünsün"]', kap: "li" },
      baslik: "Ekibi gizleyin ya da öne çıkarın",
      metin:
        "Kutunun işaretini kaldırınca ekibin çizgisi gizlenir. Adına basınca o ekip grafikte öne çıkar.",
    },
    {
      hedef: { css: 'main svg[aria-label^="Ekiplerin program haftalarına"]' },
      baslik: "Devam grafiği",
      metin: "Her çizgi bir ekibin hafta hafta devam oranıdır.",
    },
    {
      hedef: bolum("Ekip sıralaması"),
      baslik: "Ekip sıralaması",
      metin:
        "Son haftanın oranı, geçen haftaya göre değişim ve program boyunca ortalama.",
    },
  ],

  "/katilim/kritik-esik": [
    {
      hedef: BASLIK,
      baslik: "Kritik Eşik",
      metin:
        "Devamı bu oranın altında kalan ekip Kritik, eşikte olan Sınırda görünür.",
    },
    {
      hedef: { css: "main form" },
      baslik: "Eşiği değiştirin",
      metin:
        "Yeni oranı yazıp Kaydet'e basın. Durumlar yeni eşikle yeniden hesaplanır.",
    },
    {
      hedef: dugme("Ekip özetine git"),
      baslik: "Ekip özetine dönün",
      metin: "Eşiğin ekiplere etkisini Ekip Özeti'nde görürsünüz.",
    },
  ],

  "/uyarilar": [
    {
      hedef: BASLIK,
      baslik: "Uyarılar",
      metin:
        "Dikkat isteyen ekip, katılımcı ve etkinlikler. Sayfa her açıldığında uyarılar yeniden hesaplanır.",
    },
    {
      hedef: dugme("Filtrele"),
      baslik: "Filtrele",
      metin: "Listeyi uyarı türü, ekip, konu ve karar durumuna göre daraltın.",
    },
    {
      hedef: TABLO_BASLIGI,
      baslik: "Tablo",
      metin:
        "Değer / eşik sütununda önce ölçülen değer, sonra uyarıyı açan sınır yazar. Kapanan uyarılar da listede kalır.",
    },
    {
      hedef: { css: "main tbody summary, main tbody details" },
      baslik: "Karar notu",
      metin:
        "Not ekle'ye basıp aldığınız kararı yazın. Uyarının durumu Karar alındı olur.",
    },
    {
      hedef: dugme("Kaynağa git"),
      baslik: "Kaynağa git",
      metin: "Uyarının geldiği kişiyi, ekibi ya da ekranı açar.",
    },
  ],

  "/uyari-ayarlari": [
    {
      hedef: BASLIK,
      baslik: "Uyarı Ayarları",
      metin:
        "Hangi uyarıların, hangi sınırda çıkacağını belirlersiniz. Değişiklik bir sonraki hesaplamada geçerli olur.",
    },
    {
      hedef: { css: "main tbody form" },
      baslik: "Türü açın ya da kapatın",
      metin: "Kapattığınız türde yeni uyarı çıkmaz.",
    },
    {
      hedef: bolum("Düzenlenebilir eşikler"),
      baslik: "Eşikler",
      metin: "Değeri yazıp Kaydet'e basın. Her eşik ayrı kaydedilir.",
    },
  ],

  "/kaynak-durumu": [
    {
      hedef: BASLIK,
      baslik: "Kaynak Durumu",
      metin: "Ekranlardaki verinin nereden geldiği ve ne zaman güncellendiği.",
    },
    {
      hedef: TABLO,
      baslik: "Kaynaklar",
      metin: "Her kaynağın son güncellemesi ve sonucu.",
    },
  ],

  "/erisim-kayitlari": [
    {
      hedef: BASLIK,
      baslik: "Erişim Kayıtları",
      metin:
        "Kişisel sonuçları kimin, ne zaman ve hangi ekrandan açtığı. Kayıtlar değiştirilemez ve silinemez.",
    },
    {
      hedef: { css: "main form" },
      baslik: "Kayıtları süzün",
      metin: "Tarih aralığını ya da kişiyi seçip Süz'e basın.",
    },
    {
      hedef: etiket("Erişim kayıtları listesi"),
      baslik: "Kayıtlar",
      metin: "Her satır bir açılıştır. Oklarla öteki sayfalara geçersiniz.",
    },
  ],

  "/eslesmeyen-kayitlar": [
    {
      hedef: BASLIK,
      baslik: "Eşleşmeyen Kayıtlar",
      metin:
        "Başka sistemlerden gelip katılımcı, ekip ya da sprint listesinde karşılığı bulunamayan kayıtlar.",
    },
    {
      hedef: etiket("Filtreler"),
      baslik: "Süzme",
      metin: "Filtrele'den kaynağı ve alanı seçin, Süz'e basın.",
    },
    {
      hedef: TABLO,
      baslik: "Kayıtlar",
      metin:
        "Neden sütunu kaydın niçin eşleşmediğini yazar. Kayıt sonradan eşleşirse listeden kendiliğinden kalkar.",
    },
  ],

  "/program": [
    {
      hedef: BASLIK,
      baslik: "Ekipler",
      metin: "Ekiplerin aktif sprintteki durumu ve iş sayıları.",
    },
    {
      hedef: dugme("Filtrele"),
      baslik: "Filtrele",
      metin:
        "Sprinti ve ekibi seçin ya da yalnız geride kalan ekipleri gösterin.",
    },
    {
      hedef: etiket("Geride ekip göstergesi"),
      baslik: "Geride ekip",
      metin: "Aktif sprintte planının gerisinde kalan ekip sayısı.",
    },
    {
      hedef: TABLO,
      baslik: "Ekiplerin tablosu",
      metin:
        "Tamamlanan ya da Bekleyen sayısına basınca o işlerin listesi açılır.",
    },
  ],

  ...Object.fromEntries(
    (
      [
        ["/program/bekleyen", "Bekleyen İşler", "Henüz kapanmamış işler."],
        ["/program/tamamlanan", "Tamamlanan İşler", "Kapanan işler."],
      ] as const
    ).map(([yol, baslik, metin]): [string, readonly Adim[]] => [
      yol,
      [
        { hedef: BASLIK, baslik, metin },
        {
          hedef: etiket("İş listesi geçişi"),
          baslik: "Tamamlanan ya da bekleyen",
          metin: "İki liste arasında buradan geçersiniz.",
        },
        {
          hedef: dugme("Filtrele"),
          baslik: "Filtrele",
          metin: "Listeyi sprinte göre daraltın.",
        },
        {
          hedef: dugme("Ekip listesine dön"),
          baslik: "Ekip listesi",
          metin: "Ekiplerin tablosuna döner.",
        },
      ],
    ]),
  ),

  "/program/gecikmis": [
    {
      hedef: BASLIK,
      baslik: "Gecikmiş Kartlar",
      metin:
        "Aktif sprintte hedef tarihi geçmiş ve kapanmamış kartlar. En uzun gecikme üsttedir.",
    },
    {
      hedef: dugme("Ekipler"),
      baslik: "Ekip listesi",
      metin: "Ekiplerin tablosuna döner.",
    },
  ],

  "/program/kart/[id]": [
    {
      hedef: BASLIK,
      baslik: "Kartın ayrıntısı",
      metin: "ClickUp'taki işin durumu ve tarihleri.",
    },
    {
      hedef: bolum("Hikâye ve kabul kriterleri"),
      baslik: "Hikâye ve kabul kriterleri",
      metin: "İşin ne için yapıldığı ve ne zaman tamam sayılacağı.",
    },
  ],

  "/program/ozet": [
    {
      hedef: BASLIK,
      baslik: "Plan ve Gerçekleşme",
      metin:
        "Sprint başında planlanan epic'lerin kaçı teslim edildi. Her epic bir kez sayılır.",
    },
    {
      hedef: etiket("Plan ve gerçekleşme sekmeleri"),
      baslik: "Sekmeler",
      metin:
        "İlk ve Güncel Plan sekmesinde teslim tarihi değişen kartları görürsünüz.",
    },
    {
      hedef: { css: "main form" },
      baslik: "Geçmiş bir gün",
      metin: "Tarih seçip Göster'e basınca sayılar o günün durumuna döner.",
    },
  ],

  "/program/ozet/plan-degisimi": [
    {
      hedef: BASLIK,
      baslik: "İlk ve güncel plan",
      metin:
        "Sprint başında planlanan kartların ilk ve bugünkü teslim tarihi yan yana.",
    },
    {
      hedef: etiket("Plan ve gerçekleşme sekmeleri"),
      baslik: "Sekmeler",
      metin: "Özet sekmesi planlanan ve tamamlanan sayılarına döner.",
    },
    {
      hedef: dugme("Filtrele"),
      baslik: "Filtrele",
      metin: "Hangi sprintin planına bakacağınızı seçin.",
    },
  ],

  "/program/urun-hedefi": [
    {
      hedef: BASLIK,
      baslik: "Ürün Hedefi",
      metin:
        "Program sonuna kadar yayımlanması beklenen ürün sayısı. Bütün program için tek hedef girilir.",
    },
    {
      hedef: { css: "main form:has(input[name])", kap: "section" },
      baslik: "Hedefi girin",
      metin:
        "Sayıyı yazıp Kaydet'e basın. Sonradan yeniden değiştirebilirsiniz.",
    },
    {
      hedef: bolum("Değişiklik geçmişi"),
      baslik: "Değişiklik geçmişi",
      metin: "Hedefi kimin, ne zaman ve hangi değerden değiştirdiği.",
    },
  ],
};

const DESENLER = Object.entries(EKRAN_TURLARI).map(([adres, adimlar]) => ({
  desen: new RegExp(`^${adres.replace(/\[[^\]]+\]/g, "[^/]+")}/?$`),
  adimlar,
}));

/** Adresteki ekranın turu; turu olmayan adreste null (düğme çizilmez). */
export function ekranTuru(yol: string): readonly Adim[] | null {
  return DESENLER.find(({ desen }) => desen.test(yol))?.adimlar ?? null;
}
