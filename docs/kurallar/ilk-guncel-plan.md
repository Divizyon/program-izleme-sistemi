# İlk ve güncel plan (T-44.1 · T-44.2)

- **Story:** US-44
- **Kod:** `lib/ilk-guncel-plan.ts` (`ilkGuncelPlan`), ekran `features/ilk-guncel-plan/`
- **Adres:** `/program/ozet/plan-degisimi`. "Plan ve gerçekleşme" ekranının alt sekmesi (`components/PlanSekmeleri.tsx`). Yalnızca Direktörlük (`ilk_guncel_plan`, [`rol-ve-ekran-yetkileri.md`](rol-ve-ekran-yetkileri.md)).

## Kural

1. **Kartlar:** seçilen sprintin başlangıç planı kaydındaki kartlar (T-41.1). Yalnızca epic etiketli olanlar alınır ve epic'e göre gruplanır; düzen plan ekranıyla aynıdır (`lib/plan-epicleri.ts`). Sprint seçilmezse bugünü kapsayan sprint gösterilir.
2. **İlk plan tarihi:** plan kaydındaki teslim tarihi (`sprint_start_plan_tasks.first_due_date`). Kayıt sonradan değişmez.
3. **Güncel plan tarihi:** kartın bugünkü bitiş günü (`izleme.tasks.due_date`).
4. **Değişen kart:** ilk ve güncel tarihi farklı olan kart. Tarihlerden biri boşken öteki doluysa da değişmiş sayılır.
5. **ClickUp'ta silinen ya da arşivlenen kart** (aktif değil) değişmiş sayılmaz; "Kart ClickUp'ta yok" diye gösterilir.
6. **Epic satırı:**
   - kart sayısı,
   - en geç ilk tarih,
   - en geç güncel tarih,
   - değişen kart sayısı.

   Kartlar "Kartları görüntüle" ile açılır; değişenler üstte gösterilir.

7. **Değişikliğin zamanı gösterilmez.** Ekran görev geçmişini (`task_snapshots`, `task_changes`) okumaz. Kapsam kartın 9 Aralık 20:29 tarihli "istenenler" listesine göre belirlendi; değişiklik zamanı bu listede yok (Selçuk, 10 Aralık).

## Kapsam değişikliği (T-44.2)

Sprintin bugünkü epic kartları, plan kaydıyla aynı kuralla bulunur (`lib/sprint-kartlari-oku.ts`): aktif, üst görevi yok ve ortak sprinti bu sprint (`izleme.tasks.sprint_id`, T-0.8). Plan kaydı da kartları `coalesce(clickup_lists.sprint_id, tasks.sprint_id)` ile seçer (divizyon-veri `20261211045200`); `tasks.sprint_id` önce eşli sprint listesinden, yoksa teslim tarihinden çözülür. Yalnızca sprint listesine bakılsaydı dev'de neredeyse her plan kartı "kapsamdan çıkarıldı" görünürdü.

8. **Sonradan eklendi:** bugün sprintte olup planda olmayan epic kartı. İlk tarihi yoktur; teslim tarihi değişen sayılmaz.
9. **Kapsamdan çıkarıldı:** planda olup bugün sprintte olmayan, ama ClickUp'ta aktif kart. Kart ClickUp'ta da yoksa 5. kural geçerlidir.
10. **Çıkarılıp geri alınan kart** bugün sprintte olduğu için planlı sayılır. Kartlar kimliğe göre birleşir; her kart toplamda bir kez sayılır.
11. **Epic satırı** ayrıca sonradan eklenen ve kapsamdan çıkarılan kart sayısını rozetle gösterir; kart satırında da aynı rozet vardır.
12. **Geri alınan kartın iki tarihi:** satırda ilk plan ve güncel plan tarihi birlikte görünür. Çıkarılma ve geri alınma anı görünmez; bunun için görev geçmişi okunmalı, 7. kural gereği okunmaz (varsayım, PO teyidi bekliyor).
13. **Ek kapsamdan teslim:** sonradan eklenip bugün `CLOSED` olan kart bu rozeti alır; sayısı özet satırında yazar.
14. **Teslim açığı:** plan karşılama oranı (T-42.2) paydayı sprint başı kaydından aldığı için kapsamdan çıkarılan epic ilk planın teslim açığında kalır (kapanmadıkça açık sayılır); ek kapsamdan teslim edilen epic orana girmez. Ekranda bu bir not satırıyla söylenir.

## Veri

Bütün veri kullanıcının oturumuyla, RLS altında okunur; `service_role` kullanılmaz ve kişisel veri yoktur:

- `ortak.iterations`, `ortak.sprints`, `ortak.squads`
- `izleme.sprint_start_plans` ve `izleme.sprint_start_plan_tasks`
- `izleme.tasks` (`due_date`, yalnızca aktif kartlar)
- `izleme.task_tags`
- `izleme.tasks.sprint_id` ve `status_name` (T-44.2)
