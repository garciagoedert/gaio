"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Hash,
  Volume2,
  Radio,
  Plus,
  Mic,
  MicOff,
  Headphones,
  HeadphoneOff,
  Video,
  VideoOff,
  MonitorUp,
  PhoneOff,
  Users,
  Send,
  Trash2,
  Sparkles,
  X,
  UserPlus,
  Check,
  LogOut,
  Compass,
  Settings,
  Mail,
  Sun,
  Moon,
  Paperclip,
  Flag,
  Smile,
  Shield,
} from "lucide-react";
import MessageContent from "./MessageContent";
import MediaPicker from "./MediaPicker";
import ReportModal from "./ReportModal";
import PlusModal from "./PlusModal";
import {
  INITIAL_SERVERS,
  INITIAL_MEMBERS,
  INITIAL_MESSAGES,

} from "../lib/mockData";
import LandingPage from "./LandingPage";
import { ExploreModal, InviteModal, ServerSettingsModal, ProfileModal } from "./ExploreModal";
import BoostModal from "./BoostModal";
import NotificationsBell from "./NotificationsBell";
import {useAlerts,useCallHistory} from "./HubExtras";
import useRooms from "./useRooms";
import useCall from "./useCall";
import { HomeMascot, BrazilMascot } from "./Mascots";
import useDesktop from "./useDesktop";
import VideoPlayer, { useVideoPlayer } from "./VideoPlayer";
import GameLibrary from "./GameLibrary";
import ExploreView from "./ExploreView";
import SocialPanel from "./SocialPanel";
import {ChatBar,ChatMessage,useConversation} from "./ChatActions";
import ChannelTools from "./ChannelTools";
import CommunityCenter,{ServerDesk} from "./CommunityCenter";
import SocialHub from "./SocialHub";
import {useGameSessions} from "./MediaExtras";
import useHub from "./useHub";
import useSocial from "./useSocial";
import CallDock from "./CallDock";
import FriendsView from "./FriendsView";
import ProfileView from "./ProfileView";
import { supabase, isSupabaseConfigured } from "../lib/supabase";
import ListenTogetherPanel from "./ListenTogetherPanel";
import {
  loadMyServers,
  createSupabaseServer,
  createSupabaseChannel,
  loadChannelMessages,
  sendSupabaseMessage,
  deleteSupabaseMessage,
  loadMyInvites,
  uploadMediaFile,
  boostCommunity,
  leaveServer,
} from "../lib/gaioApi";

const STORAGE_KEY = "gaio_state_v2";
const BR_COLORS = ["#00D26A", "#FFD60A", "#1D7BFF", "#4ADE80", "#60A5FA", "#F97316"];

function makeInitials(name) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "GA";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function VideoStream({ stream, mirror = false }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) {
      ref.current.srcObject = stream || null;
    }
  }, [stream]);
  if (!stream) return null;
  return (
    <video
      ref={ref}
      autoPlay
      playsInline
      muted
      className={mirror ? "mirror" : ""}
    />
  );
}

