# Kritik eşik

- **Task:** [CU-z8r3fe99ff · 012 · T-25.1 · Kritik eşik değerini tanımla ve kaydet](https://app.clickup.com/t/z8r3fe99ff)
- **Story:** US-25 · **Karşıladığı AC'ler:** AC-25.1, AC-25.2, AC-25.4
- **Bu değeri kullananlar:** T-26.0 (durum sınıflandırma; US-26, 27, 28, 29), T-25.2 (eşik değişince yeniden hesaplama)
- **Bağlı olduğu kural:** [Rol ve ekran yetkileri](rol-ve-ekran-yetkileri.md) (T-21.0)
- **Kod:** [`lib/kritik-esik.ts`](../../lib/kritik-esik.ts) · testler: [`lib/kritik-esik.test.ts`](../../lib/kritik-esik.test.ts)
- **Durum:** Tech Lead onayı ve Direktörlükten varsayılan değer bekleniyor

## Tanım

Kritik eşik, sistemin "devamı düşük" kabul ettiği en düşük devam oranıdır (yüzde). Programda **tek bir** eşik vardır; ekip ya da katılımcı başına ayrı eşik yoktur.

## Geçerli değer

| Kural      | Ayrıntı                                                                                    |
| ---------- | ------------------------------------------------------------------------------------------ |
| Tür        | Tam sayı, yüzde                                                                            |
| Aralık     | 0 ile 100 arası, iki uç dahil                                                              |
| Reddedilir | Ondalıklı (`85,5`, `85.5`), negatif (`-1`), 100'den büyük (`101`), boş, harf, `%80`, `1e2` |
| Uyarı      | "Kritik eşik 0 ile 100 arasında bir tam sayı olmalıdır."                                   |

Geçersiz değer kaydedilmez; önceki değer korunur ve uyarı alanın yanında gösterilir.

## Varsayılan

- Hiç kayıt yokken (ilk açılış) varsayılan değer kullanılır.
- Kayıt bozuksa (aralık dışı, tam sayı değil) da varsayılan kullanılır; hesaplar hiçbir zaman eşiksiz kalmaz.
- **Varsayılan değeri Direktörlük belirler (AC-25.2).** Değer henüz gelmediği için kodda geçici olarak **80** yazılı (T-26.0'daki örnek). Direktörlüğün cevabıyla yalnızca `VARSAYILAN_KRITIK_ESIK` ve aşağıdaki kolon varsayılanı değişir.

## Kim görür, kim düzenler

| Rol           | Görür | Düzenler |
| ------------- | :---: | :------: |
| Direktörlük   |   ✓   |    ✓     |
| Program ekibi |   ✓   |    ✗     |
| Mentor        |   ✗   |    ✗     |
| Rolü yok      |   ✗   |    ✗     |

Eşik kişi bilgisi içermediği için toplu veri sayılır; Program İzleme'ye giren iki rol de görür. Düzenleme sunucuda `kritikEsigiDuzenleyebilir()` ile, veritabanında RLS ile iki kez kontrol edilir.

## Saklama (divizyon-veri için öneri)

Kaydedilen değerin yeni oturumda aynı kalması için eşik veritabanında durmalı. Veritabanı değişikliği bu repoda değil `divizyon-veri`'de yapılır; aşağıdaki migration ortak katmandaki temsilcimize iletilecek öneridir. Tablo ve fonksiyon adları ortak katman ekibinin kurallarına göre değişebilir.

```sql
-- supabase/migrations/<zaman>_program_izleme_kritik_esik.sql
set lock_timeout = '5s';

create table program_izleme.kritik_esik (
  id boolean primary key default true check (id),          -- tek satır
  deger smallint not null default 80                         -- GEÇİCİ varsayılan
    check (deger between 0 and 100),
  guncelleyen uuid references auth.users (id),
  guncellenme_zamani timestamptz not null default now()
);

insert into program_izleme.kritik_esik (id) values (true);

alter table program_izleme.kritik_esik enable row level security;

-- Okuma: Program İzleme'ye giren iki rol.
create policy program_izleme_okur_kritik_esik
  on program_izleme.kritik_esik for select to authenticated
  using (rol_var('program_ekibi') or rol_var('direktorluk'));

-- Güncelleme: yalnızca Direktörlük. Ekleme ve silme politikası yok.
create policy direktorluk_gunceller_kritik_esik
  on program_izleme.kritik_esik for update to authenticated
  using (rol_var('direktorluk'))
  with check (rol_var('direktorluk'));
```

`rol_var()`, dev docs'ta önerilen rol yardımcısıdır; adı ve yeri (`yetki` şeması) ortak katman ekibinin kararını bekliyor. `guncelleyen` ve `guncellenme_zamani`, değeri kimin ne zaman değiştirdiğini göstermek için eklendi; görevde istenmiyor, istenmezse çıkarılabilir.

Gereken testler (`divizyon-veri/supabase/tests/`):

- Program ekibi okur, güncelleyemez.
- Direktörlük okur ve günceller.
- Mentor ve rolü olmayan kullanıcı okuyamaz.
- 101, -1 yazmak `check` kısıtına takılır.

## Tamamlanma koşulları

| Koşul                                                                  | Nerede                                                                    | Durum                                                         |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------- |
| 101, -1 ve 85,5 reddediliyor ve geçerli aralığı belirten uyarı çıkıyor | `kritikEsikDogrula` testleri                                              | ✓ Bu PR                                                       |
| İlk açılışta varsayılan değer geliyor                                  | `gecerliKritikEsik(null)` testi; veritabanında satır `default` ile oluşur | ✓ Kod · değer Direktörlükten bekleniyor                       |
| Kaydedilen değer yeni oturumda aynı                                    | Yukarıdaki tablo ve RLS                                                   | ✗ `divizyon-veri` migration'ı ve Supabase istemcisi gerekiyor |

Eşik ekranı (form, Server Action) Supabase istemcisi (`lib/supabase/server.ts`) repoya eklenince yazılacak; bugün repoda istemci ve tablo yok. Server Action girdisi `kritikEsikFormSemasi` ile doğrulanacak.

## Açık sorular (PO / Tech Lead / Direktörlük)

1. **Varsayılan değer:** Direktörlük hangi değeri istiyor? Kodda geçici 80 var.
2. **Kaydetme:** Migration'ı ortak katman temsilcimiz mi açacak? Tablo adı ve `rol_var()` yardımcısı uygun mu?
3. **Sınırlar:** 0 ve 100 kabul ediliyor. 0'da hiçbir ekip Kritik olmaz, 100'de %100 olmayan herkes Kritik olur. Bu iki uç anlamlı mı, yoksa aralık daraltılmalı mı (ör. 1–99)?
4. **Geçmiş:** Eski eşik değerlerinin kaydı tutulmalı mı? Öneride yalnızca son değiştiren ve zamanı var.
5. **Program ekibi düzenleyebilir mi?** Görev "yalnızca Direktörlük" diyor; program ekibi de düzenleyebilsin isteniyorsa yalnızca `kritikEsigiDuzenleyebilir` ve güncelleme politikası değişir.
