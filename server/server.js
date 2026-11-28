const express = require("express");
const helmet = require("helmet");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "20kb" }));

app.use(express.static(path.join(__dirname, "../public")));

app.get("/api/health", (req, res) => {
  res.json({
    status: "online",
    name: "MINESNATCHER",
    version: "1.0.0"
  });
});

app.get("/api/player/:username", async (req, res) => {
  const username = req.params.username;

  if (!/^[a-zA-Z0-9_]{3,16}$/.test(username)) {
    return res.status(400).json({ error: "Invalid username." });
  }

  try {
    const response = await fetch(
      `https://api.mojang.com/users/profiles/minecraft/${encodeURIComponent(username)}`
    );

    if (response.status === 204 || response.status === 404) {
      return res.status(404).json({ error: "Player not found." });
    }

    if (!response.ok) throw new Error("Mojang API error");

    const player = await response.json();

    res.json({
      username: player.name,
      uuid: player.id
    });
  } catch {
    res.status(502).json({ error: "Minecraft lookup is unavailable." });
  }
});

app.get("/api/server/:address", async (req, res) => {
  const address = req.params.address;

  if (
    address.length > 253 ||
    !/^[a-zA-Z0-9.-]+(?::[0-9]{1,5})?$/.test(address)
  ) {
    return res.status(400).json({ error: "Invalid server address." });
  }

  try {
    const response = await fetch(
      `https://api.mcstatus.io/v2/status/java/${encodeURIComponent(address)}`
    );

    if (!response.ok) throw new Error("Status API error");

    const data = await response.json();

    res.json({
      online: data.online,
      host: data.host,
      port: data.port,
      players: data.players,
      version: data.version,
      motd: data.motd
    });
  } catch {
    res.status(502).json({ error: "Server status unavailable." });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`MINESNATCHER running on port ${PORT}`);
});