"use client";

import { useEffect, useState } from "react";
import {
  Users,
  UserPlus,
  MessageSquare,
  Check,
  X,
  Send,
  Trash2,
  Clock,
  Paperclip,
  Smile,
} from "lucide-react";
import {supabase} from "../lib/supabase";
import {ChatBar,ChatMessage,useConversation} from "./ChatActions";
import MessageContent from "./MessageContent";
import MediaPicker from "./MediaPicker";
import {
  loadFriendships,
  sendFriendRequest,
  respondFriendRequest,
  removeFriendship,
  loadDirectMessages,
  sendDirectMessage,
  uploadMediaFile,
} from "../lib/gaioApi";

export default function FriendsView({
  user,
  section = "all", // "all" | "pending" | "add" | "dm"
  presence = {},
  selectedFriend,
  onSelectFriend,
  onFriendsDataChange,
}) {
  const [friends, setFriends] = useState([]);
  const [incoming, setIncoming] = useState([]);
  const [outgoing, setOutgoing] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);

  const [mutuals, setMutuals] = useState({});
  const [suggestions, suggest] = useState([]);
  useEffect(() => {
    let live = true;
    if(!supabase || !user?.id?.includes("-"))return;
    if(section==="all")supabase.rpc("hub_mutuals").then(({data})=>{
      if(live)setMutuals(Object.fromEntries((data||[]).map(r=>[r.peer,r.total])));
    });
    if(section==="add"&&!loading){
      (async()=>{
        const {data:mine}=await supabase.from("members").select("server_id").eq("user_id",user.id).limit(40);
        if(!mine?.length||!live)return;
        const {data:others}=await supabase.from("members").select("user_id").in("server_id",mine.map(m=>m.server_id)).neq("user_id",user.id).limit(250);
        const known=new Set([...friends,...incoming,...outgoing].map(x=>x.id));
        const ids=[...new Set((others||[]).map(x=>x.user_id))].filter(id=>!known.has(id)).slice(0,5);
        if(!live||!ids.length)return;
        const {data}=await supabase.from("profiles").select("id,username,display_name").in("id",ids).eq("account_status","active");
        if(live)suggest(data||[]);
      })();
    }
    return ()=>{live=false};
  },[user?.id,section,loading]);

  // DM
  const [messages, setMessages] = useState([]);
  const [dmLoading, setDmLoading] = useState(false);
  const [draft, setDraft] = useState("");
  const [showPicker, setShowPicker] = useState(false);

  async function refresh() {
    if (!user?.id || !String(user.id).includes("-")) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await loadFriendships(user.id);
      setFriends(data.friends);
      setIncoming(data.incoming);
      setOutgoing(data.outgoing);
      if (onFriendsDataChange) onFriendsDataChange(data);
    } catch (err) {
      setError(err?.message || "Erro ao carregar amigos.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  useEffect(() => {
    if (section !== "dm" || !selectedFriend?.id || !user?.id) return;
    let alive = true;
    setDmLoading(true);
    setError("");
    loadDirectMessages(user.id, selectedFriend.id)
      .then((list) => {
        if (alive) setMessages(list);
      })
      .catch((err) => {
        if (alive) setError(err?.message || "Erro ao carregar mensagens.");
      })
      .finally(() => {
        if (alive) setDmLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [section, selectedFriend?.id, user?.id]);

  async function handleAddFriend(e) {
    e.preventDefault();
    if (!user?.id) return;
    setError("");
    setStatus("");
    setBusy(true);
    try {
      const target = await sendFriendRequest(user.id, username);
      setStatus(`Pedido de amizade enviado para @${target.username}!`);
      setUsername("");
      await refresh();
    } catch (err) {
      setError(err?.message || "Não foi possível enviar o pedido.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRespond(friendshipId, accept) {
    setError("");
    try {
      await respondFriendRequest(friendshipId, accept);
      await refresh();
    } catch (err) {
      setError(err?.message || "Erro ao responder pedido.");
    }
  }

  async function handleRemove(friendshipId) {
    setError("");
    try {
      await removeFriendship(friendshipId);
      await refresh();
    } catch (err) {
      setError(err?.message || "Erro ao remover amigo.");
    }
  }

  const selectedId=section==="dm"?selectedFriend?.id:null;
  const chat=useConversation(user.id,selectedId,true,async()=>setMessages(await loadDirectMessages(user.id,selectedId)));
  useEffect(()=>{setDraft("");setMessages([])},[selectedId]);
  async function handleSendDm(e){
    e.preventDefault();
    const text=draft.trim();if(!text)return;
    setDraft("");
    if(!await chat.send(text))setDraft(d=>d||text);
  }

  if (section === "dm" && selectedFriend) {
    return (
      <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
        <div
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "20px 24px",
            display: "flex",
            flexDirection: "column",
            gap: 14,
          }}
        >
          {error && <div className="media-error">{error}</div>}
          {dmLoading ? (
            <div style={{ opacity: 0.65, fontSize: 13 }}>Carregando conversa...</div>
          ) : messages.length === 0 ? (
            <div style={{ padding: "32px 0", opacity: 0.7, fontSize: 13 }}>
              Nenhuma mensagem ainda. Mande um oi para <strong>{selectedFriend.name}</strong>!
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10, padding: "12px 0" }}>
              {messages.map((m) => {
                const isMe = m.senderId === user.id;
                const author = isMe ? user : selectedFriend;
                return (
                  <div
                    key={m.id}
                    style={{
                      display: "flex",
                      alignItems: "flex-end",
                      justifyContent: isMe ? "flex-end" : "flex-start",
                      gap: 8,
                    }}
                  >
                    {!isMe && (
                      <div
                        className="avatar"
                        style={{
                          width: 28,
                          height: 28,
                          fontSize: 11,
                          background: author.avatarBg || "#1d7bff",
                          overflow: "hidden",
                          flexShrink: 0,
                        }}
                      >
                        {author.avatarUrl ? (
                          <img
                            src={author.avatarUrl}
                            alt={author.name}
                            style={{ width: "100%", height: "100%", objectFit: "cover" }}
                          />
                        ) : (
                          author.avatarText || (author.name || "US").slice(0, 2).toUpperCase()
                        )}
                      </div>
                    )}
                    <div
                      style={{
                        maxWidth: "min(68%, 520px)",
                        padding: "9px 13px",
                        borderRadius: isMe ? "16px 16px 4px 16px" : "16px 16px 16px 4px",
                        background: isMe
                          ? "linear-gradient(135deg, rgba(0,210,106,0.22), rgba(0,168,84,0.16))"
                          : "var(--bg-elevated, #151b26)",
                        border: isMe
                          ? "1px solid rgba(0,210,106,0.38)"
                          : "1px solid var(--border, rgba(255,255,255,0.08))",
                        color: "var(--text-main, #f1f5f9)",
                        fontSize: 14,
                        lineHeight: 1.45,
                        boxShadow: "0 4px 14px rgba(0,0,0,0.16)",
                      }}
                    >
                      <ChatMessage chat={chat} msg={m} messages={messages} own={isMe}><MessageContent content={m.content}/></ChatMessage>
                      <div
                        style={{
                          marginTop: 4,
                          fontSize: 10,
                          color: isMe ? "rgba(134,239,172,0.75)" : "var(--text-muted, #94a3b8)",
                          textAlign: isMe ? "right" : "left",
                        }}
                      >
                        {m.timestamp}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <ChatBar chat={chat} messages={messages} setDraft={setDraft}/>
        <form
          onSubmit={handleSendDm}
          style={{
            padding: "12px 20px 18px",
            borderTop: "1px solid var(--border)",
            background: "var(--bg-main)",
          }}
        >
          <div
            style={{
              position: "relative",
              display: "flex",
              alignItems: "center",
              gap: 10,
              background: "var(--bg-input)",
              border: "1px solid var(--border)",
              borderRadius: 12,
              padding: "6px 6px 6px 14px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
            }}
          >
            {showPicker && (
              <MediaPicker
                onClose={() => setShowPicker(false)}
                onSelectEmoji={(em) => setDraft((d) => d + em)}
                onSelectSticker={async (id) => {
                  setShowPicker(false);
                  if (!selectedFriend?.id || !user?.id) return;
                  try {
                    const msg = await sendDirectMessage({
                      senderId: user.id,
                      receiverId: selectedFriend.id,
                      content: `[sticker:${id}]`,
                    });
                    if (msg) setMessages((prev) => [...prev, msg]);
                  } catch (err) {
                    setError(err?.message || "Erro ao enviar sticker.");
                  }
                }}
                onSelectGif={async (url) => {
                  setShowPicker(false);
                  if (!selectedFriend?.id || !user?.id) return;
                  try {
                    const msg = await sendDirectMessage({
                      senderId: user.id,
                      receiverId: selectedFriend.id,
                      content: `[img:${url}]`,
                    });
                    if (msg) setMessages((prev) => [...prev, msg]);
                  } catch (err) {
                    setError(err?.message || "Erro ao enviar GIF.");
                  }
                }}
              />
            )}
            <label
              className="icon-btn"
              title="Anexar imagem, áudio ou arquivo"
              style={{ cursor: "pointer", display: "grid", placeItems: "center", flexShrink: 0 }}
            >
              <Paperclip size={16} />
              <input
                type="file"
                accept="image/*,audio/*,video/*,.pdf,.zip,.doc,.docx,.txt"
                style={{ display: "none" }}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file || !selectedFriend?.id || !user?.id) return;
                  try {
                    setError("");
                    const token = await uploadMediaFile(file);
                    const msg = await sendDirectMessage({
                      senderId: user.id,
                      receiverId: selectedFriend.id,
                      content: token,
                    });
                    if (msg) setMessages((prev) => [...prev, msg]);
                  } catch (err) {
                    setError(err?.message || "Erro ao enviar arquivo.");
                  }
                }}
              />
            </label>
            <input
              placeholder={`Conversar com ${selectedFriend.name}...`}
              value={draft}
              onChange={(e) => {setDraft(e.target.value);chat.typing()}}
              style={{
                flex: 1,
                background: "transparent",
                border: "none",
                outline: "none",
                color: "var(--text)",
                fontSize: 14,
                minWidth: 0,
              }}
            />
            <button
              type="button"
              className="icon-btn"
              onClick={() => setShowPicker((v) => !v)}
              aria-label="GIFs, Stickers e Emojis"
              title="GIFs, Stickers e Emojis"
              style={{ flexShrink: 0 }}
            >
              <Smile size={16} />
            </button>
            <button
              type="submit"
              className="send-btn"
              disabled={!draft.trim()}
              aria-label="Enviar"
              style={{ flexShrink: 0 }}
            >
              <Send size={16} />
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div style={{ flex: 1, overflowY: "auto", padding: "24px 28px", display: "grid", gap: 20, alignContent: "start" }}>
      {error && <div className="media-error">{error}</div>}
      {status && <div style={{ fontSize: 13, color: "#00D26A", fontWeight: 700 }}>{status}</div>}

      {section === "add" && (
        <section style={{ maxWidth: 520, display: "grid", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <UserPlus size={18} color="#00D26A" />
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Adicionar amigo</h2>
          </div>
          <p style={{ margin: 0, fontSize: 13, opacity: 0.72 }}>
            Digite o <strong>@username</strong> do seu amigo para enviar um pedido de amizade.
          </p>
          <form onSubmit={handleAddFriend} style={{ display: "flex", gap: 8, marginTop: 4 }}>
            <input
              className="field-input"
              placeholder="ex: @alefy"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
            <button type="submit" className="btn-primary" disabled={busy}>
              {busy ? "Enviando..." : "Enviar pedido"}
            </button>
          </form>
          {suggestions.length>0&&<div style={{marginTop:18}}><p>Das suas comunidades</p>
            {suggestions.map(person=><button className="pill-btn" key={person.id} onClick={()=>setUsername(person.username)}>{person.display_name} · @{person.username}</button>)}
          </div>}
        </section>
      )}

      {section === "pending" && (
        <section style={{ display: "grid", gap: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Clock size={18} color="#FFD60A" />
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>
              Pedidos pendentes ({incoming.length + outgoing.length})
            </h2>
          </div>

          {incoming.length === 0 && outgoing.length === 0 ? (
            <div style={{ opacity: 0.65, fontSize: 13 }}>Nenhum pedido pendente no momento.</div>
          ) : (
            <div style={{ display: "grid", gap: 10 }}>
              {incoming.map((p) => (
                <div
                  key={p.friendshipId}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "12px 14px",
                    borderRadius: 12,
                    background: "rgba(255,255,255,0.04)",
                    border: "1px solid rgba(255,255,255,0.08)",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{p.name}</div>
                    <div style={{ fontSize: 12, opacity: 0.68 }}>@{p.handle} • Pedido recebido</div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button className="btn-primary" style={{ padding: "6px 12px", fontSize: 12 }} onClick={() => handleRespond(p.friendshipId, true)}>
                      <Check size={14} /> Aceitar
                    </button>
                    <button className="icon-btn" onClick={() => handleRespond(p.friendshipId, false)} aria-label="Recusar">
                      <X size={15} />
                    </button>
                  </div>
                </div>
              ))}
              {outgoing.map((p) => (
                <div
                  key={p.friendshipId}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "12px 14px",
                    borderRadius: 12,
                    background: "rgba(255,255,255,0.025)",
                    border: "1px solid rgba(255,255,255,0.06)",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{p.name}</div>
                    <div style={{ fontSize: 12, opacity: 0.65 }}>@{p.handle} • Pedido enviado</div>
                  </div>
                  <button className="pill-btn" style={{ fontSize: 11 }} onClick={() => handleRespond(p.friendshipId, false)}>
                    Cancelar
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {section === "all" && (
        <section style={{ display: "grid", gap: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Users size={18} color="#00D26A" />
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>
              Todos os amigos ({friends.length})
            </h2>
          </div>

          {loading ? (
            <div style={{ opacity: 0.65, fontSize: 13 }}>Carregando amigos...</div>
          ) : friends.length === 0 ? (
            <div
              style={{
                padding: 20,
                borderRadius: 12,
                background: "rgba(255,255,255,0.03)",
                border: "1px dashed rgba(255,255,255,0.12)",
                fontSize: 13,
                opacity: 0.75,
              }}
            >
              Você ainda não tem amigos adicionados. Use <strong>Adicionar amigo</strong> no menu lateral.
            </div>
          ) : (
            <div style={{ display: "grid", gap: 10 }}>
              {friends.map((f) => (
                <div
                  key={f.friendshipId}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "12px 14px",
                    borderRadius: 12,
                    background: "rgba(255,255,255,0.04)",
                    border: "1px solid rgba(255,255,255,0.08)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <div
                      className="avatar"
                      style={{ background: "#00D26A", overflow: "hidden", flexShrink: 0 }}
                    >
                      {f.avatarUrl ? (
                        <img
                          src={f.avatarUrl}
                          alt={f.name}
                          style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        />
                      ) : (
                        f.avatarText
                      )}
                      <span className={`status-dot ${presence[f.id]?.status || "offline"}`} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{f.name}</div>
                      <div style={{ fontSize: 12, opacity: 0.68 }}>
                        @{f.handle}{mutuals[f.id] ? " · "+mutuals[f.id]+" em comum" : ""}{f.customStatus ? ` • ${f.customStatus}` : ""}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      className="btn-primary"
                      style={{ padding: "6px 12px", fontSize: 12 }}
                      onClick={() => onSelectFriend && onSelectFriend(f)}
                    >
                      <MessageSquare size={14} /> Mensagem
                    </button>
                    <button
                      className="icon-btn"
                      title="Remover amigo"
                      onClick={() => handleRemove(f.friendshipId)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
