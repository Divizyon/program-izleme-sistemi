# Program İlerlemesi: ekip detayında üyelerin 360 puanları

- **Task:** [CU-z8r3feb6nx · 145 · E6-T04 · Ekip detayında üyelerin 360 puanlarını göster](https://app.clickup.com/t/z8r3feb6nx)
- **AC:** F6.1 AC-05
- **Dayandığı kurallar:** akran eşiği (T-3.3, [`360-akran-esigi-seviye.md`](360-akran-esigi-seviye.md)), rol bazlı seviye (K11 = a, `pizle_360_tur_v1`), erişim kaydı (T-23.2), Gelişim sütunu (E6-T03)
- **Kod:** [`features/degerlendirme-360/ekip-uyeleri.ts`](../../features/degerlendirme-360/ekip-uyeleri.ts) (kural) · [`features/degerlendirme-360/depo.ts`](../../features/degerlendirme-360/depo.ts) (`ekipUyeleriBagimliliklari`) · ekran: `/program/ilerleme/ekip/[id]?sprint=` ([`EkipUyeleri360Ekrani.tsx`](../../features/degerlendirme-360/EkipUyeleri360Ekrani.tsx))

## Kural

1. **Açılış:** Program İlerlemesi'nde sprint seçiliyken ekip adı bağlantıdır; ekip detayını aynı sprintle açar.
2. **Üyeler:** seçili sprintin yayımlanmış 360 dönemindeki, o ekipte kayıtlı üyeler (`pizle_360_v1`, `indicator = 'score'`). Ekip dönem açılışındaki ekiptir (sözleşme §5.1.1) ve `team_id` = `ortak.squads.id` ile eşlenir; ad karşılaştırılmaz. Aynı sprint ve ekipte birden çok yayımlanmış dönem varsa en son güncellenen gösterilir.
3. **Puanlar:** öz, akran, mentor, program yürütücüsü ve genel dönem puanı, 360'ın verdiği gibi (yuvarlanmaz). Puanı olmayan rolde alan boştur.
4. **Akran eşiği:** 360° ekranıyla aynı kural. Üçten az akranı olan üyede akran ve genel dönem puanı boş, diğer puanlar görünür; akran rol seviyesi de boş.
5. **Rol bazlı seviye:** yetkinlik × rol (öz, akran, mentor) için `pizle_360_tur_v1.level_label`. Program İzleme seviyeyi yeniden hesaplamaz; 360° ekranındaki değerle aynıdır. Program yürütücüsünün rol seviyesi yoktur.
6. **Kim kime:** gösterilmez. `pizle_360_iliski_v1` yalnızca akran sayımı için okunur; değerlendirenin kimliği ekrana gitmez.
7. **Yetki:** ekran bireyseldir; yalnızca Direktörlük ve kişi düzeyi 360 izni (`degerlendirme_kisi_sonuc`) olan görür. Yetki ve izin okumadan önce denetlenir.
8. **Erişim kaydı:** gösterilen her üye için, ekran değeri `degerlendirme_360` (360° sonuçlarıyla aynı, E5-T07 gibi; divizyon-veri'de değişiklik gerekmez). Yazılamazsa veri gösterilmez.
9. **Okuma:** görünümler yalnızca seçili sprint ve ekip için okunur; her okuma `import_log`'a `degerlendirme` kaynağıyla yazılır. Ortak kişi listesinde olmayan ya da pasif üye gösterilmez, sayısı yazılır (360° ekranıyla aynı).

## Açık sorular

- Ekip detayı ayrı bir sayfa olarak açılıyor. Kart "ekip satırı açılınca" diyor; satırın içinde açılması isteniyorsa bileşen aynı kalır, yalnızca yeri değişir.
- Erişim kaydı ekran değeri `degerlendirme_360`. Ayrı bir ekran değeri (ör. `ekip_360_detayi`) istenirse divizyon-veri'de kısıt genişletilir.
