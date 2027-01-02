import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

export default function useRooms(server, connected, enabled) {
  const [list, set] = useState([]);
  useEffect(() => {
    set([]);
    if (!enabled || server.source !== "supabase" || !supabase) return;
    let live = true;
    async function refresh() {
      if (document.hidden) return;
      const { data } = await supabase
        .from("hub_rooms")
        .select("server_id,room,title,touched")
        .eq("server_id", server.id)
        .gt("touched", new Date(Date.now() - 150000).toISOString());
      if (!live || !data) return;
      const rooms = new Map();
      for (const r of data) {
        if (server.channels.some((c) => c.id === r.room)) continue;
        const item = rooms.get(r.room) || {
          id: r.room,
          serverId: r.server_id,
          name: r.title,
          type: "voice",
          temporary: true,
          category: "TEMPORÁRIAS",
          count: 0,
        };
        item.count++;
        rooms.set(r.room, item);
      }
      set([...rooms.values()]);
    }
    refresh();
    const t = setInterval(refresh, 20000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      live = false;
      clearInterval(t);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [server.id, server.source, enabled, connected?.id]);
  const own = connected?.serverId === server.id ? connected : null;
  return [
    ...list.filter((x) => x.serverId === server.id && x.id !== own?.id),
    ...(own ? [own] : []),
  ];
}
