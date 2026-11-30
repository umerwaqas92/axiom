(() => {
  const script = document.currentScript;
  if (!script?.dataset.chat) return;
  const chat = new URL(script.dataset.chat, script.src);
  if (chat.origin !== new URL(script.src).origin || !/^\/chat\/[a-f0-9-]{36}$/i.test(chat.pathname)) return;
  const key = chat.pathname.split("/").pop();

  const ICON_CHAT =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>';
  const ICON_CLOSE =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 6-12 12M6 6l12 12"/></svg>';

  const host = document.createElement("div");
  const root = host.attachShadow({ mode: "open" });
  const styles = document.createElement("style");
  styles.textContent = `
    :host { position: fixed; bottom: 20px; right: 20px; z-index: 2147483647 }
    :host([data-position="left"]) { left: 20px; right: auto }
    .launcher { position: relative; display: grid; place-items: center; width: 52px; height: 52px;
      padding: 0; cursor: pointer; border: 0; border-radius: 999px; color: #fff; background: #171717;
      box-shadow: 0 14px 34px -12px rgba(0, 0, 0, 0.5);
      transition: transform 0.15s ease, background 0.15s ease }
    .launcher:hover { transform: translateY(-1px) }
    .launcher svg { display: block; width: 24px; height: 24px }
    .launcher img { display: block; width: 52px; height: 52px; border-radius: 999px; object-fit: cover }
    .launcher .badge { position: absolute; right: -3px; bottom: -3px; display: grid; place-items: center;
      width: 20px; height: 20px; border-radius: 999px; background: #171717; color: #fff;
      box-shadow: 0 0 0 2px #fff }
    .launcher .badge svg { width: 12px; height: 12px }
    iframe { display: block; width: min(420px, calc(100vw - 40px)); height: min(600px, calc(100dvh - 96px));
      border: 1px solid rgba(0, 0, 0, 0.12); border-radius: 16px; margin-bottom: 10px; background: #fff;
      box-shadow: 0 24px 60px -20px rgba(0, 0, 0, 0.35) }
    iframe[hidden] { display: none }
  `;

  const launcher = document.createElement("button");
  launcher.type = "button";
  launcher.className = "launcher";
  launcher.setAttribute("aria-label", "Open chat");
  launcher.setAttribute("aria-expanded", "false");

  const panel = document.createElement("iframe");
  panel.id = "chat-panel";
  panel.hidden = true;
  launcher.setAttribute("aria-controls", panel.id);
  panel.title = "Support chat";

  let avatarURL = "";
  let panelSrc = chat.href;

  function paint() {
    launcher.replaceChildren();
    if (avatarURL) {
      const image = document.createElement("img");
      image.src = avatarURL;
      image.alt = "";
      launcher.append(image);
      const badge = document.createElement("span");
      badge.className = "badge";
      badge.innerHTML = panel.hidden ? ICON_CHAT : ICON_CLOSE;
      launcher.append(badge);
      return;
    }
    launcher.innerHTML = panel.hidden ? ICON_CHAT : ICON_CLOSE;
  }

  function open() {
    panel.hidden = false;
    if (!panel.hasAttribute("src")) panel.src = panelSrc;
    launcher.setAttribute("aria-expanded", "true");
    launcher.setAttribute("aria-label", "Close chat");
    paint();
  }
  function close() {
    panel.hidden = true;
    launcher.setAttribute("aria-expanded", "false");
    launcher.setAttribute("aria-label", "Open chat");
    paint();
  }
  launcher.addEventListener("click", () => (panel.hidden ? open() : close()));
  paint();
  root.append(styles, panel, launcher);
  host.style.display = "none";
  document.body.append(host);

  // Keep the launcher invisible until its saved position and color arrive, so
  // it never jumps from the default bottom-right black bubble to its real spot.
  let revealed = false;
  function reveal() {
    if (revealed) return;
    revealed = true;
    host.style.display = "";
  }
  // Match the configured branding, theme, position, and auto-open delay.
  fetch(new URL(`/api/v1/chat/${key}/widget`, chat.origin), {
    headers: { "X-Widget-Host": window.location.host },
  })
    .then((res) => (res.ok ? res.json() : null))
    .then((config) => {
      if (config) {
        if (config.bubble_position === "left") host.dataset.position = "left";
        if (config.accent_color) launcher.style.background = config.accent_color;
        if (config.theme === "dark") panel.style.background = "#0F1115";
        const themed = new URL(chat.href);
        themed.searchParams.set("theme", config.theme === "dark" ? "dark" : "light");
        panelSrc = themed.toString();
        if (config.avatar) avatarURL = config.avatar;
        if (config.title) launcher.setAttribute("aria-label", `Open ${config.title}`);
        paint();
      }
      reveal();
      if (config && config.auto_open > 0) window.setTimeout(open, config.auto_open * 1000);
    })
    .catch(() => reveal());
})();
