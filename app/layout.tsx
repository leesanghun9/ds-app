import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DS Practitioner — LLMs for Data Scientists",
  description: "Advanced module on LLMs for experienced data science practitioners",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <nav className="sticky top-0 z-50 border-b" style={{ background: "var(--bg-card)", borderColor: "var(--border)" }}>
          <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between">
            <a href="/" className="font-semibold text-sm tracking-tight" style={{ color: "var(--text-primary)" }}>
              DS Practitioner
            </a>
            <div className="flex items-center gap-6 text-sm" style={{ color: "var(--text-secondary)" }}>
              <a href="/modules/1" className="hover:text-white transition-colors">Prod ML</a>
              <a href="/modules/2" className="hover:text-white transition-colors">Stats</a>
              <a href="/modules/3" className="hover:text-white transition-colors">Scaling</a>
              <a href="/modules/4" className="hover:text-white transition-colors">LLMs</a>
              <a href="/modules/5" className="hover:text-white transition-colors">Orgs</a>
            </div>
          </div>
        </nav>
        <main>{children}</main>
      </body>
    </html>
  );
}
