import { formatOran, istanbulGunu, oranHesapla, type Gun } from "@/lib/devam";
import { ekipDurumu } from "@/lib/ekip-durumu";
import {
  ekipListesi,
  type EkipKarti,
  type EkipListesiGirdisi,
  type Sprint,
} from "@/lib/ekip-listesi";
import { gecikme, type TarihGirdisi } from "@/lib/gecikme";
import { tamamlandiMi } from "@/lib/is-sayim";
import { kartinEpigi } from "@/lib/plan-epicleri";
import { kapsamdakiKartlar } from "@/lib/plan-durumu";
import { formatGun } from "@/lib/tarih";

// Raporlar · Sprint raporu V1 (PO-S tuvali, 21 Aralık). Saf: ekran ve PDF
// önizlemesi bu sonuçtan çizilir. Kişi adı ya da kişi düzeyi sonuç yok.
//
//   - İş sayıları Üretim görünümünün hesabıyla (lib/ekip-listesi.ts, tek
//     sprint seçimi; T-53.0): CLOSED tamamlanan, REJECTED dahil geri kalanı
//     bekleyen. Program toplamı ekip satırlarının toplamı.
//   - Başlangıç planı, eklenen ve çıkarılan: ilk ve güncel plan (T-44.2).
//     Plan kaydı yoksa "Veri yok".
//   - Gecikme: ortak gecikme kuralı (T-47.0); süren sprintte bugüne, biten
//     sprintte sprintin son gününe göre.
//   - Kapanış zamanlaması: CLOSED kartın kapanış günü hedef günüyle
//     karşılaştırılır (Türkiye günü); hedefi ya da kapanış zamanı olmayan
//     kart bu üç sayıya girmez.
//   - Ekip durumu: Geride = Epic 3'ün kuralı (lib/ekip-durumu.ts); Geride
//     değilse ve devamı program ortalamasının altındaysa "Devam düşük";
//     ötekiler "Yolunda".
//   - Epic kırılımı: sprintin bugünkü kartları, epic etiketine göre
//     (lib/plan-epicleri.ts · kartinEpigi). Etiketsiz kart girmez.

export type KartRengi =
  "squad-1" | "squad-2" | "squad-3" | "squad-4" | "destructive";

export interface SayiKarti {
  etiket: string;
  /** null: "Veri yok". */
  deger: string | null;
  ek?: string;
  alt: string;
  renk: KartRengi;
}

export interface DurumDilimi {
  ad: string;
  sayi: number;
  /** Ekran ve PDF'te aynı renk sınıfı (bileşen eşler). */
  renk: DurumRengi;
}

export type DurumRengi =
  | "backlog"
  | "open"
  | "in_progress"
  | "pending"
  | "blocked"
  | "completed"
  | "in_review"
  | "accepted"
  | "rejected"
  | "closed"
  | "diger";

export interface EpicSatiri {
  anahtar: string;
  /** Epic etiketindeki squad (gnl, d360, mkt, pi). */
  squad: string;
  ad: string;
  kapanan: number;
  toplam: number;
  /** Ekibin sırası; renk ekibe göre (squad-1…4). */
  ekipSirasi: number;
}

export type EkipDurumMetni = "Geride" | "Devam düşük" | "Yolunda";

export interface EkipRaporSatiri {
  anahtar: string;
  ad: string;
  kapanan: number;
  toplam: number;
  ilerleme: number | null;
  devam: number | null;
  durum: EkipDurumMetni;
}

export interface SprintRaporuModeli {
  /** "Sprint 5" */
  baslik: string;
  /** "7 Aralık 2026 – 18 Aralık 2026" */
  aralik: string;
  surer: boolean;
  veriVar: boolean;
  plan: SayiKarti[];
  tamamlanma: SayiKarti[];
  durumlar: DurumDilimi[];
  toplam: number;
  tamamlanan: number;
  ilerleme: number | null;
  epicler: EpicSatiri[];
  zaman: SayiKarti[];
  /** Geciken işlerin ortalama gecikmesi (gün); geciken yoksa null. */
  ortalamaGecikme: number | null;
  ekipler: EkipRaporSatiri[];
  programDevam: number | null;
  geride: { ad: string; aciklama: string }[];
  kapanis: SayiKarti[];
}

