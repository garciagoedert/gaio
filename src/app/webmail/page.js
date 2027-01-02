"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Mail,
  Inbox,
  Send,
  FileEdit,
  Archive,
  Trash2,
  Star,
  Search,
  Plus,
  ArrowLeft,
  Lock,
  RefreshCw,
  Info,
  X,
} from "lucide-react";
import {
  loadWebmailMessages,
  createWebmailMessage,
  updateWebmailMessage,
  deleteWebmailMessage,
} from "../../lib/gaioApi";
import { supabase } from "../../lib/supabase";
import { HomeMascot } from "../../components/Mascots";

const DARK = {
  rail: "#090e12",
  sidebar: "#10171d",
  main: "#141c24",
  elevated: "#1b242e",
  input: "#0d1318",
  border: "#23303d",
  blue: "#1d7bff",
  blueSoft: "rgba(29, 123, 255, 0.16)",
  green: "#00d26a",
  yellow: "#ffd60a",
  danger: "#f24848",
  dangerSoft: "rgba(242, 72, 72, 0.16)",
  text: "#f2f5f8",
  soft: "#b6c2ce",
  muted: "#788796",
};

const DEFAULT_MAILBOXES = [
  "paulo@gaio.app",
  "contato@gaio.app",
  "suporte@gaio.app",
  "financeiro@gaio.app",
  "oi@gaio.app",
];

const FOLDERS = [
  { id: "inbox", label: "Caixa de entrada", icon: Inbox },
  { id: "sent", label: "Enviados", icon: Send },
  { id: "drafts", label: "Rascunhos", icon: FileEdit },
  { id: "archive", label: "Arquivo", icon: Archive },
  { id: "trash", label: "Lixeira", icon: Trash2 },
];

function btnStyle(variant = "default", extra = {}) {
  const base = {
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    padding: "8px 13px",
    borderRadius: 999,
    border: `1px solid ${DARK.border}`,
    background: DARK.input,
    color: DARK.text,
    fontSize: 12,
    fontWeight: 700,
    cursor: "pointer",
    textDecoration: "none",
  };
  if (variant === "primary") {
    return { ...base, background: DARK.blue, borderColor: DARK.blue, color: "#fff", ...extra };
  }
  if (variant === "danger") {
    return { ...base, background: DARK.dangerSoft, borderColor: `${DARK.danger}55`, color: DARK.danger, ...extra };
  }
  return { ...base, ...extra };
}

