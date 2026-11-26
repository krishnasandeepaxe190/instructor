"use strict";

const path = require("path");
const express = require("express");
const college = require("./data/college.json");

const app = express();
const PORT = process.env.PORT || 3000;
const liveClients = new Set();

app.disable("x-powered-by");

app.get("/healthz", (_req, res) => res.json({ ok: true }));

// College profile: single source of truth for the campus facts shown in the UI.
app.get("/api/college", (_req, res) => res.json(college));

// Live channel (Server-Sent Events): real connected-viewer count and server time.
function livePayload() {
  return `data: ${JSON.stringify({ viewers: liveClients.size, serverTime: Date.now() })}\n\n`;
}
function broadcast() {
  const payload = livePayload();
  for (const client of liveClients) client.write(payload);
}
app.get("/api/live", (req, res) => {
  res.set({
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });
  res.flushHeaders();
  liveClients.add(res);
  broadcast();
  req.on("close", () => {
    liveClients.delete(res);
    broadcast();
  });
});
setInterval(broadcast, 15000).unref();

app.use("/vendor/three", express.static(path.join(__dirname, "node_modules/three/build"), { maxAge: "7d" }));
app.use(
  "/vendor/three-addons",
  express.static(path.join(__dirname, "node_modules/three/examples/jsm"), { maxAge: "7d" })
);
app.use(express.static(path.join(__dirname, "public")));

app.listen(PORT, "0.0.0.0", () => console.log(`Vasavi AI-Native Campus listening on :${PORT}`));
