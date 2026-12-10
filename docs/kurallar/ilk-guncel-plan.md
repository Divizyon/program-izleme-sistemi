# İlk ve güncel plan (T-44.1)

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

## Veri

Bütün veri kullanıcının oturumuyla, RLS altında okunur; `service_role` kullanılmaz ve kişisel veri yoktur:

- `ortak.iterations`, `ortak.sprints`, `ortak.squads`
- `izleme.sprint_start_plans` ve `izleme.sprint_start_plan_tasks`
- `izleme.tasks` (`due_date`, yalnızca aktif kartlar)
- `izleme.task_tags`
