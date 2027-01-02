"use client";
import { useState, useEffect } from "react";
import { Heart, ArrowLeft, Star } from "lucide-react";
import { supabase } from "../lib/supabase";
import { games, findGame } from "./games";
import "./games.css";

const shelves = ["Quero jogar", "Jogando", "Zerei", "Parei"];
function Cover({ game: g }) {
  return (
    <div
      className="gg-cover"
      style={{ "--ink": g.color, "--angle": g.index * 37 + 12 + "deg" }}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 200 240"
        preserveAspectRatio="xMidYMid slice"
      >
        <g
          transform={`rotate(${g.index * 23} 100 100)`}
          fill="none"
          stroke="white"
        >
          {Array.from({ length: 14 }, (_, i) => (
            <rect
              key={i}
              x={10 + i * 4}
              y={10 + i * 4}
              width={180 - i * 8}
              height={180 - i * 8}
              rx={[9, 90, 32][g.index % 3]}
              transform={`rotate(${i * (g.index + 3)} 100 100) translate(${i * 1.7} ${-i * 2})`}
              opacity={0.18 + i * 0.043}
              strokeWidth={i % 4 === 0 ? 4 : 1}
            />
          ))}
        </g>
      </svg>
      <strong>{g.name}</strong>
    </div>
  );
}
function Reviews({ game, user }) {
  const [rows, setRows] = useState([]),
    [rating, rate] = useState(0),
    [body, write] = useState(""),
    [state, set] = useState("loading"),
    [revision, reload] = useState(0);
  const mine = rows.find((r) => r.user_id === user.id);
  useEffect(() => {
    let active = true;
    async function load() {
      const query = () =>
        supabase
          .from("game_reviews")
          .select("user_id,rating,body,profiles(display_name)")
          .eq("game", game);
      const [latest, own] = await Promise.all([
        query().order("created_at", { ascending: false }).limit(50),
        query().eq("user_id", user.id).maybeSingle(),
      ]);
      if (!active) return;
      if (latest.error || own.error) {
        set("failed");
        return;
      }
      setRows([
        ...(own.data ? [own.data] : []),
        ...latest.data.filter((r) => r.user_id !== user.id),
      ]);
      rate(own.data?.rating || 0);
      write(own.data?.body || "");
      set("");
    }
    load().catch(() => active && set("failed"));
    return () => {
      active = false;
    };
  }, [game, user.id, revision]);
  async function save(remove) {
    set("saving");
    try {
      const table = supabase.from("game_reviews");
      const { error } = await (remove
        ? table.delete().eq("game", game).eq("user_id", user.id)
        : table.upsert({ game, user_id: user.id, rating, body: body.trim() }));
      if (error) throw error;
      set("loading");
      reload((v) => v + 1);
    } catch {
      set("error");
    }
  }
  return (
    <section>
      <h2>Avaliações da galera</h2>
      {state === "failed" ? (
        <p role="alert">
          Avaliações indisponíveis.{" "}
          <button onClick={() => reload((v) => v + 1)}>Tentar novamente</button>
        </p>
      ) : state === "loading" ? (
        <p>Carregando…</p>
      ) : (
        <>
          <fieldset disabled={state === "saving"}>
            <legend>
              Sua avaliação fica visível para quem tem conta no Gaio.
            </legend>
            {Array.from({ length: 5 }, (_, i) => (
              <button
                className="gg-star"
                key={i}
                aria-label={`Nota ${i + 1}`}
                aria-pressed={rating === i + 1}
                onClick={() => rate(i + 1)}
              >
                <Star fill={i < rating ? "currentColor" : "none"} size={22} />
              </button>
            ))}
            <textarea
              aria-label="Sua avaliação"
              placeholder="O que você diria para quem vai jogar pela primeira vez?"
              maxLength={1200}
              value={body}
              onChange={(e) => write(e.target.value)}
            />
            <button
              className="gg-action"
              disabled={!rating || !body.trim()}
              onClick={() => save(false)}
            >
              {mine ? "Atualizar avaliação" : "Publicar avaliação"}
            </button>
            {mine && (
              <button
                onClick={() =>
                  window.confirm("Excluir sua avaliação?") && save(true)
                }
              >
                Excluir
              </button>
            )}
            {state === "error" && (
              <p role="alert">Não foi possível salvar. Tente novamente.</p>
            )}
          </fieldset>
          {!rows.length && <p>Seja a primeira pessoa a avaliar este jogo.</p>}
          {rows.map((r) => (
            <article key={r.user_id}>
              <b>
                {r === mine ? "Você" : r.profiles?.display_name || "Jogador"}
              </b>{" "}
              · {"★".repeat(r.rating)}
              <p>{r.body}</p>
            </article>
          ))}
        </>
      )}
    </section>
  );
}
export default function GameLibrary({
  user,
  friends,
  live,
  name,
  open,
  message,
}) {
  const [q, search] = useState(""),
    [genre, filter] = useState(""),
    [tab, select] = useState("Todos"),
    [collection, update] = useState({}),
    [status, set] = useState("loading");
  const game = findGame(name);
  const playing = (g) =>
    friends.filter((f) => findGame(live[f.id]?.game) === g);
  useEffect(() => {
    let active = true;
    async function load() {
      const { data, error } = await supabase
        .from("game_library")
        .select("game,shelf,favorite")
        .eq("user_id", user.id);
      if (error) throw error;
      if (active) {
        update(Object.fromEntries(data.map((row) => [row.game, row])));
        set("");
      }
    }
    load().catch(() => active && set("failed"));
    return () => {
      active = false;
    };
  }, [user.id]);
  const item = collection[name] || {};
  async function change(patch) {
    const row = {
      user_id: user.id,
      game: name,
      favorite: false,
      shelf: null,
      ...item,
      ...patch,
    };
    set("saving");
    try {
      const table = supabase.from("game_library");
      const { error } = await (row.favorite || row.shelf
        ? table.upsert(row)
        : table.delete().eq("user_id", user.id).eq("game", name));
      if (error) throw error;
      update((prev) => ({ ...prev, [name]: row }));
      set("");
    } catch {
      set("error");
    }
  }
  const visible = games.filter((g) => {
    const saved = collection[g.name];
    return (
      (!genre || genre === g.genre) &&
      g.name.toLowerCase().includes(q.trim().toLowerCase()) &&
      (tab === "Todos" ||
        (tab === "Amigos jogando"
          ? playing(g).length
          : tab === "Favoritos"
            ? saved?.favorite
            : tab === "Minha coleção"
              ? saved?.favorite || saved?.shelf
              : saved?.shelf === tab))
    );
  });
  return (
    <div className="gg" key={name || "list"}>
      <div>
        {status === "failed" && (
          <p role="alert">
            Coleção indisponível. Você ainda pode explorar os jogos.
          </p>
        )}
        {status === "error" && (
          <p role="alert">Não foi possível atualizar sua coleção.</p>
        )}
        {game ? (
          <>
            <button onClick={() => open(null)}>
              <ArrowLeft size={16} /> Biblioteca de jogos
            </button>
            <section className="gg-detail">
              <Cover game={game} />
              <div>
                <small>{game.genre}</small>
                <h1>{name}</h1>
                <p>{game.description}</p>
                <fieldset disabled={!!status && status !== "error"}>
                  <legend>Minha coleção · privada</legend>
                  <select
                    aria-label="Minha lista"
                    value={item.shelf || ""}
                    onChange={(e) => change({ shelf: e.target.value || null })}
                  >
                    <option value="">Fora das listas</option>
                    {shelves.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                  <button
                    aria-pressed={!!item.favorite}
                    onClick={() => change({ favorite: !item.favorite })}
                  >
                    <Heart
                      size={16}
                      fill={item.favorite ? "currentColor" : "none"}
                    />{" "}
                    Favorito
                  </button>
                </fieldset>
                {playing(game).map((f) => (
                  <button key={f.id} onClick={() => message(f)}>
                    {f.name} está jogando · Conversar
                  </button>
                ))}
              </div>
            </section>
            <Reviews key={name} user={user} game={name} />
          </>
        ) : (
          <>
            <small>GAIO GAMES</small>
            <h1>Biblioteca de jogos</h1>
            <div className="gg-tools">
              <input
                type="search"
                placeholder="Buscar jogo"
                aria-label="Buscar jogo"
                value={q}
                onChange={(e) => search(e.target.value)}
              />
              <select
                aria-label="Gênero"
                value={genre}
                onChange={(e) => filter(e.target.value)}
              >
                <option value="">Todos os gêneros</option>
                {[...new Set(games.map((g) => g.genre))].sort().map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
            {[
              "Todos",
              "Amigos jogando",
              "Minha coleção",
              "Favoritos",
              ...shelves,
            ].map((s) => (
              <button
                key={s}
                aria-pressed={tab === s}
                onClick={() => select(s)}
              >
                {s}
              </button>
            ))}
            <div className="gg-grid">
              {visible.map((g) => (
                <button key={g.name} onClick={() => open(g.name)}>
                  <Cover game={g} />
                  <span>
                    {collection[g.name]?.favorite ? "♥ " : ""}
                    {collection[g.name]?.shelf || g.genre}
                    {playing(g).length > 0 && " · Amigos online"}
                  </span>
                </button>
              ))}
            </div>
            {!visible.length && (
              <p>
                {status === "loading"
                  ? "Carregando…"
                  : "Nenhum jogo nesta seleção."}
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
