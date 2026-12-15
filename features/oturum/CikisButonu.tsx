import { cikisYap } from "./actions";
import { Ikon } from "./MenuIkonu";

/** Kenar menüsünün altındaki çıkış; dar menüde yalnızca ikon görünür. */
export function CikisButonu() {
  return (
    <form action={cikisYap}>
      <button
        type="submit"
        title="Çıkış yap"
        className="flex h-10 w-full items-center gap-3 rounded-xl px-3 text-body-md font-medium text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground active:bg-muted-hover motion-reduce:transition-none md:group-data-[dar=true]/yan:justify-center md:group-data-[dar=true]/yan:px-0"
      >
        <Ikon>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <path d="m16 17 5-5-5-5" />
          <path d="M21 12H9" />
        </Ikon>
        <span className="whitespace-nowrap md:group-data-[dar=true]/yan:sr-only">
          Çıkış yap
        </span>
      </button>
    </form>
  );
}
