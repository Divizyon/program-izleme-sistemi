# Ekip durumlarının yenilemede yeniden hesaplanması

- **Task:** [CU-z8r3fe99md · 108 · T-52.1 · Ekip durumlarını yenilemede yeniden hesapla](https://app.clickup.com/t/z8r3fe99md)
- **Story:** US-52 · **AC:** AC-52.1, 52.2
- **Dayandığı kurallar:** ekip durumu (T-48.1), plan durumu (T-47.1), ortak iş sayımı (T-53.0), gecikme (T-47.0), yenileme (T-52.2, `components/OrtakYenileme.tsx`)
- **Testler:** [`features/ekip-listesi/yeniden-hesap.test.ts`](../../features/ekip-listesi/yeniden-hesap.test.ts)

## Kural

Ekip listesi (`/program`) ve gecikmiş kartlar (`/program/gecikmis`) her açılışta (ekip listesinde ayrıca "Yenile" ile) `izleme.tasks`'ı kullanıcının oturumuyla yeniden okur; önbellek yok, durum saklanmaz. Bu yüzden ClickUp'taki değişiklik senkronla `izleme.tasks`'a düştükten sonraki ilk yenilemede ekranda görünür.

1. **Kart CLOSED olunca** tamamlanmış sayılır, gecikmez. Ekibin gecikmiş son kartı kapanınca ekip Geride'den çıkar.
2. **Yeniden açılan kart** tekrar açık sayılır; hedef tarihi geçmişse yine gecikmiştir.
3. **Yeni güne geçilince** hedef tarihi dün olan açık kart gecikmiş olur (gün Türkiye saatiyle).
4. **Kapsamdan çıkarılan kart** (kapsam dışı listeye taşınan ya da silinen; `is_active = false`) okunmaz, hesaba girmez.
5. **Kapanan sprintin kartları** hesaba girmez: ekip durumu yalnızca programın aktif sprintindeki (bugünü kapsayan `ortak.sprints`) kartlardan hesaplanır.
6. **Gösterge, ekip satırı ve detay aynı sayıyı gösterir:** üçü de aynı okumadan, aynı kapsam (`kapsamdakiKartlar`) ve aynı gecikme kuralıyla (`gecikme`) hesaplanır. Göstergedeki Geride ekip sayısı, satırdaki "Gecikmiş (n)" ve detaydaki kart listesi birbiriyle tutarlıdır.

Bu kart yeni hesap eklemedi; yukarıdaki davranışın kabul koşullarını uçtan uca (okuma satırları → ekran sayıları) testlerle sabitledi.
