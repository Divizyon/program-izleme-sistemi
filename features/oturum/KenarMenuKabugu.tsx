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
  /** Sayfa seçilince menüyü daraltır; dar ekranda kapatır (208). */
  sayfaSecildi: () => void;
}

const Durum = createContext<KenarMenuDurumu>({
  dar: false,
  genislet: () => {},
  sayfaSecildi: () => {},
});

export function useKenarMenu() {
  return use(Durum);
}

/**
 * Kenar menüsünün kabuğu: üstte üç çizgili aç/kapa düğmesi ve uygulama adı,
 * altında menü (çıkış üst bardaki hesap penceresinde, 195). Masaüstünde düğme menüyü daraltır (ikon şeridi)
 * ya da genişletir; seçim çerezde saklanır.
 * Dar menü fareyle üzerine gelince geçici olarak açılır (22 Aralık); sayfa
 * menünün yanına kayar, içeriğin üstü kapanmaz. Dar ekranda menü kapalı
 * başlar, düğmeyle açılır.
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
  // Fare dar menünün üzerindeyken menü geçici açılır; çerez değişmez.
  const [ustunde, setUstunde] = useState(false);
  const masaustu = useSyncExternalStore(
    masaustuneAbone,
    () => window.matchMedia(MASAUSTU).matches,
    () => true,
  );

  function darligiYaz(yeni: boolean) {
    setDar(yeni);
    setUstunde(false);
    document.cookie = `${KENAR_MENU_CEREZI}=${yeni ? KENAR_MENU_DAR : "genis"}; path=/; max-age=31536000; samesite=lax`;
  }

  const acik = masaustu ? !dar : mobilAcik;
  const etkinDar = dar && masaustu && !ustunde;
  const dugmeAdi = acik
    ? "Menüyü kapat"
    : masaustu && ustunde
      ? "Menüyü açık tut"
      : "Menüyü aç";

  return (
    <Durum
      value={{
        dar: etkinDar,
        genislet: () => darligiYaz(false),
        sayfaSecildi: () => (masaustu ? darligiYaz(true) : setMobilAcik(false)),
      }}
    >
      {/* Yer tutucu menüyle aynı genişlikte: menü açılınca (düğmeyle ya da
          fareyle) sayfa yana kayar, içerik menünün altında kalmaz. */}
      <div
        className={`shrink-0 md:transition-[width] md:duration-200 md:ease-out motion-reduce:transition-none ${
          etkinDar ? "md:w-18" : "md:w-68"
        }`}
      >
        <aside
          data-dar={etkinDar}
          onPointerEnter={(e) => e.pointerType === "mouse" && setUstunde(true)}
          onPointerLeave={() => setUstunde(false)}
          className={`group/yan flex flex-col border-b border-kabuk-cizgi bg-kabuk md:sticky md:top-0 md:h-screen md:overflow-hidden md:border-r md:border-b-0 md:transition-[width] md:duration-200 md:ease-out motion-reduce:transition-none ${
            etkinDar ? "md:w-18" : "md:w-68"
          }`}
        >
          {/* Başlık üst barla aynı yükseklikte (68 px) ve altında aynı 2 px
            kehribar çizgi: ikisi yan yana tek çizgi gibi görünür (195). */}
          <div className="flex h-17 shrink-0 items-center gap-3.5 px-5 md:border-b-2 md:border-kehribar">
            <button
              type="button"
              aria-label={dugmeAdi}
              aria-expanded={acik}
              aria-controls={govdeKimligi}
              title={dugmeAdi}
              onClick={() =>
                masaustu ? darligiYaz(!dar) : setMobilAcik((a) => !a)
              }
              className="flex size-9 shrink-0 items-center justify-center rounded-kabuk text-foreground transition-colors duration-150 hover:bg-kabuk-uzerine motion-reduce:transition-none"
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
            } min-h-0 flex-1 flex-col gap-1 px-3 py-3 md:flex md:overflow-x-hidden md:overflow-y-auto kaydirma-cubugu-yok`}
          >
            {children}
          </div>
        </aside>
      </div>
    </Durum>
  );
}