export default function WebmailPage() {
  const [authState, setAuthState] = useState("checking");
  const [customMailboxes, setCustomMailboxes] = useState(DEFAULT_MAILBOXES);
  const MAILBOXES = ["all", ...customMailboxes];

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("gaio_custom_mailboxes") || "null");
      if (Array.isArray(saved) && saved.length > 0) setCustomMailboxes([...new Set([...DEFAULT_MAILBOXES,...saved])]);
    } catch {
      // ignore
    }
  }, []);
  const [folder, setFolder] = useState("inbox");
  const [mailbox, setMailbox] = useState("all");
  const [messages, setMessages] = useState([]);
  const [tableReady, setTableReady] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [composing, setComposing] = useState(false);
  const [draft, setDraft] = useState({
    from_address: "contato@gaio.app",
    to_address: "",
    cc_address: "",
    subject: "",
    body: "",
  });

  const sequence = useRef(0);
  async function mailHeaders() {
    const { data } = await supabase.auth.getSession();
    return { Authorization: "Bearer "+data.session.access_token, "Content-Type":"application/json" };
  }

  async function refresh(nextFolder = folder, nextMailbox = mailbox) {
    const ticket = ++sequence.current;
    setLoading(true);
    setError("");
    try {
      if (nextFolder === "inbox") {
        try {
          let cursor = "";
          do {
            const response = await fetch("/api/webmail/sync?after="+encodeURIComponent(cursor),
              { method:"POST", headers:await mailHeaders() });
            const result = await response.json();
            if (!response.ok) throw Error(result.error);
            if (!result.more || ticket !== sequence.current) break;
            cursor = result.next;
            await new Promise(resolve=>setTimeout(resolve,650));
          } while (ticket === sequence.current);
        } catch (err) {
          if (ticket === sequence.current) setError(err.message || "Erro de sincronização");
        }
      }
      const res = await loadWebmailMessages(nextFolder, nextMailbox);
      if (ticket !== sequence.current) return;
      setMessages(res.messages);
      setTableReady(res.tableReady);
      if (res.messages.length > 0 && !res.messages.some((m) => m.id === selectedId)) {
        setSelectedId(res.messages[0].id);
      } else if (res.messages.length === 0) {
        setSelectedId(null);
      }
    } catch (err) {
      setError(err?.message || "Erro ao carregar mensagens.");
    } finally {
      if (ticket === sequence.current) setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    async function checkAccess() {
      try {
        const { data: userData } = await supabase.auth.getUser();
        const user = userData?.user;
        if (!user) {
          if (active) setAuthState("denied");
          return;
        }
        const { data: profile, error: pErr } = await supabase
          .from("profiles")
          .select("is_platform_admin")
          .eq("id", user.id)
          .single();

        if (pErr || !profile?.is_platform_admin) {
          if (active) setAuthState("denied");
          return;
        }
        if (active) {
          setAuthState("authorized");
          refresh("inbox", "all");
        }
      } catch {
        if (active) setAuthState("denied");
      }
    }
    checkAccess();
    return () => {
      active = false;
    };
  }, []);

  const visibleMessages = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter(
      (m) =>
        (m.subject || "").toLowerCase().includes(q) ||
        (m.from_address || "").toLowerCase().includes(q) ||
        (m.to_address || "").toLowerCase().includes(q) ||
        (m.body || "").toLowerCase().includes(q)
    );
  }, [messages, query]);

  const selected = useMemo(
    () => visibleMessages.find((m) => m.id === selectedId) || null,
    [visibleMessages, selectedId]
  );

  async function handleSend(targetFolder = "sent") {
    setError("");
    if (targetFolder === "sent" && !draft.to_address.trim()) {
      setError("Informe o destinatário.");
      return;
    }
    try {
      if (targetFolder === "sent") {
        const sendRes = await fetch("/api/webmail/send", {
          method: "POST",
          headers: await mailHeaders(),
          body: JSON.stringify({
            from: draft.from_address,
            to: draft.to_address.trim(),
            subject: draft.subject || "(Sem assunto)",
            text: draft.body || "",
          }),
        });
        const sendData = await sendRes.json().catch(() => ({}));
        if (!sendRes.ok) {
          throw new Error(sendData?.error || "Falha ao enviar e-mail via Resend.");
        }
      }
      const created = await createWebmailMessage({
        folder: targetFolder,
        mailbox: draft.from_address,
        from_address: draft.from_address,
        to_address: draft.to_address.trim() || "(Rascunho)",
        cc_address: draft.cc_address,
        subject: draft.subject,
        body: draft.body,
      });
      setComposing(false);
      setDraft({
        from_address: draft.from_address,
        to_address: "",
        cc_address: "",
        subject: "",
        body: "",
      });
      setFolder(targetFolder);
      setSelectedId(created.id);
      refresh(targetFolder, mailbox);
    } catch (err) {
      setError(
        err?.message ||
          "Execute supabase/migration_v7_admin_payments_webmail.sql no Supabase para salvar mensagens."
      );
    }
  }

  async function handleMove(id, nextFolder) {
    try {
      await updateWebmailMessage(id, { folder: nextFolder });
      setMessages((prev) => prev.filter((m) => m.id !== id));
      if (selectedId === id) setSelectedId(null);
    } catch (err) {
      setError(err?.message || "Erro ao mover mensagem.");
    }
  }

  async function handleStar(msg) {
    try {
      const updated = await updateWebmailMessage(msg.id, { is_starred: !msg.is_starred });
      setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, ...updated } : m)));
    } catch (err) {
      setError(err?.message || "Erro ao atualizar estrela.");
    }
  }

  async function handleDeleteForever(id) {
    try {
      await deleteWebmailMessage(id);
      setMessages((prev) => prev.filter((m) => m.id !== id));
      if (selectedId === id) setSelectedId(null);
    } catch (err) {
      setError(err?.message || "Erro ao excluir mensagem.");
    }
  }

  if (authState === "checking") {
    return (
      <div
        data-theme="dark"
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: DARK.rail,
          color: DARK.soft,
        }}
      >
        <div style={{ display: "grid", justifyItems: "center", gap: 12 }}>
          <HomeMascot />
          <span style={{ fontSize: 13 }}>Abrindo Webmail @gaio.app...</span>
        </div>
      </div>
    );
  }

  if (authState === "denied") {
    return (
      <div
        data-theme="dark"
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: DARK.rail,
          color: DARK.text,
          padding: 24,
        }}
      >
        <div
          style={{
            maxWidth: 420,
            width: "100%",
            padding: 32,
            borderRadius: 16,
            background: DARK.elevated,
            border: `1px solid ${DARK.border}`,
            display: "grid",
            gap: 14,
            textAlign: "center",
            justifyItems: "center",
          }}
        >
          <Lock size={26} color={DARK.danger} />
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 900 }}>Acesso restrito</h1>
          <p style={{ margin: 0, fontSize: 13, color: DARK.muted }}>
            O Webmail @gaio.app está disponível apenas para administradores.
          </p>
          <Link href="/" style={btnStyle("primary")}>
            <ArrowLeft size={14} /> Voltar ao app
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div
      data-theme="dark"
      style={{
        minHeight: "100vh",
        height: "100vh",
        overflow: "hidden",
        display: "grid",
        gridTemplateColumns: "232px 320px minmax(0, 1fr)",
        background: DARK.main,
        color: DARK.text,
      }}
    >
      {/* Sidebar */}
      <aside
        style={{
          background: DARK.sidebar,
          borderRight: `1px solid ${DARK.border}`,
          padding: "18px 12px",
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "2px 6px 6px" }}>
          <div style={{ width: 34, height: 34, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", transform: "scale(0.62)", transformOrigin: "center" }}>
            <HomeMascot />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 900, fontSize: 14, lineHeight: 1.2 }}>Gaio Mail</div>
            <div style={{ fontSize: 11, color: DARK.muted, lineHeight: 1.3 }}>@gaio.app</div>
          </div>
        </div>

        <button
          style={btnStyle("primary", { justifyContent: "center", padding: "10px 14px" })}
          onClick={() => setComposing(true)}
        >
          <Plus size={14} /> Novo e-mail
        </button>

        <div style={{ position: "relative", display: "grid" }}>
          <select
            value={mailbox}
            onChange={(e) => {
              setMailbox(e.target.value);
              refresh(folder, e.target.value);
            }}
            style={{
              width: "100%",
              appearance: "none",
              WebkitAppearance: "none",
              background: DARK.input,
              border: `1px solid ${DARK.border}`,
              borderRadius: 10,
              padding: "8px 32px 8px 12px",
              color: DARK.text,
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
          {MAILBOXES.map((mb) => (
            <option key={mb} value={mb}>
              {mb === "all" ? "Todas as caixas" : mb}
            </option>
          ))}
          </select>
          <svg
            viewBox="0 0 16 16"
            width="14"
            height="14"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{
              position: "absolute",
              right: 11,
              top: "50%",
              transform: "translateY(-50%)",
              pointerEvents: "none",
              color: DARK.muted,
            }}
          >
            <path d="M4 6l4 4 4-4" />
          </svg>
        </div>

        <nav style={{ display: "grid", gap: 4 }}>
          {FOLDERS.map((f) => {
            const Icon = f.icon;
            const active = folder === f.id;
            return (
              <button
                key={f.id}
                onClick={() => {
                  setFolder(f.id);
                  refresh(f.id, mailbox);
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "9px 10px",
                  borderRadius: 10,
                  border: active ? `1px solid ${DARK.blue}55` : "1px solid transparent",
                  background: active ? DARK.blueSoft : "transparent",
                  color: active ? DARK.text : DARK.soft,
                  fontSize: 13,
                  fontWeight: active ? 800 : 600,
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                <Icon size={15} color={active ? DARK.blue : DARK.muted} />
                {f.label}
              </button>
            );
          })}
        </nav>

        <div style={{ marginTop: "auto", display: "grid", gap: 8 }}>
          <Link href="/admin" style={btnStyle("default", { justifyContent: "center" })}>
            <ArrowLeft size={13} /> Voltar ao Admin
          </Link>
        </div>
      </aside>

      {/* Message List */}
      <section
        style={{
          borderRight: `1px solid ${DARK.border}`,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          background: DARK.main,
        }}
      >
        <div
          style={{
            padding: 12,
            borderBottom: `1px solid ${DARK.border}`,
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: DARK.input,
              border: `1px solid ${DARK.border}`,
              borderRadius: 10,
              padding: "7px 10px",
              flex: 1,
            }}
          >
            <Search size={14} color={DARK.muted} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar e-mails..."
              style={{
                background: "transparent",
                border: "none",
                outline: "none",
                color: DARK.text,
                fontSize: 12,
                width: "100%",
              }}
            />
          </div>
          <button style={btnStyle("default", { padding: 8 })} onClick={() => refresh()}>
            <RefreshCw size={13} />
          </button>
        </div>

        <div style={{ overflowY: "auto", flex: 1 }}>
          {loading ? (
            <div style={{ padding: 18, fontSize: 12, color: DARK.muted }}>Carregando...</div>
          ) : visibleMessages.length === 0 ? (
            <div style={{ padding: 24, textAlign: "center", fontSize: 12, color: DARK.muted }}>
              Nenhuma mensagem nesta pasta.
            </div>
          ) : (
            visibleMessages.map((m) => {
              const active = m.id === selectedId;
              return (
                <button
                  key={m.id}
                  onClick={() => setSelectedId(m.id)}
                  style={{
                    width: "100%",
                    textAlign: "left",
                    padding: "13px 14px",
                    border: "none",
                    borderBottom: `1px solid ${DARK.border}`,
                    background: active ? DARK.blueSoft : "transparent",
                    cursor: "pointer",
                    display: "grid",
                    gap: 4,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                    <strong style={{ fontSize: 12, color: DARK.text, truncate: "ellipsis" }}>
                      {folder === "sent" ? m.to_address : m.from_address}
                    </strong>
                    <span style={{ fontSize: 10, color: DARK.muted }}>
                      {new Date(m.created_at).toLocaleDateString("pt-BR")}
                    </span>
                  </div>
                  <div style={{ fontSize: 13, fontWeight: m.is_read ? 600 : 800, color: DARK.text }}>
                    {m.subject}
                  </div>
                  <div
                    style={{
                      fontSize: 11,
                      color: DARK.muted,
                      overflow: "hidden",
                      whiteSpace: "nowrap",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {m.body || "(Sem conteúdo)"}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </section>

      {/* Reading Pane */}
      <main style={{ overflowY: "auto", padding: 24, display: "grid", alignContent: "start", gap: 16 }}>
        {!tableReady && (
          <div
            style={{
              display: "flex",
              gap: 10,
              padding: "12px 14px",
              borderRadius: 12,
              background: DARK.blueSoft,
              border: `1px solid ${DARK.blue}44`,
              fontSize: 12,
              color: DARK.soft,
              lineHeight: 1.5,
            }}
          >
            <Info size={16} color={DARK.blue} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Configuração inicial:</strong> execute{" "}
              <code>supabase/migration_v7_admin_payments_webmail.sql</code> no Supabase para ativar o
              armazenamento. Para envio/recebimento SMTP real em <strong>@gaio.app</strong>, também
              precisaremos configurar os registros MX/SPF/DKIM no DNS da Hostinger.
            </div>
          </div>
        )}

        {error && (
          <div
            style={{
              padding: "10px 12px",
              borderRadius: 10,
              background: DARK.dangerSoft,
              border: `1px solid ${DARK.danger}55`,
              color: "#ffb4b4",
              fontSize: 12,
            }}
          >
            {error}
          </div>
        )}

        {selected ? (
          <article
            style={{
              background: DARK.elevated,
              border: `1px solid ${DARK.border}`,
              borderRadius: 16,
              padding: 24,
              display: "grid",
              gap: 16,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
              <h1 style={{ margin: 0, fontSize: 20, fontWeight: 900 }}>{selected.subject}</h1>
              <div style={{ display: "flex", gap: 6 }}>
                <button style={btnStyle()} onClick={() => handleStar(selected)}>
                  <Star
                    size={13}
                    color={selected.is_starred ? DARK.yellow : DARK.muted}
                    fill={selected.is_starred ? DARK.yellow : "none"}
                  />
                </button>
                {folder !== "archive" && (
                  <button style={btnStyle()} onClick={() => handleMove(selected.id, "archive")}>
                    <Archive size={13} /> Arquivar
                  </button>
                )}
                {folder !== "trash" ? (
                  <button style={btnStyle("danger")} onClick={() => handleMove(selected.id, "trash")}>
                    <Trash2 size={13} /> Lixeira
                  </button>
                ) : (
                  <button style={btnStyle("danger")} onClick={() => handleDeleteForever(selected.id)}>
                    <Trash2 size={13} /> Excluir
                  </button>
                )}
              </div>
            </div>

            <div style={{ fontSize: 12, color: DARK.soft, display: "grid", gap: 3 }}>
              <div>
                <strong>De:</strong> {selected.from_address}
              </div>
              <div>
                <strong>Para:</strong> {selected.to_address}
              </div>
              <div>
                <strong>Data:</strong> {new Date(selected.created_at).toLocaleString("pt-BR")}
              </div>
            </div>

            <div
              style={{
                borderTop: `1px solid ${DARK.border}`,
                paddingTop: 16,
                fontSize: 14,
                lineHeight: 1.65,
                whiteSpace: "pre-wrap",
                color: DARK.text,
              }}
            >
              {selected.body}
            </div>
          </article>
        ) : (
          <div
            style={{
              padding: 48,
              borderRadius: 16,
              background: DARK.elevated,
              border: `1px dashed ${DARK.border}`,
              textAlign: "center",
              display: "grid",
              justifyItems: "center",
              gap: 10,
            }}
          >
            <Mail size={28} color={DARK.muted} />
            <div style={{ fontSize: 14, fontWeight: 700, color: DARK.soft }}>
              Selecione uma mensagem ou escreva um novo e-mail
            </div>
            <button style={btnStyle("primary")} onClick={() => setComposing(true)}>
              <Plus size={14} /> Novo e-mail
            </button>
          </div>
        )}
      </main>

      {/* Compose Modal */}
      {composing && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.65)",
            display: "grid",
            placeItems: "center",
            padding: 20,
            zIndex: 50,
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 560,
              background: DARK.elevated,
              border: `1px solid ${DARK.border}`,
              borderRadius: 16,
              padding: 20,
              display: "grid",
              gap: 12,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong style={{ fontSize: 16 }}>Novo e-mail @gaio.app</strong>
              <button style={btnStyle("default", { padding: 6 })} onClick={() => setComposing(false)}>
                <X size={14} />
              </button>
            </div>

            <select
              value={draft.from_address}
              onChange={(e) => setDraft((d) => ({ ...d, from_address: e.target.value }))}
              style={{
                background: DARK.input,
                border: `1px solid ${DARK.border}`,
                borderRadius: 10,
                padding: "9px 11px",
                color: DARK.text,
              }}
            >
              {MAILBOXES.filter((m) => m !== "all").map((mb) => (
                <option key={mb} value={mb}>
                  De: {mb}
                </option>
              ))}
            </select>

            <input
              placeholder="Para (ex.: usuario@email.com)"
              value={draft.to_address}
              onChange={(e) => setDraft((d) => ({ ...d, to_address: e.target.value }))}
              style={{
                background: DARK.input,
                border: `1px solid ${DARK.border}`,
                borderRadius: 10,
                padding: "9px 11px",
                color: DARK.text,
              }}
            />

            <input
              placeholder="Assunto"
              value={draft.subject}
              onChange={(e) => setDraft((d) => ({ ...d, subject: e.target.value }))}
              style={{
                background: DARK.input,
                border: `1px solid ${DARK.border}`,
                borderRadius: 10,
                padding: "9px 11px",
                color: DARK.text,
              }}
            />

            <textarea
              rows={8}
              placeholder="Escreva sua mensagem..."
              value={draft.body}
              onChange={(e) => setDraft((d) => ({ ...d, body: e.target.value }))}
              style={{
                background: DARK.input,
                border: `1px solid ${DARK.border}`,
                borderRadius: 10,
                padding: "10px 11px",
                color: DARK.text,
                fontFamily: "inherit",
                resize: "vertical",
              }}
            />

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button style={btnStyle()} onClick={() => handleSend("drafts")}>
                Salvar rascunho
              </button>
              <button style={btnStyle("primary")} onClick={() => handleSend("sent")}>
                <Send size={13} /> Registrar envio
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