export interface SprintRaporuGirdisi {
  sprint: Sprint;
  uretim: EkipListesiGirdisi | null;
  plan: { baslangic: number; eklenen: number; cikarilan: number } | null;
  kartlar: {
    kartlar: readonly { id: string; durum: string | null }[];
    etiketler: ReadonlyMap<string, readonly string[]>;
  } | null;
  devam: {
    program: number | null;
    ekipler: ReadonlyMap<string, number | null>;
  } | null;
  simdi: Date;
}

/** ClickUp durumları, tuvaldeki sırayla (iş akışı). */
const DURUM_SIRASI: { kod: Exclude<DurumRengi, "diger">; ad: string }[] = [
  { kod: "backlog", ad: "Backlog" },
  { kod: "open", ad: "Open" },
  { kod: "in_progress", ad: "In Progress" },
  { kod: "pending", ad: "Pending" },
  { kod: "blocked", ad: "Blocked" },
  { kod: "completed", ad: "Completed" },
  { kod: "in_review", ad: "In Review" },
  { kod: "accepted", ad: "Accepted" },
  { kod: "rejected", ad: "Rejected" },
  { kod: "closed", ad: "Closed" },
];

/**
 * ClickUp durum adını tek biçime indirir: Program İzleme'deki "pendi̇ng"
 * noktalı "i" (U+0307) içerir; büyük/küçük harf fark etmez.
 */