export default function GaioApp() {
  const [hydrated, setHydrated] = useState(false);
  const [servers, setServers] = useState(INITIAL_SERVERS);
  const [members, setMembers] = useState(INITIAL_MEMBERS);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [activeServerId, setActiveServerId] = useState(INITIAL_SERVERS[0].id);
  const [activeChannelId, setActiveChannelId] = useState("c-geral");
  const [listenChannel, setListenChannel] = useState(null);
  const [messagesByChannel, setMessagesByChannel] = useState(INITIAL_MESSAGES);
  const [draft, setDraft] = useState("");
  const [showPicker, setShowPicker] = useState(false);
  const [showMembers, setShowMembers] = useState(true);
  const callDialog = useRef(null);
  const {temporary, startedAt, callNotice, settings, people, voiceState, connectedVoiceId, muted, deafened, setDeafened,
    toggleMute, joinVoice, leaveVoice, cameraStream, screenStream, videoOn, screenOn,
    toggleCamera, toggleScreen, mediaError, setMediaError} = useCall(currentUserId);

  // Modais
  const [modal, setModal] = useState(null); // "server" | "channel" | "users" | "invite" | "settings" | null
  const [activeView, setActiveView] = useState("explore"); // "server" | "explore" | "friends" | "profile"
  const [profileSection, setProfileSection] = useState("xp");
  const [theme, setTheme] = useState("light"); // "light" | "dark"
  const [reportTarget, setReportTarget] = useState(null);
  const [plusOpen, setPlusOpen] = useState(false);
  const [gameName,setGameName]=useState(null);
  const [exploreSection, setExploreSection] = useState("all"); // "all" | "communities" | "news" | "sponsors"
  const [friendsSection, setFriendsSection] = useState("all"); // "all" | "pending" | "add" | "dm"
  const [selectedFriend, setSelectedFriend] = useState(null);
  const [friendsList, setFriendsList] = useState([]);
  const [pendingFriendsCount, setPendingFriendsCount] = useState(0);
  const [pendingInvitesCount, setPendingInvitesCount] = useState(0);
  const [newServerName, setNewServerName] = useState("");
  const [newServerAccent, setNewServerAccent] = useState("#00D26A");

  const [newChannelName, setNewChannelName] = useState("");
  const [newChannelType, setNewChannelType] = useState("text");
  const [newChannelCategory, setNewChannelCategory] = useState("COMUNIDADE");
  const [newChannelTopic, setNewChannelTopic] = useState("");

  const [newUserName, setNewUserName] = useState("");
  const [newUserRole, setNewUserRole] = useState("Membro");
  const [newUserColor, setNewUserColor] = useState("#00D26A");

  // Carregar estado salvo no localStorage
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("gaio_theme");
      if (savedTheme === "dark" || savedTheme === "light") {
        setTheme(savedTheme);
        document.documentElement.setAttribute("data-theme", savedTheme);
      } else {
        document.documentElement.setAttribute("data-theme", "light");
      }
    } catch {
      document.documentElement.setAttribute("data-theme", "light");
    }
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        if (Array.isArray(saved.servers) && saved.servers.length) setServers(saved.servers);
        if (Array.isArray(saved.members)) {
          const seen = new Set();
          const deduped = [];
          for (const m of saved.members) {
            const key = (m.tag || m.handle || m.name || m.id).toLowerCase();
            if (m.id === saved.currentUserId) {
              deduped.unshift(m);
              seen.add(key);
            } else if (!seen.has(key)) {
              deduped.push(m);
              seen.add(key);
            }
          }
          setMembers(deduped);
        }
        if (saved.currentUserId) setCurrentUserId(saved.currentUserId);
        if (saved.messagesByChannel) setMessagesByChannel(saved.messagesByChannel);

      }
    } catch {
      // Ignora erro de storage
    }
    setHydrated(true);
  }, []);

  // Persistir mudanças
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          servers,
          members,
          currentUserId,
          messagesByChannel:Object.fromEntries(Object.entries(messagesByChannel).filter(([key])=>!/^[a-f0-9-]{36}$/i.test(key))),

        })
      );
    } catch {
      // Ignora quota
    }
  }, [hydrated, servers, members, currentUserId, messagesByChannel]);

  // Limpar streams ao desmontar
  const memberMap = useMemo(() => {
    const map = {};
    for (const m of members) map[m.id] = m;
    return map;
  }, [members]);

  const player = useVideoPlayer(currentUserId);
  const currentUser = currentUserId ? memberMap[currentUserId] || null : null;

  function handleAuthSuccess(account) {
    setMembers((prev) => {
      const filtered = prev.filter(
        (m) =>
          m.id !== account.id &&
          !(m.handle && account.handle && m.handle.toLowerCase() === account.handle.toLowerCase()) &&
          !(m.tag && account.tag && m.tag.toLowerCase() === account.tag.toLowerCase())
      );
      return [...filtered, account];
    });
    setCurrentUserId(account.id);
  }

  async function handleLogout() {
    const offline = social.exit();
    leaveVoice();
    await Promise.race([offline, new Promise(resolve => setTimeout(resolve, 1500))]);
    setSelectedFriend(null);
    setFriendsSection("all");
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    setCurrentUserId(null);
  }

  const activeServer = useMemo(
    () => servers.find((s) => s.id === activeServerId) || servers[0],
    [servers, activeServerId]
  );

  const social = useSocial(currentUser?.id,
    activeView === "server" && activeServer?.source === "supabase" ? activeServer : null,
    !!connectedVoiceId, setFriendsList, setPendingFriendsCount);
  const hub = useHub(currentUser?.id, social, player.selection, connectedVoiceId);
  Object.assign(hub,{id:currentUser?.id,friends:friendsList,servers});
  useGameSessions(currentUser?.id,social.mode==="offline"?null:social.activity?.data?.game?.name,hub.data.sessions);
  hub.alertProblem=useAlerts(currentUser?.id,hub,player);
  useCallHistory(currentUser?.id,connectedVoiceId);
  const [drawer, setDrawer] = useState(false);
  const direct = activeView === "friends" && friendsSection === "dm" ? selectedFriend : null;
  function messageFriend(friend) {
    setSelectedFriend(friend);
    setFriendsSection("dm");
    setActiveView("friends");
    setDrawer(false);
  }

  const [roomForm,showRoomForm]=useState(null);
  const rooms=useRooms(activeServer,temporary,activeView==="server");
  const channels=useMemo(()=>[...activeServer.channels,...rooms],[activeServer,rooms]);
  const activeChannel = useMemo(
    () =>
      channels.find((c) => c.id === activeChannelId) ||
      activeServer.channels[0] || {
        id: "empty",
        name: "geral",
        type: "text",
        category: "COMUNIDADE",
        topic: "",
      },
    [activeServer, channels, activeChannelId]
  );

  const connectedVoiceChannel = useMemo(() => {
    if (!connectedVoiceId) return null;
    if(temporary)return {...temporary,serverName:servers.find(s=>s.id===temporary.serverId)?.name};
    for (const s of servers) {
      const ch = s.channels.find((c) => c.id === connectedVoiceId);
      if (ch) return { ...ch, serverId: s.id, serverName: s.name };
    }
    return null;
  }, [servers, connectedVoiceId, temporary]);

  const groupedChannels = useMemo(() => {
    const groups = new Map();
    for (const ch of channels) {
      if (!groups.has(ch.category)) groups.set(ch.category, []);
      groups.get(ch.category).push(ch);
    }
    return Array.from(groups.entries());
  }, [channels]);

  const currentMessages = messagesByChannel[activeChannel.id] || [];

  useEffect(()=>{
    if(currentUser?.id&&new URLSearchParams(location.search).has("jogar")){setActiveView("explore");setExploreSection("center")}
    else if(currentUser?.id&&new URLSearchParams(location.search).has("comunidade")){setActiveView("explore");setExploreSection("communities")}
  },[currentUser?.id]);
  const homeIcon = useRef(null);
  useDesktop(currentUser, servers, refreshSupabaseServers, setActiveView, homeIcon);

  function handleSelectServer(srv) {
    setActiveView("server");
    setActiveServerId(srv.id);
    const first = srv.channels.find((c) => c.type === "text") || srv.channels[0];
    if (first) setActiveChannelId(first.id);
  }

  async function refreshSupabaseServers(userId, focusServerId = null) {
    if (!isSupabaseConfigured || !supabase || !userId) return;
    try {
      const remote = await loadMyServers(userId);
      if (remote.length > 0) {
        const mapped = remote.map((s) => ({
          id: s.id,
          name: s.name,
          initials: s.short || makeInitials(s.name),
          badge: s.isPublic ? "PÚBLICA" : "PRIVADA",
          accent: s.accent || "#00D26A",
          ownerId: s.ownerId,
          isPublic: s.isPublic,
          description: s.description || "",
          inviteCode: s.inviteCode || "",
          iconUrl: s.iconUrl || "",
          bannerUrl: s.bannerUrl || "",
          category: s.category || "entretenimento",
          boostCount: s.boostCount || 0,
          boostLevel: s.boostLevel || 0,
          source: "supabase",
          channels: s.channels.length
            ? s.channels
            : [{ id: `c-empty-${s.id}`, category: "COMUNIDADE", name: "geral", type: "text", topic: "" }],
        }));
        setServers((prev) => {
          const remoteNames = new Set(mapped.map((m) => String(m.name || "").trim().toLowerCase()));
          const localOnly = prev.filter(
            (p) => p.source !== "supabase" && !remoteNames.has(String(p.name || "").trim().toLowerCase())
          );
          return [...mapped, ...localOnly];
        });
        if (focusServerId) {
          const target = mapped.find((m) => m.id === focusServerId);
          if (target) {
            setActiveServerId(target.id);
            if (target.channels[0]) setActiveChannelId(target.channels[0].id);
          }
        }
      }
      const invs = await loadMyInvites(userId);
      setPendingInvitesCount(invs.length);
    } catch {
      // Mantém estado local em caso de erro de rede
    }
  }

  // Sincronizar servidores, perfil e convites quando o usuário autentica no Supabase
  useEffect(() => {
    if (!currentUser || !isSupabaseConfigured || !supabase) return;
    if (String(currentUser.id).includes("-")) {
      refreshSupabaseServers(currentUser.id);
      import("../lib/gaioApi").then(({ getActiveSessionUser }) =>
        getActiveSessionUser().then((fresh) => {
          if (!fresh || fresh.id !== currentUser.id) return;
          setMembers((prev) =>
            prev.map((m) =>
              m.id === fresh.id
                ? {
                    ...m,
                    name: fresh.name || m.name,
                    handle: fresh.handle || m.handle,
                    avatarUrl: fresh.avatarUrl || m.avatarUrl || "",
                    customStatus: fresh.customStatus ?? m.customStatus ?? "",
                  }
                : m
            )
          );
        })
      ).catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id]);

  const remoteChannel=activeView==="server"&&activeServer?.source==="supabase"&&activeChannel.type==="text"?activeChannel.id:null;
  async function syncMessages(){
    if(!remoteChannel||remoteChannel.startsWith("c-"))return;
    const msgs=await loadChannelMessages(remoteChannel);
    setMessagesByChannel(prev=>({...prev,[remoteChannel]:msgs.map(m=>({id:m.id,authorId:m.authorId,text:m.content,time:m.timestamp,authorName:m.authorName}))}));
  }
  const chat=useConversation(currentUser?.id,remoteChannel,false,syncMessages);
  useEffect(()=>{syncMessages();setDraft("")},[remoteChannel,currentUser?.id]);

  async function handleCreateServer(e) {
    e.preventDefault();
    const name = newServerName.trim();
    if (!name) return;
    if (isSupabaseConfigured && supabase && currentUser?.id && String(currentUser.id).includes("-")) {
      try {
        const created = await createSupabaseServer({
          name,
          accent: newServerAccent,
          ownerId: currentUser.id,
          isPublic: false,
        });
        const srv = {
          id: created.id,
          name: created.name,
          initials: created.short || makeInitials(created.name),
          badge: "PRIVADA",
          accent: created.accent,
          ownerId: created.ownerId,
          isPublic: created.isPublic,
          description: created.description || "",
          inviteCode: created.inviteCode || "",
          source: "supabase",
          channels: created.channels,
        };
        setServers((prev) => [srv, ...prev]);
        setActiveServerId(srv.id);
        if (srv.channels[0]) setActiveChannelId(srv.channels[0].id);
        setNewServerName("");
        setModal(null);
        return;
      } catch (err) {
        setMediaError(err?.message || "Não foi possível salvar a comunidade no servidor.");
      }
    }
    const newId = `srv-${Date.now()}`;
    const chTextId = `c-geral-${Date.now()}`;
    const chVoiceId = `v-call-${Date.now()}`;
    const srv = {
      id: newId,
      name,
      initials: makeInitials(name),
      badge: "LOCAL",
      accent: newServerAccent,
      channels: [
        { id: chTextId, category: "COMUNIDADE", name: "geral", type: "text", topic: `Bem-vindo ao grupo ${name}.` },
        { id: chVoiceId, category: "CANAIS DE VOZ", name: "Call Principal", type: "voice", topic: "Voz e câmera" },
      ],
    };
    setServers((prev) => [...prev, srv]);
    setActiveServerId(newId);
    setActiveChannelId(chTextId);
    setNewServerName("");
    setModal(null);
  }

  async function handleCreateChannel(e) {
    e.preventDefault();
    const rawName = newChannelName.trim();
    if (!rawName) return;
    const formatted =
      newChannelType === "text"
        ? rawName.toLowerCase().replace(/\s+/g, "-")
        : rawName;
    let ch = {
      id: `${newChannelType === "text" ? "c" : "v"}-${Date.now()}`,
      category: newChannelCategory.trim().toUpperCase() || "GERAL",
      name: formatted,
      type: newChannelType,
      topic: newChannelTopic.trim() || `Canal de ${newChannelType === "text" ? "texto" : "voz"} criado em ${activeServer.name}.`,
    };
    if (isSupabaseConfigured && supabase && activeServer?.source === "supabase") {
      try {
        ch = await createSupabaseChannel({
          serverId: activeServer.id,
          category: ch.category,
          name: ch.name,
          type: ch.type,
          topic: ch.topic,
        });
      } catch (err) {
        setMediaError(err?.message || "Erro ao criar canal no servidor.");
      }
    }
    setServers((prev) =>
      prev.map((s) =>
        s.id === activeServer.id
          ? { ...s, channels: [...s.channels, ch] }
          : s
      )
    );
    setActiveChannelId(ch.id);
    if (ch.type === "voice" || ch.type === "stage") {
      joinVoice(ch.id,ch.temporary?ch:null);
    }
    setNewChannelName("");
    setNewChannelTopic("");
    setModal(null);
  }

  function handleDeleteChannel(chId) {
    if (activeServer.channels.length <= 1) return;
    if (connectedVoiceId === chId) leaveVoice();
    setServers((prev) =>
      prev.map((s) =>
        s.id === activeServer.id
          ? { ...s, channels: s.channels.filter((c) => c.id !== chId) }
          : s
      )
    );
    if (activeChannelId === chId) {
      const remaining = activeServer.channels.filter((c) => c.id !== chId);
      if (remaining[0]) setActiveChannelId(remaining[0].id);
    }
  }

  function handleCreateUser(e) {
    e.preventDefault();
    const name = newUserName.trim();
    if (!name) return;
    const tagNum = String(Math.floor(1000 + Math.random() * 9000));
    const user = {
      id: `u-${Date.now()}`,
      name,
      tag: `#${tagNum}`,
      role: newUserRole,
      roleColor: newUserColor,
      avatarText: makeInitials(name),
      avatarBg: newUserColor,
      status: "online",
    };
    setMembers((prev) => [...prev, user]);
    setCurrentUserId(user.id);
    setNewUserName("");
    setModal(null);
  }

  function handleSelectChannel(ch) {
    setActiveChannelId(ch.id);
    if (ch.type === "voice" || ch.type === "stage") {
      joinVoice(ch.id,ch.temporary?ch:null);
    }
  }

  async function handleSendMessage(e) {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    if(chat.enabled){
      setDraft("");
      if(!await chat.send(text))setDraft(d=>d||text);
      return;
    }
    const now = new Date();
    const time = now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    let msgId = `m-${Date.now()}`;
    setDraft("");
    if (
      isSupabaseConfigured &&
      supabase &&
      activeServer?.source === "supabase" &&
      currentUser?.id &&
      !activeChannel.id.startsWith("c-")
    ) {
      try {
        const saved = await sendSupabaseMessage({
          channelId: activeChannel.id,
          authorId: currentUser.id,
          content: text,
        });
        if (saved?.id) msgId = saved.id;
      } catch (err) {
        setMediaError(err?.message || "Erro ao enviar mensagem.");
      }
    }
    const msg = {
      id: msgId,
      authorId: currentUser.id,
      text,
      time,
    };
    setMessagesByChannel((prev) => ({
      ...prev,
      [activeChannel.id]: [...(prev[activeChannel.id] || []), msg],
    }));
  }

  async function handleDeleteMessage(msgId) {
    setMessagesByChannel((prev) => ({
      ...prev,
      [activeChannel.id]: (prev[activeChannel.id] || []).filter((m) => m.id !== msgId),
    }));
    if (isSupabaseConfigured && supabase && activeServer?.source === "supabase" && !String(msgId).startsWith("m-")) {
      await deleteSupabaseMessage(msgId).catch(() => {});
    }
  }

  function renderChannelIcon(type) {
    if (type === "voice") return <Volume2 size={16} strokeWidth={2} />;
    if (type === "stage") return <Radio size={16} strokeWidth={2} />;
    return <Hash size={16} strokeWidth={2.2} />;
  }

  const isOwner = !activeServer.ownerId || activeServer.ownerId === currentUser?.id;
  const isVoiceView = activeChannel.type === "voice" || activeChannel.type === "stage";
  const showDock = connectedVoiceChannel &&
    !(activeView === "server" && activeChannel.id === connectedVoiceId && isVoiceView);
  function returnToCall() {
    setActiveServerId(connectedVoiceChannel.serverId);
    setActiveChannelId(connectedVoiceId);
    setActiveView("server");
  }
  const stageOccupants = voiceState[activeChannel.id] || [];

  if (!hydrated) {
    return null;
  }

  if (!currentUser) {
    return <LandingPage accounts={members} onAuthSuccess={handleAuthSuccess} />;
  }

  return (
    <div className={`gaio-shell ${showMembers ? "" : "no-members"}`}>
      {/* Rail de Servidores */}
      <aside className="server-rail" aria-label="Servidores">
        <button
          className="brand-mark"
          aria-label="Gaio — Explorar"
          title="Gaio — Explorar"
          onClick={() => {
            setActiveView("explore");
            setExploreSection("all");
          }}
        >
          <HomeMascot iconRef={homeIcon} />
        </button>

        <div className="rail-divider" />

        {servers.map((srv) => (
          <button
            key={srv.id}
            className={`server-btn ${srv.id === activeServer.id ? "active" : ""}`}
            title={srv.name}
            onClick={() => handleSelectServer(srv)}
            style={{ "--srv-accent": srv.accent, overflow: "hidden", padding: 0 }}
          >
            {srv.name === "Gaio Brasil" && !srv.iconUrl ? (
              <BrazilMascot size={46} />
            ) : srv.iconUrl ? (
              <img
                src={srv.iconUrl}
                alt={srv.name}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            ) : (
              srv.initials
            )}
          </button>
        ))}

        <button
          className="server-btn server-add"
          title="Criar servidor / grupo"
          onClick={() => setModal("server")}
        >
          <Plus size={20} strokeWidth={2.4} />
        </button>

        <button
          className={`server-btn server-add ${activeView === "friends" ? "active" : ""}`}
          title="Amigos e mensagens privadas"
          onClick={() => {
            setActiveView("friends");
            setFriendsSection("all");
          }}
        >
          <Users size={20} strokeWidth={2.2} />
        </button>

        <button
          className={`server-btn server-add ${activeView === "explore" ? "active" : ""}`}
          title="Explorar o Gaio"
          onClick={() => setActiveView("explore")}
        >
          <Compass size={20} strokeWidth={2.2} />
        </button>
      </aside>

      {/* Sidebar de Canais / Navegação do Explorar / Amigos */}
      <aside className="channel-sidebar" aria-label="Canais">
        {activeView === "friends" ? (
          <>
            <div className="server-header">
              <span className="server-title">Amigos</span>
              <span className="server-badge">DM</span>
            </div>
            <nav className="channel-list">
              <div className="cat-group">
                <div className="cat-label"><span>SOCIAL</span></div>
                {[
                  { id: "all", label: "Todos os amigos" },
                  { id: "pending", label: `Pedidos${pendingFriendsCount > 0 ? ` (${pendingFriendsCount})` : ""}` },
                  { id: "add", label: "Adicionar amigo" },
                ].map((item) => (
                  <div key={item.id} className="channel-row">
                    <button
                      className={`channel-item ${friendsSection === item.id ? "active" : ""}`}
                      onClick={() => setFriendsSection(item.id)}
                    >
                      <Users size={15} />
                      <span>{item.label}</span>
                    </button>
                  </div>
                ))}
              </div>
              <div className="cat-group">
                <div className="cat-label"><span>MENSAGENS DIRETAS</span></div>
                {friendsList.length === 0 ? (
                  <div style={{ padding: "6px 10px", fontSize: 12, opacity: 0.6 }}>
                    Nenhum amigo ainda
                  </div>
                ) : (
                  friendsList.map((f) => (
                    <div key={f.id} className="channel-row">
                      <button
                        className={`channel-item ${friendsSection === "dm" && selectedFriend?.id === f.id ? "active" : ""}`}
                        onClick={() => {
                          setSelectedFriend(f);
                          setFriendsSection("dm");
                        }}
                      >
                        <span
                          className="mini-avatar"
                          style={{ background: "#00D26A", overflow: "hidden", flexShrink: 0 }}
                        >
                          {f.avatarUrl ? (
                            <img src={f.avatarUrl} alt={f.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                          ) : (
                            f.avatarText
                          )}
                        </span>
                        <span>{f.name}</span>
                      </button>
                    </div>
                  ))
                )}
              </div>
            </nav>
          </>
        ) : activeView === "profile" ? (
          <>
            <div className="server-header">
              <span className="server-title">Meu Perfil</span>
              <span className="server-badge">XP</span>
            </div>
            <nav className="channel-list">
              <div className="cat-group">
                <div className="cat-label"><span>PERFIL</span></div>
                {[
                  { id: "xp", label: "XP & Conquistas", Icon: Sparkles },
                  { id: "invites", label: "Meus Convites", Icon: Mail },
                  { id: "shop", label: "Lojinha de XP", Icon: Compass },
                  { id: "profile", label: "Perfil & Aparência", Icon: Settings },
                  { id: "activity", label: "Atividade e privacidade", Icon: Shield },
                  { id: "account", label: "Conta & Gaio Plus", Icon: Shield },
                ].map(({ id, label, Icon }) => (
                  <div key={id} className="channel-row">
                    <button
                      className={`channel-item ${profileSection === id ? "active" : ""}`}
                      onClick={() => setProfileSection(id)}
                    >
                      <Icon size={15} />
                      <span>{label}</span>
                    </button>
                  </div>
                ))}
              </div>
            </nav>
          </>
        ) : activeView === "explore" ? (
          <>
            <div className="server-header">
              <span className="server-title">Explorar</span>
              <span className="server-badge">HUB</span>
            </div>
            <nav className="channel-list">
              <div className="cat-group">
                <div className="cat-label"><span>DESCOBRIR</span></div>
                {[
                  { id: "all", label: "Visão geral" },
                  { id: "social", label: "Gaio Social" },
                  { id: "center", label: "Meu Gaio" },
                  { id: "games", label: "Biblioteca de jogos" },
                  { id: "communities", label: "Comunidades públicas" },
                  { id: "news", label: "Novidades do Gaio" },
                  { id: "sponsors", label: "Patrocinadores" },
                ].map((item) => (
                  <div key={item.id} className="channel-row">
                    <button
                      className={`channel-item ${exploreSection === item.id ? "active" : ""}`}
                      onClick={() => {setGameName(null);setExploreSection(item.id)}}
                    >
                      <Compass size={15} />
                      <span>{item.label}</span>
                    </button>
                  </div>
                ))}
                <div className="channel-row">
                  <button
                    className={`channel-item ${exploreSection === "shop" ? "active" : ""}`}
                    onClick={() => setExploreSection("shop")}
                  >
                    <Sparkles size={15} />
                    <span>Lojinha de XP</span>
                  </button>
                </div>
              </div>
            </nav>
          </>
        ) : (
          <>
        {activeServer.bannerUrl && (
          <div style={{ width: "100%", height: 76, overflow: "hidden", flexShrink: 0 }}>
            <img
              src={activeServer.bannerUrl}
              alt={activeServer.name}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </div>
        )}
        <div className="server-header">
          <span className="server-title">{activeServer.name}</span>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span className="server-badge">{activeServer.badge}</span>
            {isOwner && (
              <button
                className="cat-add-btn"
                title="Configurações e cargos da comunidade"
                onClick={() => setModal("settings")}
              >
                <Settings size={14} />
              </button>
            )}
            {!isOwner && activeServer.source === "supabase" && currentUser?.id && (
              <button
                className="cat-add-btn"
                title="Sair da comunidade"
                style={{ color: "#f87171" }}
                onClick={async () => {
                  if (!window.confirm(`Tem certeza que deseja sair de "${activeServer.name}"?`)) return;
                  try {
                    await leaveServer(activeServer.id, currentUser.id);
                    const nextServers = servers.filter((s) => s.id !== activeServer.id);
                    setServers(nextServers);
                    if (nextServers[0]) {
                      setActiveServerId(nextServers[0].id);
                      if (nextServers[0].channels?.[0]) setActiveChannelId(nextServers[0].channels[0].id);
                    } else {
                      setActiveView("explore");
                    }
                  } catch (err) {
                    window.alert(err?.message || "Não foi possível sair da comunidade.");
                  }
                }}
              >
                <LogOut size={14} />
              </button>
            )}
          </div>
        </div>

        <nav className="channel-list">
          {activeServer.source==="supabase" && <ServerDesk key={activeServer.id} server={activeServer}/>}
          {activeServer.source==="supabase" && (roomForm===activeServer.id ? (
            <form key={activeServer.id} style={{padding:10,display:"grid",gap:8}} onSubmit={e=>{
              e.preventDefault();
              const name=e.currentTarget.elements.room.value.trim();
              if(!name)return;
              showRoomForm(null);
              handleSelectChannel({id:crypto.randomUUID(),serverId:activeServer.id,name,type:"voice",category:"TEMPORÁRIAS",temporary:true});
            }}>
              <input name="room" className="field-input" style={{minWidth:0,width:"100%"}} autoFocus required maxLength={40} placeholder="Nome da sala" aria-label="Nome da sala temporária"/>
              <small>Visível na comunidade até todos saírem.</small>
              <button type="submit" className="pill-btn primary">Criar e entrar em voz</button>
              <button type="button" className="pill-btn" onClick={()=>showRoomForm(null)}>Cancelar</button>
            </form>
          ) : <button className="channel-item" onClick={()=>showRoomForm(activeServer.id)}><Plus size={16}/> Sala temporária</button>)}
          {groupedChannels.map(([category, channels]) => (
            <div key={category} className="cat-group">
              <div className="cat-label">
                <span>{category}</span>
                {isOwner && category!=="TEMPORÁRIAS" && (
                  <button
                    className="cat-add-btn"
                    title={`Criar canal em ${category}`}
                    onClick={() => {
                      setNewChannelCategory(category);
                      setNewChannelType(category.includes("VOZ") || category.includes("CALL") ? "voice" : "text");
                      setModal("channel");
                    }}
                  >
                    <Plus size={14} strokeWidth={2.5} />
                  </button>
                )}
              </div>

              {channels.map((ch) => {
                const isActive = ch.id === activeChannel.id;
                const occupants = voiceState[ch.id] || [];
                const isJoined = connectedVoiceId === ch.id;

                return (
                  <div key={ch.id}>
                    <div className="channel-row">
                      <button
                        className={`channel-item ${
                          isActive ? "active" : isJoined ? "voice-active" : ""
                        }`}
                        onClick={() => handleSelectChannel(ch)}
                      >
                        {renderChannelIcon(ch.type)}
                        <span>{ch.name}{ch.temporary&&!isJoined&&ch.count?" · "+ch.count:""}</span>
                        {(ch.type === "voice" || ch.type === "stage") && occupants.length > 0 && (
                          <span className="channel-count">{occupants.length}</span>
                        )}
                      </button>
                      {!ch.temporary && activeServer.channels.length > 1 && (
                        <button
                          className="channel-del-btn"
                          title="Excluir canal"
                          onClick={() => handleDeleteChannel(ch.id)}
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>

                    {(ch.type === "voice" || ch.type === "stage") && occupants.length > 0 && (
                      <div className="voice-occupants">
                        {occupants.map((uid) => {
                          const member = memberMap[uid] || (people[uid] && {name: people[uid].name, avatarText: makeInitials(people[uid].name), avatarBg:"#5865f2"});
                          if (!member) return null;
                          const speaking = people[uid]?.speaking;
                          return (
                            <div key={uid} className="voice-occupant">
                              <span
                                className={`mini-avatar ${speaking ? "speaking" : ""}`}
                                style={{ background: member.avatarBg, overflow: "hidden" }}
                              >
                                {member.avatarUrl ? (
                                  <img
                                    src={member.avatarUrl}
                                    alt={member.name}
                                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                                  />
                                ) : (
                                  member.avatarText
                                )}
                              </span>
                              <span>{member.name}</span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Barra de conexão de voz */}
        {connectedVoiceChannel && (
          <div className="voice-bar">
            <div>
              <div className="voice-status-title">
                <Sparkles size={12} /> Voz conectada
              </div>
              <div className="voice-status-sub">
                {connectedVoiceChannel.name} • {connectedVoiceChannel.serverName}
              </div>
            </div>
            <button
              className="icon-btn danger"
              title="Desconectar"
              onClick={leaveVoice}
            >
              <PhoneOff size={16} />
            </button>
          </div>
        )}
          </>
        )}

        {/* Painel do Usuário */}
        <div className="user-panel">
          <button
            className="user-info-btn"
            title="Abrir meu perfil, XP e lojinha"
            onClick={() => setActiveView("profile")}
          >
            <div className="avatar" style={{ background: currentUser.avatarBg, overflow: "hidden" }}>
              {currentUser.avatarUrl ? (
                <img
                  src={currentUser.avatarUrl}
                  alt={currentUser.name}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              ) : (
                currentUser.avatarText
              )}
              <span className={`status-dot ${social.live[currentUser.id]?.status || "offline"}`} />
            </div>
            <div>
              <div className="user-name">{currentUser.name}</div>
              <div className="user-tag">{muted ? "Mutado" : currentUser.tag}</div>
            </div>
          </button>

          <div className="icon-actions">
            <button
              className={`icon-btn ${muted ? "danger" : ""}`}
              title={muted ? "Ativar microfone" : "Mutar microfone"}
              onClick={toggleMute}
            >
              {muted ? <MicOff size={16} /> : <Mic size={16} />}
            </button>
            <button
              className={`icon-btn ${deafened ? "danger" : ""}`}
              title={deafened ? "Ativar áudio" : "Ensurdecer"}
              onClick={() => setDeafened((v) => !v)}
            >
              {deafened ? <HeadphoneOff size={16} /> : <Headphones size={16} />}
            </button>
            <button
              className="icon-btn"
              title="Sair da conta"
              onClick={handleLogout}
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      {/* Área Principal (Chat ou Palco de Voz) */}
      <main className="main-area">
        <header className="main-header">
          <div className="header-left">
            {activeView === "friends" ? (
              <>
                <Users size={17} />
                <h1 className="header-title">
                  {friendsSection === "dm" && selectedFriend
                    ? selectedFriend.name
                    : friendsSection === "pending"
                    ? "Pedidos pendentes"
                    : friendsSection === "add"
                    ? "Adicionar amigo"
                    : "Amigos"}
                </h1>
                {friendsSection === "dm" && selectedFriend && (
                  <span className="header-topic">@{selectedFriend.handle}</span>
                )}
              </>
            ) : activeView === "profile" ? (
              <>
                <Settings size={17} />
                <h1 className="header-title">Meu Perfil</h1>
              </>
            ) : activeView === "explore" ? (
              <>
                <Compass size={17} />
                <h1 className="header-title">Explorar</h1>
                <span className="header-topic">Comunidades públicas, novidades e parceiros</span>
              </>
            ) : (
              <>
                {renderChannelIcon(activeChannel.type)}
                <h1 className="header-title">{activeChannel.name}</h1>
                {activeChannel.topic && (
                  <span className="header-topic">{activeChannel.topic}</span>
                )}
              </>
            )}
          </div>

          <div className="header-right">
            {activeView === "server" && activeChannel?.id && (
              <button
                className="pill-btn"
                title="Ouvir música juntos via YouTube"
                onClick={() =>
                  setListenChannel((cur) =>
                    cur?.id === activeChannel.id ? null : { id: activeChannel.id, name: activeChannel.name }
                  )
                }
              >
                🎧 {listenChannel?.id === activeChannel.id ? "Fechar música" : "Ouvir junto"}
              </button>
            )}
            {isVoiceView && connectedVoiceId !== activeChannel.id && (
              <button
                className="pill-btn primary"
                onClick={() => joinVoice(activeChannel.id,activeChannel.temporary?activeChannel:null)}
              >
                <Volume2 size={14} /> Entrar na call
              </button>
            )}
            <button
              className="icon-btn"
              title={theme === "light" ? "Mudar para tema escuro" : "Mudar para tema claro"}
              onClick={() => {
                const next = theme === "light" ? "dark" : "light";
                setTheme(next);
                document.documentElement.setAttribute("data-theme", next);
                try {
                  localStorage.setItem("gaio_theme", next);
                } catch {
                  // Ignora storage
                }
              }}
            >
              {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
            </button>
            {activeView === "server" && activeServer?.source === "supabase" && (
              <button
                className="pill-btn"
                title="Impulsionar esta comunidade (Nível 1: ícone animado · Nível 2: banner animado)"
                onClick={() => setModal("boost")}
                style={{ borderColor: "rgba(168,85,247,0.45)", color: "#e9d5ff" }}
              >
                ⚡ Impulsionar{activeServer.boostCount > 0 ? ` (${activeServer.boostCount})` : ""}
              </button>
            )}
            <button
              className="pill-btn"
              title="Conhecer o Gaio Plus"
              onClick={() => setPlusOpen(true)}
              style={{ borderColor: "rgba(255,214,10,0.45)", color: "var(--br-yellow)" }}
            >
              <Sparkles size={14} /> Plus
            </button>
            <NotificationsBell
              userId={currentUser?.id}
              onOpenNotification={(n) => {
                if (n.type === "dm") {
                  setActiveView("friends");
                } else if (n.server_id) {
                  setActiveView("server");
                  setActiveServerId(n.server_id);
                  if (n.channel_id) setActiveChannelId(n.channel_id);
                }
              }}
            />
            <button
              className="pill-btn"
              title="Convidar por @username ou ver convites"
              onClick={() => setModal("invite")}
            >
              <Mail size={14} /> Convites{pendingInvitesCount > 0 ? ` (${pendingInvitesCount})` : ""}
            </button>
            <button
              className="pill-btn"
              title="Abrir meu perfil, XP e lojinha"
              onClick={() => setActiveView("profile")}
            >
              <Settings size={14} /> Perfil
            </button>
            <button
              className={`icon-btn ${showMembers ? "active" : ""}`}
              title="Mostrar/ocultar membros"
              onClick={() => {
                if (window.matchMedia("(max-width:960px)").matches) {
                  setShowMembers(true);
                  setDrawer(v=>!v);
                } else setShowMembers(v=>!v);
              }}
            >
              <Users size={17} />
            </button>
          </div>
        </header>

        {activeView === "friends" ? (
          <FriendsView
            user={currentUser}
            section={friendsSection}
            presence={social.live}
            selectedFriend={selectedFriend}
            onSelectFriend={(f) => {
              setSelectedFriend(f);
              setFriendsSection("dm");
            }}
            onFriendsDataChange={(data) => {
              setFriendsList(data.friends || []);
              setPendingFriendsCount((data.incoming || []).length);
            }}
          />
        ) : activeView === "profile" ? (
          <ProfileView
            user={currentUser}
            section={profileSection}
            presence={social.remote ? social : null}
            onOpenOldModal={() => setModal("users")}
          />
        ) : activeView === "explore" ? (
          exploreSection === "center" ? (
            <CommunityCenter player={player} key={currentUser.id} user={currentUser} friends={friendsList} hub={hub} open={name=>{setGameName(name);setExploreSection("games")}}/>
          ) : exploreSection === "social" ? (
            <SocialHub openGame={name=>{setGameName(name);setExploreSection("games")}} key={currentUser.id} user={currentUser} friends={friendsList} servers={servers} hub={hub} player={player} />
          ) : exploreSection === "games" ? (
            <GameLibrary player={player} key={currentUser.id} user={currentUser} friends={friendsList} live={social.live}
              name={gameName} open={setGameName} message={messageFriend}/>
          ) : exploreSection === "shop" ? (
            <ProfileView
              user={currentUser}
              section="shop"
              onOpenOldModal={() => setModal("users")}
            />
          ) : (
            <ExploreView hub={hub}
              player={player}
              user={currentUser}
              friends={friendsList}
              live={social.live}
              onMessage={messageFriend}
              onOpenGame={(name) => {
                setGameName(name);
                setExploreSection("games");
                setActiveView("explore");
              }}
              joinedServerIds={servers.filter((s) => s.source === "supabase").map((s) => s.id)}
              initialSection={exploreSection}
              onJoined={async (serverId) => {
                await refreshSupabaseServers(currentUser?.id, serverId);
                setActiveView("server");
              }}
              onOpenServer={(serverId) => {
                const target = servers.find((s) => s.id === serverId);
                if (target) handleSelectServer(target);
              }}
            />
          )
        ) : isVoiceView ? (
          <section className="voice-stage" aria-label="Palco de voz">
            {callNotice}
            {mediaError && <div className="media-error">{mediaError}</div>}

            <div className="stage-grid">
              {stageOccupants.map((uid) => {
                const member = memberMap[uid] || (people[uid] && {name: people[uid].name, avatarText: makeInitials(people[uid].name), avatarBg:"#5865f2"});
                if (!member) return null;
                const isMe = uid === currentUser.id;
                const speaking = people[uid]?.speaking;
                const showMyCam = isMe ? cameraStream : people[uid]?.camera;

                return (
                  <div
                    key={uid}
                    className={`stage-tile ${speaking ? "speaking" : ""} ${showMyCam ? "has-video" : ""}`}
                    style={
                      !showMyCam && member.voiceBg
                        ? { background: member.voiceBg }
                        : undefined
                    }
                  >
                    {showMyCam ? (
                      <>
                        <VideoStream stream={showMyCam} mirror={isMe} />
                        <span className="tile-tag">Câmera</span>
                      </>
                    ) : (
                      <div
                        className="tile-avatar"
                        style={{ background: member.avatarBg, overflow: "hidden" }}
                      >
                        {member.avatarUrl ? (
                          <img
                            src={member.avatarUrl}
                            alt={member.name}
                            style={{ width: "100%", height: "100%", objectFit: "cover" }}
                          />
                        ) : (
                          member.avatarText
                        )}
                      </div>
                    )}
                    <div className="tile-name">
                      {member.name}
                      {isMe && muted ? " (mudo)" : ""}
                    </div>
                  </div>
                );
              })}

              {stageOccupants.filter(uid=>uid!==currentUser.id && people[uid]?.screen).map(uid=>(
                <div key={"screen-"+uid} className="stage-tile has-video" style={{gridColumn:"1 / -1",aspectRatio:"16 / 9"}}>
                  <VideoStream stream={people[uid].screen} />
                  <div className="tile-name">Tela de {people[uid].name}</div>
                </div>
              ))}
              {/* Tile separado para compartilhamento de tela */}
              {connectedVoiceId === activeChannel.id && screenOn && screenStream && (
                <div className="stage-tile has-video" style={{ gridColumn: "1 / -1", aspectRatio: "16 / 7" }}>
                  <VideoStream stream={screenStream} />
                  <span className="tile-tag">Tela ao vivo</span>
                  <div className="tile-name">{currentUser.name} está compartilhando a tela</div>
                </div>
              )}

              {stageOccupants.length === 0 && (
                <div className="channel-welcome" style={{ gridColumn: "1 / -1", border: "none" }}>
                  <div className="welcome-icon">
                    <Volume2 size={24} />
                  </div>
                  <div className="welcome-title">Sala vazia por enquanto</div>
                  <div className="welcome-sub">
                    Clique em &ldquo;Entrar na call&rdquo; para abrir o palco de voz e câmera.
                  </div>
                </div>
              )}
            </div>

            {connectedVoiceId === activeChannel.id && (
              <div className="stage-controls">
                <button
                  className={`ctrl-btn ${muted ? "off" : ""}`}
                  title={muted ? "Desmutar" : "Mutar"}
                  onClick={toggleMute}
                >
                  {muted ? <MicOff size={18} /> : <Mic size={18} />}
                </button>
                <button
                  className={`ctrl-btn ${videoOn ? "on-blue" : ""}`}
                  title={videoOn ? "Desligar câmera" : "Ligar câmera"}
                  onClick={toggleCamera}
                >
                  {videoOn ? <Video size={18} /> : <VideoOff size={18} />}
                </button>
                <button
                  className={`ctrl-btn ${screenOn ? "on-blue" : ""}`}
                  title={screenOn ? "Parar tela" : "Compartilhar tela"}
                  onClick={toggleScreen}
                >
                  <MonitorUp size={18} />
                </button>
                <button className="ctrl-btn" title="Configurações da chamada" aria-haspopup="dialog"
                  onClick={() => callDialog.current.showModal()}>
                  <Settings size={18} />
                </button>
                <dialog ref={callDialog} className="call-dialog" aria-labelledby="call-title"
                  onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
                  <div>
                    <header>
                      <h2 id="call-title">Áudio e vídeo</h2>
                      <button className="ctrl-btn" aria-label="Fechar" onClick={() => callDialog.current.close()}>
                        <X size={18} />
                      </button>
                    </header>
                    {settings}
                  </div>
                </dialog>
                <button
                  className="ctrl-btn hangup"
                  title="Sair da call"
                  onClick={leaveVoice}
                >
                  <PhoneOff size={18} />
                </button>
              </div>
            )}
          </section>
        ) : (
          <>
            <ChannelTools key={currentUser.id+activeChannel.id} user={currentUser.id} id={activeChannel.id} messages={currentMessages} members={memberMap}>
            {(filteredMessages) => (
            <section className="messages-wrap" aria-label="Mensagens">
              <div className="channel-welcome">
                <div className="welcome-icon">
                  <Hash size={24} strokeWidth={2.4} />
                </div>
                <div className="welcome-title">Bem-vindo a #{activeChannel.name}</div>
                <div className="welcome-sub">
                  {chat.state.welcome || activeChannel.topic || `Este é o início do canal #${activeChannel.name}.`}
                </div>
              </div>

              {filteredMessages.map((msg) => {
                const author = memberMap[msg.authorId] || (msg.authorName ? {name:msg.authorName,avatarText:makeInitials(msg.authorName)} : currentUser);
                return (
                  <article key={msg.id} className="msg-row">
                    <div
                      className="avatar"
                      style={{ background: author.avatarBg, overflow: "hidden" }}
                    >
                      {author.avatarUrl ? (
                        <img
                          src={author.avatarUrl}
                          alt={author.name}
                          style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        />
                      ) : (
                        author.avatarText
                      )}
                    </div>
                    <div className="msg-body">
                      <div className="msg-meta">
                        <span
                          className="msg-author"
                          style={{ color: author.roleColor || "var(--text)" }}
                        >
                          {author.name}
                        </span>
                        <span className="msg-time">{msg.time}</span>
                      </div>
                      <ChatMessage chat={chat} msg={msg} messages={currentMessages} own={msg.authorId===currentUser.id}><MessageContent content={msg.text} /></ChatMessage>
                    </div>
                    <div className="msg-actions">
                      <button
                        className="icon-btn"
                        title="Denunciar mensagem"
                        onClick={() =>
                          setReportTarget({
                            type: "message",
                            id: msg.id,
                            preview: msg.text,
                          })
                        }
                      >
                        <Flag size={13} />
                      </button>
                      {msg.authorId === currentUser.id && (
                        <button
                          className="icon-btn danger"
                          title="Apagar mensagem"
                          onClick={() => handleDeleteMessage(msg.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </section>
            )}
            </ChannelTools>

            <ChatBar chat={chat} messages={currentMessages} setDraft={setDraft}/>
            <form className="composer-wrap" onSubmit={handleSendMessage}>
              <div className="composer-box" style={{ position: "relative" }}>
                {showPicker && (
                  <MediaPicker
                    onClose={() => setShowPicker(false)}
                    onSelectEmoji={(em) => setDraft((d) => d + em)}
                    onSelectSticker={async (id) => {
                      setShowPicker(false);
                      if (!activeChannel?.id) return;
                      const token = `[sticker:${id}]`;
                      const nowTime = new Date().toLocaleTimeString("pt-BR", {
                        hour: "2-digit",
                        minute: "2-digit",
                      });
                      const localMsg = {
                        id: `m-${Date.now()}`,
                        authorId: currentUser.id,
                        text: token,
                        time: nowTime,
                      };
                      if (isSupabaseConfigured && supabase && activeServer?.source === "supabase") {
                        await sendSupabaseMessage({
                          channelId: activeChannel.id,
                          authorId: currentUser.id,
                          content: token,
                        });
                      }
                      setMessagesByChannel((prev) => ({
                        ...prev,
                        [activeChannel.id]: [...(prev[activeChannel.id] || []), localMsg],
                      }));
                    }}
                    onSelectGif={async (url) => {
                      setShowPicker(false);
                      if (!activeChannel?.id) return;
                      const token = `[img:${url}]`;
                      const nowTime = new Date().toLocaleTimeString("pt-BR", {
                        hour: "2-digit",
                        minute: "2-digit",
                      });
                      const localMsg = {
                        id: `m-${Date.now()}`,
                        authorId: currentUser.id,
                        text: token,
                        time: nowTime,
                      };
                      if (isSupabaseConfigured && supabase && activeServer?.source === "supabase") {
                        await sendSupabaseMessage({
                          channelId: activeChannel.id,
                          authorId: currentUser.id,
                          content: token,
                        });
                      }
                      setMessagesByChannel((prev) => ({
                        ...prev,
                        [activeChannel.id]: [...(prev[activeChannel.id] || []), localMsg],
                      }));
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
                      if (!file || !activeChannel?.id) return;
                      try {
                        setMediaError("");
                        const token = await uploadMediaFile(file);
                        const nowTime = new Date().toLocaleTimeString("pt-BR", {
                          hour: "2-digit",
                          minute: "2-digit",
                        });
                        const localMsg = {
                          id: `m-${Date.now()}`,
                          authorId: currentUser.id,
                          text: token,
                          time: nowTime,
                        };
                        if (isSupabaseConfigured && supabase && activeServer?.source === "supabase") {
                          await sendSupabaseMessage({
                            channelId: activeChannel.id,
                            authorId: currentUser.id,
                            content: token,
                          });
                        }
                        setMessagesByChannel((prev) => ({
                          ...prev,
                          [activeChannel.id]: [...(prev[activeChannel.id] || []), localMsg],
                        }));
                      } catch (err) {
                        setMediaError(err?.message || "Erro ao enviar arquivo.");
                      }
                    }}
                  />
                </label>
                <input
                  className="composer-input"
                  value={draft}
                  onChange={(e) => {setDraft(e.target.value);chat.typing()}}
                  placeholder={`Conversar em #${activeChannel.name} como ${currentUser.name}`}
                  aria-label="Mensagem"
                />
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setShowPicker((v) => !v)}
                  title="GIFs, Stickers e Emojis"
                  aria-label="GIFs, Stickers e Emojis"
                  style={{ flexShrink: 0 }}
                >
                  <Smile size={16} />
                </button>
                <button type="submit" className="send-btn" title="Enviar">
                  <Send size={15} strokeWidth={2.4} />
                </button>
              </div>
            </form>
          </>
        )}
      </main>

      {/* Sidebar de Membros */}
      {(showMembers || showDock) && (
        <aside className={drawer ? "members-sidebar drawer-open" : "members-sidebar"} aria-label="Chamada e membros">
          {showDock && (
            <CallDock key={connectedVoiceId} channel={connectedVoiceChannel} people={people}
              self={currentUser.id} startedAt={startedAt} Stream={VideoStream}
              muted={muted} videoOn={videoOn} toggleMute={toggleMute} toggleCamera={toggleCamera}
              leave={leaveVoice} expand={returnToCall} notice={callNotice} error={mediaError} />
          )}
          {showMembers && <SocialPanel openGame={name=>{setGameName(name);setExploreSection("games");setActiveView("explore");setDrawer(false)}} key={[currentUser.id,activeView,activeServer.id,direct?.id].join(":")}
            social={social} user={currentUser} server={activeServer} servers={servers}
            view={activeView} friends={friendsList} dm={direct} message={messageFriend}
            hide={()=>setDrawer(false)} />}
        </aside>
      )}

      {/* Modal: Criar Servidor / Grupo */}
      {modal === "server" && (
        <div className="modal-backdrop" onClick={() => setModal(null)}>
          <form
            className="modal-card"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreateServer}
          >
            <div className="modal-head">
              <span className="modal-title">Criar servidor / grupo</span>
              <button type="button" className="icon-btn" onClick={() => setModal(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="field">
              <label>Nome do grupo</label>
              <input
                value={newServerName}
                onChange={(e) => setNewServerName(e.target.value)}
                placeholder="Ex.: Galera do Café"
                autoFocus
                required
              />
            </div>
            <div className="field">
              <label>Cor de destaque</label>
              <div className="color-row">
                {BR_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`color-swatch ${newServerAccent === c ? "active" : ""}`}
                    style={{ background: c }}
                    onClick={() => setNewServerAccent(c)}
                  />
                ))}
              </div>
            </div>
            <div className="modal-actions">
              <button type="button" className="pill-btn" onClick={() => setModal(null)}>
                Cancelar
              </button>
              <button type="submit" className="pill-btn primary">
                Criar grupo
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Criar Canal / Sala */}
      {modal === "channel" && (
        <div className="modal-backdrop" onClick={() => setModal(null)}>
          <form
            className="modal-card"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreateChannel}
          >
            <div className="modal-head">
              <span className="modal-title">Criar canal / sala</span>
              <button type="button" className="icon-btn" onClick={() => setModal(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="field">
              <label>Tipo</label>
              <select
                value={newChannelType}
                onChange={(e) => setNewChannelType(e.target.value)}
              >
                <option value="text">Texto (#)</option>
                <option value="voice">Voz / Câmera</option>
                <option value="stage">Palco / Watch Party</option>
              </select>
            </div>
            <div className="field">
              <label>Nome</label>
              <input
                value={newChannelName}
                onChange={(e) => setNewChannelName(e.target.value)}
                placeholder={newChannelType === "text" ? "ex.: memes-e-links" : "ex.: Sala do Café"}
                autoFocus
                required
              />
            </div>
            <div className="field">
              <label>Categoria</label>
              <input
                value={newChannelCategory}
                onChange={(e) => setNewChannelCategory(e.target.value)}
                placeholder="COMUNIDADE"
              />
            </div>
            <div className="field">
              <label>Descrição (opcional)</label>
              <input
                value={newChannelTopic}
                onChange={(e) => setNewChannelTopic(e.target.value)}
                placeholder="Sobre o que é esse canal?"
              />
            </div>
            <div className="modal-actions">
              <button type="button" className="pill-btn" onClick={() => setModal(null)}>
                Cancelar
              </button>
              <button type="submit" className="pill-btn primary">
                Criar canal
              </button>
            </div>
          </form>
        </div>
      )}

      <ProfileModal
        open={modal === "users"}
        onClose={() => setModal(null)}
        user={currentUser}
        onUpdated={(userId, patch) => {
          setMembers((prev) =>
            prev.map((m) =>
              m.id === userId
                ? {
                    ...m,
                    name: patch.name,
                    handle: patch.handle,
                    tag: patch.tag,
                    avatarUrl: patch.avatarUrl,
                    avatarBg: patch.avatarBg,
                    voiceBg: patch.voiceBg,
                    avatarText: makeInitials(patch.name),
                    customStatus: patch.customStatus,
                  }
                : m
            )
          );
        }}
      />

      <ExploreModal
        open={modal === "explore"}
        onClose={() => setModal(null)}
        user={currentUser}
        joinedServerIds={servers.filter((s) => s.source === "supabase").map((s) => s.id)}
        onJoined={(serverId) => refreshSupabaseServers(currentUser?.id, serverId)}
      />

      <InviteModal
        open={modal === "invite"}
        onClose={() => setModal(null)}
        server={activeServer}
        user={currentUser}
        onAccepted={(serverId) => refreshSupabaseServers(currentUser?.id, serverId)}
        onServerSynced={(oldId, synced) => {
          const mapped = {
            id: synced.id,
            name: synced.name,
            initials: synced.short || makeInitials(synced.name),
            badge: synced.isPublic ? "PÚBLICA" : "PRIVADA",
            accent: synced.accent || "#00D26A",
            ownerId: synced.ownerId,
            isPublic: synced.isPublic,
            description: synced.description || "",
            inviteCode: synced.inviteCode || "",
            source: "supabase",
            channels: synced.channels,
          };
          setServers((prev) => prev.map((s) => (s.id === oldId ? mapped : s)));
          setActiveServerId(mapped.id);
          if (mapped.channels[0]) setActiveChannelId(mapped.channels[0].id);
        }}
      />

      <BoostModal
        open={modal === "boost"}
        onClose={() => setModal(null)}
        server={activeServer}
        onBoosted={(serverId, patch) => {
          setServers((prev) =>
            prev.map((s) =>
              s.id === serverId
                ? {
                    ...s,
                    ...(patch.boostCount !== undefined ? { boostCount: patch.boostCount } : {}),
                    ...(patch.boostLevel !== undefined ? { boostLevel: patch.boostLevel } : {}),
                  }
                : s
            )
          );
        }}
      />
      <ServerSettingsModal
        open={modal === "settings"}
        onClose={() => setModal(null)}
        server={activeServer}
        onUpdated={(serverId, patch) => {
          setServers((prev) =>
            prev.map((s) =>
              s.id === serverId
                ? {
                    ...s,
                    ...(patch.name ? { name: patch.name, initials: makeInitials(patch.name) } : {}),
                    ...(patch.accent ? { accent: patch.accent } : {}),
                    ...(patch.iconUrl !== undefined ? { iconUrl: patch.iconUrl } : {}),
                    ...(patch.bannerUrl !== undefined ? { bannerUrl: patch.bannerUrl } : {}),
                    ...(patch.description !== undefined ? { description: patch.description } : {}),
                    ...(patch.roles !== undefined ? { roles: patch.roles } : {}),
                    ...(patch.category !== undefined ? { category: patch.category } : {}),
                    ...(patch.boostCount !== undefined ? { boostCount: patch.boostCount } : {}),
                    ...(patch.boostLevel !== undefined ? { boostLevel: patch.boostLevel } : {}),
                    ...(patch.isPublic !== undefined
                      ? { isPublic: patch.isPublic, badge: patch.isPublic ? "PÚBLICA" : "PRIVADA" }
                      : {}),
                  }
                : s
            )
          );
        }}
      />
      <ReportModal
        open={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        reporterId={currentUser?.id}
        target={reportTarget}
      />

      <PlusModal open={plusOpen} onClose={() => setPlusOpen(false)} />
      <VideoPlayer hub={hub} player={player} occupied={Boolean(listenChannel || showDock)} />
      {/* Player persistente "Ouvir junto" — segue o usuário entre canais e abas */}
      {listenChannel && (
        <ListenTogetherPanel
          channelId={listenChannel.id}
          channelName={listenChannel.name}
          currentUser={currentUser}
          floating={activeView !== "server" || activeChannel?.id !== listenChannel.id}
          onClose={() => setListenChannel(null)}
        />
      )}
    </div>
  );
}
