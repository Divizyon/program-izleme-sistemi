import { ARAMA_PARAMETRESI } from "@/lib/kart-arama";

/**
 * Kart listesi arama kutusu · T-56.1. GET formudur: aranan metin adrese
 * (?ara=…) yazılır, liste sunucuda süzülür; JavaScript gerektirmez. Adresteki
 * diğer parametreler (ör. program, ekip) gizli alanlarla korunur.
 */
export function KartArama({
  arama,
  korunan,
}: {
  arama: string;
  /** Aramayla birlikte adreste kalacak parametreler. */
  korunan: Record<string, string>;
}) {
  const temizleAdresi = `?${new URLSearchParams(korunan).toString()}`;
  return (
    <form method="get" role="search" className="flex flex-wrap items-end gap-3">
      {Object.entries(korunan).map(([ad, deger]) => (
        <input key={ad} type="hidden" name={ad} value={deger} />
      ))}
      <label className="flex flex-col gap-1 text-label text-muted-foreground">
        US kimliği ya da başlık
        <input
          type="search"
          name={ARAMA_PARAMETRESI}
          defaultValue={arama}
          placeholder="Ör. US-55 ya da başlıktan bir kelime"
          className="min-w-64 rounded-sm border border-border bg-card px-3 py-2 text-body-md text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        />
      </label>
      <button
        type="submit"
        className="rounded-sm bg-primary px-4 py-2 text-body-md text-primary-foreground hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        Ara
      </button>
      {arama !== "" && (
        <a
          href={temizleAdresi}
          className="rounded-sm border border-border bg-card px-4 py-2 text-body-md text-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          Aramayı temizle
        </a>
      )}
    </form>
  );
}
