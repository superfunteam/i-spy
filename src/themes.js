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
export const defaults = {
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
};
export const finale = ["Beach", "Airport"];
const emojiThemes = Object.keys(themes);
export const options = {
  rounds: [3, 5, 10],
  seconds: [15, 30, 60],
  theme: ["Shuffle", ...emojiThemes],
  density: ["Chill", "Classic", "Chaos"],
  animate: [true, false],
};
export function roundTheme({ rounds, theme }, round) {
  const emojiRounds = rounds - finale.length;
  if (round > emojiRounds) return finale[round - emojiRounds - 1];
  return theme === "Shuffle"
    ? emojiThemes[(round - 1) % emojiThemes.length]
    : theme;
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
