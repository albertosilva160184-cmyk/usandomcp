// Fallback embedded JSON in case file:// CORS prevents fetching local notifications.json
const defaultJSONData = {
  "settings": {
    "appName": "NotifierHub",
    "defaultDuration": 5000,
    "soundEnabled": true
  },
  "notifications": [
    {
      "id": "welcome",
      "title": "🎉 Bem-vindo ao NotifierHub!",
      "body": "Sua página de notificações interativas com HTML, JS e JSON está pronta para uso.",
      "icon": "⚡",
      "type": "success",
      "sound": "chime"
    },
    {
      "id": "system_alert",
      "title": "⚡ Alerta do Sistema",
      "body": "Você pressionou o botão de teste de notificação do sistema com sucesso!",
      "icon": "⚠️",
      "type": "warning",
      "sound": "alert"
    },
    {
      "id": "message_received",
      "title": "💬 Nova Mensagem Recebida",
      "body": "Maria enviou: 'O projeto foi concluído com sucesso!'",
      "icon": "💬",
      "type": "info",
      "sound": "pop"
    },
    {
      "id": "task_completed",
      "title": "✅ Tarefa Concluída",
      "body": "A exportação dos dados JSON foi finalizada sem erros.",
      "icon": "✅",
      "type": "success",
      "sound": "chime"
    }
  ]
};

let appData = defaultJSONData;
let audioCtx = null;

// Initialize Web Audio Context on first interaction
function getAudioContext() {
  if (!audioCtx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (AudioContext) {
      audioCtx = new AudioContext();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

// Play sound synth via Web Audio API
function playNotificationSound(soundType = 'chime') {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    if (soundType === 'chime') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.1);
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.2);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc.start(now);
      osc.stop(now + 0.5);
    } else if (soundType === 'alert') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(880, now + 0.1);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.exponentialRampToValueAtTime(200, now + 0.08);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.08);
    }
  } catch (e) {
    console.warn("Áudio não suportado ou bloqueado:", e);
  }
}

async function loadJSONData() {
  try {
    const response = await fetch('./notifications.json');
    if (response.ok) {
      appData = await response.json();
    }
  } catch (err) {
    console.log("Usando dados JSON fallback:", err);
  }
  updateJSONViewer(appData);
}

function updateJSONViewer(data) {
  const jsonCodeElem = document.getElementById('json-code');
  if (jsonCodeElem) {
    jsonCodeElem.textContent = JSON.stringify(data, null, 2);
  }
}

function checkNotificationPermission() {
  const statusDot = document.getElementById('status-dot');
  const statusText = document.getElementById('status-text');
  if (!("Notification" in window)) {
    if (statusText) statusText.textContent = "Notificações do sistema não suportadas no navegador";
    if (statusDot) statusDot.className = "status-dot denied";
    return;
  }
  const permission = Notification.permission;
  if (permission === "granted") {
    if (statusText) statusText.textContent = "Permissão do Sistema: Concedida ✅";
    if (statusDot) statusDot.className = "status-dot granted";
  } else if (permission === "denied") {
    if (statusText) statusText.textContent = "Permissão do Sistema: Negada ❌ (Exibindo em tela)";
    if (statusDot) statusDot.className = "status-dot denied";
  } else {
    if (statusText) statusText.textContent = "Permissão do Sistema: Pendente ⚠️";
    if (statusDot) statusDot.className = "status-dot";
  }
}

async function requestNotificationPermission() {
  if (!("Notification" in window)) {
    triggerInAppToast("Aviso", "Notificações nativas não são suportadas neste navegador.", "info");
    return;
  }
  const permission = await Notification.requestPermission();
  checkNotificationPermission();
  if (permission === "granted") {
    triggerNotification({ title: "🔔 Permissão Concedida!", body: "Você ativou com sucesso as notificações nativas do sistema.", type: "success", sound: "chime" });
  } else {
    triggerInAppToast("Permissão Negada", "Notificações de tela (Toast) continuam ativas.", "warning");
  }
}

function triggerNotification(notifData) {
  playNotificationSound(notifData.sound || 'chime');
  if ("Notification" in window && Notification.permission === "granted") {
    try {
      new Notification(notifData.title, { body: notifData.body, icon: notifData.icon || 'https://cdn-icons-png.flaticon.com/512/1827/1827504.png' });
    } catch (err) {
      console.warn("Erro ao emitir notificação nativa:", err);
    }
  }
  triggerInAppToast(notifData.title, notifData.body, notifData.type || 'info', notifData.icon);
  addLogHistory(notifData);
}

function triggerInAppToast(title, body, type = 'info', iconOverride = null) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  const iconMap = { success: '✅', warning: '⚠️', info: 'ℹ️', danger: '❌' };
  const icon = iconOverride && typeof iconOverride === 'string' && iconOverride.length <= 3 ? iconOverride : (iconMap[type] || '🔔');
  toast.innerHTML = `
    <div class="toast-icon">${icon}</div>
    <div class="toast-content">
      <div class="toast-title">${escapeHTML(title)}</div>
      <div class="toast-body">${escapeHTML(body)}</div>
    </div>
    <button class="toast-close" onclick="this.parentElement.remove()">&times;</button>
    <div class="toast-progress" style="animation-duration: 4000ms;"></div>
  `;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('hide');
    setTimeout(() => { if (toast.parentElement) toast.parentElement.remove(); }, 300);
  }, 4000);
}

function addLogHistory(notif) {
  const logList = document.getElementById('history-list');
  if (!logList) return;
  const timeStr = new Date().toLocaleTimeString();
  const item = document.createElement('div');
  item.className = `history-item ${notif.type || 'info'}`;
  item.innerHTML = `
    <div>
      <strong>${escapeHTML(notif.title)}</strong>
      <div style="font-size: 0.8rem; color: var(--text-muted);">${escapeHTML(notif.body)}</div>
    </div>
    <span class="history-time">${timeStr}</span>
  `;
  logList.prepend(item);
}

function escapeHTML(str) {
  return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}

document.addEventListener('DOMContentLoaded', () => {
  loadJSONData();
  checkNotificationPermission();

  document.getElementById('btn-main-trigger')?.addEventListener('click', () => {
    const randomNotif = appData.notifications[Math.floor(Math.random() * appData.notifications.length)];
    triggerNotification(randomNotif);
  });

  document.getElementById('btn-request-perm')?.addEventListener('click', () => {
    requestNotificationPermission();
  });

  document.getElementById('btn-preset-welcome')?.addEventListener('click', () => {
    triggerNotification(appData.notifications.find(n => n.id === 'welcome') || appData.notifications[0]);
  });

  document.getElementById('btn-preset-alert')?.addEventListener('click', () => {
    triggerNotification(appData.notifications.find(n => n.id === 'system_alert') || appData.notifications[1]);
  });

  document.getElementById('btn-preset-msg')?.addEventListener('click', () => {
    triggerNotification(appData.notifications.find(n => n.id === 'message_received') || appData.notifications[2]);
  });

  document.getElementById('form-custom-notif')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = document.getElementById('custom-title').value.trim();
    const body = document.getElementById('custom-body').value.trim();
    const type = document.getElementById('custom-type').value;
    const sound = document.getElementById('custom-sound').value;
    if (!title || !body) return;
    const customNotif = { id: "custom_" + Date.now(), title, body, type, sound };
    triggerNotification(customNotif);
    updateJSONViewer({ ...appData, lastEmitted: customNotif });
  });
});
