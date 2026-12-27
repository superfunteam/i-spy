import { makeServer } from "../../src/server.js";
import { localAddress } from "../../src/address.js";

export default makeServer((req, res) => {
  // Only local CLI previews need the LAN origin. Hosted rooms use location.origin.
  if (req.url === "/local-address") {
    const port = Number(req.headers.host?.split(":").at(-1));
    const address =
      process.env.NETLIFY_DEV === "true" && port ? localAddress(port) : null;
    res
      .writeHead(200, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      })
      .end(JSON.stringify(address));
    return;
  }
  res.writeHead(404).end("Not found");
});
