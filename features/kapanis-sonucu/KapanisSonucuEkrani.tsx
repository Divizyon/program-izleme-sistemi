import { FiltreFormu } from "@/components/FiltreFormu";
import { oturumuOku } from "@/lib/oturum";
import { KAPANIS_DURUM_METINLERI } from "@/lib/sprint-kapanis";
import { devirMetni, type SonucBolumu } from "@/lib/sprint-sonucu";
import { formatGun, formatTarih } from "@/lib/tarih";

import { kapanisSonucuErisimi } from "./erisim";
import { kapanisEkrani, MESAJLAR } from "./gorunum";
import { kapanisEkraniVerisiniOku } from "./veri";

type Parametre = string | string[] | undefined;

const SECIM_SINIFI =
  "rounded-sm border-2 border-border bg-muted px-3 py-1.5 text-body-md text-foreground focus-visible:border-ring";

/** Kartın ClickUp adresi; kart detay ekranı (T-54.2) gelince oraya bağlanır. */
function clickupKartAdresi(kartId: string): string {
  return `https://app.clickup.com/t/${encodeURIComponent(kartId)}`;
}

/**
 * Kapanmış sprint sonucu (T-45.2, US-45). Kapanış anındaki kayıt (T-45.1)
 * başlangıç planıyla (T-41.1) karşılaştırılır: plandan teslim edilen,
 * teslim edilmeyen, sonradan eklenip teslim edilen ve sonradan eklenip açık
 * kalan kartlar epic'e göre gruplu; açık kalanlarda kapanıştaki durum ve
 * devredildiği sprint.
 * Rol sunucuda kontrol edilir.
 */
