# Sprint kapanış kaydı

- **Task:** [CU-z8r3fe99gz · 034 · T-45.1 · Sprint kapanış kaydını al](https://app.clickup.com/t/z8r3fe99gz)
- **Story:** US-45 · Direktör, sprint kapandığında hangi epic'lerin teslim edildiğini, hangilerinin açık kaldığını ve hangilerinin devredildiğini görmek ister; geçmiş sprinti kapanış anındaki bilgilerle değerlendirir.
- **Karşıladığı AC'ler:** AC-45.1
- **Dayandığı kurallar:** Ortak iş sayım kuralı (T-53.0, [`is-sayim-kurali.md`](is-sayim-kurali.md)) · ClickUp geçmiş spike'ı (T-18.1, [`clickup-gecmis-ve-engel.md`](../spike/clickup-gecmis-ve-engel.md))
- **Kod:** [`lib/sprint-kapanis.ts`](../../lib/sprint-kapanis.ts) · testler: [`lib/sprint-kapanis.test.ts`](../../lib/sprint-kapanis.test.ts)
- **Durum:** Tech Lead onayı bekliyor

## Neden gerekli

ClickUp bir kartın eski sprintini, eski durumunu ya da eski hedef tarihini vermez (spike T-18.1). Açık bir epic sonraki sprinte devredildiğinde ClickUp'ta artık yeni sprintte görünür; eski sprintte ne durumda kaldığı kaybolur. Bu yüzden kapanış anındaki hali **biz** saklarız. Kayıt **geriye dönük oluşturulamaz**: ilk sprint kapanmadan saklama hazır olmalı.

## Kural

1. **Ne zaman:** Sprint kapanırken, açık işler sonraki sprinte **devredilmeden önce**. Sprint başına **bir** kayıt alınır.
2. **Ne saklanır:**
   - Kapanış zamanı (kaydın alındığı an)
   - Kapsam: o an sprintte bulunan epic'ler; her epic bir kez, son gelen haliyle. Silinen epic alınmaz.
   - Her epic'in durumu (ClickUp'taki adıyla) ve hedef tarihi (yoksa boş).
   - Her epic'in sonucu: durumu `CLOSED` ise **teslim**, diğer bütün durumlarda **açık** (ortak iş sayım kuralı).
3. **Kayıt değişmez.** Kart sonradan başka sprinte taşınsa, durumu ya da hedef tarihi değişse de kayıt kapanış anındaki gibi kalır. Aynı sprint için ikinci kayıt reddedilir.
4. **Kayıt yoksa** ekranda `Kapanış verisi bulunmuyor` yazar. Örneğin saklama kurulmadan önce kapanan sprintler için.
5. **Devredildi** bilgisi bu task'ta yok. Bir epic'in devredildiğini anlamak için kapanış kaydı sonraki sprintin kapsamıyla karşılaştırılır; bu karşılaştırma ve sonuç ekranı T-45.2'de.

## Örnek (testlerde var)

Sprint 3, 11 Aralık 2026 18:00'de kapanıyor. Sprintte iki epic var: E-1 `Closed`, E-2 `in progress`. Kapanış kaydı alındıktan sonra E-2 sprint 4'e devrediliyor, durumu `Open`, hedef tarihi 18 Aralık oluyor.

| Epic | Kayıttaki sprint | Kayıttaki durum | Kayıttaki hedef tarih | Sonuç  |
| ---- | ---------------- | --------------- | --------------------- | ------ |
| E-1  | Sprint 3         | Closed          | 11 Aralık 2026        | Teslim |
| E-2  | Sprint 3         | in progress     | 11 Aralık 2026        | Açık   |

## Önerilen saklama (divizyon-veri için girdi)

> Tablo bu repoda değil, `divizyon-veri`'de migration ile kurulur (ADR-0020). Aşağıdaki yalnızca öneridir.

```text
program_izleme.sprint_kapanis
  sprint_id        text primary key   -- sprint başına bir kayıt
  kapanis_zamani   timestamptz not null
  epicler          jsonb not null      -- [{ id, ad, durum, hedefTarih, sonuc }]
  kaydedilme_zamani timestamptz not null default now()
```

- Yalnızca ekleme: `update` ve `delete` RLS ile kapalı. Kaydı senkron (Edge Function) yazar, panel yalnızca okur.
- Panel kaydı `pizle_sprint_kapanis_v1` görünümünden okur ve `kapanisGorunumu()` ile doğrular.

## Açık sorular (Tech Lead / PO)

1. **Kaydı ne tetikler?** Öneri: saatlik senkron (ADR-0005) sprintin bitiş zamanının geçtiği ilk çalışmada kaydı alır. Bu durumda devir, bitişten en az bir senkron sonra yapılmalı; aksi halde devredilen epic kayıtta görünmez. Devri kim, ne zaman yapıyor?
2. **ClickUp'ta epic nedir?** Kartlardaki `pi-epic-N` etiketi mi, ayrı bir kart türü mü? Kapsam buna göre okunacak.
3. **Teslim durumu:** Ortak iş sayım kuralındaki açık soru burada da geçerli. Yalnızca `Closed` mı teslim sayılmalı, yoksa `completed` ve `accepted` da mı?
4. **Veri altyapısı:** Tablo ve görünüm `divizyon-veri`'de açılmadan bu kural senkrona ve ekrana bağlanamıyor. Kartta yazdığım engel buydu.
