"use client";
import { useState } from "react";

interface ChecklistProps {
  title?: string;
  items: string[];
}

export default function Checklist({ title = "Key Takeaways", items }: ChecklistProps) {
  const [checked, setChecked] = useState<Set<number>>(new Set());

  const toggle = (i: number) =>
    setChecked((prev) => {
      const next = new Set(prev);
      next.has(i) ? next.delete(i) : next.add(i);
      return next;
    });

  return (
    <div
      className="rounded-lg p-5 my-8"
      style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}
    >
      <h4 className="text-sm font-semibold mb-3" style={{ color: "var(--text-primary)" }}>
        {title}
      </h4>
      <ul className="space-y-2">
        {items.map((item, i) => (
          <li
            key={i}
            onClick={() => toggle(i)}
            className="flex items-start gap-3 cursor-pointer group"
          >
            <span
              className="mt-0.5 w-4 h-4 rounded flex-shrink-0 flex items-center justify-center text-xs transition-colors"
              style={{
                border: `1px solid ${checked.has(i) ? "var(--green)" : "var(--border)"}`,
                background: checked.has(i) ? "var(--green)" : "transparent",
                color: checked.has(i) ? "#000" : "transparent",
              }}
            >
              ✓
            </span>
            <span
              className="text-sm transition-colors"
              style={{
                color: checked.has(i) ? "var(--text-muted)" : "var(--text-secondary)",
                textDecoration: checked.has(i) ? "line-through" : "none",
              }}
            >
              {item}
            </span>
          </li>
        ))}
      </ul>
      <p className="text-xs mt-4" style={{ color: "var(--text-muted)" }}>
        {checked.size} / {items.length} reviewed
      </p>
    </div>
  );
}
