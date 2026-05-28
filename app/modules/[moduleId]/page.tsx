import { notFound } from "next/navigation";
import Link from "next/link";
import { modules, getModuleLessons } from "@/content/registry";

export async function generateStaticParams() {
  return modules.filter((m) => m.available).map((m) => ({ moduleId: m.slug }));
}

export default async function ModulePage({ params }: { params: Promise<{ moduleId: string }> }) {
  const { moduleId } = await params;
  const mod = modules.find((m) => m.slug === moduleId);
  if (!mod || !mod.available) notFound();

  const lessons = await getModuleLessons(moduleId);

  const totalMinutes = lessons.reduce((sum, l) => {
    const n = parseInt(l.duration);
    return isNaN(n) ? sum : sum + n;
  }, 0);
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  const durationStr = hours > 0 ? `~${hours}h${mins > 0 ? ` ${mins}min` : ""}` : `~${mins}min`;

  return (
    <div className="max-w-5xl mx-auto px-6 py-16">
      <div className="flex items-center gap-2 text-sm mb-10" style={{ color: "var(--text-muted)" }}>
        <Link href="/" className="hover:text-white transition-colors">Home</Link>
        <span>/</span>
        <span style={{ color: "var(--text-secondary)" }}>Module {mod.id}</span>
      </div>

      <div className="mb-12">
        <div className="text-xs font-mono px-2 py-1 rounded inline-block mb-4"
          style={{ background: "var(--accent-subtle)", color: "var(--accent)" }}>
          Module {mod.id}
        </div>
        <h1 className="text-3xl font-bold mb-3" style={{ color: "var(--text-primary)" }}>
          {mod.title}
        </h1>
        <p className="text-base max-w-2xl mb-6" style={{ color: "var(--text-secondary)" }}>
          {mod.description}
        </p>
        <div className="flex gap-6 text-sm" style={{ color: "var(--text-muted)" }}>
          <span>{lessons.length} lessons</span>
          <span>{durationStr}</span>
          <span>Runnable code throughout</span>
        </div>
      </div>

      <div className="space-y-3">
        {lessons.map((lesson, i) => (
          <Link
            key={lesson.id}
            href={`/modules/${moduleId}/${lesson.slug}`}
            className="group flex items-start gap-5 rounded-xl p-5 transition-colors"
            style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}
          >
            <span className="text-2xl font-bold tabular-nums pt-0.5 w-8 flex-shrink-0"
              style={{ color: "var(--text-muted)" }}>
              {String(i + 1).padStart(2, "0")}
            </span>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold mb-1 group-hover:text-white transition-colors"
                style={{ color: "var(--text-primary)" }}>
                {lesson.title}
              </h3>
              <p className="text-sm mb-3" style={{ color: "var(--text-secondary)" }}>
                {lesson.subtitle}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs" style={{ color: "var(--text-muted)" }}>{lesson.duration}</span>
                {lesson.tags.map((tag) => (
                  <span key={tag} className="text-xs font-mono px-2 py-0.5 rounded"
                    style={{ background: "var(--bg-code)", color: "var(--text-muted)" }}>
                    {tag}
                  </span>
                ))}
              </div>
            </div>
            <span className="flex-shrink-0 group-hover:translate-x-1 transition-transform text-lg mt-1"
              style={{ color: "var(--text-muted)" }}>
              →
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
