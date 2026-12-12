import {
  SPRINT_CIKTISI_METINLERI,
  type SprintCiktisiSatiri,
} from "./sprint-ciktisi";

// Üretim ekranındaki "Sprint bazında ürün çıktısı" bölümü · E4-T05. Yalnızca
// gösterir; veri ve sayılar sprint-ciktisi.ts'te. Üretim ekranı (E4-T04)
// dev'e girince bu bölüm ekrana yerleşir. Sprint satırı açılınca o sprintin
// ürünleri listelenir (<details>: ek istemci kodu gerekmez).

function Sayilar({ satir }: { satir: SprintCiktisiSatiri }) {
  return (
    <span className="flex gap-4 text-body-md text-muted-foreground">
      <span>
        {SPRINT_CIKTISI_METINLERI.yayimlanmis}: {satir.yayimlanmis}
      </span>
      <span>
        {SPRINT_CIKTISI_METINLERI.arsivlenmis}: {satir.arsivlenmis}
      </span>
    </span>
  );
}

function UrunListesi({ satir }: { satir: SprintCiktisiSatiri }) {
  return (
    <ul className="flex flex-col gap-1 border-t border-border px-3 py-2 text-body-md text-foreground">
      {satir.urunler.map((u) => (
        <li key={u.id} className="flex items-baseline gap-2">
          {u.baglanti ? (
            <a href={u.baglanti} className="underline">
              {u.ad}
            </a>
          ) : (
            <span>{u.ad}</span>
          )}
          <span className="text-label text-muted-foreground">{u.durumAdi}</span>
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
      className="flex flex-col gap-3 rounded-md border border-border bg-card p-4 shadow-card"
    >
      <h2 id="sprint-ciktisi" className="font-heading text-heading-md">
        {SPRINT_CIKTISI_METINLERI.baslik}
      </h2>
      {satirlar.length === 0 ? (
        <p className="text-body-md text-muted-foreground">
          {SPRINT_CIKTISI_METINLERI.sprintYok}
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {satirlar.map((s) => (
            <li
              key={s.sprintId ?? "bilinmiyor"}
              className="rounded-sm border border-border"
            >
              {s.urunler.length === 0 ? (
                <div className="flex flex-wrap items-baseline justify-between gap-2 px-3 py-2">
                  <span className="text-body-md text-foreground">
                    {s.etiket}
                  </span>
                  <Sayilar satir={s} />
                </div>
              ) : (
                <details>
                  <summary className="flex cursor-pointer flex-wrap items-baseline justify-between gap-2 px-3 py-2 text-body-md text-foreground">
                    <span>{s.etiket}</span>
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
