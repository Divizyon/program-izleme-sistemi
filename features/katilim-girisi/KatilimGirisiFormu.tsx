"use client";

import { useActionState } from "react";

import { katilimGirisiKaydet } from "./actions";
import {
  DURUM_ALANI,
  DURUM_SECENEKLERI,
  type GirisSatiri,
  type KaydetmeSonucu,
} from "./giris";

export function KatilimGirisiFormu({
  etkinlikId,
  satirlar,
}: {
  etkinlikId: number;
  satirlar: GirisSatiri[];
}) {
  const [sonuc, gonder, gonderiliyor] = useActionState(
    katilimGirisiKaydet,
    null,
  );

  return (
    <form action={gonder} className="flex flex-col gap-4">
      <input type="hidden" name="etkinlik_id" value={etkinlikId} />
      <table className="w-full text-left text-body-md">
        <thead className="text-label text-muted-foreground">
          <tr>
            <th scope="col" className="py-2 pr-4">
              Katılımcı
            </th>
            <th scope="col" className="py-2">
              Durum
            </th>
          </tr>
        </thead>
        <tbody>
          {satirlar.map((satir) => (
            <tr key={satir.id} className="border-t border-border">
              <td className="py-2 pr-4">
                {satir.ad}
                {satir.durum === null && (
                  <span className="ml-2 text-label text-muted-foreground">
                    (girilmedi)
                  </span>
                )}
              </td>
              <td className="py-2">
                <fieldset className="flex flex-wrap gap-4">
                  <legend className="sr-only">{satir.ad} için durum</legend>
                  {DURUM_SECENEKLERI.map((secenek) => (
                    <label
                      key={secenek.kod}
                      className="flex items-center gap-1"
                    >
                      <input
                        type="radio"
                        name={`${DURUM_ALANI}${satir.id}`}
                        value={secenek.kod}
                        defaultChecked={satir.durum === secenek.kod}
                        className="focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                      />
                      {secenek.etiket}
                    </label>
                  ))}
                </fieldset>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={gonderiliyor}
          className="rounded-sm bg-primary px-4 py-2 text-body-md text-primary-foreground hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50"
        >
          {gonderiliyor ? "Kaydediliyor…" : "Kaydet"}
        </button>
        {sonuc && <Sonuc sonuc={sonuc} />}
      </div>
    </form>
  );
}

function Sonuc({ sonuc }: { sonuc: KaydetmeSonucu }) {
  switch (sonuc.durum) {
    case "yetkisiz":
      return (
        <p role="alert" className="text-body-md text-destructive">
          {sonuc.kod === 401
            ? "Oturumunuz sona ermiş. Yeniden giriş yapın."
            : "403 Yetkisiz Erişim"}
        </p>
      );
    case "hata":
      return (
        <p role="alert" className="text-body-md text-destructive">
          {sonuc.mesaj}
        </p>
      );
    case "kaydedildi":
      return (
        <p role="status" className="text-body-md text-success">
          {sonuc.kaydedilenSayisi} kayıt kaydedildi
          {sonuc.degismeyenSayisi > 0 &&
            ` · ${sonuc.degismeyenSayisi} kayıt değişmedi`}
        </p>
      );
  }
}
