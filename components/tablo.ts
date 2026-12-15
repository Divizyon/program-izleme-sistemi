/**
 * Tablo satırının ortak hover görünümü (deneme/ui-ux).
 *
 * - Satır zemini marka renginin çok şeffaf bir tonuna döner (globals.css'teki
 *   tbody tr:hover muted zemininin yerine).
 * - İlk hücrenin solunda marka renkli ince bir çubuk yukarıdan aşağı uzar ve
 *   hücrenin içeriği hafifçe sağa kayar: satır "öne çıkar".
 * Hareketi azaltma tercihinde yalnızca renk değişir.
 *
 * Kullanım: <tr className={SATIR}> … <td className={ILK_HUCRE}><span
 * className={`flex ${ILK_HUCRE_ICERIK}`}>…</span></td>
 */
export const SATIR =
  "group/satir transition-colors duration-200 ease-out hover:bg-primary/6";

export const ILK_HUCRE =
  "relative before:absolute before:inset-y-2 before:start-0 before:w-1 before:origin-top before:scale-y-0 before:rounded-full before:bg-primary before:transition-transform before:duration-300 before:ease-out group-hover/satir:before:scale-y-100 motion-reduce:before:transition-none";

export const ILK_HUCRE_ICERIK =
  "transition-transform duration-300 ease-out group-hover/satir:translate-x-1 motion-reduce:transition-none";
