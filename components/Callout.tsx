interface CalloutProps {
  type: "warning" | "insight" | "gotcha" | "tip";
  title?: string;
  children: React.ReactNode;
}

const config = {
  warning: { icon: "⚠", color: "var(--yellow)", bg: "#2a2000" },
  insight: { icon: "◆", color: "var(--accent)", bg: "var(--accent-subtle)" },
  gotcha:  { icon: "✗", color: "var(--red)",    bg: "#2a0d0d" },
  tip:     { icon: "✓", color: "var(--green)",  bg: "#0d2a1a" },
};

export default function Callout({ type, title, children }: CalloutProps) {
  const { icon, color, bg } = config[type];
  return (
    <div
      className="rounded-lg px-5 py-4 my-6"
      style={{ background: bg, borderLeft: `3px solid ${color}` }}
    >
      <div className="flex items-center gap-2 mb-1 text-sm font-semibold" style={{ color }}>
        <span>{icon}</span>
        <span>{title ?? type.charAt(0).toUpperCase() + type.slice(1)}</span>
      </div>
      <div className="text-sm" style={{ color: "var(--text-secondary)" }}>
        {children}
      </div>
    </div>
  );
}
