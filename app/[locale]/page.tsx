// app/page.tsx
import SeizureCalendar from "@/features/calendar/SeizureCalendar";
import StartCalendarButton from "@/features/auth/StartCalendarButton";
import { getI18n } from "@/lib/i18n/server";

export default async function HomePage() {
  const { t } = await getI18n();
  return (
    <section className="flex flex-col items-center gap-6 px-6 py-16 text-center">
      <h1 className="text-4xl font-bold">{t.home.title}</h1>
      <p className="max-w-xl text-lg text-gray-500 dark:text-gray-400">
        {t.home.intro}
      </p>
      <SeizureCalendar mode="demo" />
      <StartCalendarButton />
    </section>
  );
}
