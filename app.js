const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const prompt = document.getElementById('prompt');
const styleSelect = document.getElementById('style');
const durationSelect = document.getElementById('duration');
const generateButton = document.getElementById('generate');
const playButton = document.getElementById('play');
const downloadButton = document.getElementById('download');
const idleState = document.getElementById('idleState');
const generating = document.getElementById('generating');
const progress = document.getElementById('progress');
const timeLabel = document.getElementById('time');
const totalLabel = document.getElementById('total');
const statusText = document.getElementById('statusText');
const status = document.querySelector('.status');

let animationId = null;
let scene = null;
let startTime = 0;
let isPlaying = false;
let duration = 6;
let mediaRecorder = null;
let recordedChunks = [];

const palettes = {
  dreamy: ['#9f7aea','#ec94b8','#694bca','#f4a7c8','#e9ddff'],
  cyberpunk: ['#00e5ff','#ff3ca6','#6957ff','#faff00','#ff6b35'],
  minimal: ['#f1eee7','#a9b8c2','#f4a68a','#7d8797','#d5ccb4'],
  playful: ['#ffcf56','#ff6f91','#6c63ff','#43d9a3','#69c2ff']
};

const prompts = [
  'A dreamy purple planet floating through a star-filled cosmos',
  'A neon city skyline waking up with flowing rain and cyan lights',
  'A tiny golden robot dancing through a soft floating garden',
  'A glass ocean with glowing jellyfish drifting in slow motion',
  'A paper moon sailing over clouds while little stars orbit',
  'An abstract liquid sculpture twisting through a bright sunrise'
];

function hashText(text) {
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = ((hash << 5) - hash + text.charCodeAt(i)) | 0;
  return Math.abs(hash);
}

function seeded(seed) {
  let value = seed % 2147483647;
  if (value <= 0) value += 2147483646;
  return () => (value = value * 16807 % 2147483647) / 2147483647;
}

function buildScene(text) {
  const style = styleSelect.value;
  const rand = seeded(hashText(text + style));
  const palette = palettes[style];
  const stars = Array.from({length: 85}, () => ({
    x: rand() * 720, y: rand() * 720, r: rand() * 1.8 + .3,
    speed: rand() * .8 + .2, alpha: rand() * .7 + .25
  }));
  const particles = Array.from({length: 24}, () => ({
    x: rand() * 720, y: rand() * 720, r: rand() * 18 + 5,
    phase: rand() * Math.PI * 2, speed: rand() * .5 + .35,
    color: palette[Math.floor(rand() * palette.length)]
  }));
  return { palette, stars, particles, style, rand };
}

function roundedRect(context, x, y, w, h, r) {
  context.beginPath(); context.roundRect(x,y,w,h,r); context.fill();
}

function draw(t) {
  if (!scene) return;
  const { palette, stars, particles, style } = scene;
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const bg = ctx.createRadialGradient(360, 340, 20, 360, 360, 500);
  bg.addColorStop(0, palette[2]); bg.addColorStop(.38, '#17162d'); bg.addColorStop(1, '#090a12');
  ctx.fillStyle = bg; ctx.fillRect(0,0,w,h);

  ctx.save();
  stars.forEach((s, i) => {
    const x = (s.x + Math.sin(t*.00012*s.speed+i)*12) % w;
    const y = (s.y + t*.006*s.speed) % h;
    ctx.globalAlpha = s.alpha * (.7 + Math.sin(t*.002+i)*.3);
    ctx.fillStyle = i % 7 === 0 ? palette[4] : '#fff';
    ctx.beginPath(); ctx.arc(x,y,s.r,0,Math.PI*2); ctx.fill();
  });
  ctx.restore();

  particles.forEach((p,i) => {
    const x = p.x + Math.sin(t*.0007*p.speed+p.phase)*48;
    const y = p.y + Math.cos(t*.0005*p.speed+p.phase)*32;
    ctx.globalAlpha = style === 'minimal' ? .12 : .18;
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(x,y,p.r,0,Math.PI*2); ctx.fill();
  });
  ctx.globalAlpha = 1;

  const text = prompt.value.toLowerCase();
  if (text.includes('city') || text.includes('building') || text.includes('skyline')) drawCity(t,palette);
  else if (text.includes('jellyfish') || text.includes('ocean') || text.includes('water')) drawJellyfish(t,palette);
  else if (text.includes('robot')) drawRobot(t,palette);
  else if (text.includes('moon') || text.includes('cloud')) drawMoon(t,palette);
  else drawPlanet(t,palette,style);

  const vignette = ctx.createRadialGradient(360,360,180,360,360,520);
  vignette.addColorStop(.45,'transparent'); vignette.addColorStop(1,'rgba(5,6,12,.72)');
  ctx.fillStyle=vignette; ctx.fillRect(0,0,w,h);
}

