"use client";

import { useState } from "react";

import {
  aylikRaporIcerigi,
  disariAlinabilir,
  EN_AZ_BIR_GOSTERGE,
  secimiDegistir,
  tumKodlar,
  type GostergeGrubuModeli,
} from "./gostergeler";
import { RaporIndir } from "./RaporIndir";

const ANA_DUGME =
  "inline-flex h-10 items-center justify-center gap-2 rounded-md bg-brand ps-4 pe-5 text-body-md font-medium text-primary-foreground shadow-card transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-primary-hover active:translate-y-0 disabled:opacity-60 disabled:hover:translate-y-0 motion-reduce:transition-none";

const BAGLANTI_DUGMESI =
  "text-body-sm font-medium text-foreground underline decoration-primary underline-offset-4 disabled:opacity-60";

/**
 * Seçilen ayın göstergeleri ve seçim kutuları (E9-T02, US-9.1.2).
 *
 * - Göstergeler kaynak görünüme göre gruplanır; grup adı başlıktır.
 * - Değerin yanında varsa açıklaması (ör. sprint adı) ve önceki aya göre
 *   değişimi (E9-T03).
 * - Ay seçilince bütün kutular seçili gelir. Ay değişince listeyi yeniden
 *   başlatmak için çağıran `key={ay}` verir.
 * - "Tümünü seç" / "Tümünü kaldır".
 * - Hiç gösterge seçili değilse "Dışarı al" pasiftir ve "En az bir gösterge
 *   seçin" yazar.
 * - "Dışarı al" seçili göstergelerle E9-T05'in dosyasını indirir
 *   (RaporIndir: biçim seçimi, hazırlanıyor ve hata durumu orada).
 */
export function GostergeListesi({
  gruplar,
  ay,
}: {
  gruplar: readonly GostergeGrubuModeli[];
  ay: string;
}) {
  const hepsi = tumKodlar(gruplar);
  const [secili, setSecili] = useState<ReadonlySet<string>>(
    () => new Set(hepsi),
  );
  const bos = !disariAlinabilir(secili);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={() => setSecili(new Set(hepsi))}
          disabled={secili.size === hepsi.length}
          className={BAGLANTI_DUGMESI}
        >
          Tümünü seç
        </button>
        <button
          type="button"
          onClick={() => setSecili(new Set())}
          disabled={bos}
          className={BAGLANTI_DUGMESI}
        >
          Tümünü kaldır
        </button>
      </div>

      {gruplar.map((g) => (
        <fieldset key={g.grup} className="flex flex-col gap-2">
          <legend className="mb-2 font-heading text-heading-sm text-foreground">
            {g.ad}
          </legend>
          <ul className="flex flex-col gap-2">
            {g.gostergeler.map((x) => (
              <li key={x.kod}>
                <label className="flex flex-wrap items-center gap-3 text-body-md text-foreground">
                  <input
                    type="checkbox"
                    name="gosterge"
                    value={x.kod}
                    checked={secili.has(x.kod)}
                    onChange={(e) =>
                      setSecili((onceki) =>
                        secimiDegistir(onceki, x.kod, e.target.checked),
                      )
                    }
                    className="size-4 accent-primary"
                  />
                  <span className="font-medium">{x.ad}</span>
                  <span
                    className={`tabular-nums ${x.okuma.durum === "yok" ? "text-muted-foreground" : ""}`}
                  >
                    {x.deger}
                  </span>
                  {x.birim && (
                    <span className="text-body-sm text-muted-foreground">
                      Birim: {x.birim}
                    </span>
                  )}
                  {x.aciklama && (
                    <span className="text-body-sm text-muted-foreground">
                      {x.aciklama}
                    </span>
                  )}
                  {x.degisim && (
                    <span className="text-body-sm text-muted-foreground">
                      Önceki aya göre: {x.degisim}
                    </span>
                  )}
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
      ))}

      <div className="flex flex-wrap items-center gap-3">
        {bos ? (
          <>
            <button
              type="button"
              disabled
              aria-describedby="gosterge-secim-uyari"
              className={ANA_DUGME}
            >
              Dışarı al
            </button>
            <p
              id="gosterge-secim-uyari"
              aria-live="polite"
              className="text-body-sm text-muted-foreground"
            >
              {EN_AZ_BIR_GOSTERGE}
            </p>
          </>
        ) : (
          <RaporIndir
            icerik={aylikRaporIcerigi(ay, gruplar, secili)}
            dugmeMetni="Dışarı al"
          />
        )}
      </div>
    </div>
  );
}
