# Program İlerlemesi: katılım ve üretim sütunları

- **Task:** [CU-z8r3feb6nu · 143 · E6-T02 · Katılım ve üretim sütunlarını bağla](https://app.clickup.com/t/z8r3feb6nu)
- **AC:** F6.1 AC-02, AC-03, AC-04
- **Dayandığı kurallar:** ortak devam kuralı (T-20.0), ekip özeti (T-29.1), sprint bazlı devam (T-34.1), iş sayım kuralı (T-53.0), Geride / Planında (T-47.1), ekip durumu (T-48.1), ekip listesi (T-46.1, T-59.1), son güncelleme (T-24.1, T-52.2), ekran ve aktif ekipler (E6-T01)
- **Kod:** [`lib/program-ilerlemesi-secimi.ts`](../../lib/program-ilerlemesi-secimi.ts) (program, sprint ve aktif ekip seçimi; E6-T12 uyarı kuralı da kullanır) · [`lib/program-ilerlemesi-secimi-oku.ts`](../../lib/program-ilerlemesi-secimi-oku.ts) (seçimin okuması) · [`lib/program-ilerlemesi.ts`](../../lib/program-ilerlemesi.ts) (hücreler ve bağlantılar) · [`lib/program-ilerlemesi-oku.ts`](../../lib/program-ilerlemesi-oku.ts) (kaynaklar ve son güncelleme) · ekran: `/program/ilerleme` ([`features/program-ilerlemesi/`](../../features/program-ilerlemesi/))

## Kapsam

Ekran, sprint seçimi ve aktif ekip satırları E6-T01'de kuruldu. Bu task her satırın **Katılım** ve **Üretim** hücresini doldurur. **Gelişim** sütunu E6-T03'te bağlanır, o zamana kadar "—" gösterir.

Veri katmanı ekrandan bağımsız yazıldı ve ekran gelince bağlandı (PO, Ayşegül, 12 Aralık 2026).

## Kural

Epic 6 yeni hesap yapmaz; Epic 2 ve 3'ün ortak kurallarını ve satırlarını kullanır. Bunun için şu kodlar `features/`'tan `lib/`'e taşındı; Epic 2 ve 3'ün davranışı değişmedi:

- ekip özetinin devam girdisi ve katılımcı kuralı: [`lib/ekip-devam-girdisi.ts`](../../lib/ekip-devam-girdisi.ts);
- ekip listesinin satırı: [`lib/ekip-listesi.ts`](../../lib/ekip-listesi.ts);
- ekip listesinin kart çevirisi: [`lib/ekip-listesi-girdisi.ts`](../../lib/ekip-listesi-girdisi.ts);
- ekip listesinin okuması: [`lib/ekip-listesi-oku.ts`](../../lib/ekip-listesi-oku.ts).

1. **Sprint ve satırlar** ekrandan (E6-T01) gelir. Sprint seçili değilse ("Aktif sprint yok") hücreler "—" gösterir.
2. **Katılım (Epic 2):** ekip özetinin kuralıyla (`ekipEtkinlikDevami`) hesaplanır.
   - Katılımcılar bugün ekipte olan, mentor olmayan üyelerdir.
   - Etkinlikler programla sınırlanır, sonra seçili sprintin günleriyle (başlangıç ve bitiş dahil) süzülür. Sprint bazlı devam da aynı süzgeci kullanır.
   - Sprintte ekibin etkinliği yoksa oran "—"dir, %0 değil.
3. **Üretim (Epic 3):** ekip listesinin satırıdır (`ekipSatiri`): planlanan (toplam), tamamlanan ve bekleyen iş, bir de durum.
   - Ekip, görevlerle `ortak.squads.app_id` üzerinden eşlenir; katılım ise `ortak.squads.id` üzerinden.
   - Seçili sprint programın aktif sprintiyse durum (Geride, Planında, …) hesaplanır.
   - Değilse durum "—" olur. Ekip listesinde tek sprint seçilince de böyledir, çünkü Geride / Planında bugüne göre hesaplanır.
4. **Kaynak yoksa yalnızca o sütun "Veri yok"** olur, diğeri çalışır (AC-04).
   - Katılım: Dijital Günlük okuması tamam değilse (görünüm yok, izin yok ya da hata) ya da programlar, üyelikler veya etkinlikler okunamazsa.
   - Üretim: ekip listesinin verisi okunamazsa ya da ekibin `app_id`'si yoksa.
5. ~~**Son güncelleme (AC-03):**~~ 197'de sütun başlıklarından kalktı; AC-03 bu karara göre güncellenmeli. Eski kural:
   - Katılım: Günlük'ün son güncellemesi (`sonGuncellemeyiOku("gunluk")`), katılım ekranlarındaki gibi.
   - Üretim: ClickUp'ın son başarılı güncellemesi (`sonBasariliGuncellemeyiOku("clickup")`), ekip listesindeki gibi.
6. **Hücre bağlantıları:** değeri olan hücre, ilgili epicin görünümünü aynı ekip ve sprint seçili açar. "Veri yok" hücresi bağlantı değildir.
   - Katılım → katılımcı devam listesi `/katilim/katilimcilar?ekip=<ad>&baslangic=<sprint başı>&bitis=<sprint sonu>`. Katılım ekranlarında sprint parametresi olmadığı için sprint tarih aralığıyla verilir.
   - Üretim → ekip listesi `/program?program=<iterasyon>&sprint=<id>&ekip=<ad>`.

Dikkat işaretleri ve önceki sprinte göre değişim E6-T05'te: [dikkat-isaretleri.md](dikkat-isaretleri.md).

## Ekip detayı

Ekip adına tıklanınca ekibin üyeleri ve seçili sprintin 360 puanları açılır (E6-T04): [`ekip-detayi-360.md`](ekip-detayi-360.md).

## Açık sorular

- Epic 2'de ekip başına sprint oranı gösteren bir ekran yok: ekip özeti haftalık, sprint bazlı devam ise programın tamamı içindir. Burada ikisinin kuralı birleştirildi (ekip özetinin katılımcıları + sprintin günleri). Katılım hücresi katılımcı listesini sprint aralığıyla açıyor. "Epic 2 ekranındaki değerle aynı" kabulünün hangi ekranla karşılaştırılacağı netleşmeli.
- Aktif olmayan sprintte üretim durumu "—" gösteriliyor (ekip listesiyle aynı). Kapanmış sprint için de Geride / Planında istenirse ayrı bir kural gerekir.
- Katılım kaynağı okunamazsa ekip özeti oranı "—" gösteriyor; burada AC-04 gereği "Veri yok" yazıyor.
