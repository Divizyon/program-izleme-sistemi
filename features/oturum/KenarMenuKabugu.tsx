"use client";

import Image from "next/image";
import Link from "next/link";
import {
  createContext,
  use,
  useId,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import { KENAR_MENU_CEREZI, KENAR_MENU_DAR } from "./kenar-menu";
import { Ikon } from "./MenuIkonu";

// Tailwind `md` kırılımı (48rem). Altında menü üstte açılır/kapanır, üstünde
// solda dar/geniş olur.
const MASAUSTU = "(min-width: 48rem)";

function masaustuneAbone(bildir: () => void) {
  const sorgu = window.matchMedia(MASAUSTU);
  sorgu.addEventListener("change", bildir);
  return () => sorgu.removeEventListener("change", bildir);
}

interface KenarMenuDurumu {
  /** Masaüstünde menü dar (yalnızca ikonlar) mı? */
  dar: boolean;
  /** Dar menüyü genişletir (ikona basınca). */
  genislet: () => void;
  /** Dar ekranda bir sayfaya gidilince menüyü kapatır. */
  mobilKapat: () => void;
}

const Durum = createContext<KenarMenuDurumu>({
  dar: false,
  genislet: () => {},
  mobilKapat: () => {},
});

export function useKenarMenu() {
  return use(Durum);
}

/**
 * Kenar menüsünün kabuğu: üstte üç çizgili aç/kapa düğmesi ve uygulama adı,
 * altında menü (çıkış üst bardaki hesap penceresinde, 195). Masaüstünde düğme menüyü daraltır (ikon şeridi)
 * ya da genişletir; seçim çerezde saklanır. Dar ekranda menü kapalı başlar,
 * düğmeyle açılır.
 */
export function KenarMenuKabugu({
  baslangicDar,
  children,
}: {
  baslangicDar: boolean;
  children: ReactNode;
}) {
  const govdeKimligi = useId();
  const [dar, setDar] = useState(baslangicDar);
  const [mobilAcik, setMobilAcik] = useState(false);
  const masaustu = useSyncExternalStore(
    masaustuneAbone,
    () => window.matchMedia(MASAUSTU).matches,
    () => true,
  );

  function darligiYaz(yeni: boolean) {
    setDar(yeni);
    document.cookie = `${KENAR_MENU_CEREZI}=${yeni ? KENAR_MENU_DAR : "genis"}; path=/; max-age=31536000; samesite=lax`;
  }

  const acik = masaustu ? !dar : mobilAcik;
  const etkinDar = dar && masaustu;

  return (
    <Durum
      value={{
        dar: etkinDar,
        genislet: () => darligiYaz(false),
        mobilKapat: () => setMobilAcik(false),
      }}
    >
      <aside
        data-dar={etkinDar}
        className={`group/yan flex shrink-0 flex-col border-b border-border bg-sidebar md:sticky md:top-0 md:h-screen md:overflow-hidden md:border-r md:border-b-0 md:transition-[width] md:duration-200 md:ease-out motion-reduce:transition-none ${
          dar ? "md:w-16" : "md:w-64"
        }`}
      >
        {/* Alt çizgisi üst bardaki sarı çizgiyle aynı yükseklikte (h-12) ve
            aynı degradede: ikisi tek çizgi gibi görünür (globals.css
            .kenar-serit, 195). */}
        <div className="kenar-serit flex h-12 shrink-0 items-center gap-2.5 px-3.5 md:border-b md:border-border">
          <button
            type="button"
            aria-label={acik ? "Menüyü kapat" : "Menüyü aç"}
            aria-expanded={acik}
            aria-controls={govdeKimligi}
            title={acik ? "Menüyü kapat" : "Menüyü aç"}
            onClick={() =>
              masaustu ? darligiYaz(!dar) : setMobilAcik((a) => !a)
            }
            className="flex size-9 shrink-0 items-center justify-center text-foreground transition-colors duration-150 hover:bg-muted active:bg-muted-hover motion-reduce:transition-none"
          >
            <Ikon>
              <path d="M4 6h16M4 12h16M4 18h16" />
            </Ikon>
          </button>
          <Link
            href="/"
            className={`flex min-w-0 flex-col whitespace-nowrap ${
              etkinDar ? "hidden" : ""
            }`}
          >
            {/* Divizyon'un kendi iki sürümü: gündüz koyu yazılı (Birincil),
                gece beyaz yazılı (Dışı). Hangisinin görüneceği globals.css'te. */}
            <Image
              src="/divizyon-logo-gunduz.png"
              alt="Divizyon"
              width={112}
              height={28}
              priority
              className="logo-gunduz h-7 w-auto"
            />
            <Image
              src="/divizyon-logo-gece.png"
              alt=""
              width={112}
              height={28}
              priority
              className="logo-gece h-7 w-auto"
            />
            <span className="text-label text-muted-foreground">
              Program İzleme
            </span>
          </Link>
        </div>

        <div
          id={govdeKimligi}
          className={`${
            mobilAcik ? "flex" : "hidden"
          } min-h-0 flex-1 flex-col gap-4 px-3 py-4 md:flex md:overflow-x-hidden md:overflow-y-auto`}
        >
          {children}
        </div>
      </aside>
    </Durum>
  );
}
