import { extra } from "./catalog";
export const games = [
  [
    "Roblox",
    "Criação",
    "Explore experiências criadas pela comunidade ou construa seu próprio mundo.",
    "#8853ff",
  ],
  [
    "VALORANT",
    "Tiro",
    "Combine as habilidades dos agentes com a mira em rodadas de ataque e defesa.",
    "#ff415a",
  ],
  [
    "Stardew Valley",
    "Simulação",
    "Cultive sua fazenda, explore as minas e conheça os moradores da vila.",
    "#00aa85",
  ],
  [
    "Counter-Strike 2",
    "Tiro",
    "Organize a economia da equipe e dispute cada ponto do mapa.",
    "#f68c16",
  ],
  [
    "League of Legends",
    "MOBA",
    "Escolha seu campeão e avance pelas rotas até o Nexus adversário.",
    "#177ddf",
  ],
  [
    "Minecraft",
    "Criação",
    "Construa bloco a bloco ou encare a primeira noite no modo sobrevivência.",
    "#77aa34",
  ],
  [
    "Grand Theft Auto V",
    "Ação",
    "Acompanhe três protagonistas por Los Santos em uma sequência de grandes golpes.",
    "#098879",
  ],
  [
    "Fortnite",
    "Battle royale",
    "Salte do ônibus e dispute a última posição em pé na ilha.",
    "#a441df",
  ],
  [
    "Dota 2",
    "MOBA",
    "Domine heróis, controle as rotas e defenda seu Ancestral.",
    "#de5222",
  ],
  [
    "Rocket League",
    "Esporte",
    "Use o impulso do carro para marcar gols até pelo ar.",
    "#0676ea",
  ],
  [
    "Overwatch",
    "Tiro",
    "Alterne entre heróis e combine funções para conquistar objetivos em equipe.",
    "#ea9024",
  ],
  [
    "ELDEN RING",
    "RPG",
    "Explore as Terras Intermédias e enfrente semideuses com uma build própria.",
    "#b68e42",
  ],
  [
    "Apex Legends",
    "Battle royale",
    "Monte um esquadrão de lendas e combine habilidades para sobreviver.",
    "#eb364a",
  ],
  ...extra,
].map(([name, genre, description, color], index) => ({
  name,
  genre,
  description,
  color,
  index,
}));
export const findGame = (name) =>
  games.find((g) => g.name.toLowerCase() === name?.toLowerCase());
