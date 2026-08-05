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
      // Pleasant chime sound
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.1); // E5
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.2); // G5
      
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      
      osc.start(now);
      osc.stop(now + 0.5);
    } else if (soundType === 'alert') {
      // Warning sound
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(880, now + 0.1);
      
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
      
      osc.start(now);
      osc.stop(now + 0.3);
    } else {
      // Pop sound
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

// Load JSON configuration
async function loadJSONData() {
  try {
    const response = await fetch('./notifications.json');
    if (response.ok) {
      appData = await response.json();
      console.log("JSON carregado via Fetch:", appData);
    }
  } catch (err) {
    console.log("Usando dados JSON fallback (modo local file://):", err);
  }
  updateJSONViewer(appData);
}

// Update JSON Preview
function updateJSONViewer(data) {
  const jsonCodeElem = document.getElementById('json-code');
  if (jsonCodeElem) {
    jsonCodeElem.textContent = JSON.stringify(data, null, 2);
  }
}

// Check Notification Permission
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

// Request Permission
async function requestNotificationPermission() {
  if (!("Notification" in window)) {
    triggerInAppToast("Aviso", "Notificações nativas não são suportadas neste navegador.", "info");
    return;
  }

  const permission = await Notification.requestPermission();
  checkNotificationPermission();
  
  if (permission === "granted") {
    triggerNotification({
      title: "🔔 Permissão Concedida!",
      body: "Você ativou com sucesso as notificações nativas do sistema.",
      type: "success",
      sound: "chime"
    });
  } else {
    triggerInAppToast("Permissão Negada", "Notificações de tela (Toast) continuam ativas.", "warning");
  }
}

// Core Function to Emit Notification
function triggerNotification(notifData) {
  const sound = notifData.sound || 'chime';
  playNotificationSound(sound);

  // 1. Native Browser Notification (if permission granted)
  if ("Notification" in window && Notification.permission === "granted") {
    try {
      new Notification(notifData.title, {
        body: notifData.body,
        icon: notifData.icon || 'https://cdn-icons-png.flaticon.com/512/1827/1827504.png'
      });
    } catch (err) {
      console.warn("Erro ao emitir notificação nativa:", err);
    }
  }

  // 2. Always show interactive In-App Toast
  triggerInAppToast(notifData.title, notifData.body, notifData.type || 'info', notifData.icon);

  // 3. Log into History
  addLogHistory(notifData);
}

// In-App Glassmorphism Toast Renderer
function triggerInAppToast(title, body, type = 'info', iconOverride = null) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;

  const iconMap = {
    success: '✅',
    warning: '⚠️',
    info: 'ℹ️',
    danger: '❌'
  };

  const icon = iconOverride && typeof iconOverride === 'string' && iconOverride.length <= 3 
    ? iconOverride 
    : (iconMap[type] || '🔔');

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

  // Auto remove after 4 seconds
  setTimeout(() => {
    toast.classList.add('hide');
    setTimeout(() => {
      if (toast.parentElement) toast.parentElement.remove();
    }, 300);
  }, 4000);
}

// Add event to history log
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

// Helper: Escape HTML
function escapeHTML(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// Event Listeners Setup
document.addEventListener('DOMContentLoaded', () => {
  loadJSONData();
  checkNotificationPermission();

  // Button: Main Trigger
  document.getElementById('btn-main-trigger')?.addEventListener('click', () => {
    // Select first notification preset or random
    const randomNotif = appData.notifications[Math.floor(Math.random() * appData.notifications.length)];
    triggerNotification(randomNotif);
  });

  // Button: Permission Request
  document.getElementById('btn-request-perm')?.addEventListener('click', () => {
    requestNotificationPermission();
  });

  // Button Presets
  document.getElementById('btn-preset-welcome')?.addEventListener('click', () => {
    const notif = appData.notifications.find(n => n.id === 'welcome') || appData.notifications[0];
    triggerNotification(notif);
  });

  document.getElementById('btn-preset-alert')?.addEventListener('click', () => {
    const notif = appData.notifications.find(n => n.id === 'system_alert') || appData.notifications[1];
    triggerNotification(notif);
  });

  document.getElementById('btn-preset-msg')?.addEventListener('click', () => {
    const notif = appData.notifications.find(n => n.id === 'message_received') || appData.notifications[2];
    triggerNotification(notif);
  });

  // Custom Form Submit
  document.getElementById('form-custom-notif')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = document.getElementById('custom-title').value.trim();
    const body = document.getElementById('custom-body').value.trim();
    const type = document.getElementById('custom-type').value;
    const sound = document.getElementById('custom-sound').value;

    if (!title || !body) return;

    const customNotif = {
      id: "custom_" + Date.now(),
      title: title,
      body: body,
      type: type,
      sound: sound
    };

    triggerNotification(customNotif);
    
    // Update live JSON
    const updatedJSON = {
      ...appData,
      lastEmitted: customNotif
    };
    updateJSONViewer(updatedJSON);
  });
});
