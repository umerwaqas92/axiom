(() => {
  const script = document.currentScript;
  if (!script?.dataset.chat) return;
  const chat = new URL(script.dataset.chat, script.src);
  if (chat.origin !== new URL(script.src).origin || !/^\/chat\/[a-f0-9-]{36}$/i.test(chat.pathname)) return;

  const host = document.createElement("div");
  const root = host.attachShadow({ mode: "open" });
  const styles = document.createElement("style");
  styles.textContent = `
    :host { position: fixed; bottom: 16px; right: 16px; z-index: 2147483647 }
    button { float: right; cursor: pointer; border: 0; border-radius: 999px;
      padding: 12px 18px; background: #171717; color: white; font: 600 14px system-ui }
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
  launcher.addEventListener("click", () => {
    panel.hidden = !panel.hidden;
    if (!panel.hidden && !panel.hasAttribute("src")) panel.src = chat.href;
    launcher.textContent = panel.hidden ? "Open chat" : "Close chat";
    launcher.setAttribute("aria-expanded", String(!panel.hidden));
  });
  root.append(styles, panel, launcher);
  document.body.append(host);
})();
