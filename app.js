import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.161.0/build/three.module.js';

const $ = (id) => document.getElementById(id);
const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.22;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(36, canvas.clientWidth / canvas.clientHeight, 0.1, 80);
camera.position.set(0, 0, 10.8);
const world = new THREE.Group();
world.position.set(.35, -.15, 0);
scene.add(world);

const seed = (n) => { let x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function makePlanetMap() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const ctx = c.getContext('2d'); const img = ctx.createImageData(c.width, c.height);
  for (let y = 0; y < c.height; y++) {
    const lat = (y / c.height) * Math.PI;
    for (let x = 0; x < c.width; x++) {
      const u = x / c.width * Math.PI * 2;
      const v = y / c.height * Math.PI;
      const broad = Math.sin(u * 1.55 + Math.cos(v * 2.5)) * .42 + Math.cos(u * 2.1 - v * 3.3) * .28 + Math.sin(u * 3.8 + v * 2.2) * .14;
      const fine = Math.sin(u * 7.7 + Math.sin(v * 9)) * .055 + Math.cos(u * 11.3 - v * 8.2) * .045 + Math.sin(u * 18 + v * 13) * .024;
      const pole = Math.abs(Math.cos(v));
      const land = broad + fine > .42 + pole * .2;
      const i = (y * c.width + x) * 4;
      const wave = Math.sin(u * 28 + v * 21) * 4;
      if (land) {
        const high = broad + fine > .72;
        img.data[i] = high ? 121 + wave : 52 + wave;
        img.data[i + 1] = high ? 130 + wave : 112 + wave;
        img.data[i + 2] = high ? 104 + wave : 70 + wave * .6;
      } else {
        img.data[i] = 18 + wave * .35; img.data[i + 1] = 93 + wave; img.data[i + 2] = 119 + wave * 1.1;
      }
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy(); return tex;
}
function makeCloudMap() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const ctx = c.getContext('2d'); ctx.clearRect(0, 0, c.width, c.height);
  for (let i = 0; i < 220; i++) {
    const x = seed(i + 73) * c.width, y = seed(i + 170) * c.height;
    const rx = 6 + seed(i + 211) * 26, ry = 2 + seed(i + 313) * 8;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rx);
    g.addColorStop(0, `rgba(222,239,231,${.16 + seed(i + 410) * .22})`); g.addColorStop(1, 'rgba(222,239,231,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, seed(i + 500) * Math.PI, 0, Math.PI * 2); ctx.fill();
  }
  return new THREE.CanvasTexture(c);
}
const earth = new THREE.Mesh(new THREE.SphereGeometry(2.1, 96, 64), new THREE.MeshStandardMaterial({ map: makePlanetMap(), roughness: .88, metalness: 0 }));
world.add(earth);
const cloud = new THREE.Mesh(new THREE.SphereGeometry(2.132, 72, 48), new THREE.MeshStandardMaterial({ map: makeCloudMap(), transparent: true, opacity: .43, depthWrite: false, roughness: 1 }));
world.add(cloud);
const atmosphere = new THREE.Mesh(new THREE.SphereGeometry(2.19, 72, 48), new THREE.MeshBasicMaterial({ color: 0x53b9d5, transparent: true, opacity: .105, side: THREE.BackSide }));
world.add(atmosphere);
const nightGlow = new THREE.Mesh(new THREE.SphereGeometry(2.22, 72, 48), new THREE.MeshBasicMaterial({ color: 0x469fc2, transparent: true, opacity: .055, side: THREE.BackSide })); world.add(nightGlow);

const sun = new THREE.Group(); sun.position.set(-6.6, 1.7, -2.4); scene.add(sun);
const sunMesh = new THREE.Mesh(new THREE.SphereGeometry(.48, 36, 36), new THREE.MeshBasicMaterial({ color: 0xffd69a })); sun.add(sunMesh);
const sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xf6b764, transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false })); sunHalo.scale.set(3.2, 3.2, 1); sun.add(sunHalo);
function glowTexture() { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64,64,0,64,64,64); g.addColorStop(0,'rgba(255,230,177,.8)');g.addColorStop(.15,'rgba(255,199,122,.35)');g.addColorStop(1,'rgba(255,170,90,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c); }
const keyLight = new THREE.DirectionalLight(0xffe6c1, 3.0); keyLight.position.copy(sun.position); scene.add(keyLight);
scene.add(new THREE.AmbientLight(0x567788, .62));
const fill = new THREE.PointLight(0x25647c, 1.4, 18); fill.position.set(5, -2, 4); scene.add(fill);
const starGeo = new THREE.BufferGeometry(); const starPositions = [];
for (let i = 0; i < 520; i++) { const r = 17 + seed(i + 700) * 26, a = seed(i + 800) * Math.PI * 2, z = (seed(i + 900) - .5) * 32; starPositions.push(Math.cos(a) * r, Math.sin(a) * r, z); }
starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xaac6d0, size: .035, transparent: true, opacity: .75, sizeAttenuation: true })); scene.add(stars);
const moon = new THREE.Group(); scene.add(moon);
const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(.33, 40, 28), new THREE.MeshStandardMaterial({ color: 0x9ca7a1, roughness: 1 })); moon.add(moonMesh);
const moonLight = new THREE.PointLight(0xb9c5cb, .1, 4); moon.add(moonLight);
const moonOrbit = new THREE.LineLoop(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x8db0b2, transparent: true, opacity: .18 })); scene.add(moonOrbit);
const orbitPts = []; for (let i=0;i<100;i++){const a=i/100*Math.PI*2;orbitPts.push(new THREE.Vector3(Math.cos(a),Math.sin(a),0));} moonOrbit.geometry.setFromPoints(orbitPts);

