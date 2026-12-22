# Devam oranına göre sıralama

- **Task:** [CU-z8r3fe99m1 · 096 · T-29.1 · Devam oranına göre sıralamayı ekle](https://app.clickup.com/t/z8r3fe99m1)
- **Story:** US-29 · **Karşıladığı AC'ler:** AC-29.1–29.4
- **Bağlı olduğu task'lar:** T-28.1 (kritik filtresi), T-35.0 (ortak filtre)
- **Kod:** [`lib/devam-siralamasi.ts`](../../lib/devam-siralamasi.ts), başlık [`components/SiralamaBasligi.tsx`](../../components/SiralamaBasligi.tsx), tablo [`components/SiralanabilirTablo.tsx`](../../components/SiralanabilirTablo.tsx) (T-0.16)
- **Ekran:** katılımcı devam listesi (`/katilim/katilimcilar`, "Devam Oranı (%)")

## Kural

1. Devam oranı sütun başlığı bir bağlantıdır. İlk tıklama artan (en düşük üstte), ikinci azalan, üçüncü yine artan.
2. Sıralama adreste tutulur: `?sirala=devam&yon=azalan` (T-35.0). Diğer filtreler korunur.
   Tıklama sunucuya gitmez (T-0.16): adres `replaceState` ile güncellenir, satırlar tarayıcıda aynı saf fonksiyonla dizilir; yeni satır gelmez, erişim kaydı yeniden yazılmaz. Başlık bağlantı olarak kalır: JavaScript kapalıyken ya da adres açılınca sıralama sunucuda yapılır.
3. Eşit oranda devamsız etkinliği fazla olan üstte (iki yönde de). Ekipte devamsız sayısı üyelerin toplamıdır.
4. Oranı olmayan satır ("—") iki yönde de sonda. Kalan eşitlikte ekranın kendi sırası korunur.
5. Kritik filtresi (T-28.1) açıkken yalnızca görünen satırlar sıralanır.
6. Ekip sıralaması katılımcı listesini etkilemez: iki ekranın adresi ayrıdır.
7. Sıralama seçilmemişse ekranın kendi sırası kullanılır (ekip adına, katılımcıda ekip ve ada göre).

## Açık

- Ekip özetinde (22 Aralık'a kadar; Ekip özeti V1'de sıralama yok) "devamsız gün" yerine ekibin devamsız olunan etkinlik toplamı kullanıldı (devam etkinlik bazında).
