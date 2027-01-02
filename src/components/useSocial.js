import { useEffect, useRef, useState } from "react";
import { useActivity } from "./Activity";
import { supabase } from "../lib/supabase";
import { loadFriendships } from "../lib/gaioApi";

export const labels = { online:"Online", idle:"Ausente", dnd:"Não perturbe", gaming:"Jogando", offline:"Offline" };
const ttl = 110000;

export function summarize(rows, now) {
  const live = {};
  for (const row of rows) {
    if (row.state === "offline" || now - row.at >= ttl) continue;
    const old = live[row.user_id];
    const status = old && old.at > row.at ? old.status : row.state;
    const entry = live[row.user_id] = { ...old, status, call: !!(old?.call || row.in_call), at: Math.max(old?.at || 0, row.at) };
    if (row.game && (!entry.game || entry.gameAt < row.at)) {
      Object.assign(entry,{game:row.game,game_since:row.game_since,steam:row.steam,gameAt:row.at});
    }
    if (row.track && (!entry.track || entry.trackAt < row.at)) {
      Object.assign(entry,{track:row.track,trackAt:row.at});
    }
  }
  return live;
}

async function roster(server) {
  const rows = [];
  for (let start = 0; ; start += 500) {
    const { data, error } = await supabase.from("members")
      .select("user_id,role:role_id(name,color,position,server_id),profile:user_id(id,username,display_name,avatar_url,custom_status,bio)")
      .eq("server_id",server.id).order("user_id").range(start,start+499);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 500) break;
  }
  if (server.ownerId && !rows.some(r=>r.user_id===server.ownerId)) {
    const { data } = await supabase.from("profiles").select("id,username,display_name,avatar_url,custom_status,bio").eq("id",server.ownerId).maybeSingle();
    if (data) rows.push({ profile:data });
  }
  return rows.filter(r=>r.profile).map(({profile:p,role})=>{
    const owner = p.id === server.ownerId;
    const rank = role?.server_id === server.id ? role : null;
    return { id:p.id, name:p.display_name || p.username, handle:p.username, avatarUrl:p.avatar_url,
      bio:p.bio, customStatus:p.custom_status, role:owner ? "👑 Dono" : rank?.name || "Membro",
      color:owner ? "var(--br-yellow)" : rank?.color, order:owner ? Infinity : rank?.position || 0 };
  });
}

