(() => {
  const config = window.ASCEND_CONFIG || {};
  const storageKey = "ascend-admin-token";
  const message = document.querySelector("#admin-message");
  const loginCard = document.querySelector("#login-card");
  const editorCard = document.querySelector("#editor-card");
  const form = document.querySelector("#content-form");
  const loginForm = document.querySelector("#login-form");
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
    ["stats", "players", "matches", "tournaments", "socials"].forEach((key) => {
      document.querySelector(`#${key}`).value = JSON.stringify(content[key] || (key === "socials" ? {} : []), null, 2);
    });
  }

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
      for (const key of ["stats", "players", "matches", "tournaments", "socials"]) {
        nextContent[key] = JSON.parse(document.querySelector(`#${key}`).value);
        if (key === "socials" && (Array.isArray(nextContent[key]) || typeof nextContent[key] !== "object" || nextContent[key] === null)) {
          throw new Error("Sosyal bağlantılar alanı bir JSON nesnesi olmalı.");
        }
        if (key !== "socials" && !Array.isArray(nextContent[key])) {
          throw new Error(`${key} alanı bir JSON listesi olmalı.`);
        }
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