let age = 0, speed = 1, running = true, elapsed = 0, last = performance.now(), totalEvents = 0, drag = false, prevX = 0, prevY = 0;
let spin = .18, tilt = -.14, speciesImpact = 1, recovery = 0, tempShift = 0, alertTimer = 0;
const moonSlider = $('moonSlider'), sunSlider = $('sunSlider');
const milestones = [
  { age: .42, text: 'First signs of life stir in the ocean', era: 'HADEAN EON', species: 18 },
  { age: 1.05, text: 'Photosynthetic life begins to reshape the air', era: 'ARCHEAN EON', species: 240 },
  { age: 2.25, text: 'An oxygen-rich atmosphere takes hold', era: 'PROTEROZOIC EON', species: 1280 },
  { age: 3.55, text: 'Complex multicellular life diversifies', era: 'PALEOZOIC ERA', species: 8600 },
  { age: 3.95, text: 'Life crawls onto land', era: 'PALEOZOIC ERA', species: 22400 },
  { age: 4.12, text: 'A mass extinction clears the way for new dynasties', era: 'MESOZOIC ERA', species: 14800 },
  { age: 4.28, text: 'Mammals inherit a changing world', era: 'CENOZOIC ERA', species: 41300 },
  { age: 4.48, text: 'A planet alive with billions of lineages', era: 'PRESENT DAY', species: 94000 }
];
let shownMilestone = -1;
function progressAt(a) { return Math.max(0, Math.min(1, a / 4.5)); }
function setRangeFill(input) { const pct = (input.value - input.min) / (input.max - input.min) * 100; input.style.setProperty('--percent', `${pct}%`); }
setRangeFill(moonSlider); setRangeFill(sunSlider);
function setToast(text) { $('toastText').textContent = text; $('stageToast').classList.add('show'); window.clearTimeout(setToast.timer); setToast.timer = window.setTimeout(() => $('stageToast').classList.remove('show'), 4300); }
function updateEra() {
  let idx = -1; for (let i = 0; i < milestones.length; i++) if (age >= milestones[i].age) idx = i;
  if (idx > shownMilestone) { shownMilestone = idx; if (idx >= 0) setToast(milestones[idx].text); }
  let era = 'HADEAN EON'; if (age >= 4.48) era='PRESENT DAY'; else if(age>=4.12) era='CENOZOIC ERA'; else if(age>=3.95)era='MESOZOIC ERA';else if(age>=3.55)era='PALEOZOIC ERA';else if(age>=2.25)era='PROTEROZOIC EON';else if(age>=1.05)era='ARCHEAN EON';
  $('timelineEra').textContent=era;
}
function updateUI(dt=0) {
  const p = progressAt(age), sunFactor = 1 / Number(sunSlider.value), moonFactor = Number(moonSlider.value);
  let rawSpecies = age < .42 ? 0 : (18 + Math.pow(Math.max(.02, (age-.35)/4.15), 2.6) * 94000);
  rawSpecies *= speciesImpact;
  if (recovery > 0) { recovery = Math.min(1, recovery + dt / 95); speciesImpact += (1-speciesImpact) * Math.min(1, dt / 80); }
  const species = Math.round(rawSpecies);
  const oxygen = age < 1.05 ? Math.max(0, age * .12) : age < 2.25 ? .13 + ((age-1.05)/1.2)*20.7 : Math.min(21, 20.83 + Math.sin(age*3)*.65);
  const sunlightOffset = (sunFactor - 1) * 42;
  const temperature = 14 + sunlightOffset + (moonFactor-1)*1.3 + tempShift;
  $('ageDisplay').textContent = age.toFixed(2);
  $('speciesCount').textContent = species.toLocaleString('en-US');
  $('oxygenValue').textContent = oxygen < 1 ? oxygen.toFixed(2) : oxygen.toFixed(1);
  $('oxygenState').textContent = oxygen < .1 ? 'TRACE' : oxygen < 5 ? 'RISING' : 'BREATHABLE';
  $('oxygenBar').style.width = `${Math.max(1, oxygen/25*100)}%`;
  $('bioTrend').textContent = species === 0 ? 'ORIGIN' : (species > 10000 ? '↑ DIVERSIFYING' : '↑ EMERGING');
  $('timelineFill').style.width = `${p*100}%`; $('timelineMarker').style.left = `${p*100}%`;
  $('eventCount').textContent = `${totalEvents} EVENT${totalEvents===1?'':'S'}`;
  $('moonValue').textContent = moonFactor.toFixed(1); $('sunValue').textContent = Number(sunSlider.value).toFixed(2);
  const bars = $('bioChart').children;
  for(let i=0;i<bars.length;i++){ const wave=Math.sin(age*3.1+i*.83)*8; bars[i].style.setProperty('--h', `${Math.max(12, Math.min(93, 18 + p*61 + wave + (speciesImpact<.8?-20:0)))}%`); }
  if (Math.abs(temperature-14) > 24) $('oxygenState').textContent = temperature > 55 ? 'HEAT STRESS' : 'ICE WORLD';
}
function setSpeed(value) { speed = Number(value); document.querySelectorAll('.speed-button').forEach(b=>b.classList.toggle('active', Number(b.dataset.speed)===speed)); $('speedCaption').textContent = speed===1?'1 second = 1 million years':`${speed} seconds faster · ${speed} million years / sec`; }
function changeRun() { running=!running; $('playIcon').textContent=running?'Ⅱ':'▶'; $('playButton').setAttribute('aria-label',running?'Pause simulation':'Resume simulation'); $('runState').textContent=running?'RUNNING':'PAUSED'; $('runState').style.color=running?'#8eb79c':'#d0b179'; document.querySelector('.pulse-dot').style.background=running?'#a1e2bb':'#d0b179'; }
function triggerEvent(type) {
  totalEvents++; speciesImpact = type==='asteroid'?.3:.68; recovery=.01; tempShift = type==='asteroid'?-6:-18;
  const message = type==='asteroid' ? 'ASTEROID IMPACT — global firestorms and a long ecological winter. Survivors will adapt.' : 'SUPER-VOLCANO — ash dims the sky. Photosynthesis falters as the planet cools.';
  $('eventAlert').textContent=message; alertTimer=9; setToast(type==='asteroid'?'A great impact reshapes the biosphere':'A volcanic winter begins');
  const flash = new THREE.PointLight(type==='asteroid'?0xffc882:0xff744b, 9, 8); flash.position.copy(world.position).add(new THREE.Vector3(0,0,2)); scene.add(flash); let t=0; const fade=()=>{t+=.06;flash.intensity=Math.max(0,9*(1-t));if(t<1)requestAnimationFrame(fade);else scene.remove(flash)};fade();
  if(type==='asteroid') { for(let i=0;i<28;i++){ const m=new THREE.Mesh(new THREE.IcosahedronGeometry(.025+seed(i+1000)*.05,0),new THREE.MeshBasicMaterial({color:0xf0bb77}));m.position.copy(world.position).add(new THREE.Vector3((seed(i+1100)-.5)*4.5,(seed(i+1200)-.5)*4.5,1.8));scene.add(m);const start=performance.now();const tick=(now)=>{const q=(now-start)/1800;m.position.x+=(seed(i+1300)-.5)*.02;m.position.y-=.03;if(q<1)requestAnimationFrame(tick);else scene.remove(m)};requestAnimationFrame(tick);} }
}
$('playButton').addEventListener('click',changeRun);
document.querySelectorAll('.speed-button').forEach(b=>b.addEventListener('click',()=>setSpeed(b.dataset.speed)));
moonSlider.addEventListener('input',()=>{setRangeFill(moonSlider);updateUI()});
sunSlider.addEventListener('input',()=>{setRangeFill(sunSlider);updateUI()});
$('volcanoButton').addEventListener('click',()=>triggerEvent('volcano'));
$('asteroidButton').addEventListener('click',()=>triggerEvent('asteroid'));
$('resetButton').addEventListener('click',()=>{age=0;speed=1;running=true;shownMilestone=-1;totalEvents=0;speciesImpact=1;recovery=0;tempShift=0;moonSlider.value='1';sunSlider.value='100';setRangeFill(moonSlider);setRangeFill(sunSlider);setSpeed(1);$('eventAlert').textContent='';$('playIcon').textContent='Ⅱ';$('runState').textContent='RUNNING';$('playButton').setAttribute('aria-label','Pause simulation');updateUI();setToast('A new world begins')});
canvas.addEventListener('pointerdown',e=>{drag=true;prevX=e.clientX;prevY=e.clientY;canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-prevX,dy=e.clientY-prevY;world.rotation.y+=dx*.005;world.rotation.x+=dy*.004;prevX=e.clientX;prevY=e.clientY});
canvas.addEventListener('pointerup',()=>drag=false);canvas.addEventListener('pointercancel',()=>drag=false);
canvas.addEventListener('wheel',e=>{camera.position.z=Math.max(7,Math.min(14,camera.position.z+e.deltaY*.004));},{passive:true});
function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
new ResizeObserver(resize).observe(canvas);
function animate(now){requestAnimationFrame(animate);const dt=Math.min(.1,(now-last)/1000);last=now;elapsed+=dt;if(running){age=Math.min(4.5,age+dt*speed*.001);if(age>=4.5){running=false;$('playIcon').textContent='▶';$('runState').textContent='COMPLETE';$('playButton').setAttribute('aria-label','Resume simulation');setToast('The present day arrives. Life keeps changing.');}} updateEra();updateUI(dt);if(alertTimer>0){alertTimer-=dt;if(alertTimer<=0){$('eventAlert').textContent='';tempShift=0;}}
  if(!drag)world.rotation.y+=dt*spin;world.rotation.x+=(tilt-world.rotation.x)*dt*.15;cloud.rotation.y+=dt*.012;cloud.rotation.x+=dt*.001;
  const dist=3.0+Number(moonSlider.value)*.85, angle=elapsed*.18;moon.position.set(world.position.x+Math.cos(angle)*dist,world.position.y+Math.sin(angle)*dist*.65,Math.sin(angle)*1.5-1.4);moonMesh.rotation.y+=dt*.12;moon.scale.setScalar(1);
  const ringScale=dist;moonOrbit.position.copy(world.position);moonOrbit.scale.set(ringScale,ringScale*.65,1);moonOrbit.rotation.x=.12;
  const solarDistance=Number(sunSlider.value);sun.position.set(-6.6*solarDistance,1.7*solarDistance,-2.4*solarDistance);keyLight.position.copy(sun.position);keyLight.intensity=3/(solarDistance*solarDistance);sunMesh.scale.setScalar(.9/solarDistance);sunHalo.material.opacity=.55+1/solarDistance*.22;
  if(alertTimer<=0&&tempShift!==0){tempShift*=Math.max(0,1-dt/45);if(Math.abs(tempShift)<.05)tempShift=0;}
  renderer.render(scene,camera);
}
updateUI();setToast('A new world begins');requestAnimationFrame(animate);
