import { useState, useEffect, useRef } from "react";
import { supabase } from "../lib/supabase";

export default function useCall(userId) {
  const streams = useRef(new WeakMap());
  const active = useRef(null);
  const [call, update] = useState({});
  const [mediaError, error] = useState("");
  const [devices, setDevices] = useState([]);
  const [deafened, setDeafened] = useState(false);
  const silence = useRef(false);
  const [muted, setMuted] = useState(false);
  const desired = useRef(false);
  const [ptt, setPtt] = useState(false);

  function leaveVoice() {
    const previous = active.current;
    active.current = null;
    previous?.room?.disconnect();
    if(previous?.lease){
      clearInterval(previous.timer);
      previous.pending.catch(()=>{}).finally(()=>supabase.from("hub_rooms").delete().eq("device",previous.lease.device));
    }
    previous?.audio.forEach(el => el.remove());
    update({});
    error("");
    setPtt(false);
    setMuted(desired.current);
  }
  useEffect(() => () => leaveVoice(), [userId]);
  useEffect(() => {
    silence.current = deafened;
    active.current?.audio.forEach(el => el.muted = deafened);
  }, [deafened]);

  function microphone(off) {
    desired.current = off;
    setMuted(off);
    const session = active.current;
    if (!session?.ready) return;
    session.queue = session.queue.then(async () => {
      if (active.current !== session) return;
      await session.room.localParticipant.setMicrophoneEnabled(!desired.current);
    }).catch(() => {
      if (active.current !== session) return;
      if (off) leaveVoice();
      desired.current = true;
      setMuted(true);
      error("Confira a permissão do microfone.");
    });
  }
  function toggleMute() {
    setPtt(false);
    microphone(!desired.current);
  }
  useEffect(() => {
    const unsubscribe = window.gaioDesktop?.onMute(() => {
      if (active.current?.ready) toggleMute();
    });
    return unsubscribe;
  }, []);
  useEffect(() => {
    if (!ptt) return;
    const release = () => microphone(true);
    function down(e) {
      if (document.querySelector(".call-dialog[open]") || e.code !== "Space" || e.target.closest?.("input,textarea,select,button,[contenteditable]")) return;
      e.preventDefault();
      if (!e.repeat) microphone(false);
    }
    const up = e => { if (e.code === "Space") release(); };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", release);
    };
  }, [ptt]);

  async function joinVoice(id, temporary=null) {
    if (active.current?.id === id) return;
    leaveVoice();
    const session = { id, audio: new Map(), queue: Promise.resolve() };
    active.current = session;
    update({ pending: true });
    try {
      const { data } = await supabase.auth.getSession();
      if (data.session?.user.id !== userId) throw Error("Entre novamente para usar a chamada.");
      if(active.current!==session)return;
      if(temporary){
        const lease=session.lease={device:crypto.randomUUID(),room:id,server_id:temporary.serverId,title:temporary.name};
        const renew=async()=>{
          const {error:err}=await supabase.from("hub_rooms").upsert(lease,{onConflict:"device"});
          if(err)throw Error("Não foi possível manter a sala temporária.");
        };
        session.pending=renew();
        await session.pending;
        if(active.current!==session)return;
        session.timer=setInterval(()=>{
          session.pending=session.pending.then(renew).catch(e=>{if(active.current===session){leaveVoice();error(e.message)}});
        },45000);
      }
      const res = await fetch("/api/livekit/token", {
        method:"POST", headers: { "Content-Type":"application/json", Authorization:"Bearer "+data.session.access_token },
        body: JSON.stringify({ room:id, temporary:session.lease?.device })
      });
      const result = await res.json();
      if (!res.ok) throw Error(result.error);
      const { Room, RoomEvent:E, Track } = await import("livekit-client");
      if (active.current !== session) return;
      const room = session.room = new Room();
      const local = room.localParticipant;
      function sync() {
        if (active.current !== session || !session.ready) return;
        const people = {};
        for (const person of [local,...room.remoteParticipants.values()]) {
          const stream = source => {
            const track = person.getTrackPublication(source)?.track;
            if (!track || track.isMuted) return null;
            const media = track.mediaStreamTrack;
            if (!streams.current.has(media)) streams.current.set(media, new MediaStream([media]));
            return streams.current.get(media);
          };
          people[person.identity] = { name:person.name || "Participante", speaking:person.isSpeaking,
            camera:stream(Track.Source.Camera), screen:stream(Track.Source.ScreenShare) };
        }
        update({ id, temporary, people, startedAt:session.startedAt, blocked: !room.canPlaybackAudio });
      }
      for (const event of [E.ParticipantConnected,E.ParticipantDisconnected,E.ActiveSpeakersChanged,
        E.LocalTrackPublished,E.LocalTrackUnpublished,E.TrackMuted,E.TrackUnmuted,E.AudioPlaybackStatusChanged,E.Reconnected])
        room.on(event,sync);
      room.on(E.TrackSubscribed, track => {
        if (active.current !== session) return;
        if (track.kind === Track.Kind.Audio) {
          const el = track.attach();
          el.muted = silence.current;
          document.body.append(el);
          session.audio.set(track,el);
        }
        sync();
      });
      room.on(E.TrackUnsubscribed, track => {
        track.detach().forEach(el => el.remove());
        session.audio.delete(track);
        sync();
      });
      room.on(E.Disconnected, () => {
        if (active.current === session) { leaveVoice(); error("Chamada desconectada."); }
      });
      await room.connect(result.url,result.token);
      if (active.current !== session) return room.disconnect();
      session.startedAt = Date.now();
      session.ready = true;
      sync();
      microphone(desired.current);
      await session.queue;
      navigator.mediaDevices.enumerateDevices().then(setDevices).catch(()=>{});
    } catch (e) {
      if (active.current === session) { leaveVoice(); error(e.message || "Falha na conexão."); }
    }
  }
  async function action(fn) {
    error("");
    try { await fn(active.current.room); }
    catch { error("Recurso indisponível. Confira o dispositivo e as permissões."); }
  }
  const me = call.people?.[userId];
  const callNotice = call.pending ? (
    <button
      onClick={leaveVoice}
      style={{
        padding: "6px 14px",
        borderRadius: 999,
        border: "1px solid rgba(255,255,255,0.14)",
        background: "rgba(255,255,255,0.06)",
        color: "#e2e8f0",
        fontSize: 12,
        fontWeight: 700,
        cursor: "pointer",
      }}
    >
      Conectando… Cancelar
    </button>
  ) : call.id && call.blocked && (
    <button className="call-unblock" onClick={() => action((r) => r.startAudio())}>Ativar som</button>
  );
  const settings = call.id && (
    <div className="call-fields">
      {Object.entries({ audioinput: "Microfone", videoinput: "Câmera", audiooutput: "Saída" }).map(([kind, label]) => (
        <label key={kind}>
          <span>{label}</span>
          <select
            defaultValue=""
            onChange={(e) => {
              const id = e.target.value;
              action(async (r) => {
                if (!(await r.switchActiveDevice(kind, id))) throw Error();
              });
            }}
          >
            <option disabled value="">Selecionar</option>
            {devices.filter((d) => d.kind === kind && d.deviceId).map((d, i) => (
              <option key={d.deviceId} value={d.deviceId}>{d.label || label + " " + (i + 1)}</option>
            ))}
          </select>
        </label>
      ))}
      <label className="call-ptt">
        <input
          type="checkbox"
          checked={ptt}
          onChange={(e) => {
            setPtt(e.target.checked);
            microphone(true);
            e.target.blur();
          }}
          style={{ accentColor: "#00D26A", cursor: "pointer" }}
        />
        Segure Espaço para falar
      </label>
    </div>
  );
  return { temporary:call.temporary, startedAt:call.startedAt, callNotice, settings, mediaError, setMediaError:error, connectedVoiceId:call.id, people:call.people || {},
    voiceState:call.id ? {[call.id]:Object.keys(call.people)} : {}, muted, deafened, setDeafened,
    toggleMute, joinVoice, leaveVoice, cameraStream:me?.camera, screenStream:me?.screen,
    videoOn:!!me?.camera, screenOn:!!me?.screen,
    toggleCamera:()=>action(r=>r.localParticipant.setCameraEnabled(!me?.camera)),
    toggleScreen:()=>action(r=>r.localParticipant.setScreenShareEnabled(!me?.screen,{audio:false})) };
}
