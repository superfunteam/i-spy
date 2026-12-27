import { createServer } from "node:http";
import { randomInt } from "node:crypto";
import { Server } from "socket.io";
import { Room, settings } from "./game.js";

export function makeServer(handler, timing) {
  const http = createServer(handler);
  const io = new Server(http, {
    serveClient: false,
    transports: ["polling", "websocket"],
    maxHttpBufferSize: 4096,
    pingInterval: 10000,
    pingTimeout: 12000,
  });
  const rooms = new Map();
  io.on("connection", (socket) => {
    let watching;
    let room,
      actor,
      tokens = 150,
      last = Date.now();
    const owns = () =>
      room && rooms.get(room.code) === room && actor?.socket === socket;
    function attach(r, p) {
      if (watching) socket.leave(watching);
      room = r;
      actor = p;
      clearTimeout(p.expiry);
      if (p.socket && p.socket !== socket) p.socket.emit("closed");
      p.socket = socket;
      if (p === r.host && r.local) r.local.socket = socket;
      socket.emit("session", { code: r.code, token: p.token, id: p.id });
      r.send();
    }
    const fail = (message) => socket.emit("problem", message);
    socket.use((_, next) => {
      tokens = Math.min(150, tokens + (Date.now() - last) * 0.08);
      last = Date.now();
      if (--tokens >= 0) next();
      else socket.disconnect();
    });
    socket.on("host", (config) => {
      if (owns()) return;
      if (rooms.size >= 900)
        return fail("All rooms are busy. Try again shortly.");
      let code;
      do {
        code = String(randomInt(100, 1000));
      } while (rooms.has(code));
      const r = new Room(
        code,
        socket,
        config,
        () => {
          r.destroy();
          rooms.delete(code);
        },
        timing,
      );
      r.notifyPicker = (ids) => io.to("picks-" + code).emit("taken", code, ids);
      rooms.set(code, r);
      attach(r, r.host);
    });
    socket.on("watch", (code) => {
      if (owns()) return;
      if (watching) socket.leave(watching);
      if (typeof code !== "string" || !/^\d{3}$/.test(code)) return;
      watching = "picks-" + code;
      socket.join(watching);
      socket.emit(
        "taken",
        code,
        rooms.get(code)?.players.map((p) => p.avatar) || [],
      );
    });
    socket.on("join", (data) => {
      if (owns()) return;
      const r = rooms.get(data?.code);
      if (!r) return fail("Room not found. Check the code on the TV.");
      if (data.token) {
        const p = [r.host, ...r.players].find(
          (p) => !p.local && p.token === data.token,
        );
        return p ? attach(r, p) : fail("Your seat expired. Join again.");
      }
      const name =
        typeof data.name === "string"
          ? data.name
              .replace(/[\p{Cc}\p{Cf}]/gu, "")
              .trim()
              .slice(0, 14)
          : "";
      if (!name) return fail("Enter your player name.");
      if (!["lobby", "final"].includes(r.phase))
        return fail("Game in progress. Join after the final round.");
      if (r.players.some((p) => p.name.toLowerCase() === name.toLowerCase()))
        return fail("That name is taken. Try another.");
      if (r.players.some((p) => p.avatar === data.avatar))
        return fail("That spy is taken. Pick another.");
      const p = r.add(name, false, data.avatar);
      if (!p) return fail("Room full. Up to eight players can join.");
      attach(r, p);
    });
    socket.on("act", (action, value) => {
      if (!owns()) return;
      const host = actor === room.host;
      if (action === "leave") {
        if (host) room.close();
        else {
          room.remove(actor);
          socket.emit("closed");
        }
        room = actor = null;
        return;
      }
      if (!host && actor !== room.captain) return;
      if (action === "start") return room.start();
      if (action === "resume") return room.resume();
      if (action === "pause") return room.pause();
      if (!host) return;
      if (action === "lobby") return room.lobby();
      if (room.phase !== "lobby") return;
      if (action === "set") room.config = settings(value);
      if (action === "remove") {
        const p = room.players.find((v) => v.id === value);
        if (!p) return;
        if (!p.local) {
          p.socket?.emit("closed");
          p.socket = null;
          clearTimeout(p.expiry);
        }
        return room.remove(p);
      }
      if (action === "local" && !room.local) {
        const p = room.add("TV", true, value);
        if (!p) return fail("That spy was just taken. Pick another.");
        if (p) p.socket = socket;
      }
      room.send();
    });
    for (const event of ["move", "fire"])
      socket.on(event, (data) => {
        if (owns())
          room.aim(
            actor === room.host ? room.local : actor,
            data,
            event === "fire",
          );
      });
    socket.on("disconnect", () => {
      if (owns()) room.disconnect(actor);
    });
  });
  http.on("close", () => {
    for (const r of rooms.values()) r.destroy();
  });
  return http;
}
