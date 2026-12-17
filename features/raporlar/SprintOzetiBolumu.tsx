import { AcilirSecim } from "@/components/AcilirSecim";
import { FiltreFormu } from "@/components/FiltreFormu";
import { Ikon } from "@/components/Ikon";
import { ILK_HUCRE, SATIR, TABLO_BASLIK } from "@/components/tablo";

import { RaporIndir } from "./RaporIndir";
import {
  SPRINT_BASLAMADI,
  SPRINT_SECIN,
  sprintAraligiMetni,
  sprintOzetiBolumleri,
  sprintSecenekleri,
  type SprintOzeti,
} from "./sprint-ozeti";
import type { Sprint } from "@/lib/ekip-listesi";

const HUCRE = "px-3 py-2 tabular-nums";

/**
 * Sprint özeti bölümü (E9-T04). Sprint adresten (?sprint=) gelir; seçilen ay
 * (?ay=) formda gizli alanla korunur. Sprint seçilmeden ya da başlamamış
 * sprintte özet görünmez ve rapor alınamaz. Kişi adı yok.
 */
export function SprintOzetiBolumu({
  sprintler,
  ozet,
  ay,
}: {
  sprintler: readonly Sprint[];
  ozet: SprintOzeti;
  ay: string | null;
}) {
  const secenekler = sprintSecenekleri(sprintler);
  const secili = ozet.tur === "secilmedi" ? "" : String(ozet.sprint.id);
  return (
    <div className="flex flex-col gap-4">
      <FiltreFormu className="flex flex-wrap items-end gap-3">
        {ay && <input type="hidden" name="ay" value={ay} />}
        <label className="flex flex-col gap-1.5 text-label text-muted-foreground">
          Sprint
          <AcilirSecim
            name="sprint"
            required
            varsayilan={secili}
            yerTutucu="Sprint seçin"
            disabled={secenekler.length === 0}
            secenekler={secenekler}
          />
        </label>
        <button
          type="submit"
          disabled={secenekler.length === 0}
          className="group/goster inline-flex h-10 items-center justify-center gap-2 rounded-md bg-brand ps-5 pe-4 text-body-md font-medium text-primary-foreground shadow-card transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-primary-hover disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none"
        >
          Göster
          <span className="transition-transform duration-200 ease-out group-hover/goster:translate-x-0.5 motion-reduce:transition-none">
            <Ikon ad="ok" />
          </span>
        </button>
      </FiltreFormu>

      {ozet.tur === "secilmedi" ? (
        <p
          data-rapor-not="sprint-secin"
          className="text-body-md text-muted-foreground"
        >
          {SPRINT_SECIN}
        </p>
      ) : ozet.tur === "baslamadi" ? (
        <p
          role="status"
          data-rapor-not="sprint-baslamadi"
          className="text-body-md text-foreground nokta-warning"
        >
          {SPRINT_BASLAMADI}
        </p>
      ) : (
        <Ozet ozet={ozet} />
      )}
    </div>
  );
}

function Ozet({ ozet }: { ozet: Extract<SprintOzeti, { tur: "ozet" }> }) {
  const bolumler = sprintOzetiBolumleri(ozet);
  const { sprint } = ozet;
  return (
    <div className="flex flex-col gap-4">
      <p className="text-body-md text-foreground" data-rapor-not="sprint">
        {sprint.ad} · {sprintAraligiMetni(sprint)}
      </p>
      {ozet.devam && (
        <p
          role="status"
          data-rapor-not="sprint-devam-ediyor"
          className="text-body-sm text-foreground nokta-warning"
        >
          {ozet.devam.metin} · {ozet.devam.veriTarihi}
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {bolumler.map((b) => (
          <section
            key={b.baslik}
            aria-label={b.baslik}
            className="flex flex-col gap-2 rounded-md border border-border p-3"
          >
            <h3 className="font-heading text-heading-sm text-foreground">
              {b.baslik}
            </h3>
            <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-body-md">
              {b.satirlar.map(([etiket, deger], i) => (
                <div key={i} className="contents">
                  <dt className="text-muted-foreground">{etiket}</dt>
                  <dd className="text-end text-foreground tabular-nums">
                    {deger}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>

      {ozet.ekipler.length > 0 && (
        <table className="w-full text-body-md">
          <caption className="sr-only">
            Ekip kırılımı: her ekibin planlanan, tamamlanan ve bekleyen iş
            sayısı
          </caption>
          <thead>
            <tr className="bg-krem">
              <th scope="col" className={`${TABLO_BASLIK} text-start`}>
                Ekip
              </th>
              <th scope="col" className={`${TABLO_BASLIK} text-end`}>
                Planlanan
              </th>
              <th scope="col" className={`${TABLO_BASLIK} text-end`}>
                Tamamlanan
              </th>
              <th scope="col" className={`${TABLO_BASLIK} text-end`}>
                Bekleyen
              </th>
            </tr>
          </thead>
          <tbody>
            {ozet.ekipler.map((e) => (
              <tr key={e.ad} className={SATIR}>
                <th scope="row" className={`${ILK_HUCRE} px-3 py-2 text-start`}>
                  {e.ad}
                </th>
                <td className={`${HUCRE} text-end`}>{e.planlanan}</td>
                <td className={`${HUCRE} text-end`}>{e.tamamlanan}</td>
                <td className={`${HUCRE} text-end`}>{e.bekleyen}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <RaporIndir
        dugmeMetni="Rapor al"
        icerik={{
          tur: "sprint",
          sprint: {
            ad: sprint.ad,
            baslangic: sprint.baslangic,
            bitis: sprint.bitis,
          },
          bolumler: bolumler.map((b) => ({
            baslik: b.baslik,
            satirlar: b.satirlar.map(([e, d]): [string, string] => [e, d]),
          })),
          ekipler: ozet.ekipler.map((e) => ({
            ekip: e.ad,
            planlanan: e.planlanan,
            tamamlanan: e.tamamlanan,
            bekleyen: e.bekleyen,
          })),
        }}
      />
    </div>
  );
}
