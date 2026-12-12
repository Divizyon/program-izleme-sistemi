import { gelisimHucresi, VERI_YOK } from "@/lib/gelisim-sutunu";
import type { AdresParametreleri } from "@/lib/ortak-filtre";
import { gelisimOrtalamalariniGetir } from "@/lib/supabase/gelisim-deposu";
import { oturumuOku } from "@/lib/oturum";
import { SAYI_YOK } from "@/lib/yenileme";

import { programIlerlemesiErisimi } from "./erisim";
import {
  AKTIF_SPRINT_YOK,
  BUGUN_EKIP_YOK_METNI,
  EKIP_YOK_METNI,
  PROGRAM_YOK_METNI,
  programIlerlemesi,
  SPRINT_PARAMETRESI,
  sprintMetni,
} from "./liste";
import { programIlerlemesiVerisiniOku } from "./veri";

/** Ekip satırındaki sütunlar; veri E6-T02 (Katılım, Üretim) ve E6-T03 (Gelişim) ile bağlanır. */
export const SUTUNLAR = ["Katılım", "Üretim", "Gelişim"] as const;

/**
 * Program İlerlemesi ekranı (E6-T01 · F6.1 AC-01, AC-05). Rol sunucuda
 * kontrol edilir; Direktörlük dışındaki hesaplara ekran ve veri hiç render
 * edilmez. Varsayılan olarak aktif sprint seçilidir; sprint adresteki
 * ?sprint= ile değişir.
 */
export async function ProgramIlerlemesiEkrani({
  parametreler,
}: {
  parametreler: AdresParametreleri;
}) {
  const erisim = programIlerlemesiErisimi(await oturumuOku());

  if (erisim !== 200) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <p
          role="alert"
          className="text-heading-md text-foreground nokta-destructive"
        >
          {erisim === 401
            ? "Bu ekranı görmek için giriş yapın."
            : "403 Yetkisiz Erişim"}
        </p>
      </main>
    );
  }

  const veri = await programIlerlemesiVerisiniOku();
  const ilerleme = veri
    ? programIlerlemesi(veri, parametreler[SPRINT_PARAMETRESI])
    : null;
  // Gelişim sütunu (E6-T03): seçili sprintte 360'ın ekip ortalaması.
  const gelisim =
    ilerleme && ilerleme.satirlar.length > 0
      ? await gelisimOrtalamalariniGetir(ilerleme.sprint?.id ?? null)
      : null;
  /** Gelişim hücresinin metni; okunamadıysa null ("—"). */
  const gelisimMetni = (ekipId: number): string | null => {
    if (gelisim?.durum === "tamam") {
      return gelisimHucresi(gelisim.ortalamalar, ekipId);
    }
    return gelisim?.durum === "gorunum_yok" ? VERI_YOK : null;
  };

  return (
    <main className="flex flex-1 flex-col gap-4 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-heading-lg">Program İlerlemesi</h1>
        <p className="text-body-md text-muted-foreground">
          Seçili sprintte aktif ekiplerin katılım, üretim ve gelişim durumu.
        </p>
      </header>

      <section className="flex flex-col gap-4 rounded-md border border-border bg-card p-4 shadow-card">
        {ilerleme === null ? (
          <p role="alert" className="text-body-md text-foreground">
            Veri alınamadı. Sayfayı yenileyip tekrar deneyin.
          </p>
        ) : !ilerleme.programVar ? (
          <p className="text-body-md text-muted-foreground">
            {PROGRAM_YOK_METNI}
          </p>
        ) : (
          <>
            {ilerleme.sprintler.length > 0 && (
              <form method="get" className="flex flex-wrap items-end gap-3">
                <label className="flex flex-col gap-1 text-label text-muted-foreground">
                  Sprint
                  <select
                    name={SPRINT_PARAMETRESI}
                    defaultValue={
                      ilerleme.sprint ? String(ilerleme.sprint.id) : ""
                    }
                    className="rounded-sm border-2 border-border bg-muted px-3 py-1.5 text-body-md text-foreground focus-visible:border-ring"
                  >
                    {ilerleme.sprint === null && (
                      <option value="">{AKTIF_SPRINT_YOK}</option>
                    )}
                    {ilerleme.sprintler.map((s) => (
                      <option key={s.id} value={String(s.id)}>
                        {sprintMetni(s)}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="submit"
                  className="inline-flex h-8 items-center justify-center rounded-sm bg-primary px-3 text-body-md font-medium text-primary-foreground hover:bg-primary-hover"
                >
                  Göster
                </button>
              </form>
            )}

            <p className="text-body-md text-muted-foreground">
              Gösterilen:{" "}
              <span className="text-foreground">
                {ilerleme.sprint
                  ? `${sprintMetni(ilerleme.sprint)}${ilerleme.aktifSprintMi ? " (aktif sprint)" : ""}`
                  : AKTIF_SPRINT_YOK}
              </span>
            </p>

            {ilerleme.satirlar.length === 0 ? (
              <p className="text-body-md text-muted-foreground">
                {ilerleme.sprint ? EKIP_YOK_METNI : BUGUN_EKIP_YOK_METNI}
              </p>
            ) : (
              <table className="w-full text-left text-body-md">
                <caption className="sr-only">
                  Aktif ekipler ve ilerleme sütunları
                </caption>
                <thead className="text-label text-muted-foreground">
                  <tr className="border-b border-border">
                    <th scope="col" className="px-3 py-2">
                      Ekip
                    </th>
                    {SUTUNLAR.map((s) => (
                      <th key={s} scope="col" className="px-3 py-2">
                        {s}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ilerleme.satirlar.map((e) => (
                    <tr
                      key={e.id}
                      className="border-b border-border hover:bg-muted"
                    >
                      <th scope="row" className="px-3 py-2 font-normal">
                        {e.ad}
                      </th>
                      {SUTUNLAR.map((s) => {
                        const metin =
                          s === "Gelişim" ? gelisimMetni(e.id) : null;
                        return (
                          <td
                            key={s}
                            className={`px-3 py-2 tabular-nums ${metin === null || metin === VERI_YOK ? "text-muted-foreground" : "text-foreground"}`}
                          >
                            {metin ?? (
                              <>
                                <span aria-hidden="true">{SAYI_YOK}</span>
                                <span className="sr-only">Veri henüz yok</span>
                              </>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {gelisim?.durum === "hata" && (
              <p
                role="alert"
                className="text-body-sm text-foreground nokta-destructive"
              >
                {gelisim.mesaj}
              </p>
            )}
            {ilerleme.satirlar.length > 0 && (
              <p className="text-body-sm text-muted-foreground">
                Gelişim: 360°&apos;ın genel dönem puanına göre ekip ortalaması
                (1–5). Sonuç yayımlanana kadar “{VERI_YOK}” yazar.
              </p>
            )}
          </>
        )}
      </section>
    </main>
  );
}
