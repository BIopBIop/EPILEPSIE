import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";

export default async function EmergencyButton() {
  const { t } = await getI18n();
  return (
    <Link
      href="/urgence"
      className="rounded-full bg-red-700 px-6 py-3 font-bold text-white shadow hover:bg-red-800"
    >
      {t.footer.emergency}
    </Link>
  );
}