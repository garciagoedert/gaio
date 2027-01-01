export const INITIAL_SERVERS = [
  {
    id: "srv-gaio",
    name: "Gaio Brasil",
    initials: "GB",
    badge: "OFICIAL",
    accent: "#00D26A",
    channels: [
      { id: "c-boas-vindas", category: "COMUNIDADE", name: "boas-vindas", type: "text", topic: "Comece por aqui — apresente-se e crie seu espaço." },
      { id: "c-geral", category: "COMUNIDADE", name: "geral", type: "text", topic: "Papo livre, rápido e em tempo real." },
      { id: "c-novidades", category: "COMUNIDADE", name: "novidades-gaio", type: "text", topic: "Atualizações do web app e do futuro app nativo." },
      { id: "v-resenha", category: "CANAIS DE VOZ", name: "Resenha Principal", type: "voice", topic: "Call aberta da comunidade" },
      { id: "v-foco", category: "CANAIS DE VOZ", name: "Sala de Foco", type: "voice", topic: "Trabalhar e estudar em call leve" },
      { id: "v-palco", category: "CANAIS DE VOZ", name: "Palco / Watch Party", type: "stage", topic: "Transmissões e sessões sincronizadas" },
    ],
  },
];

// Sem usuários ou mensagens fictícias — apenas contas reais cadastradas
export const INITIAL_MEMBERS = [];
export const INITIAL_MESSAGES = {};
export const INITIAL_VOICE_STATE = {};
