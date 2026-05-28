"use client";
import { useState } from "react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";

interface CodeBlockProps {
  code: string;
  language?: string;
  filename?: string;
}

export default function CodeBlock({ code, language = "python", filename }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard.writeText(code.trim());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="rounded-lg overflow-hidden my-6" style={{ border: "1px solid var(--border)" }}>
      <div className="flex items-center justify-between px-4 py-2" style={{ background: "#161b22", borderBottom: "1px solid var(--border)" }}>
        <span className="text-xs font-mono" style={{ color: "var(--text-muted)" }}>
          {filename ?? language}
        </span>
        <button
          onClick={copy}
          className="text-xs px-2 py-1 rounded transition-colors"
          style={{
            color: copied ? "var(--green)" : "var(--text-secondary)",
            background: "var(--bg-code)",
          }}
        >
          {copied ? "copied" : "copy"}
        </button>
      </div>
      <SyntaxHighlighter
        language={language}
        style={vscDarkPlus}
        customStyle={{
          margin: 0,
          padding: "1.25rem",
          background: "var(--bg-code)",
          fontSize: "0.82rem",
          lineHeight: "1.6",
        }}
        showLineNumbers
        lineNumberStyle={{ color: "var(--text-muted)", minWidth: "2.5em" }}
      >
        {code.trim()}
      </SyntaxHighlighter>
    </div>
  );
}
