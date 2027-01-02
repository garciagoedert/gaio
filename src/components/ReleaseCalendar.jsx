import { useState, useEffect } from "react";
export default function ReleaseCalendar({ hub, open }) {
  const [items, set] = useState(null);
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
  const known = new Map([...(items || []), ...watched.map((x) => [x.key, x])]);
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
      {[...known].map(([key, item]) => {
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
