# Kart detayında açıklama ve doğrulama sonucu

- **Task:** [CU-z8r3fe99j4 · T-54.2 · Kart detayı](https://app.clickup.com/t/z8r3fe99j4) (takip PR'ı)
- **Story:** US-54 · AC-54.3
- **Karar:** TL (Selçuk, 10 Aralık): doğrulama sonucu açıklamadaki "Tamamlanma koşulu" ☐ / ☑ satırlarından; Sıla Ergezen açıklamanın detayda gösterilmesini onayladı.
- **Kaynak:** `izleme.tasks.description_markdown` (divizyon-veri `20261211063200`; senkron ve webhook yazar). Ham katman okunmaz.
- **Kod:** [`lib/kart-aciklamasi.ts`](../../lib/kart-aciklamasi.ts) (saf fonksiyon), okuma `features/ekip-listesi/veri.ts` · `kartAciklamasiniOku`

## Kural

1. Açıklama yalnızca kart detayında, o kart için ve kullanıcının oturumuyla (RLS) okunur; listeler açıklamayı okumaz.
2. **Hikâye:** "User Story (…): …" satırı. **Karşıladığı AC'ler:** "Karşıladığı AC'ler: …" satırının değeri. Yoksa gösterilmez.
3. **Tamamlanma koşulları:** ☐ ya da ☑ ile başlayan satırlar (başında `-`, `*` olabilir). "Tamamlanma koşulu" başlığı varsa yalnızca onun altındakiler, yoksa açıklamadaki bütün kutulu satırlar. ☑ → "Karşılandı", ☐ → "Bekliyor"; başlıkta "2/4 karşılandı".
4. Açıklama markdown olarak işlenmez; kaçışlar ve kalın işaretleri temizlenip düz metin gösterilir ("Açıklamanın tamamı", kapalı gelir).
5. Boş durumlar: açıklama yoksa "Bu kartın ClickUp açıklaması yok."; kutulu satır yoksa doğrulama sonucu gösterilemediği yazılır; okunamazsa hata metni.
6. Kişi alanı (atanan, yazar) okunmaz.

## Not

Dev'de açıklaması dolu 528 kartın 165'inde kutulu koşul satırı var (Program İzleme kartları); diğer squad'ların kabul kriterleri farklı biçimde (ör. "Kabul kriterleri:" altında madde) ve kutu yok, bu kartlarda doğrulama sonucu çıkmaz.
