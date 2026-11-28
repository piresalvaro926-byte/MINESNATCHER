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
}

document.querySelectorAll("[data-page]").forEach((button) => {
  button.addEventListener("click", () => showPage(button.dataset.page));
});

document.querySelectorAll("[data-go]").forEach((button) => {
  button.addEventListener("click", () => showPage(button.dataset.go));
});

// Player lookup
$("playerForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  const username = $("username").value.trim();
  const result = $("playerResult");

  result.textContent = "Searching Minecraft profiles...";

  try {
    const response = await fetch(
      `/api/player/${encodeURIComponent(username)}`
    );

    const data = await response.json();

    if (!response.ok) throw new Error(data.error);

    result.replaceChildren();

    const name = document.createElement("h3");
    name.textContent = data.username;

    const uuid = document.createElement("p");
    uuid.textContent = `UUID: ${data.uuid}`;

    const skin = document.createElement("img");
    skin.src = `https://crafatar.com/renders/body/${encodeURIComponent(data.uuid)}?overlay`;
    skin.alt = `${data.username}'s Minecraft skin`;
    skin.onerror = () => skin.remove();

    result.append(name, uuid, skin);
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

    if (!response.ok) throw new Error(data.error);

    result.replaceChildren();

    const heading = document.createElement("h3");
    heading.textContent = data.online ? "● SERVER ONLINE" : "● SERVER OFFLINE";

    const details = document.createElement("p");
    details.textContent =
      `Address: ${data.host || address}\n` +
      `Port: ${data.port ?? "Unknown"}\n` +
      `Version: ${data.version?.name_clean || "Unknown"}\n` +
      `Players: ${data.players?.online ?? 0} / ${data.players?.max ?? 0}`;

    result.append(heading, details);
  } catch (error) {
    result.textContent = error.message || "Server status check failed.";
  }
});

// Initial page
showPage("dashboard");