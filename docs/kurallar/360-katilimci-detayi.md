# 360: katılımcı detayı, kim kime ve öz algı etiketi

- **Task:** [CU-z8r3feb6nj · 135 · E5-T03 · Katılımcı düzeyinde kim kime hangi puanı vermiş ve öz algı etiketini göster](https://app.clickup.com/t/z8r3feb6nj)
- **US:** US-5.1.4 (AC-2, 6, 7, 8), US-5.1.7 (AC-1–7)
- **Bağımlılık:** E5-T01 (dönem seçimi), T-3.3 (okuma ve akran eşiği: [360-akran-esigi-seviye.md](360-akran-esigi-seviye.md))
- **Kod:** [`katilimci-detayi.ts`](../../features/degerlendirme-360/katilimci-detayi.ts), bileşen [`KatilimciDetayi.tsx`](../../features/degerlendirme-360/KatilimciDetayi.tsx)

## Nerede

1. Yalnızca Gelişim görünümünde (`/degerlendirme`), "Katılımcı detayı" kartında. Kart kişi düzeyi yetkisi olan role görünür; dönem seçicide seçilen dönemin katılımcılarından biri seçilir.

## Puanlar

2. Değerlendirici türüne göre puanlar (öz, akran (ekip arkadaşı), mentor, program yürütücüsü), genel dönem puanı ve yetkinlik puanları ayrı alanlarda gösterilir. Değerler 360'tan geldiği gibidir; Program İzleme hesaplamaz.
3. Katılımcıyı 3'ten az farklı akran değerlendirdiyse akran puanı ve genel dönem puanı yerine "Akran sayısı yetersiz" yazar ("veri yok" yazmaz). Öz, mentor ve program yürütücüsü puanları görünür. Aynı metin dönem kartındaki katılımcı puanları tablosunda da kullanılır.

## Öz algı

4. Her yetkinlikte öz puan, diğerlerinin (akran, mentor, program yürütücüsü) ortalaması, fark ve etiket gösterilir. Kaynak `pizle_360_oz_farki_v1`: `self_score`, `comparison_score`, `self_gap`, `self_gap_label`.
5. Etiket 360'ta hesaplanır, Program İzleme yeniden hesaplamaz: `blind_spot` → "Kör nokta", `hidden_strength` → "Gizli güç". 360 etiket vermediyse (fark 1,0'dan küçük) etiket hücresi boştur ("—"); "yeterli" ya da başka bir değerlendirme yazılmaz.
6. Fark işaretiyle gösterilir: artı "öz puan lehine", eksi "diğerleri lehine".
7. Etiket ve fark şu durumlarda gösterilmez, nedeni fark hücresinde yazar:
   - akran eşiği altında: "Akran sayısı yetersiz" (diğerlerinin ortalaması da gösterilmez, çünkü akran puanını açığa çıkarabilir),
   - öz puan yoksa: "Öz değerlendirme gelmedi",
   - diğerlerinin ortalaması yoksa: "Diğerlerinin değerlendirmesi gelmedi",
   - 360 fark vermediyse: "360 farkı vermedi".
8. Etiket seviye ya da sıralama değildir; seviyeden ve "İlerleme yok" işaretinden ayrı, düz metin olarak kendi sütununda durur. Etiket yalnızca katılımcı düzeyinde vardır; ekip ve program sonuçlarında yoktur.

## Kim kime

9. Yalnızca Direktörlük görür (okumada `iliskiler` yalnız Direktörlüğe gelir). Kaynak `pizle_360_iliski_v1`: her yetkinlikte değerlendiren, türü ve verdiği puan (`competency_scores`), ayrıca her değerlendirenin ortalaması (`average_score`).
10. Akran eşiği bu görünümde uygulanmaz.
11. Değerlendirici kimliği ve puanı ekip ve program görünümlerine ve dışa aktarımlara girmez.

## Açık uçlu cevaplar

12. Seçilen katılımcının açık uçlu cevapları metin olarak gösterilir; görme yetkisi T-3.3'teki gibidir (yalnız Direktörlük, değerlendirenin adı gösterilmez, eşik altında akran metni "Akran sayısı yetersiz"). Cevaplar puana, değişime ve ilerleme hesaplarına girmez.
