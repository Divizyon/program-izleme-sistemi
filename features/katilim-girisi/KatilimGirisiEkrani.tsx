import { oturumuOku } from "@/lib/oturum";
import { erisimKaydiDeposu } from "@/lib/supabase/erisim-kaydi-deposu";
import { formatTarihSaat } from "@/lib/tarih";

import { katilimGirisiDeposu } from "./depo";
import { katilimGirisiEkrani } from "./giris";
import { KatilimGirisiFormu } from "./KatilimGirisiFormu";

const UYARILAR = {
  401: "Bu ekranı görmek için giriş yapın.",
  403: "403 Yetkisiz Erişim",
  500: "Etkinlikler ya da katılımcılar okunamadı. Sayfayı yenileyin.",
  503: "Erişim kaydı yazılamadığı için katılımcılar gösterilemiyor.",
} as const;

const ALAN_SINIFI =
  "rounded-sm border border-border bg-card px-3 py-2 text-body-md text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

/**
 * Etkinlik bazında elle katılım girişi (T-1.3). Rol sunucuda kontrol edilir;
 * Direktörlük dışındaki hesaplara ekran hiç render edilmez. Listede görünen
 * her katılımcı için erişim kaydı yazılır.
 */
export async function KatilimGirisiEkrani({
  gun,
  etkinlik,
}: {
  gun: string | string[] | undefined;
  etkinlik: string | string[] | undefined;
}) {
  const sonuc = await katilimGirisiEkrani({
    oturum: await oturumuOku(),
    gun,
    etkinlik,
    depo: katilimGirisiDeposu,
    erisimDeposu: erisimKaydiDeposu,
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

  const { etkinlikler, secili, satirlar } = sonuc;

  return (
    <main className="flex flex-1 flex-col gap-6 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-serif text-heading-lg">Elle katılım girişi</h1>
        <p className="text-body-md text-muted-foreground">
          Günü ve etkinliği seçin; katılımcılar önceki kayıtlarıyla listelenir.
          Her katılımcı için Katıldı, Katılmadı, Mazeretli ya da Online seçip
          kaydedin. Yeniden kaydettiğinizde kayıt güncellenir.
        </p>
      </header>

      <section className="flex flex-col gap-6 rounded-md border border-border bg-card p-6">
        <form method="get" className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-label text-muted-foreground">
            Gün
            <input
              type="date"
              name="gun"
              defaultValue={sonuc.gun}
              required
              className={ALAN_SINIFI}
            />
          </label>
          {etkinlikler.length > 0 && (
            <label className="flex flex-col gap-1 text-label text-muted-foreground">
              Etkinlik
              <select
                name="etkinlik"
                defaultValue={secili?.id ?? ""}
                className={ALAN_SINIFI}
              >
                <option value="">Etkinlik seçin</option>
                {etkinlikler.map((e) => (
                  <option key={e.id} value={e.id}>
                    {formatTarihSaat(e.baslangic).slice(-5)} · {e.baslik}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button
            type="submit"
            className="rounded-sm border border-border px-4 py-2 text-body-md text-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            Göster
          </button>
        </form>

        {etkinlikler.length === 0 ? (
          <p className="text-body-md text-muted-foreground">
            Bu gün için etkinlik yok.
          </p>
        ) : !secili ? (
          <p className="text-body-md text-muted-foreground">
            Katılımcıları görmek için bir etkinlik seçin.
          </p>
        ) : satirlar.length === 0 ? (
          <p className="text-body-md text-muted-foreground">
            Bu etkinlik için katılımcı bulunamadı.
          </p>
        ) : (
          <KatilimGirisiFormu
            key={secili.id}
            etkinlikId={secili.id}
            satirlar={satirlar}
          />
        )}
      </section>
    </main>
  );
}
