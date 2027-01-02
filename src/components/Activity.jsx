import { useEffect, useRef, useState } from "react";

export function useActivity(id, mode) {
  const [value, setValue] = useState({});
  const command = useRef(null);
  useEffect(() => {
    const ipc = window.gaioDesktop?.activity;
    if (!id || !ipc) return;
    let done = false,
      pending = Promise.resolve(),
      prefs,
      scanning = false;
    function invoke(...args) {
      pending = pending.then(() => (done ? null : ipc(id, ...args))).catch(() => null);
      return pending;
    }
    async function scan() {
      if (done || scanning || !prefs || mode === "offline" || !(prefs.games || prefs.steam || prefs.spotify))
        return;
      scanning = true;
      const current = prefs;
      const data = await invoke("read");
      scanning = false;
      if (done || prefs !== current) return;
      setValue({ id, prefs, data, failed: !data || data.failed });
    }
    async function settings(...args) {
      const next = await invoke(...args);
      if (done) return;
      if (!next || next.failed) {
        setValue({ id, prefs, failed: true });
        return;
      }
      prefs = next;
      setValue({ id, prefs });
      await scan();
    }
    command.current = settings;
    settings("settings");
    const timer = setInterval(scan, 15000);
    return () => {
      done = true;
      command.current = null;
      clearInterval(timer);
    };
  }, [id, mode === "offline"]);
  const current = id && value.id === id ? value : {};
  const { prefs, data } = current;
  const game = mode !== "offline" && prefs?.shareGame && data?.game;
  const track = mode !== "offline" && prefs?.shareTrack && data?.track;
  return {
    ...current,
    change: (...args) => command.current?.(...args),
    shared:
      game || track
        ? {
            game: game?.name || null,
            game_since: game ? new Date(game.since).toISOString() : null,
            steam: game?.source === "Steam",
            track: track || null,
          }
        : null,
  };
}

export function ActivityLines({ entry }) {
  if (!entry) return null;
  const minutes = Math.floor((Date.now() - Date.parse(entry.game_since)) / 60000);
  return (
    <>
      {entry.game && (
        <small className="activity-detail">
          🎮 Jogando {entry.game}
          {entry.steam && " · Steam"}
          {minutes > 0 ? " · há " + minutes + " min" : " · agora"}
        </small>
      )}
      {entry.track && <small className="activity-detail">♫ Spotify · {entry.track}</small>}
    </>
  );
}

export default function Activity({ presence }) {
  const { prefs, data, change, failed } = presence?.activity || {};
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  async function apply(...args) {
    setBusy(true);
    try {
      await change(...args);
    } finally {
      setBusy(false);
    }
  }
  function option(key, label, disabled = false) {
    return (
      <label>
        <input
          type="checkbox"
          disabled={disabled || busy}
          checked={!!prefs[key]}
          onChange={(e) => apply("set", key, e.target.checked)}
        />
        {label}
      </label>
    );
  }
  return (
    <section className="activity-settings">
      <h1>Atividade e privacidade</h1>
      <p>As opções valem para esta conta neste computador. A lista de programas fica no dispositivo.</p>
      {failed && (
        <p role="alert">Não foi possível consultar o aplicativo. Confira as permissões e tente novamente.</p>
      )}
      {!prefs ? (
        <p>
          Use a versão atualizada do Gaio Desktop para Windows ou macOS para detectar jogos e músicas. No
          navegador, escolha “Jogando” em Perfil &amp; Aparência.
        </p>
      ) : (
        <>
          <h2>Detecção local</h2>
          {option("games", "Reconhecer jogos do catálogo e cadastrados")}
          {option("steam", "Identificar jogos abertos pela biblioteca da Steam")}
          {option("spotify", "Ler a faixa em reprodução no aplicativo Spotify")}
          <h2>Prévia neste computador</h2>
          {presence.mode === "offline" ? (
            <p>Detecção pausada enquanto você está offline.</p>
          ) : (
            <>
              <p>
                {data?.game
                  ? "🎮 " + data.game.name + (data.game.source === "Steam" ? " · Steam" : "")
                  : "Nenhum jogo detectado"}
              </p>
              <p>{data?.track ? "♫ " + data.track : "Nenhuma música detectada"}</p>
              {data?.errors?.includes("spotify") && (
                <p>
                  Confira se o Spotify está instalado e se o Gaio tem permissão para consultar a reprodução.
                </p>
              )}
              {data?.errors?.includes("games") && <p>Não foi possível consultar jogos em execução.</p>}
            </>
          )}
          <h2>Compartilhamento</h2>
          <p>
            Amigos e membros das suas comunidades poderão ver os detalhes que você ativar. Offline oculta a
            atividade deste dispositivo.
          </p>
          {option("shareGame", "Mostrar jogo e tempo desde a detecção", !prefs.games && !prefs.steam)}
          {option("shareTrack", "Mostrar música e artista", !prefs.spotify)}
          <h2>Meus jogos</h2>
          <p>
            Para jogos fora do catálogo, escolha o aplicativo ou executável do jogo. O caminho fica salvo
            apenas neste computador.
          </p>
          {prefs.custom.map((name, i) => (
            <div key={i}>
              {name}{" "}
              <button className="pill-btn" disabled={busy} onClick={() => apply("remove", i)}>
                Remover
              </button>
            </div>
          ))}
          <div>
            <input
              aria-label="Nome do jogo"
              value={title}
              maxLength={80}
              placeholder="Nome do jogo"
              onChange={(e) => setTitle(e.target.value)}
            />
            <button
              className="pill-btn"
              disabled={busy || !title.trim() || prefs.custom.length >= 30}
              onClick={() => apply("add", title.trim())}
            >
              Selecionar jogo
            </button>
          </div>
        </>
      )}
    </section>
  );
}
