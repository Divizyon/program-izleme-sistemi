# Program İlerlemesi: katılım ve üretim sütunları

- **Task:** [CU-z8r3feb6nu · 143 · E6-T02 · Katılım ve üretim sütunlarını bağla](https://app.clickup.com/t/z8r3feb6nu)
- **AC:** F6.1 AC-02, AC-03, AC-04
- **Dayandığı kurallar:** ortak devam kuralı (T-20.0), ekip özeti (T-29.1), sprint bazlı devam (T-34.1), iş sayım kuralı (T-53.0), Geride / Planında (T-47.1), ekip durumu (T-48.1), ekip listesi (T-46.1, T-59.1), son güncelleme (T-24.1, T-52.2)
- **Kod:** [`lib/program-ilerlemesi.ts`](../../lib/program-ilerlemesi.ts) (hesap) · [`lib/program-ilerlemesi-oku.ts`](../../lib/program-ilerlemesi-oku.ts) (okuma) · ekran: E6-T01 (henüz yok)

## Kapsam

Bu task veri katmanıdır; ekrandan bağımsızdır (PO, Ayşegül, 12 Aralık 2026). Ekran E6-T01'de yapılınca yalnızca bağlama kalır: sprint seçimi, satırların gösterimi ve hücre bağlantıları.

## Kural

Epic 6 yeni hesap yapmaz; Epic 2 ve 3'ün ortak kurallarını ve satırlarını kullanır. Bunun için ekip özetinin devam girdisi ve katılımcı kuralı ([`lib/ekip-devam-girdisi.ts`](../../lib/ekip-devam-girdisi.ts)) ile ekip listesinin satırı, kart çevirisi ve okuması ([`lib/ekip-listesi.ts`](../../lib/ekip-listesi.ts), [`lib/ekip-listesi-girdisi.ts`](../../lib/ekip-listesi-girdisi.ts), [`lib/ekip-listesi-oku.ts`](../../lib/ekip-listesi-oku.ts)) `features/`'tan `lib/`'e taşındı. Epic 2 ve 3'ün davranışı değişmedi.

1. **Satır:** `ortak.squads`'taki her ekip bir kez, ekip adına göre (Türkçe alfabe). Satırda katılımcı adı, kimliği ya da kişi bazlı sayı yoktur.
2. **Sprint:** seçilebilecek sprintler bugünkü programın (`programKapsami`) sprintleridir. Varsayılan seçim `sprintSec` ile yapılır: `?sprint=` geçerliyse o, değilse bugünü kapsayan sprint.
3. **Katılım (Epic 2):** ekip özetinin kuralı (`ekipEtkinlikDevami`). Katılımcılar bugün ekipte olan, mentor olmayan üyelerdir. Etkinlikler programla sınırlanır ve seçili sprintin günleriyle (başlangıç ve bitiş dahil) süzülür. Sprint bazlı devamla aynı süzgeçtir. Sprintte ekibin etkinliği yoksa oran "—"dir, %0 değil.
4. **Üretim (Epic 3):** ekip listesinin satırı (`ekipSatiri`): planlanan (toplam), tamamlanan ve bekleyen iş ile durum. Ekip, görevlerle `ortak.squads.app_id` üzerinden eşlenir; katılım `ortak.squads.id` üzerinden eşlenir.
   - Seçili sprint programın aktif sprintiyse durum (Geride, Planında, …) hesaplanır.
   - Değilse durum "—" olur. Ekip listesinde tek sprint seçilince de böyledir, çünkü Geride / Planında bugüne göre hesaplanır.
5. **Kaynak yoksa yalnızca o sütun "Veri yok"** olur, diğeri çalışır (AC-04).
   - Katılım: Dijital Günlük okuması tamam değilse (görünüm yok, izin yok ya da hata) ya da üyelikler veya etkinlikler okunamazsa.
   - Üretim: ekip listesinin verisi okunamazsa ya da ekibin `app_id`'si yoksa.
   - Ekipler, programlar ya da sprintler okunamazsa ekran hiçbir şey gösteremez; okuma null döner.
6. **Son güncelleme (AC-03):** her sütunun kendi kaynağından gelir.
   - Katılım: Günlük'ün son güncellemesi (`sonGuncellemeyiOku("gunluk")`), katılım ekranlarındaki gibi.
   - Üretim: ClickUp'ın son başarılı güncellemesi (`sonBasariliGuncellemeyiOku("clickup")`), ekip listesindeki gibi.

## Hücre bağlantıları (ekranla birlikte)

Bağlantılar E6-T01'in ekranıyla birlikte yapılır. Hedef adresler:

- Üretim: ekip listesi `/program?program=<iterasyon>&sprint=<id>&ekip=<app_id>`.
- Katılım: katılımcı listesi `/katilim/katilimcilar?ekip=<ad>&baslangic=<sprint başı>&bitis=<sprint sonu>`. Katılım ekranlarında sprint parametresi yok; sprint tarih aralığıyla verilir.

## Açık sorular

- Epic 2'de ekip başına sprint oranı gösteren bir ekran yok; ekip özeti haftalık, sprint bazlı devam ise programın tamamı içindir. Burada ikisinin kuralı birleştirildi (ekip özetinin katılımcıları + sprintin günleri). "Epic 2 ekranındaki değerle aynı" kabulünün hangi ekranla karşılaştırılacağı netleşmeli.
- Aktif olmayan sprintte üretim durumu "—" gösteriliyor (ekip listesiyle aynı). Kapanmış sprint için de Geride / Planında istenirse ayrı bir kural gerekir.
- Katılım kaynağı okunamazsa ekip özeti oranı "—" gösteriyor; burada AC-04 gereği "Veri yok" yazıyor.
