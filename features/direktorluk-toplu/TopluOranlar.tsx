import type { DirektorlukOzeti } from "@/lib/direktorluk-toplu";

export const PROGRAM_BASLIGI = "Program Geneli Ortalama Devam";
export const EKIP_BASLIGI = "Squad Bazlı Toplu Oranlar";

/**
 * Direktörlük toplu görünümünün içeriği (T-23.1).
 *
 * Yalnızca program ve ekip düzeyinde değer gösterir: kişi adı, kişi bazlı
 * sayı, kişi bazlı uyarı ya da katılımcı detayına bağlantı yoktur (AC-23.2).
 */
export function TopluOranlar({ ozet }: { ozet: DirektorlukOzeti }) {
  return (
    <>
      <section
        aria-labelledby="program-geneli"
        className="flex flex-col gap-2 rounded-md border border-border bg-card p-4 shadow-card"
      >
        <h2
          id="program-geneli"
          className="text-heading-sm text-muted-foreground"
        >
          {PROGRAM_BASLIGI}
        </h2>
        <p className="text-display">{ozet.programOraniMetni}</p>
      </section>

      <section
        aria-labelledby="squad-bazli"
        className="flex flex-col gap-3 rounded-md border border-border bg-card p-4 shadow-card"
      >
        <h2 id="squad-bazli" className="text-heading-md">
          {EKIP_BASLIGI}
        </h2>

        {ozet.ekipler.length === 0 ? (
          <p className="text-body-md text-muted-foreground">
            Henüz devam verisi yok.
          </p>
        ) : (
          <table className="w-full text-body-md">
            <thead>
              <tr className="border-b border-border text-left text-label text-muted-foreground">
                <th scope="col" className="py-2 pr-3">
                  Squad
                </th>
                <th scope="col" className="py-2 text-right">
                  Ortalama devam
                </th>
              </tr>
            </thead>
            <tbody>
              {ozet.ekipler.map((ekip) => (
                <tr
                  key={ekip.ekipId}
                  className="border-b border-border last:border-b-0 hover:bg-muted"
                >
                  <th scope="row" className="py-2 pr-3 text-left font-normal">
                    {ekip.ekipAdi}
                  </th>
                  <td className="py-2 text-right tabular-nums">
                    {ekip.oranMetni}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
