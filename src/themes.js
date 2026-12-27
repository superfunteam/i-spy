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
export const options = {
  rounds: [3, 5, 10],
  seconds: [15, 30, 60],
  theme: ["Shuffle", ...Object.keys(themes), "Beach"],
  density: ["Chill", "Classic", "Chaos"],
  animate: [true, false],
};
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
