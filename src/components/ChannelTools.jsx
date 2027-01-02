import { useState } from "react";
const clean = (s) =>
  String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
export default function ChannelTools({
  messages,
  members,
  id,
  user,
  children,
}) {
  const [q, set] = useState("");
  const [hide, filter] = useState(false);
  const [summary, show] = useState(false);
  const key = "gaio.last." + user + "." + id;
  const [last, mark] = useState(() => localStorage.getItem(key));
  const start = last ? messages.findIndex((m) => String(m.id) === last) : -1;
  const recent = messages.slice(start + 1);
  const seen = new Map();
  let removed = 0;
  const visible = messages.filter((m, i) => {
    const value = clean(m.text);
    const hash = m.authorId + " " + value;
    const repeated = value.length >= 8 && i - seen.get(hash) <= 10;
    seen.set(hash, i);
    if (hide && repeated) {
      removed++;
      return false;
    }
    return clean(q)
      .split(/\s+/)
      .every((word) =>
        clean(members[m.authorId]?.name + " " + m.text).includes(word),
      );
  });
  const counts = new Map();
  for (const m of recent) {
    const name = members[m.authorId]?.name || "Membro";
    counts.set(name, (counts.get(name) || 0) + 1);
  }
  return (
    <>
      <details
        style={{
          padding: "8px 16px",
          fontSize: 13,
          color: "var(--text-soft)",
          borderBottom: "1px solid var(--border)",
          maxHeight: "35vh",
          overflow: "auto",
          flexShrink: 0,
        }}
        onToggle={(e) => {
          if (!e.currentTarget.open) {
            set("");
            filter(false);
            show(false);
          }
        }}
      >
        <summary style={{ cursor: "pointer" }}>Busca e resumo do canal</summary>
        <div
          style={{
            display: "flex",
            gap: 12,
            alignItems: "center",
            flexWrap: "wrap",
            margin: "10px 0",
          }}
        >
          <input
            style={{
              background: "var(--bg-input)",
              border: "1px solid var(--border)",
              color: "var(--text)",
              borderRadius: 8,
              padding: 8,
            }}
            type="search"
            placeholder="Autor ou mensagem"
            value={q}
            onChange={(e) => set(e.target.value)}
          />
          <label>
            <input
              type="checkbox"
              checked={hide}
              onChange={(e) => filter(e.target.checked)}
            />{" "}
            Ocultar repetições {removed > 0 && "(" + removed + ")"}
          </label>
          <button className="pill-btn" onClick={() => show(!summary)}>
            Resumo · {recent.length}
          </button>
          {messages.length > 0 && (
            <button
              className="pill-btn"
              onClick={() => {
                const v = String(messages.at(-1).id);
                localStorage.setItem(key, v);
                mark(v);
              }}
            >
              Marcar como lido
            </button>
          )}
        </div>
        {summary && (
          <div>
            <strong>
              {start < 0
                ? "Histórico carregado"
                : "Desde a última marcação neste dispositivo"}
            </strong>
            <p>
              {counts.size} participantes ·{" "}
              {recent.filter((m) => /https?:/.test(m.text)).length} mensagens
              com links · {recent.filter((m) => m.text.includes("?")).length}{" "}
              perguntas
            </p>
            {[...counts]
              .sort((a, b) => b[1] - a[1])
              .slice(0, 4)
              .map(([name, n]) => (
                <span key={name}>
                  {name} ({n})　
                </span>
              ))}
            {recent
              .filter((m) => m.text.includes("?"))
              .slice(-3)
              .map((m) => (
                <p key={m.id}>{m.text.slice(0, 160)}</p>
              ))}
          </div>
        )}
        {visible.length} de {messages.length} mensagens carregadas
      </details>
      {children(visible)}
    </>
  );
}
