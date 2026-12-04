# ClickUp durum listesi

Program İzleme'nin ClickUp'tan aldığı görev durumlarının listesi. Aktarım yalnızca bu listedeki durumları kabul eder; listede olmayan durum hata raporuna düşer.

- **Kaynak:** US-6-CP · T-6.1
- **Karşıladığı AC'ler:** AC-06.1, AC-06.4 (Task Excel'ine göre)
- **Durum:** Taslak, Tech Lead onayı bekleniyor
- **Kaynak liste:** ClickUp "Program İzleme Sistemi" listesi (list id `1100340000208627`), 4 Aralık 2026'da ClickUp'tan salt okunur alındı
- **İlgili belgeler:** [`docs/spike/clickup-gecmis-ve-engel.md`](../spike/clickup-gecmis-ve-engel.md) (bölüm 4), [`docs/kurallar/is-sayim-kurali.md`](is-sayim-kurali.md)

## Durumlar

| #   | ClickUp durum kimliği (`status.id`) | ClickUp'taki ad             | ClickUp tipi | Sistemde saklanan ad | Tamamlanan sayılır mı                                        |
| --- | ----------------------------------- | --------------------------- | ------------ | -------------------- | ------------------------------------------------------------ |
| 0   | `sc1100340000208627_WumAwxAX`       | `backlog list`              | `open`       | Karar bekliyor       | Hayır (bekleyen)                                             |
| 1   | `sc1100340000208627_j5pDS5uq`       | `Open`                      | `unstarted`  | Karar bekliyor       | Hayır (bekleyen)                                             |
| 2   | `sc1100340000208627_i9x75V27`       | `pendi̇ng` (dikkat: aşağıda) | `custom`     | Karar bekliyor       | Hayır (bekleyen)                                             |
| 3   | `sc1100340000208627_8EE23w9h`       | `in progress`               | `custom`     | Karar bekliyor       | Hayır (bekleyen)                                             |
| 4   | `sc1100340000208627_2PhLgPj8`       | `blocked`                   | `custom`     | Karar bekliyor       | Hayır (bekleyen)                                             |
| 5   | `sc1100340000208627_vg3HJxVE`       | `completed`                 | `done`       | Karar bekliyor       | Karar bekliyor                                               |
| 6   | `sc1100340000208627_Shcasvxf`       | `in review`                 | `done`       | Karar bekliyor       | Karar bekliyor                                               |
| 7   | `sc1100340000208627_TW52wns4`       | `rejected`                  | `done`       | Karar bekliyor       | Karar bekliyor                                               |
| 8   | `sc1100340000208627_MY2HcQII`       | `accepted`                  | `done`       | Karar bekliyor       | Karar bekliyor                                               |
| 9   | `sc1100340000208627_nWTz2Hik`       | `Closed`                    | `closed`     | Karar bekliyor       | Evet (bugünkü `lib/is-sayim.ts` ve is-sayim-kurali.md böyle) |

"Hayır (bekleyen)" satırları bugünkü iş sayım kuralından gelir: `CLOSED` dışındaki her durum bekleyendir. Bu sütun yeni bir karar değildir.

## Karar

- **Eşleştirme yöntemi:** Durumlar ClickUp durum kimliğiyle (`status.id`) eşleştirilir; ad ile değil. Karar: Beyza, 4 Aralık 2026. Tech Lead onayı bekleniyor.
- **Tech Lead'in dikkatine, "aynı adla saklanır" ifadesi:** Görev metni durumların sistemde aynı adla saklanacağını söylüyor. Kimlikle eşleştirme bununla çelişmez, çünkü ad da kimliğin yanında saklanır. Yine de görev metninden farklı bir yöntem olduğu için onayına sunulur.
- **Kimliklerin kapsamı:** Yukarıdaki kimlikler yalnızca "Program İzleme Sistemi" listesine (`1100340000208627`) aittir. Bir durum silinip yeniden oluşturulursa kimliği değişir; yalnızca yeniden adlandırılırsa kimliği değişmez. Durumlarda böyle bir değişiklik olursa bu liste güncellenmelidir.

## Dikkat edilecekler

- **`pendi̇ng`**: "i" harfinin üstünde birleşik nokta (U+0307) var. Düz `pending` ile eşleşmez.
- **Büyük/küçük harf**: `Open` ve `Closed` büyük harfle başlar, diğerleri küçüktür. Task ve story metinlerindeki `OPEN`, `BLOCKED`, `CLOSED` yazımı ClickUp'taki adlarla birebir aynı değildir.
- **Tip yanıltıcı olabilir**: ClickUp `in review` ve `rejected` durumlarını "bitti" tipinde sayar.
- **Listede olmayan durum**: Aktarım kaydı reddetmez; hata raporuna yazar. Rapor biçimi bu belgenin konusu değildir.

## Açık sorular (Karar bekliyor)

Bunlar Tech Lead kararıdır; bu taslakta varsayım yapılmamıştır.

1. **Tamamlanan sayılacak durumlar:** Bugün yalnızca `Closed`. `completed` ve `accepted` sayılacak mı? `in review` ve `rejected` ne olacak? `rejected` sayımdan çıkarılacak mı?
2. **BLOCKED / REJECTED eşdeğerliği:** Story ve task'taki büyük harfli `BLOCKED`, `REJECTED` ClickUp'taki `blocked`, `rejected` ile aynı durum mu?
3. **Sistemde saklanan ad:** ClickUp adı olduğu gibi mi, yoksa sabit bir ad (ör. küçük harf, `pending` düzeltilmiş) mi? Ekranda gösterilecek Türkçe adlar ayrıca gerekli mi?
4. **Liste dışı durum davranışı:** Hata raporunun biçimi (T-11.2 ile ilişkisi) ve ClickUp'ta yeni durum eklenirse bu listenin nasıl güncelleneceği.

## Onay

- [ ] Tech Lead onayı (kim, tarih): —
