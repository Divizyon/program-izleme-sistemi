# 360° dönem seçimi ve güncellik (E5-T01)

- **Task:** [CU-z8r3feb6ng · 133 · E5-T01 · Dönem verisini 360°'tan oku, dönem seçimini ve güncellik bilgisini yap](https://app.clickup.com/t/z8r3feb6ng)
- **AC:** US-5.1.1: AC-1–6 · US-5.1.5: AC-1–3
- **Ekran:** `/degerlendirme` (360° değerlendirme sonuçları), yalnızca Direktörlük
- **Kod:** [`lib/degerlendirme-360/donem-secimi.ts`](../../lib/degerlendirme-360/donem-secimi.ts) (kurallar, saf) · [`okuma.ts`](../../lib/degerlendirme-360/okuma.ts) · [`degerlendirme-360-deposu.ts`](../../lib/supabase/degerlendirme-360-deposu.ts)
- **Veri:** T-3.3 okumasına ek olarak `deg360.pizle_360_donem_v1` (`period_id`, `sprint_id`, `published_at`, `sprint_starts_on`, `sprint_ends_on`; service_role) ve sprint adları için `ortak.sprints` (RLS). Kopyalanmaz (K4).

## Dönem nedir

360°'ta dönem **sprint × ekip**tir: her ekibin her sprintte ayrı bir dönem kimliği vardır. Program İzleme'de dönem seçicide **sprint başına bir seçenek** vardır; o sprintin bütün ekip dönemleri birlikte seçilir, ekip ve program sonuçları bu dönemlerden gelir (PO Sıla Aktaş, 12 Aralık). Dönemler 360°'ın dönem kimliğiyle tanınır (PO, 10 Aralık): seçenek içindeki dönem kimliklerini taşır.

| Durum                                                           | Seçenek                                                    |
| --------------------------------------------------------------- | ---------------------------------------------------------- |
| Sistem dönemi                                                   | Sprint adı (ör. "Sprint 4")                                |
| Aynı sprintte başka kaynaktan dönem (envanter, aktarılan akran) | Ayrı seçenek: "Sprint 4 · Aktarılan akran değerlendirmesi" |
| Sprinti olmayan (aktarılan eski) dönem                          | Kendi başına bir seçenek, dönem başlığıyla                 |
| Sprint adı okunamadı                                            | Dönem başlığı                                              |

## Kurallar

- **Görünen dönemler:** kapanmış ve **yayımlanmış** (`result_status = published`; K1, T-3.3'ten beri). Görünüm onaylanmış dönemi de verir, burada süzülür.
- **Sıra:** en yeni üstte; sprintin başlangıç günü yeniden eskiye, gün bilinmiyorsa yayım zamanı.
- **Açılış:** listenin ilki (sonucu gelmiş en son dönem) seçili; altında sprintin tarih aralığı (GG.AA.YYYY – GG.AA.YYYY).
- **Dönem değişince:** ekip, kişi ve ilişki sonuçları yalnızca seçilen seçeneğin dönemlerinden gösterilir (istemcide, yeni okuma yok).
- **Yeniden okuma (Tekrar dene ya da sayfa yenileme; Yenile düğmesi 197'de kalktı):** seçili seçenek listede kaldıysa korunur; kalktıysa (yayından kaldırıldı) en son döneme dönülür. Yeni yayımlanan dönem yeniden okumadan sonra listeye girer.
- **Boş:** yayımlanmış dönem yoksa "Yayımlanmış 360° dönemi yok." (hata değil).
- **Güncellik:** "Son yayımlanan dönem: <ad> · <yayım tarihi>". "Son başarılı okuma" ve dönem başlığındaki "Güncellendi" 197'de kalktı.
- **360°'a ulaşılamazsa (F4.4):** son başarılı okumanın verisi ekranda kalır, hata mesajı ve **Tekrar dene** çıkar; hiç başarılı okuma yoksa "360° verisi yok.". Son başarılı okuma yalnızca tarayıcıda, sayfa açıkken tutulur; kalıcı saklanmaz.
- **Başlığı girilmemiş dönem:** dönem kartının başlığında ve "Kim kimi değerlendirdi" tablosunun Dönem sütununda sprint adı gösterilir; sprint adı da bilinmiyorsa "Adsız dönem" (QA, 13 Aralık).
- Dönem satırı hatalıysa hata raporunda "Dönem bilgisi" olarak görünür; sonuçlar yine gösterilir.
