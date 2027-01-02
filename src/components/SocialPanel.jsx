import { findGame } from "./games";
import { useState } from "react";
import { Headphones, Gamepad2, X } from "lucide-react";
import { supabase } from "../lib/supabase";
import { ActivityLines } from "./Activity";
import { labels } from "./useSocial";

function Portrait({ person, status }) {
  return <span className="avatar">
    {person.avatarUrl ? <img src={person.avatarUrl} alt="" /> : person.name?.slice(0,1)}
    <span className={"status-dot "+status} />
  </span>;
}

function ProfileCard({openGame,activity,person, friend, servers, user, message, status, close, call}) {
  const [target,setTarget]=useState("");
  const [busy,setBusy]=useState(false);
  const [note,setNote]=useState("");
  const [requested,setRequested]=useState(false);
  const self=person.id===user.id;
  async function send(invite) {
    if(busy) return;
    setBusy(true); setNote("");
    try {
      if (invite) {
        const {data,error}=await supabase.from("members").select("user_id").eq("server_id",target).eq("user_id",person.id).maybeSingle();
        if(error) throw error;
        if(data) return setNote("Já participa dessa comunidade.");
      } else {
        const {data,error}=await supabase.from("friendships").select("status")
          .or(`and(requester_id.eq.${user.id},addressee_id.eq.${person.id}),and(requester_id.eq.${person.id},addressee_id.eq.${user.id})`);
        if(error) throw error;
        if(data.length) return setNote("Já existe um vínculo. Confira a aba Amigos.");
      }
      const {error}=invite ? await supabase.from("server_invites").insert({
        server_id:target,inviter_id:user.id,invitee_id:person.id,status:"pending"
      }) : await supabase.from("friendships").insert({requester_id:user.id,addressee_id:person.id,status:"pending"});
      if(error) throw error;
      if(!invite) setRequested(true);
      setNote(invite ? "Convite enviado." : "Pedido enviado.");
    } catch(e) {setNote(e.code==="23505" ? "Já existe um convite." : "Não foi possível enviar. Confira suas permissões.");}
    finally {setBusy(false);}
  }
  return <div className="social-card">
    {close && <button className="icon-btn" aria-label="Fechar cartão" onClick={close}><X size={16}/></button>}
    <Portrait person={person} status={status}/>
    <strong>{person.name}</strong>
    <small>@{person.handle} · {labels[status]}{call && " · Em chamada"}</small>
    <ActivityLines entry={activity}/>
    {findGame(activity?.game) && <button className="pill-btn" onClick={()=>{close?.();openGame(findGame(activity.game).name)}}>Ver jogo ↗</button>}
    {person.role && <b style={{color:person.color}}>{person.role}</b>}
    {person.customStatus && <em>{person.customStatus}</em>}
    {person.bio && <p>{person.bio}</p>}
    {!self && <>
      {friend ? <button className="pill-btn primary" onClick={()=>message(friend)}>Enviar mensagem</button> :
        <button className="pill-btn primary" disabled={busy||requested} onClick={()=>send(false)}>Adicionar amigo</button>}
      {servers.length>0 && <>
        <select aria-label="Comunidade para convite" value={target} onChange={e=>{setTarget(e.target.value);setNote("");}}>
          <option value="">Escolher comunidade</option>
          {servers.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <button className="pill-btn" disabled={busy||!target} onClick={()=>send(true)}>Enviar convite</button>
      </>}
      <small role="status">{note}</small>
    </>}
  </div>;
}

export default function SocialPanel({openGame,social,server,servers,user,friends,view,dm,message,hide}) {
  const [open,setOpen]=useState(null);
  const {live,roster,recent,problem}=social;
  const community=view==="server";
  const members=community ? roster.users || [] : friends;
  const byId=new Map(friends.map(f=>[f.id,f]));
  const online=members.filter(p=>live[p.id]);
  const offline=members.filter(p=>!live[p.id]);
  const events=recent.filter(e=>byId.has(e.uid) && Date.now()-e.at<1800000).slice(0,4);
  const selected=dm ? byId.get(dm.id) : members.find(p=>p.id===open);
  function group(title,users) {
    if(!users.length) return null;
    return <section key={title}>
      <h3>{title} · {users.length}</h3>
      {users.map(p=>{
        const status=live[p.id]?.status || "offline";
        return <button key={p.id} className="member-item" onClick={e=>{
          setOpen(p.id);e.currentTarget.closest(".social-panel").scrollTop=0;
        }}>
          <Portrait person={p} status={status}/>
          <span className="social-name">
            <b style={{color:p.color}}>{p.name}{p.id===user.id && " · você"}</b>
            <small>{live[p.id]?.call && <Headphones size={12}/>} {status==="gaming" && <Gamepad2 size={12}/>}
              {live[p.id]?.call ? "Em chamada" : labels[status]}{p.role && status==="offline" ? " · "+p.role : ""}</small>
            <ActivityLines entry={live[p.id]}/>
          </span>
        </button>;
      })}
    </section>;
  }
  const ranks=[...new Set([...online].sort((a,b)=>b.order-a.order).map(p=>p.role))];
  return <div className="members-scroll social-panel">
    <button className="social-close" onClick={hide}>Fechar painel</button>
    {problem && <small>Presença temporariamente indisponível</small>}
    {selected ? <ProfileCard openGame={openGame} activity={live[selected.id]} key={selected.id} person={selected} user={user}
      friend={byId.get(selected.id)} status={live[selected.id]?.status || "offline"}
      call={live[selected.id]?.call} message={message}
      servers={servers.filter(s=>s.source==="supabase" && (!community || s.id!==server.id))}
      close={dm ? null : ()=>setOpen(null)}/> :
    dm ? <small>Perfil indisponível</small> :
    community ? <>
      <h2>{server.name}</h2>
      {roster.error ? <small>Não foi possível carregar os membros.</small> :
       !roster.users ? <small>{server.source==="supabase" && social.remote ? "Carregando membros…" : "Presença disponível em comunidades conectadas."}</small> : <>
        <small>{online.length} online · {members.length} {members.length===1?"membro":"membros"}</small>
        {ranks.map(rank=>group(rank,online.filter(p=>p.role===rank)))}
        {group("Offline",offline)}
       </>}
    </> : <>
      {view==="friends" ? <>
        {group("Em chamada",online.filter(p=>live[p.id].call))}
        {group("Disponíveis",online.filter(p=>!live[p.id].call && live[p.id].status==="online"))}
        {group("Outros online",online.filter(p=>!live[p.id].call && live[p.id].status!=="online"))}
      </> : group("Amigos online",online)}
      {!online.length && <small>Nenhum amigo online agora.</small>}
      {view==="explore" && <section><h3>Atividade recente</h3>
        {events.length ? events.map(e=><button className="social-event" key={e.uid+e.at}
          onClick={ev=>{setOpen(e.uid);ev.currentTarget.closest(".social-panel").scrollTop=0;}}>
          <b>{byId.get(e.uid).name}</b><small>{e.text} · {new Date(e.at).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})}</small>
        </button>) : <small>Sem novidades nesta sessão.</small>}
      </section>}
    </>}
  </div>;
}
