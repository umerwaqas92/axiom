(() => {
  const script = document.currentScript;
  if (!script?.dataset.chat) return;
  const chat = new URL(script.dataset.chat, script.src);
  if (chat.origin !== new URL(script.src).origin || !/^\/chat\/[a-f0-9-]{36}$/i.test(chat.pathname)) return;
  const key = chat.pathname.split("/").pop();

  const host = document.createElement("div");
  const root = host.attachShadow({ mode: "open" });
  const styles = document.createElement("style");
  styles.textContent = `
    :host { position: fixed; bottom: 16px; right: 16px; z-index: 2147483647 }
    :host([data-position="left"]) { left: 16px; right: auto }
    button { cursor: pointer; border: 0; border-radius: 999px; padding: 12px 18px;
      background: #171717; color: white; font: 600 14px system-ui }
    iframe { display: block; width: min(420px, calc(100vw - 32px)); height: min(560px, calc(100dvh - 84px));
      border: 1px solid #ddd; border-radius: 16px; margin-bottom: 8px; background: white }
    iframe[hidden] { display: none }
  `;
  const launcher = document.createElement("button");
  launcher.type = "button";
  launcher.textContent = "Open chat";
  launcher.setAttribute("aria-expanded", "false");
  const panel = document.createElement("iframe");
  panel.id = "chat-panel";
  panel.hidden = true;
  launcher.setAttribute("aria-controls", panel.id);
  panel.title = "Support chat";

  function open() {
    panel.hidden = false;
    if (!panel.hasAttribute("src")) panel.src = chat.href;
    launcher.textContent = "Close chat";
    launcher.setAttribute("aria-expanded", "true");
  }
  function close() {
    panel.hidden = true;
    launcher.textContent = "Open chat";
    launcher.setAttribute("aria-expanded", "false");
  }
  launcher.addEventListener("click", () => (panel.hidden ? open() : close()));
  root.append(styles, panel, launcher);
  document.body.append(host);

  // Match the configured branding, theme, position, and auto-open delay.
  fetch(new URL(`/api/v1/chat/${key}/widget`, chat.origin), {
    headers: { "X-Widget-Host": window.location.host },
  })
    .then((res) => (res.ok ? res.json() : null))
    .then((config) => {
      if (!config) return;
      if (config.bubble_position === "left") host.dataset.position = "left";
      if (config.accent_color) launcher.style.background = config.accent_color;
      if (config.avatar) {
        launcher.style.padding = "0";
        launcher.style.width = "48px";
        launcher.style.height = "48px";
        launcher.style.background = `url("${config.avatar}") center / cover no-repeat`;
        launcher.style.color = "transparent";
        launcher.setAttribute("aria-label", config.title || "Open chat");
      }
      if (config.auto_open > 0) window.setTimeout(open, config.auto_open * 1000);
    })
    .catch(() => {});
})();