export async function KapanisSonucuEkrani({ sprint }: { sprint: Parametre }) {
  const erisim = kapanisSonucuErisimi(await oturumuOku());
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

  const veri = await kapanisEkraniVerisiniOku(sprint);
  const ekran = kapanisEkrani(
    veri.durum === "hata"
      ? veri
      : {
          durum: "tamam",
          programVar: veri.program !== null,
          kapanmisSprintSayisi: veri.kapanmislar.length,
          kapanis: veri.kapanis,
          plan: veri.plan,
          sonraki: veri.sonraki
            ? {
                ad: veri.sonraki.ad,
                plan: veri.sonrakiPlan,
                kapanis: veri.sonrakiKapanis,
              }
            : null,
          etiketler: veri.etiketler,
        },
  );
  const ekipAdi = (ekip: string | null) =>
    ekip === null
      ? "Ekibi yok"
      : veri.durum === "tamam"
        ? (veri.ekipAdlari.get(ekip) ?? ekip)
        : ekip;

  return (
    <main className="flex flex-1 flex-col gap-4 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-heading-lg">Sprint sonucu</h1>
        <p className="text-body-md text-muted-foreground">
          Kapanmış sprintte plandan teslim edilen, teslim edilmeyen, sonradan
          eklenip teslim edilen ve sonradan eklenip açık kalan kartlar; kapanış
          anındaki kayıtla.
        </p>
        {veri.durum === "tamam" && veri.sprint && (
          <p className="text-body-md text-muted-foreground">
            {veri.sprint.ad} · {formatGun(veri.sprint.baslangic)} –{" "}
            {formatGun(veri.sprint.bitis)}
          </p>
        )}
      </header>

      {veri.durum === "tamam" && veri.kapanmislar.length > 0 && (
        <FiltreFormu className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-label text-muted-foreground">
            Kapanmış sprint
            <select
              name="sprint"
              defaultValue={veri.sprint ? String(veri.sprint.id) : ""}
              className={SECIM_SINIFI}
            >
              {veri.kapanmislar.map((s) => (
                <option key={s.id} value={String(s.id)}>
                  {s.ad}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            className="inline-flex h-8 items-center justify-center rounded-sm bg-primary px-3 text-body-md text-primary-foreground hover:bg-primary-hover font-medium"
          >
            Göster
          </button>
        </FiltreFormu>
      )}

      {ekran.tur === "mesaj" ? (
        <Kutu>
          <p className="text-body-md text-muted-foreground">{ekran.metin}</p>
        </Kutu>
      ) : (
        <>
          <p className="text-body-sm text-muted-foreground">
            Kapanış kaydı: {formatTarih(ekran.kapanis.kayit.kapanisZamani)} ·{" "}
            {KAPANIS_DURUM_METINLERI.tamamlanan}{" "}
            {ekran.kapanis.tamamlananSayisi} ·{" "}
            {KAPANIS_DURUM_METINLERI.bekleyen} {ekran.kapanis.bekleyenSayisi}
          </p>

          {ekran.bolumler === null ? (
            <Kutu>
              <p className="text-body-md text-muted-foreground">
                {MESAJLAR.planYok}
              </p>
            </Kutu>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {ekran.bolumler.map((b) => (
                <Bolum key={b.grup} bolum={b} ekipAdi={ekipAdi} />
              ))}
            </div>
          )}

          <Kutu>
            <h2 className="text-heading-sm">Ekiplere göre kapanış</h2>
            <table className="w-full text-body-md">
              <thead>
                <tr className="border-b border-border text-left text-label text-muted-foreground">
                  <th scope="col" className="px-3 py-2">
                    Ekip
                  </th>
                  <th scope="col" className="px-3 py-2 text-right">
                    {KAPANIS_DURUM_METINLERI.tamamlanan}
                  </th>
                  <th scope="col" className="px-3 py-2 text-right">
                    {KAPANIS_DURUM_METINLERI.bekleyen}
                  </th>
                  <th scope="col" className="px-3 py-2 text-right">
                    Toplam
                  </th>
                </tr>
              </thead>
              <tbody>
                {ekran.kapanis.ekipSayilari.map((e) => (
                  <tr
                    key={e.ekip ?? "ekipsiz"}
                    className="border-b border-border"
                  >
                    <td className="px-3 py-2">{ekipAdi(e.ekip)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {e.tamamlanan}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {e.bekleyen}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {e.toplam}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Kutu>
        </>
      )}
    </main>
  );
}

function Kutu({ children }: { children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-md border border-border bg-card p-4 shadow-card">
      {children}
    </section>
  );
}

function Bolum({
  bolum,
  ekipAdi,
}: {
  bolum: SonucBolumu;
  ekipAdi: (ekip: string | null) => string;
}) {
  return (
    <Kutu>
      <h2 className="text-heading-sm">{bolum.ad}</h2>
      <p className="font-heading text-display tabular-nums">{bolum.sayi}</p>
      {bolum.epicler.length === 0 ? (
        <p className="text-body-md text-muted-foreground">Kart yok.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {bolum.epicler.map((e) => (
            <li key={e.anahtar} className="flex flex-col gap-1">
              <span className="font-medium">
                {e.anahtar} · {e.kartlar.length} kart
              </span>
              {/* PO düzeni (8 Aralık 22:07): epic satırı görünür, kartlar
                  "Kartları görüntüle" ile açılır. */}
              <details>
                <summary className="cursor-pointer text-body-sm text-foreground underline decoration-primary underline-offset-2 hover:decoration-2">
                  Kartları görüntüle
                </summary>
                <ul className="mt-2 flex flex-col gap-2">
                  {e.kartlar.map((k) => (
                    <li key={k.id} className="flex flex-col">
                      <a
                        href={clickupKartAdresi(k.id)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-body-md text-foreground underline decoration-primary underline-offset-2 hover:decoration-2"
                      >
                        {k.ad}
                      </a>
                      <span className="text-body-sm text-muted-foreground">
                        {ekipAdi(k.ekip)} · {k.kapanisDurumu}
                        {k.devir ? ` · ${devirMetni(k.devir)}` : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              </details>
            </li>
          ))}
        </ul>
      )}
    </Kutu>
  );
}
