import Link from "next/link";
import { modules } from "@/content/registry";

export default function Home() {
  return (
    <div className="max-w-5xl mx-auto px-6 py-20">
      <div className="mb-16">
        <div className="inline-block text-xs font-mono px-3 py-1 rounded-full mb-6"
          style={{ background: "var(--accent-subtle)", color: "var(--accent)", border: "1px solid var(--accent)" }}>
          For practitioners with 3+ years of DS experience
        </div>
        <h1 className="text-4xl font-bold tracking-tight mb-4"
          style={{ color: "var(--text-primary)", lineHeight: 1.2 }}>
          DS Practitioner
        </h1>
        <p className="text-lg max-w-2xl" style={{ color: "var(--text-secondary)" }}>
          Advanced content for data scientists who already know the basics.
          Built around the gaps that don&apos;t show up in courses — production systems,
          messy real data, and decisions that have real tradeoffs.
        </p>
      </div>

      <div className="grid gap-4">
        {modules.map((mod) =>
          mod.available ? (
            <Link
              key={mod.id}
              href={`/modules/${mod.slug}`}
              className="group block rounded-xl p-6 transition-colors"
              style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-xs font-mono px-2 py-0.5 rounded"
                      style={{ background: "var(--accent-subtle)", color: "var(--accent)" }}>
                      Module {mod.id}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded"
                      style={{ background: "#1a2e1a", color: "var(--green)" }}>
                      Available
                    </span>
                  </div>
                  <h2 className="text-xl font-semibold mb-2 group-hover:text-white transition-colors"
                    style={{ color: "var(--text-primary)" }}>
                    {mod.title}
                  </h2>
                  <p className="text-sm mb-4" style={{ color: "var(--text-secondary)" }}>
                    {mod.description}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {mod.tags.map((tag) => (
                      <span key={tag} className="text-xs font-mono px-2 py-0.5 rounded"
                        style={{ background: "var(--bg-code)", color: "var(--text-muted)" }}>
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
                <span className="text-2xl ml-4 group-hover:translate-x-1 transition-transform inline-block"
                  style={{ color: "var(--text-muted)" }}>
                  →
                </span>
              </div>
            </Link>
          ) : (
            <div key={mod.id} className="rounded-xl p-6 opacity-40"
              style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
              <div className="flex items-center gap-3 mb-2">
                <span className="text-xs font-mono px-2 py-0.5 rounded"
                  style={{ background: "var(--bg-code)", color: "var(--text-muted)" }}>
                  Module {mod.id}
                </span>
                <span className="text-xs" style={{ color: "var(--text-muted)" }}>Coming soon</span>
              </div>
              <h2 className="text-xl font-semibold mb-2" style={{ color: "var(--text-secondary)" }}>
                {mod.title}
              </h2>
              <div className="flex flex-wrap gap-2">
                {mod.tags.map((tag) => (
                  <span key={tag} className="text-xs font-mono px-2 py-0.5 rounded"
                    style={{ background: "var(--bg-code)", color: "var(--text-muted)" }}>
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}
