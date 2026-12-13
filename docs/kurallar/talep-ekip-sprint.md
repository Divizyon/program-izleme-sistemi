# Talebin ekip ve sprintle eşlenmesi (E6-T07)

- **Task:** [CU-z8r3feb6p0 · 148 · E6-T07 · Talepleri ekip ve sprintle eşle](https://app.clickup.com/t/z8r3feb6p0)
- **AC:** F6.3 AC-01, AC-03
- **Kod:** [`lib/talep-ekip-sprint.ts`](../../lib/talep-ekip-sprint.ts) (kurallar, saf) · [`lib/supabase/talep-ekip-sprint-deposu.ts`](../../lib/supabase/talep-ekip-sprint-deposu.ts) (okuma, server-only) · testler: `lib/talep-ekip-sprint.test.ts`
- **Kullanan:** Program İlerlemesi › Talep özeti (E6-T08, [`features/program-ilerlemesi/talep-veri.ts`](../../features/program-ilerlemesi/talep-veri.ts)); sayma kuralı [ekip-talep-ozeti.md](ekip-talep-ozeti.md).

## Girdi

- **Talep verisinin tek okuması** (`gunlukTalepVerisiniGetir`, T-18.6 + T-18.7): talep, tür, açılma anı ve günü, ilk yanıt anı, güncel durum. Geri alınan, program dışındaki, other ve bilinmeyen türdeki talep yoktur. İzin ve `import_log` bu okumanın içinde, bir kez.
- **Talep sahibi:** `gunluk.pizle_gunluk_talep_v1.user_id` (yalnızca `request_id, user_id`).
- **Ekip üyelikleri:** `ortak.squad_members`, `member_role = "uye"`.
- **Sprintler:** `ortak.sprints`.

## Kurallar

| Konu            | Kural                                                                                                                         |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Ekip            | Talebin açıldığı gün (Türkiye günü) talep sahibinin "uye" üyeliği olduğu ekip. Giriş günü dahil, çıkış günü hariç.            |
| Ekip değiştiren | Talep, açıldığı gündeki ekibe yazılır; sonradan ekip değiştirmek eski talepleri taşımaz.                                      |
| Ekipsiz talep   | Mentor ya da o gün hiçbir ekipte "uye" olmayan kişinin talebinde ekip boş (`null`); ekip tablosuna girmez.                    |
| Sprint          | Açılma gününün düştüğü sprint (başlangıç ve bitiş günü dahil); hiçbirine düşmüyorsa boş.                                      |
| Durum           | Talep özeti open, claimed, answered ve closed durumlarını tanır; Günlük'te yeni bir durum kodu çıkarsa o talep sayıma girmez. |
| Kişi kimliği    | Yalnızca sunucuda, ekibi bulmak için kullanılır; çıktıya ve tarayıcıya gitmez.                                                |
| Veri yok        | İzin yoksa, görünüm yoksa ya da okuma başarısızsa "veri_yok"; ekranda yalnızca Talep özeti bölümü "Veri yok" der.             |

## Kart ile görünüm farkı

Kart "ekip görünümde hazır gelir, kişi kimliği gelmez" diyor. `pizle_gunluk_talep_v1`'de (dv#214) ekip alanı yok, talep sahibinin kimliği (`user_id`) var. Bu yüzden ekip, üyelikten talebin açıldığı güne göre bulunur. Görünüme ekip alanı eklenirse yalnızca depo değişir; kural aynı kalır.
