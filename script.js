// STITCH NOTIFIER - Experimento 626 🛸

const defaultJSONData = {
  settings: { appName: "Stitch Notifier", defaultDuration: 5000, soundEnabled: true, theme: "stitch" },
  notifications: [
    { id: "ohana",      title: "👨‍👩‍👧 Ohana significa família!", body: "Família não abandona ninguém. Stitch está aqui com você! 🌺", type: "success", sound: "chime" },
    { id: "meega",      title: "👾 Meega nala kweesta!",          body: "Stitch quer destruir tudo... mas também quer um abraço. 💙",  type: "warning", sound: "alert" },
    { id: "aloha",      title: "🌺 Aloha! Nova mensagem!",         body: "Alguém disse Aloha! Stitch está animado para ver você! 🌊",  type: "info",    sound: "pop"   },
    { id: "experiment", title: "🧬 Experimento 626 ativado!",      body: "Função concluída com sucesso! Stitch aprova! 🛸",             type: "success", sound: "chime" }
  ]
};

const stitchPhrases = [
  "Ohana significa família! 💙","Meega nala kweesta! 👾","Stitch é bom agora! ✨",
  "Aloha! 🌺","Ih! Ih! Ih! 😄","Meega! Meega! 🛸","Lilo! Lilo! 💛",
  "Boozhoo! 👋","Experiment 626 online! 🧬","Nii... sss... Stitch! 💪"
];

let appData = defaultJSONData;
let audioCtx = null;
let phraseIndex = 0;

function getAudioContext() {
  if (!audioCtx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) audioCtx = new AC(); }
  if (audioCtx?.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function playNotificationSound(soundType = 'chime') {
  try {
    const ctx = getAudioContext(); if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator(); const gain = ctx.createGain();
    osc.connect(gain); gain.connect(ctx.destination);
    if (soundType === 'chime') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.1);
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.2);
      osc.frequency.exponentialRampToValueAtTime(1046.5, now + 0.32);
      gain.gain.setValueAtTime(0.14, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      osc.start(now); osc.stop(now + 0.6);
    } else if (soundType === 'alert') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(330, now); osc.frequency.setValueAtTime(660, now + 0.08); osc.frequency.setValueAtTime(440, now + 0.16);
      gain.gain.setValueAtTime(0.2, now); gain.gain.exponentialRampToValueAtTime(0.01, now + 0.35);
      osc.start(now); osc.stop(now + 0.35);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, now); osc.frequency.exponentialRampToValueAtTime(300, now + 0.09);
      gain.gain.setValueAtTime(0.13, now); gain.gain.exponentialRampToValueAtTime(0.01, now + 0.09);
      osc.start(now); osc.stop(now + 0.09);
    }
  } catch (e) { console.warn("Audio bloqueado:", e); }
}

async function loadJSONData() {
  try { const res = await fetch('./notifications.json'); if (res.ok) appData = await res.json(); }
  catch (e) { console.log("Usando JSON fallback:", e.message); }
  updateJSONViewer(appData);
}

function updateJSONViewer(data) {
  const el = document.getElementById('json-code');
  if (el) el.textContent = JSON.stringify(data, null, 2);
}

function animateStitch() {
  const w = document.getElementById('stitch-mascot'); if (!w) return;
  w.classList.remove('stitch-excited'); void w.offsetWidth; w.classList.add('stitch-excited');
  setTimeout(() => w.classList.remove('stitch-excited'), 900);
}

function updateStitchSpeech(text) {
  const el = document.getElementById('stitch-speech'); if (!el) return;
  el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
  el.textContent = text;
}

function checkNotificationPermission() {
  const dot = document.getElementById('status-dot'), text = document.getElementById('status-text');
  if (!("Notification" in window)) { if (text) text.textContent = "Sistema galático não suportado 🛸"; if (dot) dot.className = "status-dot denied"; return; }
  const p = Notification.permission;
  if (p === "granted")      { if (text) text.textContent = "Sistema Galático: Online ✅"; if (dot) dot.className = "status-dot granted"; }
  else if (p === "denied")  { if (text) text.textContent = "Sistema Galático: Bloqueado ❌ (Exibindo em tela)"; if (dot) dot.className = "status-dot denied"; }
  else                      { if (text) text.textContent = "Sistema Galático: Aguardando ativação ⚠️"; if (dot) dot.className = "status-dot"; }
}

