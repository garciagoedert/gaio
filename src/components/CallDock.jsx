import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp, GripVertical, Maximize2, Mic, MicOff, PhoneOff, Video, VideoOff } from "lucide-react";

function Duration({ start }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.floor((now - start) / 1000));
  return <time>{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</time>;
}

function useDockDrag() {
  const panel = useRef(null);
  const drag = useRef(null);
  function place(x, y) {
    const el = panel.current;
    const left = Math.max(8, Math.min(x, window.innerWidth - el.offsetWidth - 8));
    const top = Math.max(8, Math.min(y, window.innerHeight - el.offsetHeight - 8));
    el.style.setProperty("--dock-x", left + "px");
    el.style.setProperty("--dock-y", top + "px");
  }
  useEffect(() => {
    const el = panel.current;
    function fit() {
      if (!el.style.getPropertyValue("--dock-x") || getComputedStyle(el).position !== "fixed") return;
      const rect = el.getBoundingClientRect();
      place(rect.left, rect.top);
    }
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    window.addEventListener("resize", fit);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);
  return [panel, {
    onPointerDown(e) {
      if (!e.isPrimary || e.button !== 0 || getComputedStyle(panel.current).position !== "fixed") return;
      const rect = panel.current.getBoundingClientRect();
      drag.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove(e) {
      if (drag.current && e.currentTarget.hasPointerCapture(e.pointerId))
        place(e.clientX - drag.current.x, e.clientY - drag.current.y);
    },
    onLostPointerCapture() { drag.current = null; }
  }];
}

export default function CallDock({ channel, people, self, startedAt, Stream, muted, videoOn,
  toggleMute, toggleCamera, expand, leave, notice, error }) {
  const [collapsed, setCollapsed] = useState(false);
  const [panel, handle] = useDockDrag();
  const participants = Object.entries(people);
  const shared = participants.find(([id,p]) => id !== self && p.screen) ||
    participants.find(([,p]) => p.screen);
  const lead = shared || participants.find(([id,p]) => id !== self && p.speaking && p.camera) ||
    participants.find(([id,p]) => id !== self && p.camera) ||
    participants.find(([,p]) => p.camera) || participants.find(([,p]) => p.speaking) || participants[0];
  const rest = participants.filter(([id]) => shared || id !== lead?.[0]);
  function tile([id, person], screen = false) {
    const stream = screen ? person.screen : person.camera;
    const label = id === self ? "Você" : person.name;
    return (
      <div key={id} className={`dock-tile ${person.speaking ? "speaking" : ""} ${screen ? "sharing" : ""}`}
        onDoubleClick={expand} title="Clique duas vezes para voltar à chamada">
        {stream ? <Stream stream={stream} mirror={!screen && id === self} /> :
          <strong>{label?.slice(0, 1).toUpperCase()}</strong>}
        <span>{screen ? (id === self ? "Sua tela" : "Tela de " + label) : label}</span>
      </div>
    );
  }
  return (
    <section className="call-dock" ref={panel} aria-label="Em chamada">
      <header>
        <div {...handle} title={channel.serverName + " • " + channel.name}>
          <GripVertical size={15} /><b>{channel.name}</b><Duration start={startedAt} />
        </div>
        <button title={collapsed ? "Mostrar chamada" : "Recolher chamada"}
          aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}>
          {collapsed ? <ChevronDown size={16}/> : <ChevronUp size={16}/>}
        </button>
      </header>
      {!collapsed && lead && <div className="dock-media">
        {tile(lead, !!shared)}
        {rest.length > 0 && <div className="dock-strip">{rest.map(person => tile(person))}</div>}
      </div>}
      {notice}
      {error && <small role="alert">{error}</small>}
      <div className="dock-actions">
        <button title={muted ? "Ativar microfone" : "Silenciar microfone"} onClick={toggleMute} aria-pressed={!muted}>
          {muted ? <MicOff size={17}/> : <Mic size={17}/>}
        </button>
        <button title={videoOn ? "Desligar câmera" : "Ligar câmera"} onClick={toggleCamera} aria-pressed={videoOn}>
          {videoOn ? <Video size={17}/> : <VideoOff size={17}/>}
        </button>
        <button title="Voltar à chamada" onClick={expand}><Maximize2 size={16}/></button>
        <button title="Sair da chamada" onClick={leave}><PhoneOff size={17}/></button>
      </div>
    </section>
  );
}
