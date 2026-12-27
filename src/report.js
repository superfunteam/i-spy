// One print master for the in-game sheet and the exported social card.
// Only the selected agent's public stats go into the image.
const ink = "#230e43",
  pink = "#d81455",
  paper = "#fffbef",
  muted = "#67557c";

export function metrics(p, total, rounds) {
  const fastest = Math.min(...p.finds.map(({ ms }) => ms));
  return {
    standing:
      total === 1
        ? "Solo mission"
        : p.score
          ? `#${p.place} of ${total}`
          : "Case closed",
    clues: `${p.finds.length}/${rounds}`,
    accuracy: p.attempts
      ? Math.round((100 * p.finds.length) / p.attempts) + "%"
      : "—",
    time: !Number.isFinite(fastest)
      ? "—"
      : fastest < 100
        ? "<0.1s"
        : (fastest / 1000).toFixed(1) + "s",
  };
}

async function picture(src) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

export async function printReport(canvas, p, total, config) {
  const [logo, agent] = await Promise.all([
    picture("/art/logo.webp"),
    picture(`/spies/${p.avatar}.webp`),
    document.fonts.load("900 96px Allo"),
  ]);
  const { standing, clues, accuracy, time } = metrics(p, total, config.rounds);
  const ctx = canvas.getContext("2d");
  const text = (
    str,
    x,
    y,
    size,
    color = ink,
    align = "center",
    width = 960,
    weight = 900,
  ) => {
    ctx.font = `${weight} ${size}px Allo, sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;
    ctx.fillText(str, x, y, width);
  };
  function box(x, y, w, h, r, color, stroke = 0) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fillStyle = color;
    ctx.fill();
    if (stroke) {
      ctx.lineWidth = stroke;
      ctx.strokeStyle = ink;
      ctx.stroke();
    }
  }
  function rule(y) {
    ctx.fillStyle = ink;
    for (let x = 56; x < 1010; x += 36) ctx.fillRect(x, y, 21, 5);
  }
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.fillStyle = "#eaebee";
  for (let y = 30; y < 1350; y += 48) ctx.fillRect(0, y, 1080, 2);
  for (const x of [19, 1061]) {
    ctx.fillStyle = "#dfd7cd";
    for (let y = 35; y < 1350; y += 56) {
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.drawImage(logo, 58, 32, 312, 144);
  text("MISSION REPORT", 1018, 88, 74, ink, "right", 605);
  text(
    `${config.mode}   /   ${config.rounds} rounds   /   ${config.density}`,
    1018,
    153,
    40,
    muted,
    "right",
    585,
    760,
  );
  rule(205);

  // Taped, slightly crooked agent portrait, with a sunburst in the sight color.
  ctx.save();
  ctx.translate(253, 436);
  ctx.rotate(-0.078);
  box(-176, -172, 352, 356, 16, ink);
  box(-176, -183, 352, 356, 16, "white", 7);
  box(-157, -164, 314, 314, 7, p.color, 5);
  ctx.clip();
  ctx.fillStyle = "#ffffff42";
  for (let i = 0; i < 16; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-23, -270);
    ctx.lineTo(23, -270);
    ctx.fill();
    ctx.rotate(Math.PI / 8);
  }
  ctx.shadowColor = "#230e4344";
  ctx.shadowOffsetY = 8;
  ctx.drawImage(agent, -146, -151, 292, 292);
  ctx.restore();
  ctx.save();
  ctx.translate(237, 254);
  ctx.rotate(0.075);
  box(-90, -18, 180, 36, 1, "#ffdc34ef");
  ctx.clip();
  ctx.rotate(0.55);
  for (let x = -120; x <= 120; x += 32) box(x, -80, 13, 160, 0, "#fff19ca8");
  ctx.restore();

  text("AGENT", 495, 304, 43, muted, "left");
  let size = 109;
  ctx.font = `900 ${size}px Allo`;
  size = Math.max(
    56,
    Math.min(size, (size * 516) / Math.max(1, ctx.measureText(p.name).width)),
  );
  text(p.name, 495, 395, size, ink, "left", 522);
  ctx.save();
  ctx.translate(746, 530);
  ctx.rotate(-0.062);
  ctx.strokeStyle = pink;
  for (const inset of [0, 12]) {
    ctx.lineWidth = inset ? 3 : 8;
    ctx.beginPath();
    ctx.roundRect(
      -238 + inset,
      -53 + inset,
      476 - 2 * inset,
      106 - 2 * inset,
      12,
    );
    ctx.stroke();
  }
  text(standing.toUpperCase(), 0, 3, 71, pink, "center", 420);
  ctx.restore();

  box(63, 677, 954, 160, 32, ink);
  box(63, 666, 954, 160, 32, "#ffdc3c", 8);
  text("★", 155, 747, 88);
  text("★", 925, 747, 88);
  text(
    `${p.score.toLocaleString("en-US")} PTS`,
    540,
    754,
    134,
    ink,
    "center",
    632,
  );
  const stats = [
    ["Clues found", clues],
    ["Accuracy", accuracy],
    ["Fastest", time],
  ];
  stats.forEach(([label, value], i) => {
    const x = 220 + 320 * i;
    if (i) box(x - 160, 890, 4, 125, 2, "#cbbfd4");
    text(value, x, 929, 84, ink, "center", 290);
    text(label, x, 1004, 42, muted, "center", 286, 760);
  });
  rule(1060);
  text("ROUNDS", 68, 1138, 42, ink, "left");
  const step = Math.min(110, 720 / config.rounds);
  for (let i = 0; i < config.rounds; i++) {
    const hit = p.finds.some((f) => f.round === i + 1);
    const x = 1012 - step * (config.rounds - i - 0.5);
    box(x - 30, 1105, 60, 60, 30, hit ? ink : "#eee8e2");
    text(String(i + 1), x, 1139, 36, hit ? "#fff" : muted);
    if (hit) text("★", x, 1099, 36, pink);
  }
  rule(1205);
  for (let i = 0; i < 300; i += 24) {
    box(65 + i, 1250, 5, 58, 0, ink);
    box(74 + i, 1250, i % 48 === 0 ? 11 : 6, 58, 0, ink);
  }
  text("myspies.superfun.games", 1015, 1285, 50, ink, "right", 625, 815);
  const blob = await new Promise((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
  if (!blob) throw new Error("Unable to print card");
  return new File([blob], "my-spies-mission-report.png", { type: "image/png" });
}

// Generate the file before the tap to retain the browser's share activation.
export async function shareReport(file) {
  try {
    if (navigator.share && navigator.canShare?.({ files: [file] })) {
      await navigator.share({
        files: [file],
        title: "My Spies · Mission report",
      });
      return;
    }
  } catch (error) {
    if (error.name === "AbortError") return;
  }
  const a = document.createElement("a");
  a.download = file.name;
  a.href = URL.createObjectURL(file);
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return "Saving your report as a PNG";
}
