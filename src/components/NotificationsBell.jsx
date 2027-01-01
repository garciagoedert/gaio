"use client";

import { useEffect, useState, useRef } from "react";
import { Bell, CheckCheck, MessageSquare, AtSign } from "lucide-react";
import { supabase, isSupabaseConfigured } from "../lib/supabase";
import {
  loadNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from "../lib/gaioApi";

export default function NotificationsBell({ userId, onOpenNotification }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const boxRef = useRef(null);

  const unreadCount = items.filter((n) => !n.is_read).length;

  useEffect(() => {
    if (!userId || !isSupabaseConfigured || !supabase) return;
    let active = true;

    loadNotifications(userId)
      .then((rows) => {
        if (active) setItems(rows || []);
      })
      .catch(() => {});

    const channel = supabase
      .channel(`notifications:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const row = payload.new;
          if (!row) return;
          setItems((prev) => [row, ...prev.filter((i) => i.id !== row.id)].slice(0, 40));
          if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted" && document.hidden) {
            try {
              new Notification(row.title, { body: row.body || "" });
            } catch {}
          }
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [userId]);

  useEffect(() => {
    function handleOutside(e) {
      if (open && boxRef.current && !boxRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  async function handleSelect(n) {
    if (!n.is_read) {
      setItems((prev) => prev.map((i) => (i.id === n.id ? { ...i, is_read: true } : i)));
      markNotificationRead(n.id).catch(() => {});
    }
    setOpen(false);
    if (onOpenNotification) onOpenNotification(n);
  }

  async function handleMarkAll() {
    setItems((prev) => prev.map((i) => ({ ...i, is_read: true })));
    markAllNotificationsRead(userId).catch(() => {});
  }

  return (
    <div ref={boxRef} style={{ position: "relative" }}>
      <button
        type="button"
        className="icon-btn"
        title="Notificações"
        onClick={() => setOpen((v) => !v)}
        style={{ position: "relative" }}
      >
        <Bell size={17} />
        {unreadCount > 0 && (
          <span
            style={{
              position: "absolute",
              top: 2,
              right: 2,
              minWidth: 15,
              height: 15,
              borderRadius: 999,
              padding: "0 4px",
              background: "#ef4444",
              color: "#fff",
              fontSize: 9,
              fontWeight: 900,
              display: "grid",
              placeItems: "center",
              lineHeight: 1,
            }}
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          style={{
            position: "absolute",
            top: "calc(100% + 8px)",
            right: 0,
            width: 320,
            maxHeight: 420,
            overflowY: "auto",
            background: "var(--bg-elevated, #121722)",
            border: "1px solid var(--border, rgba(255,255,255,0.12))",
            borderRadius: 14,
            boxShadow: "0 18px 48px rgba(0,0,0,0.5)",
            zIndex: 80,
            padding: 10,
            display: "grid",
            gap: 8,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "2px 4px" }}>
            <strong style={{ fontSize: 13 }}>Notificações</strong>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAll}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#4ade80",
                  fontSize: 11,
                  fontWeight: 700,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  cursor: "pointer",
                }}
              >
                <CheckCheck size={13} /> Marcar todas
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <div style={{ padding: "22px 10px", textAlign: "center", fontSize: 12, opacity: 0.65 }}>
              Nenhuma notificação por enquanto.
            </div>
          ) : (
            items.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => handleSelect(n)}
                style={{
                  textAlign: "left",
                  display: "flex",
                  gap: 10,
                  alignItems: "flex-start",
                  padding: "9px 10px",
                  borderRadius: 10,
                  border: n.is_read ? "1px solid transparent" : "1px solid rgba(74,222,128,0.28)",
                  background: n.is_read ? "rgba(255,255,255,0.02)" : "rgba(0,210,106,0.08)",
                  color: "inherit",
                  cursor: "pointer",
                }}
              >
                <div
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 8,
                    display: "grid",
                    placeItems: "center",
                    flexShrink: 0,
                    background: n.type === "mention" ? "rgba(168,85,247,0.2)" : "rgba(29,123,255,0.2)",
                    color: n.type === "mention" ? "#d8b4fe" : "#93c5fd",
                  }}
                >
                  {n.type === "mention" ? <AtSign size={14} /> : <MessageSquare size={14} />}
                </div>
                <div style={{ display: "grid", gap: 2, minWidth: 0 }}>
                  <div style={{ fontSize: 12, fontWeight: 700 }}>{n.title}</div>
                  {n.body && (
                    <div
                      style={{
                        fontSize: 11,
                        color: "var(--text-muted, #94a3b8)",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {n.body}
                    </div>
                  )}
                </div>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
