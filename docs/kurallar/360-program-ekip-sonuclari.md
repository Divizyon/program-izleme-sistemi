# 360° program ve ekip dönem sonuçları (E5-T02)

- **Task:** [CU-z8r3feb6nh · 134 · E5-T02 · Program ve ekip dönem sonuçlarını değerlendirici türü kırılımıyla göster](https://app.clickup.com/t/z8r3feb6nh)
- **AC:** US-5.1.2: AC-1–7 · US-5.1.3: tümü · US-5.1.4: AC-1, 3, 4, 5 (F5.1)
- **Bağımlılık:** E5-T01 ([dönem seçimi](360-donem-secimi.md)): seçilen dönem = sprint başına seçenek, içinde sprintin ekip dönemleri.
- **Ekran:** `/degerlendirme`, "Program ve ekip sonuçları" kartı; yalnızca Direktörlük.
- **Kod:** [`features/degerlendirme-360/donem-sonuclari.ts`](../../features/degerlendirme-360/donem-sonuclari.ts) (kurallar, saf) · [`ProgramEkipSonuclari.tsx`](../../features/degerlendirme-360/ProgramEkipSonuclari.tsx) · [`okuma.ts`](../../features/degerlendirme-360/okuma.ts)
- **Veri:** T-3.3 okumasındaki `deg360.pizle_360_v1` (katılımcı yetkinlik puanı, ekip yetkinlik ortalaması, katılımcı tür ve genel puanları) ve `pizle_360_tur_v1` (katılımcı × yetkinlik × tür). Yeni görünüm yok; kopyalanmaz (K4).

## Ne gösterilir

Seçilen dönemde her yetkinlik için bir satır, yanında **Program** ve seçilen **Ekip** sütunu; en altta ayrı satır olarak **Genel dönem puanı**. Değerlendirici türü seçicisi: Toplam, Kendini, Akran (ekip arkadaşı), Mentor, Program yürütücüsü.

| Değer                                     | Kaynak                                                                                       |
| ----------------------------------------- | -------------------------------------------------------------------------------------------- |
| Program, yetkinlik, toplam                | Geçerli katılımcıların yetkinlik puanı (`competency_score`) ortalaması, Program İzleme'de    |
| Program, yetkinlik, türe göre             | Geçerli katılımcıların tür puanı (`pizle_360_tur_v1.score`) ortalaması, Program İzleme'de    |
| Program, genel dönem puanı                | Geçerli katılımcıların genel puanı (`overall_score`) ortalaması; türe göre `self_score` vb.  |
| Ekip, yetkinlik, toplam                   | 360'ın yetkinlik bazlı ekip ortalaması (`team_competency_score`), hesaplanmaz                |
| Ekip, genel dönem puanına dayalı ortalama | **360'tan gelmiyor:** "veri yok" (açık soru 1)                                               |
| Ekip, türe göre                           | **360'tan gelmiyor:** "veri yok" (açık soru 1)                                               |
| Program yürütücüsü türü                   | **360 vermiyor** (`pizle_360_tur_v1`'de yok, `program_team_score` boş): her yerde "veri yok" |

## Kurallar

- **Geçerli puan:** alanında boş olmayan puan. Katılımcı yalnızca puanı olan alanın ortalamasına ve sayısına girer; diğer alanlarda hesaba girer.
- **Akran eşiği:** akranı 3'ten az olan katılımcının akran puanı ve genel dönem puanı boştur ([akran eşiği](360-akran-esigi-seviye.md)); bu iki alanın ortalamasına ve sayısına girmez, öz, mentor ve yetkinlik puanlarında girer.
- **Katılımcı sayısı:** her değerin altında "N katılımcı". Ekip yetkinlik ortalamasında N, o yetkinlikte puanı olan üye sayısıdır.
- **Ölçek:** her değer ölçekle yazılır: "3,5 / 5" (en çok iki ondalık, tr-TR). 360 puanları 1–5 (divizyon-veri `docs/izleme/pizle_360_v1-envanter-ekip.md`); görünümlerde ölçek kolonu yok, gelince buradan okunur. Tek ölçek olduğu için farklı ölçekli değer yan yana gelmez.
- **Veri yok:** puanı olmayan yetkinlik ya da tür "veri yok" yazar, 0 yazmaz. Toplam yalnızca gelen puanlardan oluşur.
- **Ekipler:** seçilen dönemin bütün sonuç satırlarındaki ekipler (tamamlanma oranı satırı dahil); ekip üyeliği 360'ın dönem–ekip ilişkisinden. Değerlendirmeye katılıp sonucu olmayan ekip listede "sonuç yok" ile kalır.
- **Katılımcılar:** ortak kişi listesinde eşleşen katılımcılar (ekranda gösterilenlerle aynı); eşleşmeyen ya da pasif kişi ortalamaya girmez.
- **Gizlilik:** sunucuda dönem × ekip başına yalnızca toplam ve sayı tutulur; istemciye katılımcı kimliği, tek tek puan ya da değerlendirici kimliği gitmez. Toplu değer olduğu için kişi düzeyi izninden bağımsız gösterilir.

## Açık sorular

1. **Ekip değerleri (Selçuk'a soruldu, 12 Aralık):** Genel dönem puanına dayalı ekip ortalaması ve türe göre ekip sonucu 360'tan gelmiyor. Seçenekler: (a) program ortalamasıyla aynı kuralla katılımcılardan Program İzleme'de hesaplamak, (b) 360 verene kadar "veri yok". Kod (a) için hazır: `EKIP_HESABI_ACIK = true` yapılınca hesaplanır.
2. **Program yürütücüsü türü:** 360 görünümlerine eklenmesi gerekiyor (360 squad'ı).
3. **Ölçek:** görünümlere ölçek (en az / en çok puan) kolonu eklenmeli mi?
4. **Eşleşmeyen katılımcı:** ortak listede olmayan katılımcı program ortalamasına girmiyor. Girmeli mi?
