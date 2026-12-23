"use client";

import Image from "next/image";
import Link from "next/link";
import {
  createContext,
  use,
  useId,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";

import {
  KENAR_MENU_CEREZI,
  KENAR_MENU_DAR,
  KENAR_MENU_GENISLIK,
  menuGenisligi,
} from "./kenar-menu";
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
  /** Sayfa seçilince dar ekrandaki menüyü kapatır; masaüstünde menü değişmez. */
  sayfaSecildi: () => void;
  /** Dar menüde ikona basılınca menüyü açar; açık kalır (23 Aralık). */
  ikonSecildi: () => void;
}

const Durum = createContext<KenarMenuDurumu>({
  dar: false,
  sayfaSecildi: () => {},
  ikonSecildi: () => {},
});

export function useKenarMenu() {
  return use(Durum);
}

/**
 * Kenar menüsünün kabuğu: üstte üç çizgili aç/kapa düğmesi ve uygulama adı,
 * altında menü (çıkış üst bardaki hesap penceresinde, 195). Masaüstünde düğme menüyü daraltır (ikon şeridi)
 * ya da genişletir; seçim çerezde saklanır.
 * Masaüstünde menü açık başlar ve bu düğmeyle değişir: fareyle üzerine
 * gelmek açmaz, sayfa seçmek kapatmaz (CU-z8r3feekud). Dar menüde bir ikona
 * basmak da menüyü açar; menü düğmeyle kapatılana kadar açık kalır. Dar
 * ekranda menü kapalı başlar, düğmeyle açılır.
 * Açık menünün genişliği sağ kenarındaki tutamaçla ayarlanır; tutamaç menüyü
 * kapatmaz, en dar genişlikte durur. Sayfa yenilenince genişlik normale döner.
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
  const [genislik, setGenislik] = useState(KENAR_MENU_GENISLIK.varsayilan);
  const [surukleniyor, setSurukleniyor] = useState(false);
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
  const dugmeAdi = acik ? "Menüyü kapat" : "Menüyü aç";
  // Sürüklerken geçiş kapalı: kenar imleci gecikmeden izler.
  const genislikSinifi = `${etkinDar ? "md:w-18" : "md:w-(--menu-genislik)"} ${
    surukleniyor
      ? ""
      : "md:transition-[width] md:duration-200 md:ease-out motion-reduce:transition-none"
  }`;

  return (
    <Durum
      value={{
        dar: etkinDar,
        sayfaSecildi: () => setMobilAcik(false),
        ikonSecildi: () => darligiYaz(false),
      }}
    >
      {/* Yer tutucu menüyle aynı genişlikte: menü açılınca
          sayfa yana kayar, içerik menünün altında kalmaz. */}
      <div
        style={{ "--menu-genislik": `${genislik}rem` } as CSSProperties}
        className={`relative shrink-0 ${genislikSinifi}`}
      >
        <aside
          data-dar={etkinDar}
          className={`group/yan flex flex-col border-b border-kabuk-cizgi bg-kabuk md:sticky md:top-0 md:h-screen md:overflow-hidden md:border-r md:border-b-0 ${genislikSinifi}`}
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
        {etkinDar ? null : (
          <GenislikTutamaci
            genislik={genislik}
            surukleniyor={surukleniyor}
            basla={() => setSurukleniyor(true)}
            bitir={() => setSurukleniyor(false)}
            ayarla={(rem) => setGenislik(menuGenisligi(rem))}
          />
        )}
      </div>
    </Durum>
  );
}

/**
 * Açık menünün sağ kenarı: imleç iki yönlü oka döner, sürükleyince genişlik
 * değişir. Çift tıklama varsayılana döndürür. Klavyede sol / sağ ok 1 rem,
 * Home / End en dar / en geniş.
 */
function GenislikTutamaci({
  genislik,
  surukleniyor,
  basla,
  bitir,
  ayarla,
}: {
  genislik: number;
  surukleniyor: boolean;
  basla: () => void;
  bitir: () => void;
  ayarla: (rem: number) => void;
}) {
  function hareket(e: PointerEvent<HTMLDivElement>) {
    const menu = e.currentTarget.parentElement;
    if (!surukleniyor || !menu) return;
    const kok = parseFloat(getComputedStyle(document.documentElement).fontSize);
    ayarla((e.clientX - menu.getBoundingClientRect().left) / kok);
  }

  function tus(e: KeyboardEvent<HTMLDivElement>) {
    const yeni = {
      ArrowLeft: genislik - 1,
      ArrowRight: genislik + 1,
      Home: KENAR_MENU_GENISLIK.enAz,
      End: KENAR_MENU_GENISLIK.enCok,
    }[e.key];
    if (yeni === undefined) return;
    e.preventDefault();
    ayarla(yeni);
  }

  return (
    <div
      role="separator"
      tabIndex={0}
      aria-orientation="vertical"
      aria-label="Menü genişliği"
      aria-valuenow={genislik}
      aria-valuemin={KENAR_MENU_GENISLIK.enAz}
      aria-valuemax={KENAR_MENU_GENISLIK.enCok}
      title="Genişliği ayarlamak için sürükle"
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        // Sürüklerken sayfadaki yazılar seçilmesin.
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        basla();
      }}
      onPointerMove={hareket}
      onLostPointerCapture={bitir}
      onDoubleClick={() => ayarla(KENAR_MENU_GENISLIK.varsayilan)}
      onKeyDown={tus}
      className="group/tutamac absolute inset-y-0 -right-1.5 z-40 hidden w-3 cursor-col-resize touch-none justify-center md:flex"
    >
      <span
        aria-hidden="true"
        className={`w-0.5 transition-colors duration-150 group-hover/tutamac:bg-kehribar motion-reduce:transition-none ${
          surukleniyor ? "bg-kehribar" : ""
        }`}
      />
    </div>
  );
}
