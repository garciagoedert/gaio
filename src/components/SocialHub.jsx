"use client";
import { useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabase";
import { mediaLink } from "./useHub";
import {
  Heart,
  MessageCircle,
  RefreshCw,
  Plus,
  Check,
  Users,
  CalendarDays,
  Bookmark,
  Settings2,
} from "lucide-react";
import {AlertSettings,Annual} from "./HubExtras";
import {History} from "./MediaExtras";
import ReleaseCalendar from "./ReleaseCalendar";
import "./hub.css";

const gifts = [
  "🌻 Girassol",
  "🏆 Troféu",
  "💎 Cristal",
  "🍕 Pizza",
  "🧸 Ursinho",
];
const colors = ["#244bc4", "#8054cf", "#007455", "#a73b64", "#bd581c"];
const labels = {
  post: "Publicação",
  story: "Story · 24h",
  status: "Status",
  poll: "Enquete",
  event: "Evento",
  group: "Procurando grupo",
  forum: "Fórum",
  notice: "Anúncio",
  wall: "Recado privado",
  poke: "Cutucada",
  watch: "Sessão de cinema",
  radio: "Rádio",
  game: "Jogo",
  video: "Vídeo",
  call: "Chamada",
};
const tabs = [
  "Para você",
  "Amigos",
  "Comunidades",
  "Grupos",
  "Agenda",
  "Mural",
  "Salvos",
  "Conquistas",
  "Preferências",
];
const date = (t) =>
  new Date(t).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });
