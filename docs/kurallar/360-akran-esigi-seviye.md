# 360: akran eşiği, rol bazlı seviye ve yeni görünümler

- **Task:** [CU-z8r3fe99hj · 051 · T-3.3 · 360 okuma sorgusunu yaz](https://app.clickup.com/t/z8r3fe99hj)
- **PO kararı:** Sıla Ergezen, 10 Aralık 01:26 ve 20:37
- **Görünümler:** divizyon-veri#203 (`20261211074900`), sözleşme `docs/izleme/pizle_360_v1-sozlesme.md` Rev. 18
- **Kod:** [`akran-esigi.ts`](../../lib/degerlendirme-360/akran-esigi.ts), [`ek-gorunumler.ts`](../../lib/degerlendirme-360/ek-gorunumler.ts), [`seviye-adaptoru.ts`](../../lib/degerlendirme-360/seviye-adaptoru.ts), okuma [`okuma.ts`](../../lib/degerlendirme-360/okuma.ts), depo [`degerlendirme-360-deposu.ts`](../../lib/supabase/degerlendirme-360-deposu.ts)

## Akran eşiği (PO 20:37)

1. Bir dönemde katılımcıyı 3'ten az akran (`rater_type = teammate`) değerlendirdiyse şunlar boş gösterilir: akran puanı, genel dönem puanı, envanter farkı, akran metinleri, öz değerlendirme farkındaki akran ve karşılaştırma puanı, fark ve kör nokta / gizli güç etiketi, rol seviyelerinde akran satırının puanı ve seviyesi.
2. Öz, mentor ve program yürütücüsü puanları görünür. Katılımcı satırı düşmez, değerlendirme dışında sayılmaz.
3. Eşik altı şöyle bilinir: 360'ın işareti (`peer_hidden`) ya da dönemin ilişki satırlarında farklı akran sayısının 3'ten az olması. `pizle_360_v1` puan satırında 360 akran puanını dolu verdiyse kararı ezilmez.
4. Kim kime görünümünde (`pizle_360_iliski_v1`) eşik yoktur: ortalama ve yetkinlik puanları görünür.

## Rol bazlı seviye ve T-3.4

5. Karşılaştırma anahtarı: yetkinlik, değerlendirme türü, kaynak, rol (`rater_role`) ve yetkinlik tanımı (`competency_definition_key`). Bir satırda bunlardan biri boşsa adaptör sonuç üretmez; ekran "360 bekleniyor" yazar.
6. Role göre puan ve seviye `pizle_360_tur_v1`'den. Seviye yalnızca 360'ın rol seviyesidir; boşsa "—" yazılır, Program İzleme hesaplamaz.
7. Program düzeyi seviye (`pizle_360_program_seviye_v1`) okunmuyor: alanlar 360 ile netleşecek (PO).

## Metinler, öz farkı, ekip ortalaması

8. Açık uçlu metinler (`pizle_360_metin_v1`) yalnızca Direktörlüğe gösterilir. Değerlendirilen, değerlendirici türü, yetkinlik, soru ve metin gösterilir; değerlendirenin adı okunmaz.
9. Öz değerlendirme farkı (`pizle_360_oz_farki_v1`): öz, akran, mentor, karşılaştırma puanı, fark ve etiket (Kör nokta / Gizli güç).
10. Envanter farkı (`baseline_gap`) ve ekip satırında yetkinlik bazında ekip ortalaması (`team_competency_score`) 360'tan geldiği gibi gösterilir.
11. Yeni görünümlerde de doğrulama hatası raporlanır, ortak listede olmayan ya da pasif kişinin satırı gösterilmez ve eşleşmeyen kayıtlara yazılır, gösterilen her kişi için erişim kaydı yazılır, okuma aktarım log'una bir satır yazar.
