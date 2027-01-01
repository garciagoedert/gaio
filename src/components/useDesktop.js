import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { joinServer } from "../lib/gaioApi";

export default function useDesktop(user, servers, refresh, setView, homeIcon) {
  const [invite, setInvite] = useState("");
  const id = user?.id;
  useEffect(() => {
    const code = new URLSearchParams(location.search).get("convite");
    if (/^[a-f0-9]{8}$/i.test(code || "")) {
      setInvite(code);
      history.replaceState(null,"",location.pathname);
    }
    return window.gaioDesktop?.onInvite(setInvite);
  }, []);
  useEffect(() => {
    if (!id || !invite || !supabase) return;
    let cancelled = false;
    async function open() {
      const {data} = await supabase.from("servers").select("id,name,is_public").eq("invite_code",invite).maybeSingle();
      if (cancelled) return;
      setInvite("");
      if (!data) return alert("Convite indisponível. Confira seus convites no Gaio.");
      if (!window.gaioDesktop && confirm("Abrir este convite no Gaio Desktop? Cancele para continuar no navegador.")) {
        location.href="gaio://invite/"+invite;
        return;
      }
      if (!servers.some(s=>s.id===data.id && s.source==="supabase")) {
        if (!data.is_public) return alert("Aceite o convite privado na aba Convites.");
        if (!confirm("Entrar em "+data.name+"?")) return;
        await joinServer(data.id,id);
      }
      await refresh(id,data.id);
      setView("server");
    }
    open().catch(()=>{if(!cancelled) alert("Não foi possível abrir o convite.");});
    return ()=>{ cancelled=true; };
  },[id,invite]);
  const channels=servers.filter(s=>s.source==="supabase").flatMap(s=>s.channels.map(c=>c.id)).join(",");
  useEffect(()=>{
    const bridge=window.gaioDesktop;
    if(!id || !supabase || !/^[0-9a-f-]{36}$/i.test(id)) return;
    let lastReaction = -Infinity;
    function notify(kind) {
      bridge?.notify(kind);
      const now = performance.now();
      if (now-lastReaction < 2200 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      lastReaction = now;
      homeIcon.current?.animate([
        {transform:"none"},
        {transform:"translateY(-5px) rotate(-10deg) scale(1.07)",filter:"brightness(1.25)"},
        {transform:"rotate(7deg)"},
        {transform:"translateY(-2px) rotate(-4deg)"},
        {transform:"none"}
      ], {duration:720,easing:"ease-in-out"});
    }
    const ids=new Set(channels.split(","));
    const feed=supabase.channel("desktop-"+id).on("postgres_changes",
      {event:"INSERT",schema:"public",table:"messages"},({new:m})=>{
        if(m.author_id===id || !ids.has(m.channel_id)) return;
        const handle=user.tag || "@"+user.username;
        notify(m.content?.toLowerCase().includes(handle.toLowerCase())?"mention":"message");
      }).subscribe();
    // DMs may be absent from the Realtime publication.
    let stopped=false, cursor, timer;
    async function poll(){
      try {
        const {data}=await supabase.from("direct_messages").select("id").eq("receiver_id",id)
          .order("created_at",{ascending:false}).limit(1);
        if(!stopped && data){
          const next=data[0]?.id || null;
          if(next && cursor!==undefined && next!==cursor) notify("dm");
          cursor=next;
        }
      } finally { if(!stopped) timer=setTimeout(poll,20000); }
    }
    poll();
    return ()=>{ stopped=true;clearTimeout(timer);supabase.removeChannel(feed);bridge?.clear(); };
  },[id,channels,user?.tag,homeIcon]);
}
