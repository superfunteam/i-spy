import express from "express";
import { localAddress } from "./src/address.js";
import { makeServer } from "./src/server.js";
const app = express();
const port = Number(process.env.PORT || 4173);
const url = localAddress(port);
app.get("/local-address", (_, res) => res.json(url));
app.use(express.static("dist"));
makeServer(app).listen(port, "0.0.0.0", () =>
  console.log("My Spies  http://localhost:" + port + "  ·  Phones  " + url),
);
