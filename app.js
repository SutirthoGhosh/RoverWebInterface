(function(){
const socket = io('/rover');
const keys = ['w','a','s','d'];
const pressed = {w:false,a:false,s:false,d:false};

// UI refs
const statusEl = document.getElementById('status');
const msgsEl = document.getElementById('messages');
const tempEl = document.getElementById('temperature');
const humEl = document.getElementById('humidity');
const mqEl = document.getElementById('mq2');
const soilEl = document.getElementById('soil');

function addMessage(text){
  const d = document.createElement('div');
  const t = new Date();
  d.textContent = `[${t.toLocaleTimeString()}] ${text}`;
  msgsEl.prepend(d);
}

// Socket handlers
socket.on('connect', ()=>{
  statusEl.textContent = 'Connected';
  addMessage('Connected to rover');
});
socket.on('disconnect', ()=>{
  statusEl.textContent = 'Disconnected';
  addMessage('Disconnected from rover');
});
socket.on('sensor_update', data => {
  tempEl.textContent = (data.temperature === null ? '-- °C' : data.temperature + ' °C');
  humEl.textContent = (data.humidity === null ? '-- %' : data.humidity + ' %');
  mqEl.textContent = (data.mq2_ppm === null ? '--' : data.mq2_ppm + ' ppm');
  soilEl.textContent = (data.soil_raw === null ? 'Not connected' : data.soil_raw);
});

// send control message
function sendControl(key, action){
  socket.emit('control', {action: action, key: key});
}

// Keyboard handlers
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if(keys.includes(k) && !pressed[k]){
    pressed[k] = true; sendControl(k,'press');
    const btn = document.querySelector(`.btn[data-key="${k}"]`);
    if(btn) btn.classList.add('active');
  }
});
window.addEventListener('keyup', e => {
  const k = e.key.toLowerCase();
  if(keys.includes(k) && pressed[k]){
    pressed[k] = false; sendControl(k,'release');
    const btn = document.querySelector(`.btn[data-key="${k}"]`);
    if(btn) btn.classList.remove('active');
  }
});

// Button touch/mouse handlers
document.querySelectorAll('.btn').forEach(btn=>{
  const k = btn.dataset.key;
  if(!k) return;

  btn.addEventListener('mousedown', ev => { ev.preventDefault(); if(!pressed[k]){ pressed[k]=true; sendControl(k,'press'); btn.classList.add('active'); } });
  btn.addEventListener('mouseup', ev => { ev.preventDefault(); if(pressed[k]){ pressed[k]=false; sendControl(k,'release'); btn.classList.remove('active'); } });
  btn.addEventListener('mouseleave', ev => { if(pressed[k]){ pressed[k]=false; sendControl(k,'release'); btn.classList.remove('active'); } });

  btn.addEventListener('touchstart', ev => { ev.preventDefault(); if(!pressed[k]){ pressed[k]=true; sendControl(k,'press'); btn.classList.add('active'); } }, {passive:false});
  btn.addEventListener('touchend', ev => { ev.preventDefault(); if(pressed[k]){ pressed[k]=false; sendControl(k,'release'); btn.classList.remove('active'); } }, {passive:false});
});

// Emergency stop
document.getElementById('estop').addEventListener('click', ()=>{
  keys.forEach(k=>{ if(pressed[k]){ pressed[k]=false; sendControl(k,'release'); const btn = document.querySelector(`.btn[data-key="${k}"]`); if(btn) btn.classList.remove('active'); } });
  socket.emit('control',{action:'estop', key:''});
  addMessage('Emergency STOP sent');
});

// release keys if page hidden
document.addEventListener('visibilitychange', ()=>{
  if(document.hidden){
    keys.forEach(k=>{ if(pressed[k]){ pressed[k]=false; sendControl(k,'release'); const btn = document.querySelector(`.btn[data-key="${k}"]`); if(btn) btn.classList.remove('active'); } });
  }
});
})();
