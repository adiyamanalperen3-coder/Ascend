(() => {
  const config = window.ASCEND_CONFIG || {};
  const sample = window.ASCEND_SAMPLE_CONTENT;
  const notice = document.querySelector("#site-notice");
  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);

  function setNotice(message, kind = "info") {
    notice.hidden = false;
    notice.className = `demo-notice notice-${kind}`;
    notice.textContent = message;
  }

  function isConfigured() {
    return Boolean(config.supabaseUrl && config.supabaseAnonKey);
  }

  async function loadContent() {
    if (!isConfigured()) {
      setNotice("Örnek içerik gösteriliyor. Takım bilgilerinizi eklemek için README’deki kurulum adımlarını izleyin.");
      return sample;
    }

    try {
      const response = await fetch(`${config.supabaseUrl.replace(/\/$/, "")}/rest/v1/site_content?id=eq.1&select=content`, {
        headers: {
          apikey: config.supabaseAnonKey,
          Authorization: `Bearer ${config.supabaseAnonKey}`
        }
      });
      if (!response.ok) throw new Error(`Sunucu ${response.status} yanıtı verdi.`);
      const rows = await response.json();
      if (!rows.length || !rows[0].content) throw new Error("Site içeriği henüz veritabanına eklenmemiş.");
      return rows[0].content;
    } catch (error) {
      console.error("Ascend içerikleri yüklenemedi:", error);
      setNotice("Canlı içerik yüklenemedi; örnek içerik gösteriliyor. Lütfen daha sonra tekrar deneyin.", "warning");
      return sample;
    }
  }

  function safeUrl(value) {
    try {
      const url = new URL(value);
      return url.protocol === "https:" ? url.href : "";
    } catch {
      return "";
    }
  }

  function render(content) {
    if (content.demo && isConfigured()) {
      setNotice("Şu anda örnek içerik gösteriliyor. Gerçek takım bilgilerinizi yönetici panelinden ekleyin.");
    }
    document.querySelector("#hero-description").textContent = content.description || "";
    document.querySelector("#about-description").textContent = content.about || "";

    document.querySelector("#stats").innerHTML = (content.stats || []).map((stat) => `
      <div class="stat-item">
        <strong>${escapeHtml(stat.value)}</strong>
        <span>${escapeHtml(stat.label)}</span>
      </div>`).join("");

    document.querySelector("#roster").innerHTML = (content.players || []).map((player, index) => `
      <article class="player-card">
        <div class="player-topline"><span>ASC / ${escapeHtml(player.number || String(index + 1).padStart(2, "0"))}</span><span>${escapeHtml(player.tag || "PLAYER")}</span></div>
        <div class="player-art${player.image ? " player-art-photo" : ""}"${player.image ? ` style="--player-photo:url('${escapeHtml(player.image)}')"` : ""}>
          ${player.image ? "" : `<span class="player-initial">${escapeHtml((player.name || "?").trim().charAt(0).toUpperCase())}</span>`}<span class="player-cross">+</span>
        </div>
        <div class="player-details">
          <h3>${escapeHtml(player.name)}</h3><p>${escapeHtml(player.role)}</p>
          <div class="player-stats">
            <span><b>${escapeHtml(player.kills || "—")}</b>KILL</span>
            <span><b>${escapeHtml(player.kd || "—")}</b>K/D</span>
            <span><b>${escapeHtml(player.mvp || "—")}</b>MVP</span>
          </div>
        </div>
      </article>`).join("");

    document.querySelector("#matches").innerHTML = (content.matches || []).map((match) => {
      const won = match.result === "win";
      return `
        <article class="match-row">
          <div class="match-date">${escapeHtml(match.date)}</div>
          <div class="match-event"><strong>${escapeHtml(match.event)}</strong><span>${escapeHtml(match.map)}</span></div>
          <div class="match-opponent"><span>ASCEND</span><b>vs</b><span>${escapeHtml(match.opponent)}</span></div>
          <div class="match-score ${won ? "score-win" : "score-loss"}">${escapeHtml(match.score)}</div>
          <div class="match-result ${won ? "result-win" : "result-loss"}">${won ? "GALİBİYET" : "MAĞLUBİYET"}</div>
        </article>`;
    }).join("");

    document.querySelector("#tournaments").innerHTML = (content.tournaments || []).map((tournament, index) => `
      <article class="tournament-card">
        <div class="tournament-top"><span>0${index + 1} / TURNUVA</span><span>${escapeHtml(tournament.year)}</span></div>
        <div class="tournament-icon">${index === 1 ? "⌁" : "✳"}</div>
        <h3>${escapeHtml(tournament.name)}</h3>
        <p>${escapeHtml(tournament.detail)}</p>
        <div class="tournament-result"><span>${escapeHtml(tournament.result)}</span><b>↗</b></div>
      </article>`).join("");

    const socialLabels = { instagram: "Instagram", discord: "Discord", youtube: "YouTube", tiktok: "TikTok" };
    document.querySelector("#hero-socials").innerHTML = Object.entries(content.socials || {})
      .filter(([, url]) => safeUrl(url))
      .map(([name, url]) => `<a href="${escapeHtml(safeUrl(url))}" target="_blank" rel="noopener noreferrer">${escapeHtml(socialLabels[name] || name)} <span>↗</span></a>`)
      .join("");
    document.querySelector("#year").textContent = new Date().getFullYear();
  }

  loadContent().then(render);
})();
