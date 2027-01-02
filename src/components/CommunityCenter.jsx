"use client";
import { useEffect, useState } from "react";
import {
  compress,
  external,
  socialAction as act,
  serverAction,
} from "../lib/community";
import {
  loadShopItems,
  loadExploreServers,
  sendDirectMessage,
} from "../lib/gaioApi";
import { supabase } from "../lib/supabase";
import { games } from "./games";
import "./community.css";
const box = "ga-box",
  row = "ga-row",
  stack = "ga-stack";
const split = (v) =>
  v
    .split(/[\n,]/)
    .map((x) => x.trim())
    .filter(Boolean);
const values = (e) => Object.fromEntries(new FormData(e.currentTarget));
function Task({ children, run, label = "Salvar", confirm }) {
  const [busy, set] = useState(false),
    [msg, tell] = useState("");
  return (
    <form
      className={stack}
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        const p = values(e);
        if (
          confirm &&
          !window.confirm(typeof confirm === "string" ? confirm : confirm(p))
        )
          return;
        set(true);
        tell("");
        try {
          const result = await run(p);
          tell(typeof result === "string" ? result : "Concluído.");
        } catch (err) {
          tell(err.message);
        } finally {
          set(false);
        }
      }}
    >
      {children}
      <button type="submit" className="ga-main" disabled={busy}>
        {busy ? "Aguarde…" : label}
      </button>
      {msg && <small role="status">{msg}</small>}
    </form>
  );
}
function Gallery({ list = [], update, max = 4 }) {
  const [msg, tell] = useState("");
  return (
    <div className={stack}>
      <div className="ga-grid">
        {list.map((v, i) => (
          <div key={i}>
            <img alt="Prévia" src={v} />
            <button
              type="button"
              onClick={() => update(list.filter((_, n) => n !== i))}
            >
              Retirar
            </button>
          </div>
        ))}
      </div>
      {list.length < max && (
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          aria-label="Selecionar imagem"
          onChange={async (e) => {
            const f = e.target.files[0];
            if (!f) return;
            e.target.value = "";
            try {
              update([...list, await compress(f)]);
              tell("");
            } catch (err) {
              tell(err.message);
            }
          }}
        />
      )}
      <small>{msg}</small>
    </div>
  );
}
function CardEditor({ home, user, reload }) {
  const [card, set] = useState(home.profile || {});
  const patch = (p) => set((c) => ({ ...c, ...p }));
  const url = "/u/" + encodeURIComponent(user.handle);
  return (
    <div className={box}>
      <h3>Minha página</h3>
      {home.profile?.public ? (
        <a target="_blank" rel="noreferrer" href={url}>
          gaio.app{url} ↗
        </a>
      ) : (
        <small>Página privada · gaio.app{url}</small>
      )}
      <Task
        label="Salvar página"
        confirm={(p) =>
          p.public
            ? "Publicar nome, foto, bio, capa, galeria, música, links, jogos e recados aprovados para qualquer pessoa com o link?"
            : "Salvar as preferências e manter a página privada?"
        }
        run={async (p) => {
          const links = split(p.links);
          if (links.some((l) => !external(l))) throw Error("Use links HTTPS.");
          await act("profile", {
            ...card,
            ...p,
            links: links.slice(0, 8),
            games: split(p.games).slice(0, 12),
            ...Object.fromEntries(
              ["public", "rank", "library", "badges", "count"].map((k) => [
                k,
                !!p[k],
              ]),
            ),
          });
          await reload();
        }}
      >
        <label>
          Título abaixo do nome
          <input
            name="title"
            defaultValue={card.title}
            maxLength={40}
            placeholder="Explorador de mundos"
          />
        </label>
        <label>
          Cor
          <input
            type="color"
            name="color"
            defaultValue={card.color || "#5942d6"}
          />
        </label>
        <strong>Capa</strong>
        <Gallery
          list={card.cover ? [card.cover] : []}
          max={1}
          update={(x) => patch({ cover: x[0] || "" })}
        />
        <strong>Galeria · até 4 imagens</strong>
        <Gallery list={card.photos} update={(photos) => patch({ photos })} />
        <label>
          Música
          <input
            type="url"
            name="music"
            defaultValue={card.music}
            placeholder="YouTube ou Spotify"
          />
        </label>
        <label>
          Redes sociais · um link por linha
          <textarea
            name="links"
            defaultValue={card.links?.join("\n")}
            maxLength={1300}
          />
        </label>
        <label>
          Jogos favoritos · separados por vírgula
          <input
            name="games"
            defaultValue={card.games?.join(", ")}
            maxLength={600}
          />
        </label>
        {Object.entries({
          public: "Publicar meu perfil na internet",
          count: "Mostrar contador de visitantes únicos com conta",
          badges: "Mostrar medalhas no perfil público",
          library: "Compartilhar biblioteca com amigos, exceto desejos",
          rank: "Participar do ranking de XP das missões",
        }).map(([k, v]) => (
          <label key={k}>
            <input type="checkbox" name={k} defaultChecked={!!card[k]} /> {v}
          </label>
        ))}
      </Task>
      <h3>Moderação do mural</h3>
      <small>Somente os itens aprovados aparecem na sua página pública.</small>
      {!home.wall?.length && <small>Nenhum recado recebido.</small>}
      {home.wall?.map((w) => (
        <div key={w.id}>
          <p>
            {w.data.type} de {w.name} · {w.data.text}
          </p>
          <div className={row}>
            {!w.data.ok && (
              <button
                onClick={() =>
                  window.confirm("Exibir este texto publicamente?") &&
                  act("moderate", { id: w.id, accept: true })
                    .then(reload)
                    .catch((e) => alert(e.message))
                }
              >
                Aprovar
              </button>
            )}
            <button
              onClick={() =>
                window.confirm("Excluir este recado?") &&
                act("moderate", { id: w.id })
                  .then(reload)
                  .catch((e) => alert(e.message))
              }
            >
              Excluir
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
function FriendTools({ friends, user, home, open }) {
  const [compare, set] = useState(),
    [items, list] = useState([]);
  useEffect(() => {
    loadShopItems().then((x) =>
      list(
        x.filter((i) => ["visual", "moldura", "banner"].includes(i.category)),
      ),
    );
  }, []);
  if (!friends.length)
    return <p>Adicione amigos para comparar jogos e enviar presentes.</p>;
  const invited = new URLSearchParams(location.search).get("jogar");
  const picker = (
    <label>
      Amigo
      <select
        name="friend"
        required
        defaultValue={friends.find((f) => f.handle === invited)?.id || ""}
      >
        <option value="">
          {invited ? "Escolha um amigo da sua lista" : "Selecione"}
        </option>
        {friends.map((f) => (
          <option key={f.id} value={f.id}>
            {f.name}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <>
      <div className={box}>
        <h3>Bibliotecas</h3>
        <Task
          label="Comparar jogos"
          run={async (p) => {
            set(null);
            set(await act("compare", p));
          }}
        >
          {picker}
        </Task>
        {compare && (
          <>
            <small>
              Jogos em comum no topo · dados declarados pelos jogadores
            </small>
            <div className={row}>
              {[...compare]
                .sort((a, b) => Number(b.match) - Number(a.match))
                .map((x) => (
                  <button key={x.game} onClick={() => open(x.game)}>
                    {x.match ? "✓ " : ""}
                    {x.game}
                  </button>
                ))}
              {!compare.length && "Sem jogos cadastrados."}
            </div>
          </>
        )}
      </div>
      <div className={box}>
        <h3>Convidar para jogar</h3>
        <Task
          label="Enviar convite por mensagem"
          confirm={(p) =>
            "Enviar para " +
            friends.find((f) => f.id === p.friend)?.name +
            " a mensagem “Vamos jogar " +
            p.game +
            "?”"
          }
          run={(p) =>
            sendDirectMessage({
              senderId: user.id,
              receiverId: p.friend,
              content: "Vamos jogar " + p.game + "?",
            })
          }
        >
          {picker}
          <input
            name="game"
            placeholder="Jogo"
            maxLength={80}
            required
            list="ga-games"
          />
          <datalist id="ga-games">
            {games.map((g) => (
              <option key={g.name} value={g.name} />
            ))}
          </datalist>
        </Task>
      </div>
      <div className={box}>
        <h3>Presentear com XP</h3>
        {items.length > 0 && (
          <Task
            label="Presentear"
            confirm={(p) => {
              const i = items.find((x) => x.id === p.item);
              return (
                "Resgatar " +
                i.title +
                " para " +
                friends.find((f) => f.id === p.friend)?.name +
                "? Total: " +
                i.cost_xp +
                " XP."
              );
            }}
            run={async (p) =>
              "Saldo: " +
              (await act("buy", {
                ...p,
                cost: items.find((x) => x.id === p.item).cost_xp,
              })) +
              " XP"
            }
          >
            {picker}
            <select required name="item">
              {items.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.title} · {i.cost_xp} XP
                </option>
              ))}
            </select>
          </Task>
        )}
        {home.gifts?.map((g, i) => (
          <small key={i}>
            {g.name} enviou {g.item}
          </small>
        ))}
      </div>
    </>
  );
}
function Cups({ user }) {
  const [cups, list] = useState([]),
    [error, tell] = useState("");
  async function refresh(action, p) {
    try {
      if (action) await act(action, p);
      list(await act("tournaments"));
      tell("");
    } catch (e) {
      tell(e.message);
      if (action === "cup") throw e;
    }
  }
  useEffect(() => {
    refresh();
  }, []);
  return (
    <>
      <div className={box}>
        <h3>Torneios · eliminação simples</h3>
        <small>
          O nome do torneio e as inscrições ficam visíveis para quem tem conta.
          De 2 a 32 participantes.
        </small>
        <Task label="Criar torneio" run={(p) => refresh("cup", p)}>
          <input
            required
            name="name"
            maxLength={80}
            placeholder="Nome e jogo"
          />
        </Task>
        <button onClick={() => refresh()}>Atualizar inscrições</button>
        {error}
      </div>
      {cups.map(({ id, data, mine, players = [] }) => {
        const roster = players || [],
          name = (uid) =>
            roster.find((a) => a.id === uid)?.name || "Participante";
        const round = data.round;
        return (
          <div className={box} key={id}>
            <h3>{data.name}</h3>
            <small>
              {roster.length} jogadores · {roster.map((a) => a.name).join(", ")}
            </small>
            {!round ? (
              <div className={row}>
                <button
                  disabled={roster.some((x) => x.id === user.id)}
                  onClick={() => refresh("signup", { id })}
                >
                  Inscrever-se
                </button>
                {mine && (
                  <button
                    disabled={roster.length < 2}
                    onClick={() =>
                      window.confirm(
                        "Encerrar inscrições e sortear confrontos?",
                      ) && refresh("start", { id })
                    }
                  >
                    Sortear chaves
                  </button>
                )}
              </div>
            ) : (
              <>
                {data.history.map((r, i) => (
                  <small key={i}>
                    Rodada {i + 1} · {r.map(name).join(" / ")}
                  </small>
                ))}
                {round.length === 1 ? (
                  <strong>🏆 {name(round[0])}</strong>
                ) : (
                  <>
                    <strong>Rodada {data.history.length + 1}</strong>
                    {mine && (
                      <small>Selecione o vencedor de cada confronto.</small>
                    )}
                    {round.map(
                      (uid, i) =>
                        i % 2 === 0 && (
                          <div key={uid} className={row}>
                            {round.slice(i, i + 2).map((pid) => (
                              <button
                                key={pid}
                                disabled={
                                  !mine || !!data.wins[i / 2] || !round[i + 1]
                                }
                                aria-pressed={data.wins[i / 2] === pid}
                                onClick={() =>
                                  window.confirm(
                                    "Confirmar vitória de " + name(pid) + "?",
                                  ) &&
                                  refresh("winner", { id, round, winner: pid })
                                }
                              >
                                {name(pid)}
                              </button>
                            ))}
                            {!round[i + 1] && "Avança automaticamente"}
                          </div>
                        ),
                    )}
                  </>
                )}
              </>
            )}
          </div>
        );
      })}
    </>
  );
}
function Rewards({ home, reload, hub }) {
  const [period, change] = useState("week"),
    [board, list] = useState([]),
    [msg, tell] = useState("");
  useEffect(() => {
    act("rank", { period })
      .then(list)
      .catch((e) => tell(e.message));
  }, [period, home.xp]);
  const care = hub.data.care || 0;
  return (
    <>
      <div className={box}>
        <h3>
          Nível {1 + Math.floor(home.xp / 100)} · {home.xp} XP
        </h3>
        <progress value={home.xp % 100} max="100" />
        <small>
          Nível pelo saldo atual · {home.rep} pessoas agradeceram suas
          contribuições
        </small>
        <p>
          <span style={{ fontSize: care < 3 ? 22 : care < 10 ? 34 : 46 }}>
            {hub.data.pet || "🐦"}
          </span>{" "}
          {hub.data.petName || "Companheiro"} ·{" "}
          {care < 3 ? "Filhote 🪺" : care < 10 ? "Jovem 🌱" : "Adulto 👑"} ·{" "}
          {care} dias de cuidado
        </p>
        <small>
          Cuide do seu companheiro em Gaio Social → Conquistas. Ele evolui aos 3
          e 10 dias.
        </small>
        <h3>Missões de hoje</h3>
        <small>Resgate uma vez por dia, no horário de Brasília.</small>
        {Object.entries({
          daily: "Presença · 5 XP",
          review: "Avaliar um jogo · 10 XP",
          event: "Criar evento · 10 XP",
        }).map(([mission, v]) => (
          <button
            key={mission}
            onClick={async () => {
              try {
                await act("claim", { mission });
                tell("Recompensa recebida!");
                reload();
              } catch (e) {
                tell(e.message);
              }
            }}
          >
            {v}
          </button>
        ))}
        <p role="status">{msg}</p>
        <div className={row}>
          {home.awards?.map((v) => (
            <span key={v}>🏅 {v}</span>
          ))}
        </div>
      </div>
      <div className={box}>
        <h3>Ranking de XP das missões</h3>
        <small>Você e quem escolheu participar</small>
        <select value={period} onChange={(e) => change(e.target.value)}>
          <option value="week">7 dias</option>
          <option value="month">30 dias</option>
          <option value="all">Geral</option>
        </select>
        {board.map((x, i) => (
          <div key={i}>
            {i + 1}. {x.name} · {x.score} XP
          </div>
        ))}
        {!board.length && "Nenhuma missão resgatada."}
      </div>
    </>
  );
}
export function ReviewResponses({ author, game }) {
  const [data, set] = useState(null),
    [msg, tell] = useState("");
  async function run(action, p) {
    try {
      set(await act(action, { game, author, ...p }));
      tell("");
    } catch (e) {
      tell(e.message);
      throw e;
    }
  }
  return (
    <div className="ga-panel">
      <button
        onClick={() => (data ? set(null) : run("reviews").catch(() => {}))}
      >
        {data ? "Fechar" : "Curtidas e comentários"}
      </button>
      {msg}
      {data && (
        <>
          <button onClick={() => run("like").catch(() => {})}>
            ♡ {data.likes}
          </button>
          {data.comments?.map((c, i) => (
            <p key={i}>
              {c.name} · {c.text}
            </p>
          ))}
          <Task run={(p) => run("comment", p)} label="Comentar">
            <input
              name="text"
              maxLength={400}
              required
              placeholder="Comente a avaliação"
            />
          </Task>
        </>
      )}
    </div>
  );
}
export default function CommunityCenter({ user, friends, hub, open, player }) {
  const [tab, go] = useState(() =>
      new URLSearchParams(location.search).has("jogar")
        ? "Amigos"
        : "Minha página",
    ),
    [home, set] = useState(),
    [error, tell] = useState("");
  async function reload() {
    try {
      set(await act("home"));
      tell("");
    } catch (e) {
      tell(e.message);
    }
  }
  useEffect(() => {
    reload();
  }, []);
  return (
    <div className="ga-scroll">
      <div className="ga-panel">
        <small>EXPLORAR</small>
        <h1 style={{ margin: 0 }}>Meu Gaio</h1>
        <nav className={row}>
          {["Minha página", "Amigos", "Missões", "Torneios", "Descobrir"].map(
            (t) => (
              <button
                key={t}
                aria-pressed={t === tab}
                onClick={() => {
                  go(t);
                  reload();
                }}
              >
                {t}
              </button>
            ),
          )}
        </nav>
        {error && <p role="alert">{error}</p>}
        {home ? (
          tab === "Minha página" ? (
            <CardEditor {...{ home, user, reload }} />
          ) : tab === "Amigos" ? (
            <FriendTools {...{ home, user, friends, open }} />
          ) : tab === "Missões" ? (
            <Rewards {...{ home, hub, reload }} />
          ) : tab === "Torneios" ? (
            <Cups user={user} />
          ) : (
            <Discover {...{ home, open, hub, player }} />
          )
        ) : (
          !error && "Carregando…"
        )}
      </div>
    </div>
  );
}
function Discover({ home, open, hub, player }) {
  const [videos, show] = useState([]),
    [msg, tell] = useState("");
  async function suggest(game) {
    tell("Buscando…");
    show([]);
    try {
      const response = await fetch(
        "/api/youtube?limit=4&q=" + encodeURIComponent(game + " gameplay"),
      );
      const { items } = await response.json();
      show(items || []);
      tell(items?.length ? "" : "Sem vídeos no momento.");
    } catch {
      tell("Vídeos indisponíveis.");
    }
  }
  const [servers, list] = useState([]);
  useEffect(() => {
    loadExploreServers().then(list);
  }, []);
  const genres = new Set(
    games.filter((g) => home.games?.includes(g.name)).map((g) => g.genre),
  );
  const matches = games
    .filter((g) => genres.has(g.genre) && !home.games?.includes(g.name))
    .slice(0, 12);
  const words = [...(home.games || []), ...(home.profile?.games || [])]
    .map((s) => s.toLowerCase())
    .filter((s) => s.length > 2);
  const score = (s) =>
    words.filter((w) =>
      (s.name + " " + s.description).toLowerCase().includes(w),
    ).length;
  return (
    <>
      <div className={box}>
        <h3>Vídeos para você</h3>
        <small>
          Escolha um jogo dos favoritos ou da biblioteca para buscar vídeos no
          YouTube.
        </small>
        <div className={row}>
          {[...new Set([...(home.profile?.games || []), ...(home.games || [])])]
            .slice(0, 12)
            .map((game) => (
              <button key={game} onClick={() => suggest(game)}>
                {game}
              </button>
            ))}
        </div>
        {msg}
        {videos.map((video) => (
          <button
            key={video.id}
            onClick={() => player.select({ source: "center", video })}
          >
            ▶ {video.title}
          </button>
        ))}
      </div>
      <div className={box}>
        <h3>Mais bem avaliados</h3>
        {home.best?.map((g) => (
          <button key={g.game} onClick={() => open(g.game)}>
            ★ {g.score} · {g.game} ({g.reviews})
          </button>
        ))}
        {!home.best?.length && "Nenhuma avaliação disponível."}
      </div>
      <div className={box}>
        <h3>Jogos dos seus gêneros favoritos</h3>
        <div className={row}>
          {matches.map((g) => (
            <button key={g.name} onClick={() => open(g.name)}>
              {g.name}
            </button>
          ))}
          {!matches.length &&
            "Adicione jogos à biblioteca para receber sugestões."}
        </div>
      </div>
      <div className={box}>
        <h3>Comunidades por afinidade</h3>
        {servers
          .sort((a, b) => score(b) - score(a))
          .slice(0, 12)
          .map((s) => (
            <a
              key={s.id}
              href={"/c/" + encodeURIComponent(s.slug)}
              target="_blank"
              rel="noreferrer"
            >
              {s.name} {score(s) > 0 ? "· seus jogos" : ""} ↗
            </a>
          ))}
      </div>
    </>
  );
}
export function ServerDesk({ server }) {
  const [state, set] = useState(null),
    [err, tell] = useState(""),
    [open, show] = useState(false),
    [cover, image] = useState(null);
  const call = (action, p) => serverAction(server.id, action, p);
  async function load() {
    try {
      const x = await call("load");
      set(x);
      if (!x.accepted) show(true);
      tell("");
    } catch (e) {
      tell(e.message);
    }
  }
  useEffect(() => {
    load();
  }, [server.id]);
  const run = (action) => async (p) => {
    await call(action, p);
    await load();
  };
  const cfg = state?.config || {};
  return (
    <>
      <button
        className="channel-item"
        onClick={() => {
          show(true);
          load();
        }}
      >
        Central da comunidade
      </button>
      {open && (
        <dialog
          className="ga-modal"
          ref={(n) => {
            if (n && !n.open) n.showModal();
          }}
          onCancel={() => show(false)}
        >
          <div className="ga-panel">
            <div className={row}>
              <h3 style={{ flex: 1 }}>{server.name}</h3>
              <button onClick={() => show(false)}>Fechar</button>
            </div>
            {err && <p role="alert">{err}</p>}
            {state && (
              <>
                {server.isPublic && (
                  <a href={"/c/" + state.slug} target="_blank" rel="noreferrer">
                    gaio.app/c/{state.slug} ↗ {state.verified && "✓ Verificada"}
                  </a>
                )}
                <p>{cfg.welcome || "Boas-vindas à comunidade!"}</p>
                {cfg.rules && (
                  <div className={box}>
                    <strong>Regras</strong>
                    <p style={{ whiteSpace: "pre-wrap" }}>{cfg.rules}</p>
                    {state.accepted ? (
                      "✓ Regras aceitas"
                    ) : (
                      <Task
                        label="Li e aceito as regras"
                        run={() => run("agree")({ rules: cfg.rules })}
                      />
                    )}
                  </div>
                )}
                <details>
                  <summary>
                    Suporte · {state.tickets?.length || 0} chamados
                  </summary>
                  <div className={stack}>
                    <Task label="Abrir chamado" run={run("ticket")}>
                      <textarea
                        name="text"
                        maxLength={1000}
                        placeholder="Visível para você e a equipe da comunidade"
                        required
                      />
                    </Task>
                    {state.tickets?.map((t) => (
                      <div key={t.id} className={box}>
                        <strong>{t.name}</strong>
                        <p>{t.data.text}</p>
                        {t.data.reply ? (
                          <p>Resposta · {t.data.reply}</p>
                        ) : state.manager ? (
                          <Task
                            run={(p) => run("resolve")({ ...p, id: t.id })}
                            label="Responder e concluir"
                          >
                            <textarea name="text" required maxLength={1000} />
                          </Task>
                        ) : (
                          "Em aberto"
                        )}
                      </div>
                    ))}
                  </div>
                </details>
                {state.manager && (
                  <>
                    <div className={box}>
                      <strong>Atividade · últimos 7 dias</strong>
                      <p>
                        {state.stats.members} membros no total ·{" "}
                        {state.stats.new} entradas · {state.stats.active}{" "}
                        autores · {state.stats.messages} mensagens
                      </p>
                    </div>
                    <details>
                      <summary>Histórico administrativo</summary>
                      {state.logs?.map((l, i) => (
                        <p key={i}>
                          {new Date(l.ts).toLocaleString("pt-BR")} · {l.name} ·{" "}
                          {
                            {
                              role: "Criação de cargo",
                              assign: "Atribuição de cargo",
                              resolve: "Resposta a chamado",
                              config: "Configuração",
                            }[l.data.action]
                          }{" "}
                          {l.data.target}
                        </p>
                      ))}
                    </details>
                  </>
                )}
                {state.owner && (
                  <>
                    <details>
                      <summary>Identidade e moderação</summary>
                      <Task
                        run={(p) =>
                          run("config")({
                            ...p,
                            cover: cover ?? cfg.cover ?? server.bannerUrl ?? "",
                          })
                        }
                      >
                        <strong>Capa</strong>
                        <Gallery
                          max={1}
                          list={
                            (cover ?? cfg.cover ?? server.bannerUrl)
                              ? [cover ?? cfg.cover ?? server.bannerUrl]
                              : []
                          }
                          update={(x) => image(x[0] || "")}
                        />
                        {[
                          ["welcome", "Boas-vindas"],
                          [
                            "rules",
                            "Regras obrigatórias para enviar mensagens",
                          ],
                          [
                            "blocked",
                            "Palavras bloqueadas, separadas por vírgula",
                          ],
                          ["trigger", "Comando automático, por exemplo /ajuda"],
                          ["answer", "Resposta ao comando"],
                        ].map(([k, v]) => (
                          <label key={k}>
                            {v}
                            <textarea
                              name={k}
                              defaultValue={cfg[k]}
                              maxLength={k === "answer" ? 300 : 1400}
                            />
                          </label>
                        ))}
                        <small>
                          Em comunidades públicas, capa, boas-vindas e regras
                          aparecem também na página pública.
                        </small>
                      </Task>
                    </details>
                    <details>
                      <summary>Cargos e permissões</summary>
                      {state.roles?.map((r) => (
                        <p key={r.id} style={{ color: r.color }}>
                          {r.position} · {r.name} {r.is_admin && "· Moderação"}
                        </p>
                      ))}
                      <Task
                        label="Criar cargo"
                        run={(p) => run("role")({ ...p, manager: !!p.manager })}
                      >
                        <input
                          name="name"
                          required
                          maxLength={30}
                          placeholder="Nome"
                        />
                        <label>
                          Cor
                          <input
                            type="color"
                            name="color"
                            defaultValue="#0066ee"
                          />
                        </label>
                        <label>
                          Posição
                          <input
                            type="number"
                            min="1"
                            max="99"
                            name="level"
                            defaultValue="10"
                          />
                        </label>
                        <label>
                          <input type="checkbox" name="manager" /> Moderar
                          chamados, fixar mensagens e ver métricas
                        </label>
                      </Task>
                      {state.roster?.length > 0 && (
                        <Task
                          label="Atribuir cargo"
                          confirm="Confirmar a alteração de permissões deste membro?"
                          run={run("assign")}
                        >
                          <select name="member">
                            {state.roster.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.name}
                              </option>
                            ))}
                          </select>
                          <select name="role">
                            <option value="">Membro comum</option>
                            {state.roles?.map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.name} {r.is_admin ? "(moderação)" : ""}
                              </option>
                            ))}
                          </select>
                        </Task>
                      )}
                    </details>
                  </>
                )}
                {state.admin && (
                  <Task
                    label={
                      state.verified ? "Retirar selo" : "Verificar comunidade"
                    }
                    confirm="Confirmar mudança do selo da comunidade?"
                    run={() => run("verify")({ on: !state.verified })}
                  />
                )}
              </>
            )}
          </div>
        </dialog>
      )}
    </>
  );
}
