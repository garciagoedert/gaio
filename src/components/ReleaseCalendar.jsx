import { useState, useEffect } from "react";
export default function ReleaseCalendar({ hub, open }) {
  const [items, set] = useState(null);
  const [offset, turn] = useState(0),
    [day, pick] = useState("");
  const now = new Date(),
    month = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1),
    );
  const prefix = month.toISOString().slice(0, 7);
  const count = new Date(
    Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0),
  ).getUTCDate();
  const watched = hub.data.releases || [];
  useEffect(() => {
    const c = new AbortController();
    fetch("/api/games/media?upcoming=1", { signal: c.signal })
      .then((r) => r.json())
      .then((data) => set(Object.entries(data)))
      .catch(() => {
        if (!c.signal.aborted) set([]);
      });
    return () => c.abort();
  }, []);
  const known = new Map([...watched.map((x) => [x.key, x]), ...(items || [])]);
  return (
    <div className="hub-card">
      <h3>Lançamentos · IGDB</h3>
      <small>
        Próximos jogos com data prevista. Acompanhe neste dispositivo. As datas
        podem mudar.
      </small>
      {!items
        ? "Carregando…"
        : !known.size
          ? "Nenhum lançamento disponível agora."
          : null}
      <div className="hub-row">
        <button
          aria-label="Mês anterior"
          onClick={() => {
            turn(offset - 1);
            pick("");
          }}
        >
          ‹
        </button>
        {month.toLocaleDateString("pt-BR", {
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        })}
        <button
          aria-label="Próximo mês"
          onClick={() => {
            turn(offset + 1);
            pick("");
          }}
        >
          ›
        </button>
        <button onClick={() => pick("")}>Todas as datas</button>
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(7,minmax(0,1fr))",
          gap: 4,
          textAlign: "center",
        }}
      >
        {"DSTQQSS".split("").map((x, i) => (
          <small key={i}>{x}</small>
        ))}
        {Array.from({ length: month.getUTCDay() }, (_, i) => (
          <span key={"blank" + i} />
        ))}
        {Array.from({ length: count }, (_, i) => {
          const date = prefix + "-" + String(i + 1).padStart(2, "0");
          const titles = [...known.values()]
            .filter((x) => new Date(x.release).toJSON()?.startsWith(date))
            .map((x) => x.title);
          return (
            <button
              key={date}
              style={{ padding: 4 }}
              disabled={!titles.length}
              title={titles.join(", ")}
              aria-pressed={date === day}
              onClick={() => pick(day === date ? "" : date)}
            >
              {i + 1}
              {titles.length ? " •" : ""}
            </button>
          );
        })}
      </div>
      {[...known]
        .filter(
          ([, v]) => !day || new Date(v.release).toJSON()?.startsWith(day),
        )
        .sort((a, b) => new Date(a[1].release) - new Date(b[1].release))
        .map(([key, item]) => {
          const chosen = watched.some((x) => x.key === key);
          const release =
            items?.find(([name]) => name === key)?.[1]?.release || item.release;
          return (
            <div className="hub-row" key={key}>
              <small>
                {new Date(release).toLocaleDateString("pt-BR", {
                  timeZone: "UTC",
                })}
              </small>
              <button onClick={() => open(key)}>{item.title}</button>
              <button
                aria-pressed={chosen}
                onClick={() =>
                  hub.update({
                    releases: chosen
                      ? watched.filter((x) => x.key !== key)
                      : [...watched, { key, title: item.title, release }],
                  })
                }
              >
                {chosen ? "Acompanhando" : "Acompanhar"}
              </button>
            </div>
          );
        })}
    </div>
  );
}
