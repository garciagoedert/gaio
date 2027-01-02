"use client";
import { useEffect, useState } from "react";
import { external, picture, publicCard, socialAction } from "../lib/community";
import { mediaLink } from "./useHub";
import "./community.css";
const clean = (x) => (typeof x === "string" ? x : "");
const strings = (x) =>
  Array.isArray(x) ? x.filter((i) => typeof i === "string") : [];
function song(raw) {
  const v = mediaLink(raw);
  if (v?.id) return "https://www.youtube-nocookie.com/embed/" + v.id;
  const track = clean(raw).match(
    /^https:\/\/open\.spotify\.com\/(?:intl-\w+\/)?(track|album|playlist)\/([\w]{22})/,
  );
  return track
    ? "https://open.spotify.com/embed/" + track[1] + "/" + track[2]
    : null;
}
export default function PublicCard({ type, handle }) {
  const [info, set] = useState(),
    [status, note] = useState(""),
    [play, show] = useState(false);
  useEffect(() => {
    let live = true;
    publicCard(type, handle, true)
      .then((x) => {
        if (live) set(x);
      })
      .catch(() => {
        if (live) set(null);
      });
    return () => {
      live = false;
    };
  }, [handle, type]);
  const card = info?.card || {},
    person = type === "u",
    color = /^#[\da-f]{6}$/i.test(card.color) ? card.color : "#4260cb";
  async function send(e) {
    e.preventDefault();
    const form = e.currentTarget;
    if (
      !window.confirm(
        "Enviar para aprovação? Depois de aprovado, seu nome e texto ficarão públicos.",
      )
    )
      return;
    try {
      await socialAction("wall", {
        ...Object.fromEntries(new FormData(form)),
        handle,
      });
      form.reset();
      note("Enviado para aprovação.");
    } catch {
      note(
        "Entre no Gaio com uma conta ativa para enviar um recado a outra pessoa.",
      );
    }
  }
  return (
    <main className="ga-public">
      <div className="ga-wrap">
        <header className="hub-row">
          <a href="/" style={{ fontSize: 24, fontWeight: 900 }}>
            gaio<span style={{ color: "#38e998" }}>.</span>
          </a>
          <a href="/">Abrir o Gaio ↗</a>
        </header>
        {!info ? (
          <h2>
            {info === undefined
              ? "Carregando…"
              : "Página indisponível ou privada"}
          </h2>
        ) : (
          <>
            <section className="ga-profile" style={{ "--tint": color }}>
              <div className="ga-cover">
                {picture(card.cover) && (
                  <img
                    src={picture(card.cover)}
                    alt=""
                    referrerPolicy="no-referrer"
                  />
                )}
              </div>
              <div className="ga-intro">
                <div className="ga-portrait">
                  {picture(info.avatar) ? (
                    <img
                      src={picture(info.avatar)}
                      alt=""
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    info.name.slice(0, 2).toUpperCase()
                  )}
                </div>
                <small>
                  {person
                    ? "@" + handle
                    : "COMUNIDADE · " + info.members + " membros"}{" "}
                  {info.verified && " · ✓ Verificada"}
                </small>
                <h1>{info.name}</h1>
                {clean(card.title) && <strong>{clean(card.title)}</strong>}
                <p>{info.bio}</p>
                {info.visits != null && (
                  <small>{info.visits} visitantes com conta</small>
                )}
                <div className="hub-row">
                  {strings(card.links)
                    .filter(external)
                    .map((l, i) => (
                      <a
                        key={i}
                        href={external(l)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {new URL(l).hostname} ↗
                      </a>
                    ))}
                </div>
                {person && (
                  <a
                    className="ga-go"
                    href={"/?jogar=" + encodeURIComponent(handle)}
                  >
                    Convidar para jogar
                  </a>
                )}
                {!person && (
                  <>
                    <p>{clean(card.welcome)}</p>
                    <a
                      className="ga-go"
                      href={"/?comunidade=" + encodeURIComponent(handle)}
                    >
                      Conhecer comunidade
                    </a>
                  </>
                )}
              </div>
            </section>
            {clean(card.rules) && (
              <section>
                <h2>Regras</h2>
                <p>{card.rules}</p>
              </section>
            )}
            {song(card.music) && (
              <section>
                {play ? (
                  <iframe
                    src={song(card.music)}
                    title="Música do perfil"
                    width="100%"
                    height="250"
                    allowFullScreen
                    style={{ border: 0 }}
                  />
                ) : (
                  <button onClick={() => show(true)}>
                    ♫ Ouvir música do perfil
                  </button>
                )}
              </section>
            )}
            {strings(card.games).length > 0 && (
              <section>
                <h2>Jogos favoritos</h2>
                <div className="hub-row">
                  {strings(card.games).map((g, i) => (
                    <span className="ga-chip" key={i}>
                      {g}
                    </span>
                  ))}
                </div>
              </section>
            )}
            {strings(info.badges).length > 0 && (
              <section>
                <h2>Conquistas</h2>
                {strings(info.badges).map((b) => (
                  <span key={b} className="ga-chip">
                    🏅 {b}
                  </span>
                ))}
              </section>
            )}
            {strings(card.photos).length > 0 && (
              <section>
                <h2>Galeria</h2>
                <div className="ga-grid">
                  {strings(card.photos)
                    .filter(picture)
                    .map((src, i) => (
                      <img
                        key={i}
                        src={picture(src)}
                        alt={"Foto " + (i + 1)}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                      />
                    ))}
                </div>
              </section>
            )}
            {person && (
              <section>
                <h2>Mural</h2>
                {info.wall?.map((w, i) => (
                  <blockquote key={i}>
                    <small>
                      {w.type} · {w.name}
                    </small>
                    <p>{w.text}</p>
                  </blockquote>
                ))}
                <form className="ga-stack" onSubmit={send}>
                  <select name="type" aria-label="Tipo">
                    <option>Depoimento</option>
                    <option>Recado</option>
                  </select>
                  <textarea
                    required
                    maxLength={500}
                    name="text"
                    placeholder="Deixe uma mensagem…"
                  />
                  <small>
                    Uma mensagem por pessoa. O envio substitui seu recado
                    anterior.
                  </small>
                  <button>Enviar para aprovação</button>
                </form>
                <p role="status">{status}</p>
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}
