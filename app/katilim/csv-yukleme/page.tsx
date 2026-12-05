import type { Metadata } from "next";

import { CsvYuklemeEkrani } from "@/features/katilim-csv/CsvYuklemeEkrani";

export const metadata: Metadata = {
  title: "CSV ile katılım yükleme · Program İzleme Sistemi",
};

export default function Page() {
  return <CsvYuklemeEkrani />;
}