async function requestNotificationPermission() {
  if (!("Notification" in window)) { triggerInAppToast("Aviso", "Notificações nativas não suportadas.", "info"); return; }
  const p = await Notification.requestPermission();
  checkNotificationPermission();
  if (p === "granted") triggerNotification({ title: "🛸 Sistema Galático Ativado!", body: "Stitch pode enviar notificações nativas! Aloha! 🌺", type: "success", sound: "chime" });
  else triggerInAppToast("Acesso Negado", "Stitch fica nas notificações em tela mesmo! 💙", "warning");
}

function triggerNotification(notifData) {
  playNotificationSound(notifData.sound || 'chime');
  animateStitch();
  updateStitchSpeech(notifData.title);
  if ("Notification" in window && Notification.permission === "granted") {
    try { new Notification(notifData.title, { body: notifData.body }); }
    catch (err) { console.warn("Erro notificação nativa:", err); }
  }
  triggerInAppToast(notifData.title, notifData.body, notifData.type || 'info');
  addLogHistory(notifData);
}

function triggerInAppToast(title, body, type = 'info') {
  const container = document.getElementById('toast-container'); if (!container) return;
  const iconMap = { success: '🌺', warning: '👾', info: '🌊', danger: '🛸' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<div class="toast-icon">${iconMap[type]||'💙'}</div><div class="toast-content"><div class="toast-title">${escapeHTML(title)}</div><div class="toast-body">${escapeHTML(body)}</div></div><button class="toast-close" onclick="this.parentElement.remove()">&times;</button><div class="toast-progress" style="animation-duration: 5000ms;"></div>`;
  container.appendChild(toast);
  setTimeout(() => { toast.classList.add('hide'); setTimeout(() => toast.parentElement && toast.remove(), 350); }, 5000);
}

function addLogHistory(notif) {
  const list = document.getElementById('history-list'); if (!list) return;
  list.querySelector('[data-placeholder]')?.remove();
  const item = document.createElement('div');
  item.className = `history-item ${notif.type || 'info'}`;
  item.innerHTML = `<div><strong>${escapeHTML(notif.title)}</strong><div style="font-size:0.8rem;color:var(--text-muted);margin-top:2px">${escapeHTML(notif.body)}</div></div><span class="history-time">${new Date().toLocaleTimeString('pt-BR')}</span>`;
  list.prepend(item);
}

function escapeHTML(str) {
  return String(str).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#039;");
}

document.addEventListener('DOMContentLoaded', () => {
  loadJSONData();
  checkNotificationPermission();
  setInterval(() => updateStitchSpeech(stitchPhrases[phraseIndex++ % stitchPhrases.length]), 6000);
  document.getElementById('stitch-mascot')?.addEventListener('click', () => { phraseIndex = (phraseIndex+1) % stitchPhrases.length; updateStitchSpeech(stitchPhrases[phraseIndex]); animateStitch(); });
  document.getElementById('btn-main-trigger')?.addEventListener('click', () => triggerNotification(appData.notifications[Math.floor(Math.random()*appData.notifications.length)]));
  document.getElementById('btn-request-perm')?.addEventListener('click', requestNotificationPermission);
  document.getElementById('btn-preset-ohana')?.addEventListener('click', () => triggerNotification(appData.notifications.find(n=>n.id==='ohana')||appData.notifications[0]));
  document.getElementById('btn-preset-meega')?.addEventListener('click', () => triggerNotification(appData.notifications.find(n=>n.id==='meega')||appData.notifications[1]));
  document.getElementById('btn-preset-aloha')?.addEventListener('click', () => triggerNotification(appData.notifications.find(n=>n.id==='aloha')||appData.notifications[2]));
  document.getElementById('btn-preset-exp')?.addEventListener('click',   () => triggerNotification(appData.notifications.find(n=>n.id==='experiment')||appData.notifications[3]));
  document.getElementById('form-custom-notif')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = document.getElementById('custom-title').value.trim();
    const body  = document.getElementById('custom-body').value.trim();
    const type  = document.getElementById('custom-type').value;
    const sound = document.getElementById('custom-sound').value;
    if (!title||!body) return;
    const custom = { id:"custom_"+Date.now(), title, body, type, sound };
    triggerNotification(custom);
    updateJSONViewer({ ...appData, lastMission: custom });
  });
});
