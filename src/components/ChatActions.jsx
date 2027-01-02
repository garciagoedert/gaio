"use client";
import { useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabase";
import { chatAction } from "../lib/community";
import { Mic, MoreHorizontal } from "lucide-react";
import "./community.css";
const stamp = (t) =>
  new Date(t).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
const keyFor = (id, dm, peer) => (dm ? [id, peer].sort().join(":") : peer);
export function useConversation(id, peer, dm, reload) {
  const [state, set] = useState({}),
    [error, tell] = useState(""),
    [reply, answer] = useState(null),
    [short, timed] = useState(false);
  const [read, receipts] = useState(false);
  const current = useRef(),
    last = useRef(0),
    channel = useRef(),
    revision = useRef(0);
  current.current = reload;
  const enabled = !!(supabase && peer && /^[a-f0-9-]{36}$/i.test(peer) && id);
  const key = keyFor(id, dm, peer),
    setting = "gaio.receipts." + id;
  const run = (action, p) => chatAction(peer, dm, action, p);
  const refresh = async (full = true) => {
    if (!enabled) return;
    const v = ++revision.current;
    try {
      const data = await run("state");
      if (v !== revision.current) return;
      set({ ...data, key });
      if (full) await current.current();
    } catch (e) {
      if (v === revision.current) tell(e.message);
    }
  };
  useEffect(() => {
    set({});
    answer(null);
    timed(false);
    tell("");
    receipts(localStorage.getItem(setting) === "1");
    if (!enabled) return;
    let pending;
    const ch = supabase
      .channel("chat-change:" + key)
      .on("broadcast", { event: "change" }, () => {
        if (!pending)
          pending = setTimeout(() => {
            pending = null;
            refresh();
          }, 350);
      })
      .subscribe();
    channel.current = ch;
    refresh(false);
    function focus() {
      if (!document.hidden) refresh();
    }
    const timer = setInterval(focus, 45000);
    document.addEventListener("visibilitychange", focus);
    return () => {
      revision.current++;
      clearTimeout(pending);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", focus);
      supabase.removeChannel(ch);
      channel.current = null;
    };
  }, [key, enabled]);
  function ping() {
    channel.current?.send({ type: "broadcast", event: "change", payload: {} });
  }
  async function mutate(action, p) {
    try {
      tell("");
      await run(action, p);
      ping();
      await refresh(["send", "edit"].includes(action));
      return true;
    } catch (e) {
      tell(e.message);
      return false;
    }
  }
  function typing() {
    if (!enabled || Date.now() - last.current < 3000) return;
    last.current = Date.now();
    run("typing")
      .then(ping)
      .catch(() => {});
  }
  async function send(raw) {
    let value = raw.trim();
    if (!value || !enabled) return false;
    if (value.startsWith("/sorteio ")) {
      const choices = [
        ...new Set(
          value
            .slice(9)
            .split(/[|,]/)
            .map((x) => x.trim())
            .filter(Boolean),
        ),
      ];
      if (choices.length < 2) {
        tell("Use /sorteio Ana, Bia, Caio");
        return false;
      }
      const winner = choices[Math.floor(Math.random() * choices.length)];
      value = "🎲 Sorteio · " + choices.join(", ") + "\nResultado: " + winner;
    }
    if (
      value.startsWith("/enquete") &&
      value.split("|").filter((x) => x.trim()).length < 3
    ) {
      tell("Use /enquete Pergunta | A | B");
      return false;
    }
    let event;
    if (value.startsWith("/evento ")) {
      const [date, ...title] = value.slice(8).split("|"),
        when = new Date(date.trim());
      if (!dm && !short) {
        if (!(when.getTime() > Date.now()) || !title.join("|").trim()) {
          tell("Use /evento AAAA-MM-DDTHH:MM | Título com data futura");
          return false;
        }
        event = when.toISOString();
      }
      value = "📆 Evento · " + value.slice(8);
    }
    if (value.startsWith("/convite "))
      value = "🎮 Vamos jogar " + value.slice(9) + "?";
    const ok = await mutate(short ? "short" : "send", {
      value,
      event,
      reply: reply?.id,
    });
    if (ok) {
      answer(null);
      timed(false);
    }
    return ok;
  }
  return {
    enabled,
    peer,
    state: state.key === key ? state : {},
    error,
    tell,
    answer,
    reply,
    short,
    timed,
    typing,
    send,
    mutate,
    dm,
    key,
    read,
    ping,
    toggle: (v) => {
      receipts(v);
      localStorage.setItem(setting, v ? "1" : "0");
    },
  };
}
function Voice({ chat }) {
  const [recording, rec] = useState(false),
    [clip, set] = useState(null);
  const active = useRef(null);
  useEffect(
    () => () => {
      if (active.current) {
        active.current.onstop = null;
        active.current.stream.getTracks().forEach((t) => t.stop());
      }
    },
    [],
  );
  useEffect(
    () => () => {
      if (clip) URL.revokeObjectURL(clip.url);
    },
    [clip],
  );
  async function start() {
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream, { audioBitsPerSecond: 32000 });
      active.current = r;
      let parts = [];
      r.ondataavailable = (e) => parts.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        rec(false);
        active.current = null;
        const b = new Blob(parts, { type: r.mimeType });
        if (b.size > 300000)
          return chat.tell("Áudio muito grande. Tente um trecho menor.");
        set({ b, url: URL.createObjectURL(b) });
      };
      r.start();
      rec(true);
      setTimeout(() => {
        if (r.state === "recording") r.stop();
      }, 30000);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      chat.tell("Não foi possível gravar. Confira o acesso ao microfone.");
    }
  }
  if (clip)
    return (
      <div className="ga-row">
        <audio controls src={clip.url} style={{ height: 34, maxWidth: 190 }} />
        <button
          type="button"
          onClick={() => {
            const reader = new FileReader();
            reader.onload = async () => {
              if (await chat.send("[audio:Voz|" + reader.result + "]"))
                set(null);
            };
            reader.readAsDataURL(clip.b);
          }}
        >
          Enviar voz
        </button>
        <button type="button" onClick={() => set(null)}>
          Descartar
        </button>
      </div>
    );
  return (
    <button
      disabled={chat.short}
      type="button"
      onClick={() => (recording ? active.current.stop() : start())}
    >
      {recording ? (
        "Parar gravação"
      ) : (
        <>
          <Mic size={13} /> Voz · 30s
        </>
      )}
    </button>
  );
}
export function ChatBar({ chat, messages, setDraft }) {
  const [now, tick] = useState(Date.now);
  const last = messages.at(-1);
  useEffect(() => {
    if (
      !chat.enabled ||
      !chat.read ||
      !chat.dm ||
      !last ||
      last.senderId !== chat.peer
    )
      return;
    const mark = () => {
      if (!document.hidden) chat.mutate("read", {});
    };
    mark();
    document.addEventListener("visibilitychange", mark);
    return () => document.removeEventListener("visibilitychange", mark);
  }, [chat.key, chat.read, last?.id]);
  useEffect(() => {
    if (!chat.state.activity?.length && !chat.state.short?.length) return;
    const timer = setInterval(() => tick(Date.now()), 1500);
    return () => clearInterval(timer);
  }, [chat.state]);
  if (!chat.enabled) return null;
  const marks = Array.isArray(chat.state.marks) ? chat.state.marks : [];
  const activity = Array.isArray(chat.state.activity) ? chat.state.activity : [];
  const short = Array.isArray(chat.state.short) ? chat.state.short : [];
  const pinned = marks
    .filter((m) => m.kind === "pin" || m.kind === "save")
    .map((m) => ({ ...m, msg: messages.find((x) => x.id === m.id) }))
    .filter((m) => m.msg);
  return (
    <div className="ga-chatbar ga-panel">
      {chat.error && (
        <span role="alert" onClick={() => chat.tell("")}>
          {chat.error} ×
        </span>
      )}
      {short
        .filter((s) => Date.parse(s.until) > Date.now())
        .map((s) => (
          <small key={s.id}>
            ⏱ {s.name} · {s.body} · até {stamp(s.until)}
          </small>
        ))}
      <div className="ga-row">
        <details>
          <summary>Ferramentas · {pinned.length} salvas/fixadas</summary>
          <div className="ga-stack">
            <div className="ga-row">
              {[
                "/enquete Pergunta | Sim | Não",
                "/sorteio Ana, Bia",
                "/evento ",
                "/convite ",
              ].map((v) => (
                <button type="button" key={v} onClick={() => setDraft(v)}>
                  {v.split(" ")[0]}
                </button>
              ))}
              {chat.dm && (
                <label>
                  <input
                    type="checkbox"
                    checked={chat.read}
                    onChange={(e) => chat.toggle(e.target.checked)}
                  />{" "}
                  Confirmar leitura nas DMs
                </label>
              )}
            </div>
            {pinned.map((m) => (
              <button
                key={m.kind + m.id}
                type="button"
                onClick={() =>
                  document
                    .getElementById("ga-msg-" + m.id)
                    ?.scrollIntoView({ block: "center" })
                }
              >
                {m.kind === "pin" ? "📌" : "★"}{" "}
                {(m.msg.text || m.msg.content).slice(0, 70)}
              </button>
            ))}
          </div>
        </details>
        <Voice key={chat.key} chat={chat} />
        <button
          type="button"
          aria-pressed={chat.short}
          onClick={() => {
            chat.answer(null);
            chat.timed(!chat.short);
          }}
        >
          ⏱ {chat.short ? "Temporária · 5 min" : "5 min"}
        </button>
        {chat.reply && (
          <button type="button" onClick={() => chat.answer(null)}>
            ↩ {chat.reply.text.slice(0, 38)} ×
          </button>
        )}
        {activity.map((x) =>
          x.kind === "typing" && now - Date.parse(x.ts) < 5000 ? (
            <small key={x.name}>{x.name} digitando…</small>
          ) : x.kind === "read" ? (
            <small key="read">Lido às {stamp(x.ts)}</small>
          ) : null,
        )}
      </div>
    </div>
  );
}
export function ChatMessage({ chat, msg, own, messages, children }) {
  const [open, toggle] = useState(false),
    [edit, change] = useState(false),
    [translated, show] = useState("");
  const value = msg.text || msg.content || "";
  if (!chat.enabled || !msg.id) return children;
  const marks = (chat.state.marks || []).filter((m) => m.id === msg.id);
  const find = (kind) => marks.find((m) => m.kind === kind);
  const parent = messages.find((x) => x.id === find("reply")?.value);
  const poll = value.startsWith("/enquete ")
    ? value
        .slice(9)
        .split("|")
        .map((x) => x.trim())
    : null;
  const run = (action, value) => chat.mutate(action, { id: msg.id, value });
  async function translate(lang) {
    try {
      if (!window.Translator) throw Error();
      const translator = await window.Translator.create({
        sourceLanguage: lang,
        targetLanguage: "pt",
      });
      try {
        show(await translator.translate(value));
      } finally {
        translator.destroy();
      }
    } catch {
      show("Tradução local indisponível neste navegador ou idioma.");
    }
  }
  return (
    <div id={"ga-msg-" + msg.id} className="ga-message">
      {parent && (
        <button
          className="ga-quote"
          onClick={() =>
            document
              .getElementById("ga-msg-" + parent.id)
              ?.scrollIntoView({ block: "center" })
          }
        >
          ↩ {(parent.text || parent.content).slice(0, 90)}
        </button>
      )}
      {edit ? (
        <form
          className="ga-panel"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await run("edit", e.currentTarget.elements.body.value))
              change(false);
          }}
        >
          <input required name="body" defaultValue={value} maxLength={4000} />
          <button>Salvar</button>
          <button type="button" onClick={() => change(false)}>
            Cancelar
          </button>
        </form>
      ) : poll?.length >= 3 ? (
        <div className="ga-panel">
          <strong>{poll[0]}</strong>
          {poll.slice(1, 7).map((v, i) => (
            <button
              key={i}
              aria-pressed={marks.some(
                (m) => m.kind === "vote" && m.mine && m.value === String(i),
              )}
              onClick={() => run("vote", String(i))}
            >
              {v} ·{" "}
              {
                marks.filter((m) => m.kind === "vote" && m.value === String(i))
                  .length
              }
            </button>
          ))}
        </div>
      ) : (
        children
      )}
      {find("auto") && <small>Gaio · {find("auto").value}</small>}
      {translated && <p>{translated}</p>}
      <div className="ga-row ga-mini">
        {find("pin") && "📌"}
        {find("save") && "★"}
        {[
          ...new Set(
            marks.filter((m) => m.kind === "emoji").map((m) => m.value),
          ),
        ].map((v) => (
          <button key={v} onClick={() => run("emoji", v)}>
            {v}{" "}
            {marks.filter((m) => m.kind === "emoji" && m.value === v).length}
          </button>
        ))}
        <button aria-label="Ações da mensagem" onClick={() => toggle(!open)}>
          <MoreHorizontal size={16} />
        </button>
        {open && (
          <>
            {["👍", "❤️", "😂", "🔥", "🎮"].map((v) => (
              <button key={v} onClick={() => run("emoji", v)}>
                {v}
              </button>
            ))}
            <button
              onClick={() => {
                chat.timed(false);
                chat.answer({ id: msg.id, text: value });
                toggle(false);
              }}
            >
              Responder
            </button>
            {own && value.length <= 4000 && (
              <button onClick={() => change(true)}>Editar</button>
            )}
            {(chat.dm || chat.state.manager) && (
              <button onClick={() => run("pin")}>
                {find("pin") ? "Desafixar" : "Fixar"}
              </button>
            )}
            <button onClick={() => run("save")}>
              {find("save") ? "Remover" : "Favoritar"}
            </button>
            {value.length <= 4000 && (
              <>
                <button onClick={() => translate("en")}>EN → PT</button>
                <button onClick={() => translate("es")}>ES → PT</button>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
