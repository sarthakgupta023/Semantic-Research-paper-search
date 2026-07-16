import { useEffect, useRef, useState } from "react";
import { askQuestion } from "../api";
import SourceCard from "./SourceCard";

export default function ChatPanel({ project }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    setMessages([]);
  }, [project]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages, busy]);

  const send = async () => {
    const question = input.trim();
    if (!question || !project.trim() || busy) return;

    setMessages((m) => [...m, { role: "user", content: question }]);
    setInput("");
    setBusy(true);

    try {
      const { data } = await askQuestion(project.trim(), question);
      setMessages((m) => [
        ...m,
        { role: "assistant", content: data.answer, sources: data.sources },
      ]);
    } catch (err) {
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content: err?.response?.data?.detail || "Something went wrong.",
          sources: [],
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="chat-column">
      <div className="chat-header">
        project: <strong>{project || "—"}</strong>
      </div>

      <div className="chat-scroll" ref={scrollRef}>
        {messages.length === 0 && (
          <div className="empty-state">
            Index a codebase on the left, then ask questions like
            "where is the auth token refreshed?" — answers cite exact
            files and line ranges.
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`msg-row ${m.role}`}>
            <div className={`bubble ${m.role}`}>{m.content}</div>
            {m.sources && m.sources.length > 0 && (
              <div className="trace">
                {m.sources.map((s, j) => (
                  <SourceCard key={j} source={s} />
                ))}
              </div>
            )}
          </div>
        ))}

        {busy && <div className="spinner">retrieving + generating…</div>}
      </div>

      <div className="composer">
        <input
          type="text"
          placeholder="Ask about the indexed codebase…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
        />
        <button className="btn-primary" onClick={send} disabled={busy}>
          Ask
        </button>
      </div>
    </div>
  );
}
