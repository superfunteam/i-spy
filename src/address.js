import { networkInterfaces } from "node:os";
export function localAddress(port) {
  const lan = Object.values(networkInterfaces())
    .flat()
    .find(
      (i) =>
        i.family === "IPv4" &&
        !i.internal &&
        /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address),
    );
  return "http://" + (lan?.address || "localhost") + ":" + port;
}
