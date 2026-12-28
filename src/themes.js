export const themes = {
  Faces:
    "🤨 😁 😆 😂 😇 😍 🥰 🤪 😜 😛 😋 😉 😃 😎 🤩 😅 😄 😏 😬 🥳 😮 🤓 😑 😒 😌 😵 😐 🙃 🫠 🤭 😘 😴 😲 😭 🥸 😤 😱 😓 🤔 🥹",
  Animals:
    "🐔 🐱 🐶 🐹 🦊 🐻 🐼 🐮 🐷 🐭 🐵 🙈 🙊 🐸 🐯 🐰 🐨 🦁 🐤 🐥 🐧 🐦 🦉 🦄 🐴 🐝 🐙 🐳 🦋 🦆 🐺 🐗 🐲 🐢 🐞 🦀",
  Food: "🍒 🍓 🍇 🍑 🍊 🍋 🍉 🍎 🍍 🥑 🍅 🍄 🌽 🍕 🍔 🍟 🌭 🥨 🍗 🌮 🍙 🍣 🍤 🍦 🍩 🍪 🍰 🧁 🍭 🍬 🍫 🥐 🥝 🥞 🍌 🍐",
  Stuff:
    "🚀 🛸 🎯 🎮 🥁 🎸 🎷 🏆 💎 🎁 🎈 🪩 🔮 🔔 ⏰ 💡 🧲 🛼 🚲 🚗 🚕 🚌 🚁 💣 👑 🧢 🧸 ⚽ 🏀 🏓 🎲 🎳 🎨 🎧 📸 🪀",
};
for (const key in themes)
  themes[key] = themes[key]
    .split(" ")
    .map((s) => s.codePointAt(0).toString(16));
// The extra opening time belongs to the briefing, never to the hunt.
export const readyMs = 3200;
export const openingMs = 2300;
export const scrambleMs = 5000;
export const victoryMs = 1100;
export const defaults = {
  mode: "Shuffle",
  rounds: 5,
  seconds: 30,
  theme: "Shuffle",
  density: "Classic",
  animate: true,
};
export const illustrations = {
  Beach: {
    folder: "beach",
    plate: "shore",
    icon: "D12",
    prompt: "Find this on the beach!",
  },
  Airport: {
    folder: "airport",
    plate: "concourse",
    icon: "D8",
    prompt: "Find this at the airport!",
    title: "Last Call for Ham",
  },
  Park: {
    folder: "park",
    plates: ["comet", "rush", "serpent"],
    icon: "C1",
    title: "Popcorn Panic",
    prompt: "Find this at the park!",
  },
  School: {
    folder: "school",
    plates: ["castle", "cosmos", "reef"],
    icon: "G1",
    title: "The Great Goose Chase",
    prompt: "Find this at the talent show!",
  },
  Mall: {
    folder: "mall",
    plates: ["galleria", "plaza", "palms"],
    icon: "A1",
    title: "Farts in the Mall",
    prompt: "Find this at the mall!",
  },
};
export const waldoThemes = Object.keys(illustrations);
export const whodunit = "Who farted?";
export const emojiThemes = ["Faces", whodunit, "Animals", "Food", "Stuff"];
export const options = {
  mode: ["Emoji", "Waldo", "Shuffle"],
  rounds: [3, 5, 10],
  seconds: [15, 30, 60],
  theme: ["Shuffle", ...emojiThemes],
  density: ["Chill", "Classic", "Chaos"],
  animate: [true, false],
};
// Keep Shuffle balanced. Give an odd round to Waldo when there is another
// distinct picture to play, otherwise use it for emoji.
export function waldoCount({ mode, rounds }) {
  if (mode === "Emoji") return 0;
  if (mode === "Waldo") return rounds;
  return waldoThemes.length > Math.floor(rounds / 2)
    ? Math.ceil(rounds / 2)
    : Math.floor(rounds / 2);
}

export function roundTheme(config, round, pictures = waldoThemes) {
  const emojiRounds = config.rounds - waldoCount(config);
  if (round > emojiRounds)
    return pictures[(round - emojiRounds - 1) % pictures.length];
  return config.theme === "Shuffle"
    ? emojiThemes[(round - 1) % emojiThemes.length]
    : config.theme;
}

export const spies = [
  "Fox",
  "Frog",
  "Shadow",
  "Ducky",
  "Chomp",
  "Incognito",
  "Bandit",
  "Inky",
  "Bruno",
  "Byte",
  "Ninja",
  "Zest",
];
