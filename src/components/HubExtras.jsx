import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

export function useAlerts(id, hub, player) {
  const enabled = hub.data.alerts === true;
  const channels = JSON.stringify((hub.data.following || []).slice(0, 100));
  const releases = JSON.stringify(hub.data.releases || []);
  const [problem, report] = useState("");
  useEffect(() => {
    report("");
    if (!enabled || !id || !supabase) return;
    if (!window.Notification || Notification.permission !== "granted") {
      report("Permita as notificações no navegador.");
      return;
    }
    let alive = true,
      busy = false;
    const names = JSON.parse(channels);
    function notify(tag, title, body, open) {
      if (!alive) return;
      const key = "gaio.alert." + id + "." + tag;
      if (localStorage.getItem(key) === body) return;
      const n = new Notification(title, { body, tag: key });
      localStorage.setItem(key, body);
      n.onclick = () => {
        window.focus();
        open?.();
        n.close();
      };
    }
    async function check() {
      if (busy || !alive || !navigator.onLine) return;
      busy = true;
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!alive || session?.user.id !== id) return;
        const today = new Date().toISOString().slice(0, 10);
        for (const game of JSON.parse(releases)) {
          if (new Date(game.release).toISOString().slice(0, 10) === today)
            notify(
              "release." + game.key,
              "Lançamento previsto para hoje",
              game.title,
            );
        }
        const { data: events } = await supabase
          .from("hub_posts")
          .select("id,author,details,hub_replies(author,kind)")
          .in("kind", ["event", "watch"])
          .order("created_at", { ascending: false })
          .limit(100);
        for (const event of events || []) {
          const t = Date.parse(event.details.when);
          if (
            t > Date.now() &&
            t - Date.now() <= 900000 &&
            (event.author === id ||
              event.hub_replies.some(
                (r) => r.author === id && r.kind === "join",
              ))
          ) {
            notify(
              "event." + event.id,
              "Gaio · Agenda",
              "Seu evento começa às " +
                new Date(t).toLocaleTimeString("pt-BR", {
                  hour: "2-digit",
                  minute: "2-digit",
                }),
            );
          }
        }
        if (names.length && alive) {
          const r = await fetch("/api/games/streams", {
            method: "POST",
            headers: {
              Authorization: "Bearer " + session.access_token,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ names }),
          });
          if (!r.ok) throw Error();
          for (const stream of (await r.json()).streams) {
            notify(
              "stream." + stream.id,
              "Gaio · Twitch",
              stream.name + " está ao vivo",
              () => {
                if (alive) player.playTwitch(stream, "alert");
              },
            );
          }
        }
        if (alive) report("");
      } catch {
        if (alive) report("Não foi possível atualizar os alertas agora.");
      } finally {
        busy = false;
      }
    }
    check();
    const timer = setInterval(check, 300000);
    window.addEventListener("online", check);
    return () => {
      alive = false;
      clearInterval(timer);
      window.removeEventListener("online", check);
    };
  }, [enabled, channels, releases, id]);
  return problem;
}
export function AlertSettings({ hub }) {
  const [info, set] = useState("");
  async function change() {
    if (hub.data.alerts) {
      hub.update({ alerts: false });
      set("");
      return;
    }
    try {
      if (
        !window.Notification ||
        (await Notification.requestPermission()) !== "granted"
      )
        return set("O navegador não liberou as notificações.");
      set("");
      hub.update({ alerts: true });
    } catch {
      set("Notificações indisponíveis neste navegador.");
    }
  }
  return (
    <>
      <h3>Alertas em segundo plano</h3>
      <small>
        Com o Gaio aberto, você recebe avisos de eventos
        confirmados, os lançamentos acompanhados e até 100 canais seguidos da
        Twitch. A consulta ocorre a cada 5 minutos. O navegador pode suspender abas inativas.
      </small>
      <button aria-pressed={!!hub.data.alerts} onClick={change}>
        {hub.data.alerts
          ? "Desativar alertas"
          : "Ativar alertas neste dispositivo"}
      </button>
      {(info || hub.alertProblem) && <small>{info || hub.alertProblem}</small>}
    </>
  );
}

export function useCallHistory(id, connected) {
  useEffect(() => {
    if (!id || !connected) return;
    let last = Date.now();
    function save() {
      const now = Date.now();
      try {
        const key = "gaio.voice." + id + "." + new Date(last).getFullYear();
        const elapsed = Math.min(90000, Math.max(0, now - last));
        localStorage.setItem(
          key,
          String(Number(localStorage.getItem(key) || 0) + elapsed),
        );
      } catch {}
      last = now;
    }
    const timer = setInterval(save, 30000);
    window.addEventListener("pagehide", save);
    return () => {
      save();
      clearInterval(timer);
      window.removeEventListener("pagehide", save);
    };
  }, [id, connected]);
}

export function Annual({ user }) {
  const current = new Date().getFullYear();
  const [year, select] = useState(current - 1);
  const [stats, show] = useState(null);
  useEffect(() => {
    let active = true;
    show(null);
    const from = new Date(year, 0, 1).toISOString(),
      to = new Date(year + 1, 0, 1).toISOString();
    const count = (table, field) =>
      supabase
        .from(table)
        .select("*", { head: true, count: "exact" })
        .eq(field, user.id)
        .gte("created_at", from)
        .lt("created_at", to);
    Promise.all([
      count("hub_posts", "author"),
      count("direct_messages", "sender_id"),
      count("game_reviews", "user_id"),
      count("hub_replies", "author").eq("kind", "comment"),
      supabase
        .from("friendships")
        .select("*", { head: true, count: "exact" })
        .eq("status", "accepted")
        .or("requester_id.eq." + user.id + ",addressee_id.eq." + user.id)
        .gte("created_at", from)
        .lt("created_at", to),
    ])
      .then((results) => {
        if (active)
          show(results.map((r) => (r.error ? "—" : (r.count ?? "—"))));
      })
      .catch(() => {
        if (active) show([]);
      });
    return () => {
      active = false;
    };
  }, [year, user.id]);
  const minutes = Math.floor(
    Number(localStorage.getItem("gaio.voice." + user.id + "." + year) || 0) /
      60000,
  );
  return (
    <section
      className="hub-card"
      style={{
        background: "linear-gradient(130deg,#143369,#2d2058)",
        color: "white",
      }}
    >
      <div className="hub-row">
        <h3 style={{ flex: 1 }}>Sua retrospectiva</h3>
        <select
          style={{ background: "#172349" }}
          aria-label="Ano"
          value={year}
          onChange={(e) => select(+e.target.value)}
        >
          {[current, current - 1, current - 2].map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </div>
      {!stats ? (
        "Carregando…"
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))",
            gap: 14,
          }}
        >
          {[
            "Publicações",
            "DMs enviadas",
            "Jogos avaliados",
            "Comentários",
            "Amizades iniciadas",
            "Minutos em voz",
          ].map((label, i) => (
            <div key={label}>
              <strong
                style={{ display: "block", fontSize: 28, color: "#81ffc4" }}
              >
                {i === 5 ? minutes : (stats[i] ?? "—")}
              </strong>
              {label}
            </div>
          ))}
        </div>
      )}
      <small style={{ color: "#d8dcff" }}>
        Só você vê este resumo. Inclui registros ainda visíveis e amizades
        atuais pelo ano do pedido. Voz contabilizada neste dispositivo desde a
        atualização. Traço indica dado indisponível.
      </small>
    </section>
  );
}
