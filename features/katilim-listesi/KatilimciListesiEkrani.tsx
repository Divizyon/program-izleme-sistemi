import { oturumuOku } from "@/lib/oturum";
import { erisimKaydiDeposu } from "@/lib/supabase/erisim-kaydi-deposu";

import { katilimciListesineEris } from "./erisim";
import { listeVerisiniOku } from "./veri";

const UYARILAR = {
  401: "Bu ekranı görmek için giriş yapın.",
  403: "403 Yetkisiz Erişim",
  503: "Erişim kaydı yazılamadığı için liste gösterilemiyor.",
} as const;

/**
 * Katılımcı devam listesi ekranı (T-21.1, US-21). Rol sunucuda kontrol edilir;
 * Direktörlük dışındaki hesaplara ekran hiç render edilmez. Listede görünen
 * her katılımcı için erişim kaydı yazılır.
 */
export async function KatilimciListesiEkrani({
  ekip,
}: {
  ekip: string | string[] | undefined;
}) {
  const sonuc = await katilimciListesineEris({
    oturum: await oturumuOku(),
    ekip,
    veriOku: listeVerisiniOku,
    depo: erisimKaydiDeposu,
  });

  if (sonuc.durum !== 200) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <p role="alert" className="text-heading-md text-destructive">
          {UYARILAR[sonuc.durum]}
        </p>
      </main>
    );
  }

  const { veriVar, secenekler, secili, satirlar } = sonuc;
  const kayitEksikVar = satirlar.some((s) => s.kayitEksikGun > 0);

  return (
    <main className="flex flex-1 flex-col gap-6 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-serif text-heading-lg">Katılımcı devam listesi</h1>
        <p className="text-body-md text-muted-foreground">
          Seçilen ekipteki ya da tüm programdaki katılımcıların katıldığı ve
          devamsız olduğu program günleri ile devam oranı.
        </p>
      </header>

      <section className="flex flex-col gap-4 rounded-md border border-border bg-card p-6">
        <form method="get" className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-label text-muted-foreground">
            Ekip
            <select
              name="ekip"
              defaultValue={secili ?? ""}
              className="rounded-sm border border-border bg-card px-3 py-2 text-body-md text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <option value="">Tüm program</option>
              {secenekler.map((e) => (
                <option key={e} value={e}>
                  {e}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            className="rounded-sm bg-primary px-4 py-2 text-body-md text-primary-foreground hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            Göster
          </button>
        </form>

        {!veriVar ? (
          <p className="text-body-md text-muted-foreground">
            Katılım verisi henüz bağlı değil.
          </p>
        ) : satirlar.length === 0 ? (
          <p className="text-body-md text-muted-foreground">
            Bu seçimde katılımcı yok.
          </p>
        ) : (
          <table className="w-full text-left text-body-md">
            <thead className="text-label text-muted-foreground">
              <tr className="border-b border-border">
                <th scope="col" className="px-3 py-2">
                  Ad Soyad
                </th>
                <th scope="col" className="px-3 py-2">
                  Rol
                </th>
                <th scope="col" className="px-3 py-2">
                  Ekip
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  Katıldığı Program Günü
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  Devamsız Olduğu Gün
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  Devam Oranı (%)
                </th>
              </tr>
            </thead>
            <tbody>
              {satirlar.map((s) => (
                <tr
                  key={s.id}
                  className="border-b border-border hover:bg-muted"
                >
                  <td className="px-3 py-2">{s.ad}</td>
                  <td className="px-3 py-2">{s.rol}</td>
                  <td className="px-3 py-2">{s.ekip ?? "—"}</td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {s.katildigiGun}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {s.devamsizGun}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {s.oranMetni}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {kayitEksikVar && (
          <p className="text-body-sm text-muted-foreground">
            Kaydı eksik olan günler (o gün kaynağın başarılı senkronu yok)
            katıldığı ya da devamsız günlere ve orana sayılmaz.
          </p>
        )}
      </section>
    </main>
  );
}
