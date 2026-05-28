import { notFound } from "next/navigation";
import Link from "next/link";
import { modules, getModuleLessons, getLessonData } from "@/content/registry";
import LessonContent from "@/components/LessonContent";

export async function generateStaticParams() {
  const params: { moduleId: string; lesson: string }[] = [];
  for (const mod of modules.filter((m) => m.available)) {
    const lessons = await getModuleLessons(mod.slug);
    for (const lesson of lessons) {
      params.push({ moduleId: mod.slug, lesson: lesson.slug });
    }
  }
  return params;
}

export default async function LessonPage({
  params,
}: {
  params: Promise<{ moduleId: string; lesson: string }>;
}) {
  const { moduleId, lesson: slug } = await params;
  const mod = modules.find((m) => m.slug === moduleId);
  if (!mod) notFound();

  const lessons = await getModuleLessons(moduleId);
  const meta = lessons.find((l) => l.slug === slug);
  if (!meta) notFound();

  const data = await getLessonData(moduleId, slug);
  const currentIdx = lessons.findIndex((l) => l.slug === slug);
  const prev = lessons[currentIdx - 1];
  const next = lessons[currentIdx + 1];

  return (
    <div className="max-w-4xl mx-auto px-6 py-12">
      <div className="flex items-center gap-2 text-sm mb-10" style={{ color: "var(--text-muted)" }}>
        <Link href="/" className="hover:text-white transition-colors">Home</Link>
        <span>/</span>
        <Link href={`/modules/${moduleId}`} className="hover:text-white transition-colors">
          Module {mod.id}
        </Link>
        <span>/</span>
        <span style={{ color: "var(--text-secondary)" }}>Lesson {meta.id}</span>
      </div>

      <div className="mb-10">
        <div className="flex items-center gap-3 mb-3">
          <span className="text-xs font-mono px-2 py-0.5 rounded"
            style={{ background: "var(--accent-subtle)", color: "var(--accent)" }}>
            Lesson {meta.id} of {lessons.length}
          </span>
          <span className="text-xs" style={{ color: "var(--text-muted)" }}>{meta.duration}</span>
        </div>
        <h1 className="text-3xl font-bold mb-3" style={{ color: "var(--text-primary)", lineHeight: 1.25 }}>
          {meta.title}
        </h1>
        <p className="text-base" style={{ color: "var(--text-secondary)" }}>{meta.subtitle}</p>
      </div>

      <div className="rounded-xl p-6 mb-10"
        style={{ background: "#1a1f2e", borderLeft: "3px solid var(--accent)" }}>
        <p className="text-sm italic leading-relaxed" style={{ color: "var(--text-secondary)" }}>
          {meta.opening}
        </p>
      </div>

      {data ? (
        <LessonContent data={data} lessonSlug={slug} />
      ) : (
        <div className="rounded-xl p-10 text-center"
          style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
          <p className="text-base mb-2" style={{ color: "var(--text-primary)" }}>Content coming soon</p>
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>
            This lesson is being written. The opening story above is a preview.
          </p>
        </div>
      )}

      <div className="flex items-center justify-between mt-16 pt-8"
        style={{ borderTop: "1px solid var(--border)" }}>
        {prev ? (
          <Link href={`/modules/${moduleId}/${prev.slug}`}
            className="flex items-center gap-3 group text-sm"
            style={{ color: "var(--text-secondary)" }}>
            <span className="group-hover:-translate-x-1 transition-transform">←</span>
            <div>
              <div className="text-xs mb-0.5" style={{ color: "var(--text-muted)" }}>Previous</div>
              <div className="group-hover:text-white transition-colors">{prev.title}</div>
            </div>
          </Link>
        ) : <div />}
        {next ? (
          <Link href={`/modules/${moduleId}/${next.slug}`}
            className="flex items-center gap-3 group text-sm text-right"
            style={{ color: "var(--text-secondary)" }}>
            <div>
              <div className="text-xs mb-0.5" style={{ color: "var(--text-muted)" }}>Next</div>
              <div className="group-hover:text-white transition-colors">{next.title}</div>
            </div>
            <span className="group-hover:translate-x-1 transition-transform">→</span>
          </Link>
        ) : <div />}
      </div>
    </div>
  );
}
