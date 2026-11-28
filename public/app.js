const $ = (id) => document.getElementById(id);

// Navigation
function showPage(page) {
  document.querySelectorAll(".page").forEach((section) => {
    section.classList.toggle("active", section.id === page);
  });

  document.querySelectorAll(".nav-item").forEach((button) => {
    button.classList.toggle("active", button.dataset.page === page);
  });

  const titles = {
    dashboard: "Dashboard",
    lookup: "Player Lookup",
    server: "Server Status",
    security: "Security Center",
    about: "About"
  };

  $("pageTitle").textContent = titles[page] || "Dashboard";

  if (page === "lookup") {
    resizeViewer();
  }
}

document.querySelectorAll("[data-page]").forEach((button) => {
  button.addEventListener("click", () => showPage(button.dataset.page));
});

document.querySelectorAll("[data-go]").forEach((button) => {
  button.addEventListener("click", () => showPage(button.dataset.go));
});

// 3D Minecraft player viewer
let skinViewer = null;
let currentSkinUrl = null;

function initializeViewer() {
  if (skinViewer) return true;

  if (!window.skinview3d) {
    $("viewerLoading").textContent =
      "3D LIBRARY UNAVAILABLE. CHECK YOUR INTERNET CONNECTION.";
    return false;
  }

  try {
    skinViewer = new skinview3d.SkinViewer({
      canvas: $("skinViewer"),
      width: 500,
      height: 500,
      skin: null
    });

    skinViewer.controls.enableRotate = true;
    skinViewer.controls.enableZoom = true;
    skinViewer.controls.enablePan = false;
    skinViewer.zoom = 0.85;

    skinViewer.animation = new skinview3d.IdleAnimation();

    $("viewerLoading").style.display = "none";

    resizeViewer();
    return true;
  } catch (error) {
    console.error("3D viewer initialization failed:", error);
    $("viewerLoading").textContent = "COULD NOT INITIALIZE 3D VIEWER.";
    return false;
  }
}

function resizeViewer() {
  if (!skinViewer) return;

  const frame = document.querySelector(".viewer-frame");
  if (!frame || frame.clientWidth === 0) return;

  const width = Math.max(240, Math.floor(frame.clientWidth));
  const height = Math.min(500, Math.max(300, width));

  skinViewer.setSize(width, height);
}

async function loadPlayerSkin(uuid) {
  const section = $("viewerSection");
  const loading = $("viewerLoading");

  section.hidden = false;
  loading.style.display = "flex";
  loading.textContent = "LOADING 3D PLAYER...";

  if (!initializeViewer()) return;

  resizeViewer();

  const skinUrl =
    `https://crafatar.com/skins/${encodeURIComponent(uuid)}`;

  try {
    await skinViewer.loadSkin(skinUrl, {
      model: "auto"
    });

    currentSkinUrl = skinUrl;
    loading.style.display = "none";
  } catch (error) {
    console.error("Skin loading failed:", error);
    loading.textContent = "COULD NOT LOAD THIS PLAYER'S SKIN.";
    loading.style.display = "flex";
  }
}

// 3D viewer controls
$("rotateLeft").addEventListener("click", () => {
  if (!skinViewer) return;
  skinViewer.playerObject.rotation.y -= Math.PI / 6;
});

$("rotateRight").addEventListener("click", () => {
  if (!skinViewer) return;
  skinViewer.playerObject.rotation.y += Math.PI / 6;
});

$("zoomIn").addEventListener("click", () => {
  if (!skinViewer) return;
  skinViewer.zoom = Math.min(2, skinViewer.zoom + 0.1);
});

$("zoomOut").addEventListener("click", () => {
  if (!skinViewer) return;
  skinViewer.zoom = Math.max(0.4, skinViewer.zoom - 0.1);
});

$("resetViewer").addEventListener("click", () => {
  if (!skinViewer) return;

  skinViewer.playerObject.rotation.set(0, 0, 0);
  skinViewer.zoom = 0.85;
});

// Player lookup
$("playerForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  const username = $("username").value.trim();
  const result = $("playerResult");
  const viewerSection = $("viewerSection");

  viewerSection.hidden = true;
  result.textContent = "Searching Minecraft profiles...";

  try {
    const response = await fetch(
      `/api/player/${encodeURIComponent(username)}`
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Player lookup failed.");
    }

    result.replaceChildren();

    const name = document.createElement("h3");
    name.textContent = data.username;

    const uuid = document.createElement("p");
    uuid.textContent = `UUID: ${data.uuid}`;

    const skin = document.createElement("img");
    skin.src =
      `https://crafatar.com/renders/body/${encodeURIComponent(data.uuid)}?overlay`;
    skin.alt = `${data.username}'s Minecraft skin`;
    skin.onerror = () => skin.remove();

    result.append(name, uuid, skin);

    await loadPlayerSkin(data.uuid);
  } catch (error) {
    result.textContent = error.message || "Player lookup failed.";
  }
});

// Public Java server status
$("serverForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  const address = $("serverAddress").value.trim();
  const result = $("serverResult");

  result.textContent = "Checking public server status...";

  try {
    const response = await fetch(
      `/api/server/${encodeURIComponent(address)}`
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Server status check failed.");
    }

    result.replaceChildren();

    const heading = document.createElement("h3");
    heading.textContent = data.online
      ? "● SERVER ONLINE"
      : "● SERVER OFFLINE";

    const details = document.createElement("p");
    details.textContent =
      `Address: ${data.host || address}\n` +
      `Port: ${data.port ?? "Unknown"}\n` +
      `Version: ${data.version?.name_clean || "Unknown"}\n` +
      `Players: ${data.players?.online ?? 0} / ${data.players?.max ?? 0}`;

    result.append(heading, details);
  } catch (error) {
    result.textContent =
      error.message || "Server status check failed.";
  }
});

// Resize the viewer when the browser changes size
window.addEventListener("resize", resizeViewer);

// Initial page
showPage("dashboard");
