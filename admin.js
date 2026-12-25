(() => {
  const config = window.ASCEND_CONFIG || {};
  const storageKey = "ascend-admin-token";
  const message = document.querySelector("#admin-message");
  const loginCard = document.querySelector("#login-card");
  const editorCard = document.querySelector("#editor-card");
  const form = document.querySelector("#content-form");
  const loginForm = document.querySelector("#login-form");
  const playerEditor = document.querySelector("#player-editor-list");
  const collections = {
    stats: {
      root: document.querySelector("#stats-editor-list"),
      fields: [{ key: "value", label: "Değer", placeholder: "05" }, { key: "label", label: "Başlık", placeholder: "KADRO OYUNCUSU" }],
      create: () => ({ value: "", label: "" })
    },
    matches: {
      root: document.querySelector("#matches-editor-list"),
      fields: [
        { key: "date", label: "Tarih", type: "date" },
        { key: "event", label: "Etkinlik", placeholder: "Hazırlık maçı" },
        { key: "opponent", label: "Rakip", placeholder: "Rakip takım" },
        { key: "score", label: "Skor", placeholder: "13 : 9" },
        { key: "result", label: "Sonuç", type: "select", options: [{ value: "win", label: "Galibiyet" }, { value: "loss", label: "Mağlubiyet" }] },
        { key: "map", label: "Harita", placeholder: "Sandstone" }
      ],
      create: () => ({ date: "", event: "", opponent: "", score: "", result: "win", map: "" })
    },
    tournaments: {
      root: document.querySelector("#tournaments-editor-list"),
      fields: [
        { key: "name", label: "Turnuva adı", placeholder: "Turnuva adı" },
        { key: "year", label: "Yıl", placeholder: "2026" },
        { key: "result", label: "Sonuç", placeholder: "Katılım" },
        { key: "detail", label: "Açıklama", placeholder: "Turnuva hakkında kısa bilgi" }
      ],
      create: () => ({ name: "", year: String(new Date().getFullYear()), result: "", detail: "" })
    }
  };
  let players = [];
  let contentCollections = { stats: [], matches: [], tournaments: [] };
  let socials = {};
  let token = sessionStorage.getItem(storageKey);

  document.querySelector("#year").textContent = new Date().getFullYear();

  function configured() {
    return Boolean(config.supabaseUrl && config.supabaseAnonKey && config.adminUserId);
  }

  function showMessage(text, kind = "info") {
    message.hidden = false;
    message.className = `admin-message message-${kind}`;
    message.textContent = text;
  }

  function setLoggedIn(isLoggedIn) {
    loginCard.hidden = isLoggedIn;
    editorCard.hidden = !isLoggedIn;
  }

  function clearSession() {
    token = null;
    sessionStorage.removeItem(storageKey);
    setLoggedIn(false);
  }

  function apiUrl(path) {
    return `${config.supabaseUrl.replace(/\/$/, "")}${path}`;
  }

  async function responseBody(response) {
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      const reason = body.msg || body.message || body.details || `Sunucu ${response.status} yanıtı verdi.`;
      throw new Error(reason);
    }
    return body;
  }

  async function getUser(accessToken) {
    const response = await fetch(apiUrl("/auth/v1/user"), {
      headers: { apikey: config.supabaseAnonKey, Authorization: `Bearer ${accessToken}` }
    });
    return responseBody(response);
  }

  async function loadContent(accessToken) {
    const response = await fetch(apiUrl("/rest/v1/site_content?id=eq.1&select=content"), {
      headers: { apikey: config.supabaseAnonKey, Authorization: `Bearer ${accessToken}` }
    });
    const rows = await responseBody(response);
    if (!rows.length) throw new Error("Veritabanında site içeriği bulunamadı. README’deki SQL kurulum adımlarını tamamlayın.");
    fillEditor(rows[0].content);
  }

  function fillEditor(content) {
    document.querySelector("#description").value = content.description || "";
    document.querySelector("#about").value = content.about || "";
    players = Array.isArray(content.players) ? content.players.map((player) => ({ ...player })) : [];
    renderPlayers();
    Object.keys(collections).forEach((key) => {
      contentCollections[key] = Array.isArray(content[key]) ? content[key].map((item) => ({ ...item })) : [];
      renderCollection(key);
    });
    socials = content.socials || {};
    for (const name of ["instagram", "discord", "youtube", "tiktok"]) {
      document.querySelector(`#social-${name}`).value = socials[name] || "";
    }
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
  }

  function renderPlayers() {
    playerEditor.innerHTML = players.map((player, index) => `
      <fieldset class="player-editor-card" data-player-index="${index}">
        <legend>Oyuncu ${index + 1}</legend>
        <button class="remove-player-button" type="button" data-remove-player="${index}" aria-label="${escapeHtml(player.name || `Oyuncu ${index + 1}`)} oyuncusunu sil">Sil</button>
        <div class="player-editor-fields">
          <label>Oyuncu adı<input data-player-field="name" value="${escapeHtml(player.name)}" placeholder="Örn. Xhall" required></label>
          <label>Rol<input data-player-field="role" value="${escapeHtml(player.role)}" placeholder="Örn. Takım kaptanı"></label>
          <label>Oyun içi rol<input data-player-field="tag" value="${escapeHtml(player.tag)}" placeholder="Örn. IGL"></label>
          <label>Forma numarası<input data-player-field="number" value="${escapeHtml(player.number)}" placeholder="Örn. 01"></label>
          <label>Kill<input data-player-field="kills" value="${escapeHtml(player.kills)}" placeholder="—"></label>
          <label>K/D<input data-player-field="kd" value="${escapeHtml(player.kd)}" placeholder="—"></label>
          <label>MVP<input data-player-field="mvp" value="${escapeHtml(player.mvp)}" placeholder="—"></label>
          <label class="player-image-field">Fotoğraf bağlantısı<input data-player-field="image" type="url" value="${escapeHtml(player.image)}" placeholder="https://..."></label>
        </div>
      </fieldset>`).join("");
  }

  function renderCollection(name) {
    const collection = collections[name];
    collection.root.innerHTML = contentCollections[name].map((item, index) => `
      <fieldset class="player-editor-card collection-card" data-collection="${name}" data-item-index="${index}">
        <legend>${name === "stats" ? `İstatistik ${index + 1}` : name === "matches" ? `Maç ${index + 1}` : `Turnuva ${index + 1}`}</legend>
        <button class="remove-player-button" type="button" data-remove-item="${index}" aria-label="Kaydı sil">Sil</button>
        <div class="player-editor-fields">
          ${collection.fields.map((field) => {
            const value = item[field.key] || "";
            if (field.type === "select") {
              return `<label>${field.label}<select data-item-field="${field.key}">${field.options.map((option) => `<option value="${escapeHtml(option.value)}"${value === option.value ? " selected" : ""}>${escapeHtml(option.label)}</option>`).join("")}</select></label>`;
            }
            return `<label>${field.label}<input data-item-field="${field.key}" type="${field.type || "text"}" value="${escapeHtml(value)}" placeholder="${escapeHtml(field.placeholder || "")}"></label>`;
          }).join("")}
        </div>
      </fieldset>`).join("");
  }

  for (const name of Object.keys(collections)) {
    const collection = collections[name];
    const buttonId = { stats: "add-stat-button", matches: "add-match-button", tournaments: "add-tournament-button" }[name];
    document.querySelector(`#${buttonId}`).addEventListener("click", () => {
      contentCollections[name].push(collection.create());
      renderCollection(name);
      collection.root.querySelector(`[data-item-index="${contentCollections[name].length - 1}"] input`)?.focus();
    });
    collection.root.addEventListener("input", (event) => updateCollectionValue(name, event));
    collection.root.addEventListener("change", (event) => updateCollectionValue(name, event));
    collection.root.addEventListener("click", (event) => {
      const button = event.target.closest("[data-remove-item]");
      if (!button) return;
      contentCollections[name].splice(Number(button.dataset.removeItem), 1);
      renderCollection(name);
    });
  }

  function updateCollectionValue(name, event) {
    const input = event.target.closest("[data-item-field]");
    if (!input) return;
    const card = input.closest("[data-item-index]");
    const item = contentCollections[name][Number(card.dataset.itemIndex)];
    item[input.dataset.itemField] = input.value;
  }

  document.querySelector("#add-player-button").addEventListener("click", () => {
    players.push({ name: "", role: "", tag: "", number: "", kills: "", kd: "", mvp: "", image: "" });
    renderPlayers();
    playerEditor.querySelector(`[data-player-index="${players.length - 1}"] input[data-player-field="name"]`).focus();
  });

  playerEditor.addEventListener("input", (event) => {
    const input = event.target.closest("[data-player-field]");
    if (!input) return;
    const card = input.closest("[data-player-index]");
    const index = Number(card.dataset.playerIndex);
    players[index][input.dataset.playerField] = input.value;
  });

  playerEditor.addEventListener("click", (event) => {
    const button = event.target.closest("[data-remove-player]");
    if (!button) return;
    players.splice(Number(button.dataset.removePlayer), 1);
    renderPlayers();
  });

  async function validateSession() {
    if (!token || !configured()) {
      clearSession();
      return;
    }
    try {
      const user = await getUser(token);
      if (user.id !== config.adminUserId) throw new Error("Bu hesap yönetici olarak tanımlı değil.");
      setLoggedIn(true);
      await loadContent(token);
    } catch (error) {
      clearSession();
      showMessage(error.message, "error");
    }
  }

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!configured()) return;
    const button = loginForm.querySelector("button");
    button.disabled = true;
    try {
      const response = await fetch(apiUrl("/auth/v1/token?grant_type=password"), {
        method: "POST",
        headers: { apikey: config.supabaseAnonKey, "Content-Type": "application/json" },
        body: JSON.stringify({
          email: document.querySelector("#email").value,
          password: document.querySelector("#password").value
        })
      });
      const session = await responseBody(response);
      if (session.user?.id !== config.adminUserId) {
        throw new Error("Bu hesap yönetici olarak tanımlı değil.");
      }
      token = session.access_token;
      sessionStorage.setItem(storageKey, token);
      setLoggedIn(true);
      await loadContent(token);
      showMessage("Giriş başarılı. Yalnızca sizin yönetici hesabınız içerik güncelleyebilir.", "success");
    } catch (error) {
      clearSession();
      showMessage(error.message, "error");
    } finally {
      button.disabled = false;
    }
  });

  document.querySelector("#logout-button").addEventListener("click", () => {
    clearSession();
    showMessage("Oturum kapatıldı.");
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!token) {
      showMessage("Oturumunuz sona ermiş. Yeniden giriş yapın.", "error");
      clearSession();
      return;
    }
    const button = form.querySelector(".save-button");
    button.disabled = true;
    try {
      const nextContent = {
        description: document.querySelector("#description").value.trim(),
        about: document.querySelector("#about").value.trim()
      };
      nextContent.stats = contentCollections.stats;
      nextContent.matches = contentCollections.matches;
      nextContent.tournaments = contentCollections.tournaments;
      nextContent.socials = Object.fromEntries(["instagram", "discord", "youtube", "tiktok"].map((name) => [
        name,
        document.querySelector(`#social-${name}`).value.trim()
      ]));
      nextContent.players = players;
      if (players.some((player) => !player.name.trim())) {
        throw new Error("Her oyuncu için oyuncu adı alanını doldurun.");
      }

      const response = await fetch(apiUrl("/rest/v1/site_content?id=eq.1"), {
        method: "PATCH",
        headers: {
          apikey: config.supabaseAnonKey,
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal"
        },
        body: JSON.stringify({ content: nextContent, updated_at: new Date().toISOString() })
      });
      await responseBody(response);
      showMessage("Değişiklikler kaydedildi. Siteyi yenileyerek güncel hâlini görebilirsiniz.", "success");
    } catch (error) {
      showMessage(`Kaydedilemedi: ${error.message}`, "error");
    } finally {
      button.disabled = false;
    }
  });

  if (!configured()) {
    document.querySelector("#setup-help").hidden = false;
    loginForm.querySelectorAll("input, button").forEach((field) => { field.disabled = true; });
    showMessage("Supabase bağlantı ayarları eksik. Panel, güvenli kurulum tamamlanana kadar kapalı.", "warning");
  } else {
    validateSession();
  }
})();