export function durumKodu(durum: string): string {
  return durum
    .normalize("NFKD")
    .replace(/\u0307/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");
}

/** Hedef tarihin Türkiye günü; "YYYY-AA-GG" olduğu gibi. */
function hedefGunu(t: TarihGirdisi): Gun {
  if (typeof t === "string" && /^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
  return istanbulGunu(t instanceof Date ? t : new Date(t));
}

function gunFarki(a: Gun, b: Gun): number {
  return Math.round(
    (Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 86400000,
  );
}

/** Sprintin son anı (Türkiye saati, +03:00). */
function sprintSonu(bitis: Gun): Date {
  return new Date(`${bitis}T23:59:59+03:00`);
}

const sayi = (n: number) => String(n);

/** Durum dağılımı: tuvaldeki sırayla, bilinmeyen durumlar sonda adıyla. */
export function durumDagilimi(kartlar: readonly EkipKarti[]): DurumDilimi[] {
  const sayac = new Map<string, { ad: string; sayi: number }>();
  for (const k of kartlar) {
    const kod = durumKodu(k.durum);
    const onceki = sayac.get(kod);
    if (onceki) onceki.sayi++;
    else sayac.set(kod, { ad: k.durum.trim(), sayi: 1 });
  }
  const bilinen = DURUM_SIRASI.flatMap((d) => {
    const s = sayac.get(d.kod);
    return s ? [{ ad: d.ad, sayi: s.sayi, renk: d.kod }] : [];
  });
  const kodlar = new Set<string>(DURUM_SIRASI.map((d) => d.kod));
  const diger = [...sayac]
    .filter(([kod]) => !kodlar.has(kod))
    .sort((a, b) => a[1].ad.localeCompare(b[1].ad, "tr"))
    .map(([, s]) => ({ ad: s.ad, sayi: s.sayi, renk: "diger" as const }));
  return [...bilinen, ...diger];
}

export interface ZamanSayilari {
  geciken: number;
  bugunBiten: number;
  zamaninda: number;
  gec: number;
  erken: number;
  enUzun: { gun: number; kart: string } | null;
  ortalama: number | null;
}

/** Zaman performansı (T-47.0 gecikme kuralıyla). */
export function zamanSayilari(
  kartlar: readonly EkipKarti[],
  an: Date,
  surer: boolean,
): ZamanSayilari {
  const bugun = istanbulGunu(an);
  let bugunBiten = 0;
  let zamaninda = 0;
  let gec = 0;
  let erken = 0;
  const gecikmeler: { gun: number; kart: string }[] = [];
  for (const k of kartlar) {
    const kapali = tamamlandiMi(k.durum);
    if (!kapali) {
      const g = gecikme(k, an);
      if (g.durum === "gecikmis")
        gecikmeler.push({ gun: g.gun, kart: k.baslik ?? k.id });
      if (surer && k.hedefTarih !== null && hedefGunu(k.hedefTarih) === bugun)
        bugunBiten++;
      continue;
    }
    if (k.hedefTarih === null || !k.kapanisZamani) continue;
    const fark = gunFarki(
      istanbulGunu(new Date(k.kapanisZamani)),
      hedefGunu(k.hedefTarih),
    );
    if (fark === 0) zamaninda++;
    else if (fark > 0) gec++;
    else erken++;
  }
  const enUzun = gecikmeler.reduce<{ gun: number; kart: string } | null>(
    (en, g) => (en === null || g.gun > en.gun ? g : en),
    null,
  );
  return {
    geciken: gecikmeler.length,
    bugunBiten,
    zamaninda,
    gec,
    erken,
    enUzun,
    ortalama:
      gecikmeler.length === 0
        ? null
        : gecikmeler.reduce((t, g) => t + g.gun, 0) / gecikmeler.length,
  };
}

/** Epic kırılımı: epic etiketine göre kapanan / toplam. */
export function epicKirilimi(
  kartlar: SprintRaporuGirdisi["kartlar"],
  ekipAdlari: ReadonlyMap<string, string>,
): EpicSatiri[] {
  if (kartlar === null) return [];
  const gruplar = new Map<
    string,
    { squad: string; epic: number; kapanan: number; toplam: number }
  >();
  for (const k of kartlar.kartlar) {
    const epic = kartinEpigi(kartlar.etiketler.get(k.id) ?? []);
    if (epic === null) continue;
    const anahtar = `${epic.squad}-e${epic.epic}`;
    const g = gruplar.get(anahtar) ?? {
      squad: epic.squad,
      epic: epic.epic,
      kapanan: 0,
      toplam: 0,
    };
    g.toplam++;
    if (tamamlandiMi(k.durum ?? "")) g.kapanan++;
    gruplar.set(anahtar, g);
  }
  const squadlar = [...new Set([...gruplar.values()].map((g) => g.squad))]
    .map((s) => ({ s, ad: ekipAdlari.get(s) ?? s.toUpperCase() }))
    .sort((a, b) => a.ad.localeCompare(b.ad, "tr"));
  return [...gruplar]
    .map(([anahtar, g]) => {
      const sira = squadlar.findIndex((x) => x.s === g.squad);
      return {
        anahtar,
        squad: g.squad,
        ad: `${squadlar[sira]?.ad} · Epic ${g.epic}`,
        kapanan: g.kapanan,
        toplam: g.toplam,
        ekipSirasi: sira,
        epic: g.epic,
      };
    })
    .sort((a, b) => a.ekipSirasi - b.ekipSirasi || a.epic - b.epic)
    .map(({ epic: _epic, ...satir }) => satir);
}

/**
 * Epic ilerlemesinin iki sütunu: solda Günlük ve 360, sağda Marketplace ve
 * PİZ (Sıla Aktaş, 22 Aralık). Sütun içinde bu sıra, ekip içinde epic sırası
 * korunur. Bilinmeyen bir squad olursa sağ sütunun sonuna eklenir.
 */
const SOL_SUTUN = ["gnl", "d360"];
const SAG_SUTUN = ["mkt", "pi"];

export function epicSutunlari(
  epicler: readonly EpicSatiri[],
): [EpicSatiri[], EpicSatiri[]] {
  const sira = (squad: string, liste: readonly string[]) => {
    const i = liste.indexOf(squad);
    return i === -1 ? liste.length : i;
  };
  const sol = epicler
    .filter((e) => SOL_SUTUN.includes(e.squad))
    .sort((a, b) => sira(a.squad, SOL_SUTUN) - sira(b.squad, SOL_SUTUN));
  const sag = epicler
    .filter((e) => !SOL_SUTUN.includes(e.squad))
    .sort((a, b) => sira(a.squad, SAG_SUTUN) - sira(b.squad, SAG_SUTUN));
  return [sol, sag];
}

const oranMetni = (n: number | null) => (n === null ? null : formatOran(n));

export function sprintRaporuModeli(g: SprintRaporuGirdisi): SprintRaporuModeli {
  const { sprint } = g;
  const bugun = istanbulGunu(g.simdi);
  const surer = sprint.baslangic <= bugun && bugun <= sprint.bitis;
  const an = new Date(
    Math.min(g.simdi.getTime(), sprintSonu(sprint.bitis).getTime()),
  );

  const satirlar = g.uretim
    ? ekipListesi(g.uretim, sprint.programId, { tur: "sprint", sprint })
    : [];
  const sprintKartlari = kapsamdakiKartlar(
    (g.uretim?.kartlar ?? []).filter((k) => k.sprintId === sprint.id),
  ) as EkipKarti[];

  const programDevam = g.devam?.program ?? null;
  const ekipler: EkipRaporSatiri[] = satirlar.map((s) => {
    const toplam = s.isSayisi?.toplam ?? 0;
    const kapanan = s.isSayisi?.tamamlanan ?? 0;
    const devam = g.devam?.ekipler.get(s.anahtar) ?? null;
    const geride =
      ekipDurumu(
        {
          aktifSprintVar: true,
          kartlar: sprintKartlari.filter((k) => k.ekip === s.anahtar),
        },
        an,
      ).durum === "geride";
    const durum: EkipDurumMetni = geride
      ? "Geride"
      : devam !== null && programDevam !== null && devam < programDevam
        ? "Devam düşük"
        : "Yolunda";
    return {
      anahtar: s.anahtar,
      ad: s.ad,
      kapanan,
      toplam,
      ilerleme: oranHesapla(kapanan, toplam),
      devam,
      durum,
    };
  });

  const toplam = ekipler.reduce((t, e) => t + e.toplam, 0);
  const tamamlanan = ekipler.reduce((t, e) => t + e.kapanan, 0);
  const bekleyen = toplam - tamamlanan;
  const ilerleme = oranHesapla(tamamlanan, toplam);
  const baslangic = g.plan?.baslangic ?? null;
  const baslangicaGore =
    baslangic === null ? null : oranHesapla(tamamlanan, baslangic);

  const plan: SayiKarti[] = [
    {
      etiket: "Başlangıç planı",
      deger: baslangic === null ? null : sayi(baslangic),
      ek: baslangic === null ? undefined : "iş",
      alt: "Sprint başında planlanan",
      renk: "squad-1",
    },
    {
      etiket: "Güncel plan",
      deger: sayi(toplam),
      ek: "iş",
      alt: "Sprintteki iş, bugün",
      renk: "squad-2",
    },
    {
      etiket: "Eklenen",
      deger: g.plan ? `+${g.plan.eklenen}` : null,
      ek: g.plan ? "iş" : undefined,
      alt: "Sprint başladıktan sonra",
      renk: "squad-3",
    },
    {
      etiket: "Çıkarılan",
      deger: g.plan ? `−${g.plan.cikarilan}` : null,
      ek: g.plan ? "iş" : undefined,
      alt: "Sprint başladıktan sonra",
      renk: "squad-4",
    },
    {
      etiket: "Plan uyumu",
      deger: oranMetni(ilerleme),
      alt:
        baslangicaGore === null
          ? "Tamamlanan ÷ güncel plan"
          : `Başlangıç planına göre ${formatOran(baslangicaGore)}`,
      renk: "destructive",
    },
  ];

  const tamamlanma: SayiKarti[] = [
    {
      etiket: "Tamamlanan iş",
      deger: sayi(tamamlanan),
      ek: `/ ${toplam}`,
      alt: "Yalnızca CLOSED kartlar",
      renk: "squad-4",
    },
    {
      etiket: "Bekleyen iş",
      deger: sayi(bekleyen),
      ek: `/ ${toplam}`,
      alt: "REJECTED kartlar dahil, yeniden yapılacak",
      renk: "squad-2",
    },
    {
      etiket: "Genel ilerleme",
      deger: oranMetni(ilerleme),
      alt: "Tamamlanan ÷ güncel plan",
      renk: "squad-1",
    },
  ];

  const z = zamanSayilari(sprintKartlari, an, surer);
  const zaman: SayiKarti[] = [
    {
      etiket: "Geciken",
      deger: sayi(z.geciken),
      ek: "iş",
      alt: "Hedef tarihi geçti, kapanmadı",
      renk: "destructive",
    },
    {
      etiket: "Bugün biten",
      deger: sayi(z.bugunBiten),
      ek: "iş",
      alt: surer ? "Bugün bitmesi gereken" : "Sprint bitti",
      renk: "squad-1",
    },
    {
      etiket: "Zamanında kapanan",
      deger: sayi(z.zamaninda),
      ek: "iş",
      alt: "Hedef tarihinde",
      renk: "squad-4",
    },
    {
      etiket: "Geç kapanan",
      deger: sayi(z.gec),
      ek: "iş",
      alt: "Hedef tarihinden sonra",
      renk: "squad-3",
    },
    {
      etiket: "Erken kapanan",
      deger: sayi(z.erken),
      ek: "iş",
      alt: "Hedef tarihinden önce",
      renk: "squad-2",
    },
    {
      etiket: "En uzun gecikme",
      deger: z.enUzun ? sayi(z.enUzun.gun) : "0",
      ek: "gün",
      alt: z.enUzun?.kart ?? "Geciken iş yok",
      renk: "destructive",
    },
  ];

  const geride = ekipler.flatMap((e) =>
    e.durum === "Geride"
      ? [
          {
            ad: e.ad,
            aciklama: `gecikmiş işi var, ilerleme ${formatOran(e.ilerleme)}${
              ilerleme === null
                ? ""
                : ` (program ortalaması ${formatOran(ilerleme)})`
            }`,
          },
        ]
      : e.durum === "Devam düşük"
        ? [
            {
              ad: e.ad,
              aciklama: `devam ${formatOran(e.devam)}, program ortalamasının (${formatOran(programDevam)}) altında`,
            },
          ]
        : [],
  );

  const kapanis: SayiKarti[] = [
    {
      etiket: "Hedeflenen (başlangıç)",
      deger: baslangic === null ? null : sayi(baslangic),
      ek: baslangic === null ? undefined : "iş",
      alt: "Sprint başındaki plan",
      renk: "squad-1",
    },
    {
      etiket: "Güncel hedef",
      deger: sayi(toplam),
      ek: "iş",
      alt: "Eklenen ve çıkarılanlarla",
      renk: "squad-2",
    },
    {
      etiket: "Gerçekleşen",
      deger: sayi(tamamlanan),
      ek: "iş",
      alt:
        ilerleme === null
          ? "CLOSED kartlar"
          : `CLOSED · güncel hedefin ${formatOran(ilerleme)}'i`,
      renk: "squad-4",
    },
    {
      etiket: surer ? "Devredecek" : "Devreden",
      deger: sayi(bekleyen),
      ek: "iş",
      alt: surer ? "Sprint sürüyor; bugün açık olan" : "Sonraki sprint'e geçen",
      renk: "destructive",
    },
  ];

  const ekipAdlari = new Map(
    (g.uretim?.ekipler ?? []).map((e) => [e.anahtar, e.ad]),
  );

  return {
    baslik: sprint.ad,
    aralik: `${formatGun(sprint.baslangic)} – ${formatGun(sprint.bitis)}`,
    surer,
    veriVar: toplam > 0,
    plan,
    tamamlanma,
    durumlar: durumDagilimi(sprintKartlari),
    toplam,
    tamamlanan,
    ilerleme,
    epicler: epicKirilimi(g.kartlar, ekipAdlari),
    zaman,
    ortalamaGecikme: z.ortalama,
    ekipler,
    programDevam,
    geride,
    kapanis,
  };
}

/** "4,2 gün" */
export function gunMetni(gun: number): string {
  return `${gun.toFixed(1).replace(".", ",")} gün`;
}