function drawPlanet(t,palette,style) {
  const y = 360 + Math.sin(t*.0012)*28;
  const x = 360 + Math.cos(t*.0007)*12;
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(Math.sin(t*.0005)*.12);
  ctx.shadowColor=palette[0]; ctx.shadowBlur=60;
  const ball=ctx.createRadialGradient(-55,-70,10,0,0,150);
  ball.addColorStop(0,palette[4]); ball.addColorStop(.35,palette[1]); ball.addColorStop(.75,palette[0]); ball.addColorStop(1,palette[2]);
  ctx.fillStyle=ball; ctx.beginPath(); ctx.arc(0,0,136,0,Math.PI*2); ctx.fill();
  ctx.shadowBlur=0;
  ctx.globalAlpha=.55; ctx.strokeStyle=palette[4]; ctx.lineWidth=18;
  ctx.beginPath(); ctx.ellipse(0,8,190,53,-.18,0,Math.PI*2); ctx.stroke();
  ctx.restore();
}

function drawMoon(t,palette) {
  ctx.save(); ctx.translate(360+Math.sin(t*.0007)*30,360+Math.cos(t*.0009)*18);
  const g=ctx.createRadialGradient(-40,-50,10,0,0,135); g.addColorStop(0,'#fff'); g.addColorStop(.55,palette[4]); g.addColorStop(1,palette[2]);
  ctx.fillStyle=g; ctx.beginPath(); ctx.arc(0,0,126,0,Math.PI*2); ctx.fill();
  ctx.globalAlpha=.15; ctx.fillStyle='#6555a2'; ctx.beginPath(); ctx.arc(-30,-10,28,0,Math.PI*2); ctx.fill(); ctx.beginPath(); ctx.arc(48,42,18,0,Math.PI*2); ctx.fill(); ctx.restore();
}

function drawRobot(t,palette) {
  ctx.save(); ctx.translate(360+Math.sin(t*.001)*70,370+Math.cos(t*.002)*10); ctx.rotate(Math.sin(t*.002)*.08);
  ctx.fillStyle=palette[1]; roundedRect(ctx,-70,-55,140,110,26);
  ctx.fillStyle='#171827'; ctx.beginPath(); ctx.arc(-27,-12,9,0,Math.PI*2); ctx.arc(27,-12,9,0,Math.PI*2); ctx.fill();
  ctx.strokeStyle=palette[4]; ctx.lineWidth=10; ctx.lineCap='round'; ctx.beginPath(); ctx.moveTo(-45,52); ctx.lineTo(-70,105); ctx.moveTo(45,52); ctx.lineTo(70,105); ctx.stroke();
  ctx.restore();
}

function drawJellyfish(t,palette) {
  for(let i=0;i<7;i++) {
    const x=180+i*65+Math.sin(t*.0008+i)*28, y=260+(i%3)*90+Math.cos(t*.001+i)*22;
    ctx.save(); ctx.translate(x,y); ctx.shadowColor=palette[0]; ctx.shadowBlur=28;
    ctx.fillStyle=palette[i%palette.length]; ctx.globalAlpha=.82;
    ctx.beginPath(); ctx.ellipse(0,0,42,30,0,Math.PI,0); ctx.quadraticCurveTo(42,50,0,36); ctx.quadraticCurveTo(-42,50,-42,0); ctx.fill();
    ctx.strokeStyle=palette[4]; ctx.lineWidth=3; ctx.globalAlpha=.5;
    for(let j=-1;j<=1;j++){ctx.beginPath();ctx.moveTo(j*18,28);ctx.bezierCurveTo(j*35,70,j*10,95,j*25,125+Math.sin(t*.003+i)*15);ctx.stroke();}
    ctx.restore();
  }
}

