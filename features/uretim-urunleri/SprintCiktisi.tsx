import { Ikon } from "@/components/Ikon";

import {
  SPRINT_CIKTISI_METINLERI as M,
  type SprintCiktisiSatiri,
} from "./sprint-ciktisi";

// Üretim ekranındaki "Sprint bazında ürün çıktısı" bölümü · E4-T05. Yalnızca
// gösterir; sayılar sprint-ciktisi.ts'te, veri veri.ts'te. Sprint satırı
// açılınca o sprintin ürünleri listelenir (<details>: istemci kodu gerekmez).

const SATIR =
  "flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3";

function Sayilar({ satir }: { satir: SprintCiktisiSatiri }) {
  return (
    <span className="flex items-center gap-2 text-body-sm">
      <span className="rounded-full bg-muted px-2.5 py-0.5 text-foreground tabular-nums">
        {M.yayimlanmis}: {satir.yayimlanmis}
      </span>
      <span className="rounded-full bg-muted px-2.5 py-0.5 text-muted-foreground tabular-nums">
        {M.arsivlenmis}: {satir.arsivlenmis}
      </span>
    </span>
  );
}

function UrunListesi({ satir }: { satir: SprintCiktisiSatiri }) {
  return (
    <ul className="flex flex-col gap-2 border-t border-border px-4 py-3 text-body-md">
      {satir.urunler.map((u) => (
        <li key={u.id} className="flex items-baseline justify-between gap-3">
          {u.baglanti ? (
            <a
              href={u.baglanti}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg font-medium text-foreground underline decoration-primary underline-offset-4 hover:decoration-2"
            >
              {u.ad}
              <span className="sr-only"> (Marketplace, yeni sekmede)</span>
            </a>
          ) : (
            <span className="font-medium text-foreground">{u.ad}</span>
          )}
          <span className="shrink-0 text-body-sm text-muted-foreground">
            {u.durumAdi}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function SprintCiktisiBolumu({
  satirlar,
}: {
  satirlar: readonly SprintCiktisiSatiri[];
}) {
  return (
    <section
      aria-labelledby="sprint-ciktisi"
      className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:animate-belir"
    >
      <h2
        id="sprint-ciktisi"
        className="flex items-center gap-2 font-heading text-heading-md text-foreground before:h-5 before:w-1 before:rounded-full before:bg-primary"
      >
        {M.baslik}
      </h2>
      {satirlar.length === 0 ? (
        <p className="text-body-md text-muted-foreground">{M.sprintYok}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {satirlar.map((s) => (
            <li
              key={s.sprintId ?? "bilinmiyor"}
              className="rounded-xl border border-border"
            >
              {s.urunler.length === 0 ? (
                <div className={SATIR}>
                  <span className="text-body-md text-muted-foreground">
                    {s.etiket}
                  </span>
                  <Sayilar satir={s} />
                </div>
              ) : (
                <details className="group/sprint">
                  <summary
                    className={`${SATIR} cursor-pointer list-none rounded-xl transition-colors duration-200 ease-out hover:bg-muted motion-reduce:transition-none [&::-webkit-details-marker]:hidden`}
                  >
                    <span className="flex items-center gap-2 text-body-md font-medium text-foreground">
                      <span className="transition-transform duration-200 ease-out group-open/sprint:rotate-180 motion-reduce:transition-none">
                        <Ikon ad="asagi" className="size-3.5" />
                      </span>
                      {s.etiket}
                    </span>
                    <Sayilar satir={s} />
                  </summary>
                  <UrunListesi satir={s} />
                </details>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
