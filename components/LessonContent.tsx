import CodeBlock from "./CodeBlock";
import Callout from "./Callout";
import Checklist from "./Checklist";
import DecisionTree from "./DecisionTree";

interface Section {
  heading: string;
  body: string;
}

interface CodeExample {
  filename: string;
  code: string;
}

interface Gotcha {
  title: string;
  body: string;
}

interface LessonData {
  sections: Section[];
  codeExamples: CodeExample[];
  checklist: string[];
  gotchas: Gotcha[];
}

function renderBody(text: string) {
  const paragraphs = text.trim().split("\n\n");
  return paragraphs.map((para, i) => {
    const trimmed = para.trim();
    if (!trimmed) return null;

    // Bullet list
    if (trimmed.startsWith("- ")) {
      const items = trimmed.split("\n").filter((l) => l.startsWith("- "));
      return (
        <ul key={i} className="space-y-1.5 my-4">
          {items.map((item, j) => (
            <li key={j} className="flex items-start gap-2 text-sm" style={{ color: "var(--text-secondary)" }}>
              <span className="mt-1.5 w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: "var(--text-muted)" }} />
              <span dangerouslySetInnerHTML={{ __html: renderInline(item.slice(2)) }} />
            </li>
          ))}
        </ul>
      );
    }

    return (
      <p key={i} className="text-sm leading-relaxed mb-4"
        style={{ color: "var(--text-secondary)" }}
        dangerouslySetInnerHTML={{ __html: renderInline(trimmed) }}
      />
    );
  });
}

function renderInline(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, '<strong style="color:var(--text-primary);font-weight:600">$1</strong>')
    .replace(/`(.+?)`/g, '<code style="font-family:monospace;font-size:0.82em;background:var(--bg-code);border:1px solid var(--border);border-radius:3px;padding:0.1em 0.35em;color:var(--purple)">$1</code>');
}

export default function LessonContent({
  data,
  lessonSlug,
}: {
  data: LessonData;
  lessonSlug: string;
}) {
  return (
    <div>
      {/* Concept sections */}
      {data.sections.map((section, i) => (
        <div key={i} className="mb-10">
          <h2 className="text-lg font-semibold mb-4 pb-3"
            style={{ color: "var(--text-primary)", borderBottom: "1px solid var(--border)" }}>
            {section.heading}
          </h2>
          {renderBody(section.body)}
        </div>
      ))}

      {/* Decision tree for lesson 2 */}
      {lessonSlug === "decision-framework" && (
        <div className="mb-10">
          <h2 className="text-lg font-semibold mb-4 pb-3"
            style={{ color: "var(--text-primary)", borderBottom: "1px solid var(--border)" }}>
            Interactive: Make the decision for your use case
          </h2>
          <DecisionTree />
        </div>
      )}

      {/* What actually goes wrong */}
      {data.gotchas.length > 0 && (
        <div className="mb-10">
          <h2 className="text-lg font-semibold mb-4 pb-3"
            style={{ color: "var(--text-primary)", borderBottom: "1px solid var(--border)" }}>
            What actually goes wrong
          </h2>
          {data.gotchas.map((g, i) => (
            <Callout key={i} type="gotcha" title={g.title}>
              {g.body}
            </Callout>
          ))}
        </div>
      )}

      {/* Code examples */}
      {data.codeExamples.length > 0 && (
        <div className="mb-10">
          <h2 className="text-lg font-semibold mb-4 pb-3"
            style={{ color: "var(--text-primary)", borderBottom: "1px solid var(--border)" }}>
            Code
          </h2>
          <Callout type="tip" title="Run these yourself">
            All examples are self-contained. Install requirements with{" "}
            <code style={{ fontFamily: "monospace", fontSize: "0.85em" }}>pip install openai tiktoken</code> and set your{" "}
            <code style={{ fontFamily: "monospace", fontSize: "0.85em" }}>OPENAI_API_KEY</code>.
          </Callout>
          {data.codeExamples.map((ex, i) => (
            <CodeBlock key={i} code={ex.code} language="python" filename={ex.filename} />
          ))}
        </div>
      )}

      {/* Checklist */}
      <Checklist items={data.checklist} />
    </div>
  );
}