export default function useSocial(id, server, inCall, setFriends, setPending) {
  const [mode, setMode] = useState("online");
  const [live, setLive] = useState({});
  const [recent,setRecent] = useState([]);
  const [list,setList] = useState({});
  const [problem,setProblem] = useState(false);
  const tick = useRef(null);
  const remote = supabase && /^[a-f0-9-]{36}$/i.test(id || "");
  const [owner,setOwner] = useState(null);
  const desktop = useActivity(remote && owner===id ? id : null, mode);
  const shared = JSON.stringify(desktop.shared);
  useEffect(()=>{
    setList({});
    if (!remote || !server) return;
    let done = false;
    async function load() {
      try {
        const users = await roster(server);
        if (!done) setList({id:server.id,users});
      } catch { if (!done) setList({id:server.id,error:true}); }
    }
    load();
    const timer = setInterval(load,60000);
    return ()=>{ done=true; clearInterval(timer); };
  },[remote,id,server]);

  useEffect(()=>{
    setFriends([]); setPending(0); setLive({}); setRecent([]); setProblem(false);
    if (!remote) {setOwner(null);return;}
    let stopped=false, last=Date.now(), ready=false, previous={}, lastState;
    const key="gaio-presence-"+id;
    const device=crypto.randomUUID();
    const rows=new Map();
    function merge(row) {
      const k=row.user_id+row.device;
      const at=Date.parse(row.seen_at);
      if (!rows.has(k) || rows.get(k).at <= at) rows.set(k,{...row,at});
    }
    function render() {
      if (stopped) return;
      const now=Date.now();
      for (const [key,row] of rows) if (now-row.at>=ttl) rows.delete(key);
      const next=summarize(rows.values(),now);
      const events=[];
      if (ready) for (const uid of Object.keys(next)) {
        const a=next[uid], b=previous[uid];
        if (uid===id || (a.call===b?.call && a.status===b?.status)) continue;
        events.push({uid,at:now,text:a.call && !b?.call ? "Entrou em chamada" :
          b?.call && !a.call ? "Saiu da chamada" : labels[a.status]});
      }
      if (events.length) setRecent(old=>[...events,...old].slice(0,30));
      previous=next;
      setLive(next);
    }
    async function refresh() {
      if (stopped) return;
      const result=await loadFriendships(id);
      if (stopped) return;
      setFriends(result.friends); setPending(result.incoming.length);
      const data=[];
      let error;
      for (let start=0; !stopped; start+=500) {
        const page=await supabase.from("social_presence").select("*").order("user_id").order("device").range(start,start+499);
        if (page.error) { error=page.error; break; }
        data.push(...page.data);
        if(page.data.length<500) break;
      }
      if (stopped) return;
      setProblem(!!error);
      if (!error) { data.forEach(merge); render(); ready=true; }
    }
    let choice=localStorage.getItem(key) || "online";
    if (!Object.hasOwn(labels,choice)) choice="online";
    setMode(choice);
    setOwner(id);
    let call=inCall, details=null, closing=false;
    let queue=Promise.resolve();
    function publish(force=false, exit=false) {
      if (closing && !exit) return;
      const s=exit ? "offline" : choice==="online" && details?.game ? "gaming" : choice==="online" && !call && Date.now()-last>300000 ? "idle" : choice;
      if (!force && s===lastState) return;
      if (s==="offline" && (lastState==="offline" || !lastState)) { lastState=s; return; }
      lastState=s;
      const c=call;
      const info=s==="offline" ? null : details;
      queue=queue.then(async()=>{
        if (stopped && !exit) return;
        const {data}=await supabase.auth.getSession();
        if (data.session?.user.id!==id) return;
        const {error}=window.gaioDesktop?.activity ?
          await supabase.rpc("social_activity",{d:device,s,c,g:info?.game || null,
            started:info?.game_since || null,via_steam:!!info?.steam,music:info?.track || null}) :
          await supabase.rpc("social_tick",{d:device,s,c});
        if (stopped) return;
        if (error) { setProblem(true); lastState=null; return; }
        merge({...info,user_id:id,device,state:s,in_call:c,seen_at:new Date().toISOString()}); render();
      }).catch(()=>{ if (!stopped) setProblem(true); });
      return queue;
    }
    tick.current={details(value){details=value;publish(true);},call(value){call=value; publish(true);}, mode(value){
      choice=value; localStorage.setItem(key,value); setMode(value); publish(true);
    }, exit:()=>{closing=true;return publish(true,true);}};
    function storage(e){if(e.key===key && labels[e.newValue]){choice=e.newValue;setMode(choice);publish(true);}}
    function activity(){last=Date.now();publish();}
    function resume(){closing=false;activity();refresh();}
    const channel=supabase.channel("social-"+device)
      .on("postgres_changes",{event:"*",schema:"public",table:"social_presence"},({new:row})=>{
        if(row?.user_id){merge(row);render();}
      }).subscribe(status=>{if(status==="SUBSCRIBED") refresh();});
    refresh();
    const beat=setInterval(()=>publish(true),35000);
    const fallback=setInterval(refresh,60000);
    const expiry=setInterval(render,10000);
    const listeners={pointerdown:activity,keydown:activity,pointermove:activity,focus:resume,pageshow:resume,
      storage,pagehide:tick.current.exit};
    for (const [name,fn] of Object.entries(listeners)) window.addEventListener(name,fn);
    return ()=>{
      stopped=true; tick.current=null;
      for (const [name,fn] of Object.entries(listeners)) window.removeEventListener(name,fn);
      [beat,fallback,expiry].forEach(clearInterval);
      supabase.removeChannel(channel);
    };
  },[id,remote,setFriends,setPending]);
  useEffect(()=>{tick.current?.call(inCall);},[id,inCall]);
  useEffect(()=>{if (window.gaioDesktop?.activity) tick.current?.details(JSON.parse(shared));},[id,shared]);
  return {activity:desktop,live,recent,problem,remote,mode,choose:value=>tick.current?.mode(value),exit:()=>tick.current?.exit(),
    roster:list.id===server?.id ? list : {}};
}