function drawCity(t,palette) {
  ctx.save(); ctx.translate(0,Math.sin(t*.0006)*8);
  for(let i=0;i<11;i++) {
    const bh=120+(i*73%260), bw=55+(i%3)*10, x=i*72-20;
    ctx.fillStyle=i%2?'#17172a':'#1c1a35'; ctx.fillRect(x,720-bh,bw,bh);
    ctx.fillStyle=palette[i%palette.length]; ctx.globalAlpha=.55;
    for(let y=720-bh+25;y<680;y+=34) for(let xx=x+10;xx<x+bw-8;xx+=23) if((xx+y+i)%3) ctx.fillRect(xx,y,7,10);
  }
  ctx.restore(); ctx.globalAlpha=1;
}

function animate(timestamp) {
  if (!startTime) startTime = timestamp;
  const elapsed = (timestamp - startTime) / 1000;
  if (elapsed >= duration) { startTime = timestamp; }
  draw(timestamp);
  const loopTime = elapsed >= duration ? 0 : elapsed;
  progress.style.width = `${Math.min(100, loopTime/duration*100)}%`;
  timeLabel.textContent = `0:${String(Math.floor(loopTime)).padStart(2,'0')}`;
  if (isPlaying) animationId=requestAnimationFrame(animate);
}

function stopPreview() {
  isPlaying=false; cancelAnimationFrame(animationId); playButton.textContent='▶';
}

generateButton.addEventListener('click', () => {
  stopPreview(); duration=Number(durationSelect.value); totalLabel.textContent=`0:${String(duration).padStart(2,'0')}`;
  idleState.classList.add('hidden'); generating.classList.remove('hidden'); canvas.classList.remove('visible');
  generateButton.disabled=true; generateButton.querySelector('span:last-child').textContent='Generating...';
  statusText.textContent='CREATING'; status.classList.remove('ready');
  setTimeout(() => {
    scene=buildScene(prompt.value); duration=Number(durationSelect.value);
    generating.classList.add('hidden'); canvas.classList.add('visible');
    generateButton.disabled=false; generateButton.querySelector('span:last-child').textContent='Generate animation';
    playButton.disabled=false; downloadButton.disabled=false; statusText.textContent='READY'; status.classList.add('ready');
    startTime=0; draw(0); playButton.click();
  }, 900);
});

playButton.addEventListener('click', () => {
  if (!scene) return;
  if (isPlaying) { stopPreview(); return; }
  isPlaying=true; startTime=0; playButton.text= '❚❚'; playButton.textContent='❚❚';
  animationId=requestAnimationFrame(animate);
});

document.getElementById('surprise').addEventListener('click', () => {
  prompt.value=prompts[Math.floor(Math.random()*prompts.length)];
});

function formatRecorded(blob) {
  const url=URL.createObjectURL(blob); const a=document.createElement('a');
  a.href=url; a.download=`luma-animation-${Date.now()}.webm`; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
}

downloadButton.addEventListener('click', () => {
  if (!scene) return;
  const stream=canvas.captureStream(30);
  const options={mimeType:'video/webm;codecs=vp9',videoBitsPerSecond:6000000};
  if(!MediaRecorder.isTypeSupported(options.mimeType)) options.mimeType='video/webm';
  recordedChunks=[]; mediaRecorder=new MediaRecorder(stream,options);
  mediaRecorder.ondataavailable=e=>{if(e.data.size)recordedChunks.push(e.data)};
  mediaRecorder.onstop=()=>formatRecorded(new Blob(recordedChunks,{type:'video/webm'}));
  mediaRecorder.start();
  const oldPlaying=isPlaying; stopPreview();
  let elapsed=0; const exportStart=performance.now();
  const exportLoop=(now)=>{
    const local=(now-exportStart)/1000; elapsed=local;
    draw(now); progress.style.width=`${Math.min(100,elapsed/duration*100)}%`; timeLabel.textContent=`0:${String(Math.floor(elapsed)).padStart(2,'0')}`;
    if(local<duration) requestAnimationFrame(exportLoop); else {mediaRecorder.stop(); progress.style.width='0%'; timeLabel.textContent='0:00'; if(oldPlaying) playButton.click();}
  };
  requestAnimationFrame(exportLoop);
});

status.classList.remove('ready');