const text = (v) => (typeof v === "string" ? v : "");
const day = 86400000;
const localDay = (t) => new Date(t).toLocaleDateString("pt-BR");
async function encodePhoto(file) {
  if (!file?.size) return null;
  if (
    file.size > 8 * 1024 * 1024 ||
    !["image/png", "image/jpeg", "image/webp"].includes(file.type)
  )
    throw Error();
  const img = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    for (const width of [960, 720, 480, 320]) {
      const ratio = Math.min(1, width / Math.max(img.width, img.height));
      canvas.width = Math.max(1, Math.round(img.width * ratio));
      canvas.height = Math.max(1, Math.round(img.height * ratio));
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const encoded = canvas.toDataURL("image/jpeg", 0.78);
      if (encoded.length < 150000) return encoded;
    }
    throw Error();
  } finally {
    img.close();
  }
}
function Composer({ friends, servers, user, send, close, initial }) {
  const [kind, choose] = useState(initial);
  const [community, target] = useState("");
  const [error, fail] = useState("");
  const [busy, setBusy] = useState(false);
  const direct = ["wall", "poke"].includes(kind);
  const scheduled = ["watch", "event"].includes(kind);
  const groups = servers.filter(
    (s) => kind !== "notice" || s.ownerId === user.id,
  );
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const { body, recipient, hours, when, image, ...details } =
      Object.fromEntries(new FormData(e.target));
    const msg = kind === "poke" ? "Te cutucou 👋" : body.trim();
    if (!msg) return fail("Escreva uma mensagem.");
    if (
      kind === "poll" &&
      (!details.a.trim() ||
        !details.b.trim() ||
        details.a.trim() === details.b.trim())
    )
      return fail("Escolha duas opções diferentes.");
    if (scheduled) {
      if (!(Date.parse(when) > Date.now()))
        return fail("Escolha uma data futura.");
      details.when = new Date(when).toISOString();
    }
    if (details.url) {
      const link = mediaLink(details.url);
      if (!link) return fail("Use um link HTTPS do YouTube ou da Twitch.");
      details.url = link.url;
    }
    const duration = { story: 24, poke: 24, status: +hours, group: 6 }[kind];
    setBusy(true);
    let photo;
    try {
      photo = await encodePhoto(image);
    } catch {
      setBusy(false);
      return fail("Escolha uma imagem JPG, PNG ou WebP de até 8 MB.");
    }
    const ok = await send({
      photo,
      kind,
      body: msg,
      details,
      community: direct ? null : community || null,
      recipient: recipient || null,
      expires_at: duration
        ? new Date(Date.now() + duration * 3600000 - 5000).toISOString()
        : null,
    });
    if (ok) close();
    else {
      setBusy(false);
      fail("Não foi possível publicar. Verifique sua conexão e as permissões.");
    }
  }
  return (
    <form className="hub-card" onSubmit={submit}>
      <div className="hub-row">
        <select
          aria-label="Formato"
          value={kind}
          onChange={(e) => {
            choose(e.target.value);
            target("");
            fail("");
          }}
        >
          {Object.entries(labels)
            .filter(([k]) => !["game", "video", "call"].includes(k))
            .map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
        </select>
        {direct ? (
          <select required name="recipient" aria-label="Destinatário">
            <option value="">Escolha um amigo</option>
            {friends.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        ) : (
          <select
            required={kind === "notice"}
            value={community}
            onChange={(e) => target(e.target.value)}
            aria-label="Público"
          >
            <option value="">
              {kind === "notice" ? "Escolha sua comunidade" : "Meus amigos"}
            </option>
            {groups.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        )}
      </div>
      {kind === "wall" && (
        <select name="gift" aria-label="Presente virtual">
          <option value="">Sem presente</option>
          {gifts.map((g) => (
            <option key={g}>{g}</option>
          ))}
        </select>
      )}
      {kind !== "poke" && (
        <textarea
          name="body"
          required
          maxLength={kind === "status" ? 120 : 1200}
          placeholder={
            kind === "poll"
              ? "Qual é a pergunta?"
              : "O que você quer compartilhar?"
          }
        />
      )}
      {["post", "story"].includes(kind) && (
        <label>
          Foto opcional · até 8 MB{" "}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            name="image"
          />
        </label>
      )}
      <div key={kind} className="hub-row">
        {kind === "status" && (
          <select name="hours" aria-label="Duração">
            {[1, 4, 12, 24].map((h) => (
              <option value={h} key={h}>
                {h}h
              </option>
            ))}
          </select>
        )}
        {kind === "poll" &&
          ["a", "b"].map((k) => (
            <input
              key={k}
              name={k}
              maxLength={70}
              required
              placeholder={"Opção " + k.toUpperCase()}
            />
          ))}
        {kind === "group" &&
          ["Jogo", "Plataforma", "Nível", "Faixa etária"].map((v, i) => (
            <input
              key={v}
              required={i < 2}
              name={["game", "platform", "level", "age"][i]}
              maxLength={48}
              placeholder={v}
            />
          ))}
        {scheduled && (
          <label>
            Início local <input required type="datetime-local" name="when" />
          </label>
        )}
        {["watch", "radio", "post", "story"].includes(kind) && (
          <input
            type="url"
            name="url"
            required={["watch", "radio"].includes(kind)}
            maxLength={500}
            placeholder="Link do YouTube ou da Twitch"
          />
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="hub-row">
        <button disabled={busy} className="primary">
          {busy ? "Enviando…" : direct ? "Enviar" : "Publicar"}
        </button>
        <button type="button" onClick={close}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

function Card({ p, user, names, servers, action, play, hub }) {
  const [open, toggle] = useState(false);
  const [draft, write] = useState("");
  const [busy, lock] = useState(false);
  const replies = p.hub_replies || [];
  const items = (k) => replies.filter((r) => r.kind === k);
  const mine = (k) => items(k).find((r) => r.author === user.id);
  const d = p.details || {};
  const link = mediaLink(d.url);
  const group = servers.find((s) => s.id === p.community);
  const own = p.author === user.id;
  const name = (id) => names[id] || "Membro";
  const topic = p.kind === "forum";
  const comments = items("comment").sort((a, b) =>
    a.created_at.localeCompare(b.created_at),
  );
  async function react(kind, body = "") {
    if (busy) return;
    lock(true);
    const existing = kind !== "comment" && mine(kind);
    const ok = await action(
      existing
        ? supabase.from("hub_replies").delete().eq("id", existing.id)
        : supabase.from("hub_replies").insert({ post: p.id, kind, body }),
    );
    if (ok && kind === "comment") write("");
    lock(false);
  }
  return (
    <article className="hub-card">
      <div className="hub-row">
        <span
          className="hub-avatar"
          style={{
            backgroundColor: colors.includes(d.color) ? d.color : colors[0],
          }}
        >
          {name(p.author).slice(0, 2).toUpperCase()}
        </span>
        <div>
          <strong>
            {name(p.author)}
            {p.recipient && " → " + name(p.recipient)}
          </strong>
          <small>
            {date(p.created_at)} ·{" "}
            {group?.name ||
              (p.recipient ? "Privado" : p.community ? "Comunidade" : "Amigos")}
          </small>
        </div>
        <span className="hub-tag">{labels[p.kind]}</span>
      </div>
      {gifts.includes(d.gift) && <strong>🎁 {d.gift}</strong>}
      <p>{p.body}</p>
      {mediaLink(d.song) && (
        <button
          onClick={() =>
            play({
              ...mediaLink(d.song),
              title: "Escolha de " + name(p.author),
            })
          }
        >
          ♫ Escolha de {name(p.author)}
        </button>
      )}
      {text(p.photo).startsWith("data:image/jpeg;base64,") && (
        <img
          loading="lazy"
          style={{ maxWidth: "100%", maxHeight: 500, borderRadius: 12 }}
          src={p.photo}
          alt={p.body.slice(0, 90)}
        />
      )}
      {d.when && typeof d.when === "string" && (
        <strong>📅 {date(d.when)}</strong>
      )}
      {d.game && typeof d.game === "string" && (
        <small>
          {[d.game, d.platform, d.level, d.age]
            .map(text)
            .filter(Boolean)
            .join(" · ")}
        </small>
      )}
      {link && (
        <div className="hub-row">
          <button
            onClick={() =>
              play({
                ...link,
                title: p.body,
                post:p.kind==="watch"?p.id:null,
                host:own,
              })
            }
          >
            ▶{" "}
            {p.kind==="watch"?(own?"Conduzir sessão":"Entrar na sessão"):link.login?"Abrir live":"Assistir"}
          </button>
          <button onClick={() => hub.bookmark({ ...link, title: p.body })}>
            {hub.saved.some((v) => v.url === link.url)
              ? "Remover dos salvos"
              : "Salvar"}
          </button>
        </div>
      )}
      {p.kind === "poll" &&
        ["a", "b"].map((k, i) => (
          <button
            key={k}
            className="hub-vote"
            disabled={
              busy || (!!mine("vote") && mine("vote").body !== String(i))
            }
            aria-pressed={mine("vote")?.body === String(i)}
            onClick={() => react("vote", String(i))}
          >
            {text(d[k])} ·{" "}
            {items("vote").filter((r) => r.body === String(i)).length}
          </button>
        ))}
      <div className="hub-row">
        {["group", "event", "watch"].includes(p.kind) && (
          <button
            disabled={busy}
            aria-pressed={!!mine("join")}
            onClick={() => react("join")}
          >
            <Check size={15} />
            {mine("join")
              ? "Confirmado"
              : p.kind === "group"
                ? "Participar"
                : "Vou"}{" "}
            · {items("join").length}
          </button>
        )}
        <button
          disabled={busy}
          aria-pressed={!!mine("like")}
          onClick={() => react("like")}
        >
          <Heart size={15} /> {items("like").length}
        </button>
        <button onClick={() => toggle(!open)}>
          <MessageCircle size={15} /> {comments.length}{" "}
          {topic ? "respostas" : "comentários"}
        </button>
        {!own && (
          <button
            disabled={busy}
            aria-pressed={!!mine("thanks")}
            onClick={() => react("thanks")}
          >
            Valeu · {items("thanks").length}
          </button>
        )}
        {(own || p.recipient === user.id || group?.ownerId === user.id) && (
          <button
            onClick={() =>
              window.confirm("Excluir esta publicação e suas respostas?") &&
              action(supabase.from("hub_posts").delete().eq("id", p.id))
            }
          >
            Excluir
          </button>
        )}
      </div>
      {items("join").length > 0 && (
        <small>
          Participantes ·{" "}
          {items("join")
            .map((r) => name(r.author))
            .join(", ")}
        </small>
      )}
      {open && (
        <div className="hub-thread">
          {comments.map((r) => (
            <div key={r.id}>
              <p>
                <strong>{name(r.author)}</strong> {r.body}
              </p>
              {items("solution").some((s) => s.body === r.id) && (
                <small>✓ Solução</small>
              )}
              {topic &&
                own &&
                (!mine("solution") || mine("solution").body === r.id) && (
                  <button onClick={() => react("solution", r.id)}>
                    {mine("solution") ? "Desmarcar" : "Marcar solução"}
                  </button>
                )}
              {(own || r.author === user.id) && (
                <button
                  onClick={() =>
                    window.confirm("Excluir comentário?") &&
                    action(supabase.from("hub_replies").delete().eq("id", r.id))
                  }
                >
                  Excluir
                </button>
              )}
            </div>
          ))}
          <form
            className="hub-row"
            onSubmit={(e) => {
              e.preventDefault();
              if (draft.trim()) react("comment", draft.trim());
            }}
          >
            <input
              maxLength={500}
              placeholder="Escreva uma resposta"
              value={draft}
              onChange={(e) => write(e.target.value)}
            />
            <button disabled={busy}>Responder</button>
          </form>
        </div>
      )}
    </article>
  );
}

function Stats({ rows, user, names, friends, hub }) {
  const now = Date.now(),
    week = rows.filter((p) => now - Date.parse(p.created_at) < 7 * day);
  const own = rows.filter((p) => p.author === user.id);
  const today = own.filter((p) => localDay(p.created_at) === localDay(now));
  const days = new Set(own.map((p) => localDay(p.created_at)));
  let streak = 0;
  while (days.has(localDay(now - streak * day))) streak++;
  const comments = week
    .flatMap((p) => p.hub_replies)
    .filter((r) => r.kind === "comment" && r.author === user.id);
  const missions = [
    ["Publicar hoje", today.length],
    ["Responder nesta semana", comments.length],
    [
      "Criar um evento nesta semana",
      week.some((p) => p.author === user.id && p.kind === "event"),
    ],
  ];
  const games = {};
  for (const p of week.filter(
    (p) => p.kind === "game" && text(p.details.game),
  )) {
    const key = p.details.game;
    if (!Object.hasOwn(games, key))
      Object.defineProperty(games, key, {
        value: 0,
        writable: true,
        enumerable: true,
      });
    games[key]++;
  }
  const ranking = [user, ...friends]
    .map((f) => ({
      name: names[f.id] || f.name,
      score: week
        .filter((p) => p.author === f.id)
        .reduce(
          (n, p) =>
            n +
            p.hub_replies.filter(
              (r) => r.kind === "thanks" && r.author !== f.id,
            ).length,
          0,
        ),
    }))
    .sort((a, b) => b.score - a.score);
  return (
    <>
      <div className="hub-card">
        <h3>{hub.data.pet || "🐦"} Sua semana</h3>
        <small>
          Companheiro neste dispositivo · {hub.data.care || 0} dias de cuidado
        </small>
        <div className="hub-row">
          <button
            disabled={hub.data.fed === localDay(now)}
            onClick={() =>
              hub.update({ fed: localDay(now), care: (hub.data.care || 0) + 1 })
            }
          >
            {hub.data.fed === localDay(now)
              ? "💚 Alimentado hoje"
              : "🍎 Alimentar"}
          </button>
          <input
            aria-label="Nome do companheiro"
            placeholder="Nome do companheiro"
            maxLength={22}
            value={hub.data.petName || ""}
            onChange={(e) => hub.update({ petName: e.target.value })}
          />
        </div>
        <div className="hub-row">
          {["🐦", "🦉", "🐧", "🦜"].map((p) => (
            <button
              key={p}
              aria-pressed={p === hub.data.pet}
              onClick={() => hub.update({ pet: p })}
            >
              {p}
            </button>
          ))}
        </div>
        <p>
          {streak} dias seguidos com publicações visíveis · {comments.length}{" "}
          respostas nesta semana
        </p>
        {missions.map(([task, done]) => (
          <p key={task}>
            {done ? "✅" : "○"} {task}
          </p>
        ))}
        <h3>Medalhas</h3>
        <p>
          {own.length
            ? "🏅 Primeira publicação"
            : "Publique para ganhar sua primeira medalha."}{" "}
          {comments.length >= 3 ? "💬 Conversador" : ""}{" "}
          {own.some((p) => p.kind === "group") ? "🎮 Líder de grupo" : ""}
        </p>
      </div>
      <div className="hub-card">
        <h3>Reconhecimento entre amigos · 7 dias</h3>
        {ranking.slice(0, 10).map((f, i) => (
          <p key={i}>
            {i + 1}. {f.name} · {f.score} agradecimentos
          </p>
        ))}
        <h3>Jogos mais compartilhados · 7 dias</h3>
        {Object.entries(games)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 8)
          .map(([name, n]) => (
            <p key={name}>
              {name} · {n}
            </p>
          ))}
        {!Object.keys(games).length && (
          <small>Sem partidas compartilhadas nesta semana.</small>
        )}
        <small>
          Resumo calculado a partir das publicações carregadas e ainda visíveis.
          As missões não concedem XP.
        </small>
      </div>
    </>
  );
}

export default function SocialHub({
  openGame,
  user,
  servers,
  friends,
  hub,
  player,
}) {
  const [tab, tabTo] = useState(tabs[0]),
    [composer, compose] = useState(null);
  const [rows, fill] = useState([]),
    [names, identify] = useState({}),
    [error, fail] = useState("");
  const [query, search] = useState(""),
    [scope, filter] = useState(""),
    [limit, more] = useState(24);
  const [loading, wait] = useState(true),
    [now, tick] = useState(Date.now);
  const version = useRef(0);
  const groups = servers.filter((s) => s.source === "supabase");
  async function load() {
    const v = ++version.current;
    wait(true);
    try {
      const { data, error } = await supabase
        .from("hub_posts")
        .select("*,hub_replies(*)")
        .order("created_at", { ascending: false })
        .limit(limit);
      if (error) throw error;
      const ids = [
        ...new Set(
          [
            user.id,
            ...friends.map((f) => f.id),
            ...data.flatMap((p) => [
              p.author,
              p.recipient,
              ...p.hub_replies.map((r) => r.author),
            ]),
          ].filter(Boolean),
        ),
      ];
      const { data: profiles, error: e } = await supabase
        .from("profiles")
        .select("id,display_name")
        .in("id", ids.slice(0, 150));
      if (e) throw e;
      if (v === version.current) {
        fill(data);
        identify(
          Object.fromEntries(profiles.map((u) => [u.id, u.display_name])),
        );
        fail("");
        tick(Date.now());
      }
    } catch {
      if (v === version.current) {
        fill([]);
        fail("Não foi possível carregar o feed. Tente atualizar.");
      }
    } finally {
      if (v === version.current) wait(false);
    }
  }
  useEffect(() => {
    load();
    const refresh = () => {
      if (!document.hidden) load();
    };
    const timer = setInterval(() => tick(Date.now()), 15000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      version.current++;
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [limit, user.id]);
  async function action(request) {
    try {
      const { error } = await request;
      if (error) throw error;
      await load();
      return true;
    } catch {
      fail("Ação não concluída. Atualize o feed e tente outra vez.");
      return false;
    }
  }
  function play(item) {
    if(item.post)player.select({source:"hub",video:{...item,provider:item.login?"twitch":"youtube"}});
    else if (item.login)
      player.playTwitch({ name: item.title, login: item.login }, "hub");
    else player.select({ source: "hub", video: item });
  }
  function go(t) {
    tabTo(t);
    compose(null);
    filter("");
    search("");
  }
  const active = rows.filter(
    (p) => !p.expires_at || Date.parse(p.expires_at) > now,
  );
  const shown = active.filter((p) => {
    if (tab === "Amigos" && (p.community || p.recipient)) return false;
    if (
      tab === "Comunidades" &&
      (!p.community || (scope && p.community !== scope))
    )
      return false;
    if (tab === "Grupos" && p.kind !== "group") return false;
    if (
      tab === "Agenda" &&
      (!["event", "watch"].includes(p.kind) ||
        !(Date.parse(p.details.when) > now - 4 * 3600000))
    )
      return false;
    if (tab === "Mural" ? !p.recipient : !!p.recipient) return false;
    return query
      .toLowerCase()
      .trim()
      .split(/\s+/)
      .every((word) =>
        [
          p.body,
          labels[p.kind],
          names[p.author],
          ...Object.values(p.details),
          ...p.hub_replies
            .filter((r) => r.kind === "comment")
            .map((r) => r.body),
        ]
          .join(" ")
          .toLowerCase()
          .includes(word),
      );
  });
  if (tab === "Agenda")
    shown.sort(
      (a, b) => Date.parse(a.details.when) - Date.parse(b.details.when),
    );
  const feed = tabs.indexOf(tab) < 6;
  const unread = active.filter(
    (p) =>
      p.recipient === user.id &&
      Date.parse(p.created_at) > (hub.data.read || 0),
  ).length;
  return (
    <section className="hub">
      <div className="hub-inner">
        <header className="hub-row">
          <div>
            <small>EXPLORAR</small>
            <h1>Gaio Social</h1>
          </div>
          <button
            aria-label="Atualizar feed"
            title="Atualizar feed"
            disabled={loading}
            onClick={load}
          >
            <RefreshCw size={16} />
          </button>
          <button
            className="primary"
            onClick={() => {
              if (!feed) go(tabs[0]);
              compose(
                { Grupos: "group", Agenda: "event", Mural: "wall" }[tab] ||
                  "post",
              );
            }}
          >
            <Plus size={17} /> Criar
          </button>
        </header>
        <nav className="hub-row">
          {tabs.map((t) => (
            <button
              key={t}
              aria-pressed={tab === t}
              onClick={() => {
                go(t);
                if (t === "Mural") hub.update({ read: Date.now() });
              }}
            >
              {t === "Grupos" ? (
                <Users size={15} />
              ) : t === "Agenda" ? (
                <CalendarDays size={15} />
              ) : t === "Salvos" ? (
                <Bookmark size={15} />
              ) : t === "Preferências" ? (
                <Settings2 size={15} />
              ) : null}
              {t}
              {t === "Mural" && unread > 0 ? " · " + unread : ""}
            </button>
          ))}
        </nav>
        {(error || hub.warning) && <p role="alert">{error || hub.warning}</p>}
        {composer && (
          <Composer
            key={composer}
            initial={composer}
            close={() => compose(null)}
            friends={friends}
            servers={groups}
            user={user}
            send={async (post) => {
              post.details.color = hub.data.color;
              if (post.kind === "post" && mediaLink(hub.data.song))
                post.details.song = mediaLink(hub.data.song).url;
              const ok = await action(supabase.from("hub_posts").insert(post));
              if (ok)
                go(
                  post.recipient
                    ? "Mural"
                    : post.community
                      ? "Comunidades"
                      : "Para você",
                );
              return ok;
            }}
          />
        )}
        {feed && (
          <>
            <div className="hub-row">
              <input
                type="search"
                placeholder={
                  tab === "Grupos"
                    ? "Jogo, plataforma, nível ou faixa etária"
                    : "Buscar no feed e nas respostas"
                }
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              {tab === "Comunidades" && (
                <select
                  aria-label="Comunidade"
                  value={scope}
                  onChange={(e) => filter(e.target.value)}
                >
                  <option value="">Todas as comunidades</option>
                  {groups.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
            {tab === "Comunidades" &&
              scope &&
              groups.find((s) => s.id === scope)?.ownerId === user.id && (
                <small>
                  Nesta seleção · {shown.length} publicações ·{" "}
                  {new Set(shown.map((p) => p.author)).size} autores ·{" "}
                  {shown.reduce((n, p) => n + p.hub_replies.length, 0)}{" "}
                  interações
                </small>
              )}
            {tab === "Mural" && (
              <small>
                Recados e cutucadas visíveis apenas para você e o amigo
                envolvido.
              </small>
            )}
            {tab === "Para você" && (
              <small>
                Amigos e comunidades · As respostas ficam visíveis para o
                público de cada publicação.
              </small>
            )}
            {!shown.length && (
              <div className="hub-card">
                <h3>
                  {loading
                    ? "Carregando…"
                    : query
                      ? "Nenhum resultado nesta seleção"
                      : "Ainda não há publicações aqui"}
                </h3>
                {!loading && !query && (
                  <p>Use o botão Criar para começar uma conversa.</p>
                )}
              </div>
            )}
            {shown.map((p) => (
              <Card
                key={p.id}
                {...{ p, user, names, servers: groups, action, play, hub }}
              />
            ))}
            {rows.length === limit && limit < 500 && (
              <button onClick={() => more(Math.min(limit + 24, 500))}>
                Carregar mais
              </button>
            )}
          </>
        )}
        {tab === "Agenda" && <ReleaseCalendar hub={hub} open={openGame} />}
        {tab === "Salvos" && (
          <>
            <History hub={hub} play={play}/>
            {hub.data.following?.length > 0 && (
              <div className="hub-card">
                <h3>Seguindo na Twitch</h3>
                <small>
                  Ative alertas em Preferências. O Explorar também avisa quando estes canais aparecem nas lives da
                  categoria aberta.
                </small>
                {hub.data.following.map((login) => (
                  <div className="hub-row" key={login}>
                    <button
                      onClick={() =>
                        player.playTwitch({ name: login, login }, "hub")
                      }
                    >
                      ▶ {login}
                    </button>
                    <button
                      onClick={() =>
                        hub.update({
                          following: hub.data.following.filter(
                            (x) => x !== login,
                          ),
                        })
                      }
                    >
                      Deixar de seguir
                    </button>
                  </div>
                ))}
              </div>
            )}
            {(hub.data.news || [])
              .filter((n) => /^https:\/\//i.test(n.url))
              .map((n) => (
                <div key={n.url} className="hub-card">
                  <a
                    style={{ color: "var(--text)" }}
                    href={n.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {n.title} ↗
                  </a>
                  <button
                    onClick={() =>
                      hub.update({
                        news: hub.data.news.filter((x) => x.url !== n.url),
                      })
                    }
                  >
                    Remover notícia
                  </button>
                </div>
              ))}
            <small>Assistir mais tarde · até 100 vídeos e canais neste dispositivo</small>
            {!hub.saved.length && (
              <div className="hub-card">
                Use o marcador no player do YouTube ou da Twitch para guardar
                aqui.
              </div>
            )}
            {hub.saved.map((item) => (
              <div className="hub-card" key={item.url}>
                <strong>{item.title}</strong>
                <div className="hub-row">
                  <button onClick={() => play(item)}>▶ Assistir</button>
                  <button onClick={() => hub.bookmark(item)}>Remover</button>
                </div>
              </div>
            ))}
          </>
        )}
        {tab === "Conquistas" && (
          <><Annual user={user}/><Stats rows={active} {...{ user, names, friends, hub }} /></>
        )}
        {tab === "Preferências" && (
          <div className="hub-card">
            <AlertSettings hub={hub}/>
            <h3>Identidade no feed</h3>
            <small>
              Cor das iniciais nas próximas publicações e música opcional para
              acompanhar os posts comuns. Salvo neste dispositivo.
            </small>
            <div className="hub-row">
              {colors.map((c, i) => (
                <button
                  key={c}
                  aria-label={["Azul", "Roxo", "Verde", "Rosa", "Laranja"][i]}
                  style={{
                    background: c,
                    color: "white",
                    width: 42,
                    height: 38,
                  }}
                  onClick={() => hub.update({ color: c })}
                >
                  {c === (hub.data.color || colors[0]) ? "✓" : ""}
                </button>
              ))}
            </div>
            <input
              value={hub.data.song || ""}
              type="url"
              maxLength={320}
              placeholder="Link de música no YouTube"
              onChange={(e) => hub.update({ song: e.target.value })}
            />
            {hub.data.song && !mediaLink(hub.data.song) && (
              <small>Link inválido. A música não será incluída.</small>
            )}
            <h3>Compartilhar automaticamente com amigos</h3>
            <p>
              Ao ativar uma opção, a atividade atual e as próximas poderão
              aparecer por uma hora no feed dos seus amigos. No máximo uma
              publicação por categoria a cada 10 minutos neste dispositivo. O
              modo invisível pausa os envios.
            </p>
            {Object.entries({
              game: "Jogos detectados no desktop",
              video: "Título e link de vídeos e lives abertos fora do feed",
              call: "Entrada em chamada, sem identificar sala ou participantes",
            }).map(([key, label]) => (
              <label key={key}>
                <input
                  type="checkbox"
                  checked={hub.data[key] === true}
                  onChange={(e) => hub.update({ [key]: e.target.checked })}
                />{" "}
                {label}
              </label>
            ))}
            <small>
              Preferências deste dispositivo. Desativar interrompe novos envios.
              Você pode excluir atividades anteriores no feed.
            </small>
          </div>
        )}
      </div>
    </section>
  );
}
