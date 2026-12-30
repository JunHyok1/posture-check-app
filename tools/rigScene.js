import { makeRoom } from './room';
import { studioFinish } from './avatar';
import { humanSurface } from './humanSurface';
import { postureSteps } from './postureSteps.mjs';
import { seatedRig, zero } from './seatedRig.cjs';
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
const send = (d) =>
  window.ReactNativeWebView
    ? window.ReactNativeWebView.postMessage(JSON.stringify(d))
    : parent.postMessage(d, '*');
const $ = (s) => document.querySelector(s),
  V = (...a) => new T.Vector3(...a);
const clamp = T.MathUtils.clamp,
  lerp = T.MathUtils.lerp;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pi = Math.PI,
  side = -pi / 2,
  clock = () => performance.now();
async function main() {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  $('#studio').prepend(canvas);
  const studio = $('#studio');
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.05, 15);
  const source = atob($('#asset').textContent),
    bytes = new Uint8Array(source.length);
  for (let i = 0; i < source.length; i++) bytes[i] = source.charCodeAt(i);
  const model = await new GLTFLoader().parseAsync(bytes.buffer, '');
  $('#asset').remove();
  const root = model.scene;
  scene.add(root);
  const parts = [];
  root.traverse((m) => {
    if (m.isSkinnedMesh) parts.push(m);
  });
  const body = parts.find((p) => p.material.name === 'Skin') || parts[0];
  const human = body?.material.name === 'Skin';
  const ageMap = human
    ? await model.parser.getDependency('texture', body.material.userData.ageTexture)
    : null;
  if (human) {
    ageMap.colorSpace = T.SRGBColorSpace;
    renderer.setPixelRatio(Math.min(2, Math.max(1.5, devicePixelRatio || 1)));
  }
  if (!body) throw Error('missing skin');

  const rig = Object.fromEntries(body.skeleton.bones.map((b) => [b.name, b]));

  const outfit = { value: V(0, 0, 0) };
  const spread = { value: -1 };
  const strength = { value: new T.Vector2() };
  for (const part of parts) {
    part.frustumCulled = false;
    part.castShadow = part.receiveShadow = true;
    const porcelain = part.material;
    const name = porcelain.name;
    if (!human) porcelain.roughness = 0.88;
    porcelain.customProgramCacheKey = () => name;

    porcelain.metalness = 0;
    porcelain.onBeforeCompile = (sh) => {
      sh.uniforms.postureHeat = strength;
      sh.uniforms.spread = spread;
      sh.vertexShader =
        'varying vec3 anatomy;\n' +
        sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nanatomy=position;');
      sh.fragmentShader =
        'varying vec3 anatomy;uniform vec2 postureHeat;uniform float spread;\n' + sh.fragmentShader;
      if (!human) studioFinish(sh, outfit);
      if (human) humanSurface(sh, name, ageMap, outfit);
      if (human && name !== 'Skin' && name !== 'Fabric') return;
      sh.fragmentShader = sh.fragmentShader.replace(
        '#include <color_fragment>',
        [
          '#include <color_fragment>',
          'vec3 n=(anatomy-vec3(0.,1.492,-.026))/vec3(.107,.096,.106);',
          'vec3 s=(vec3(abs(anatomy.x),anatomy.yz)-vec3(.144,1.408,-.016))/vec3(.126,.087,.122);',
          'vec3 b=(anatomy-vec3(0.,1.29,-.074))/vec3(.165,.182,.108);',
          'float neck=exp(-dot(n,n));float shoulder=exp(-dot(s,s));float upper=exp(-dot(b,b));',
          'float k=max(postureHeat.x*neck,postureHeat.y*max(shoulder,upper));',
          'float a=max(neck*.045,upper*.105+shoulder*.076);',
          'if(spread<0. && outfit.x<.5)',
          'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.18,.41,.91),a);',
          // Distance and arrival time are defined on the unposed skin. The advancing
          // wave follows the trapezius and the paraspinal region through deformation.
          `if(spread >= 0.) {
            float t=spread;
            float x=abs(anatomy.x), y=anatomy.y, z=anatomy.z;
            float down=1.50-y;
            float rear=1.-smoothstep(-.015,.084,z);
            float collar=length(vec3(x*.85,(down-.62*x)*1.25,(z+.024)*.76));
            float alongSpine=length(vec3(x*1.38,down*.48,(z+.057)*.65));
            float neckBand=exp(-dot(n,n)*1.22)*rear;
            float trapBand=exp(-pow(abs(down-.62*x)/.089,2.0)-pow(abs(z+.03)/.112,2.0))*(1.-smoothstep(.159,.238,x));
            float backBand=exp(-pow(x/.138,2.0)-pow(abs(z+.058)/.108,2.0))*smoothstep(.01,.17,down)*(1.-smoothstep(.36,.54,down));
            float crest=.016+t*.268;
            float ramp=1.-smoothstep(crest-.066,crest+.018,collar);
            float trail=1.-smoothstep(crest-.060,crest+.012,alongSpine+.052);
            float upperGlow=max(neckBand,trapBand*.90)*ramp;
            float backGlow=backBand*trail*(1.-.53*smoothstep(.132,.45,down));
            backGlow*=.90+.1*smoothstep(.0,.043,x);
            float field=(max(upperGlow,backGlow)+.22*min(upperGlow,backGlow))*(.36+.72*t);
            field*=smoothstep(0.,.096,t)*smoothstep(-.081,-.005,down);
            vec3 heatColor=mix(vec3(1.,.76,.075),vec3(1.,.225,.016),smoothstep(.13,.52,field));
            heatColor=mix(heatColor,vec3(.98,.033,.018),smoothstep(.54,.95,field));
            vec3 tint=heatColor*(.70+.65*diffuseColor.rgb);
            diffuseColor.rgb=mix(diffuseColor.rgb,tint,smoothstep(.015,.29,field)*.72);
          } else {
            diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(1.,.59,.31),vec3(1.,.086,.034),smoothstep(.16,.77,k)),smoothstep(.015,.78,k));
          }`,
        ].join('\n'),
      );
    };
  }
  const hemi = new T.HemisphereLight(0xf5f8ff, 0xd2def1, 1.72);
  const sun = new T.DirectionalLight(0xfffcf7, 1.39),
    fill = new T.DirectionalLight(0xb9d4ff, 0.88);
  if (human) {
    hemi.intensity = 1.91;
    sun.intensity = 1.62;
    fill.intensity = 1.08;
  }
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -1.06, right: 1.06, bottom: -1.05, top: 1.06, near: 0.1, far: 7 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.radius = 3;
  if (human) {
    renderer.shadowMap.type = T.PCFShadowMap;
    sun.shadow.radius = 4.5;
  }
  sun.shadow.bias = -0.00025;
  sun.shadow.normalBias = 0.003;
  scene.add(hemi, sun, sun.target, fill, fill.target);
  // Matte stool with a rolled seat edge, four tapered legs and contact shadows.
  const stool = new T.Group();
  scene.add(stool);
  function furniture(geo, mat) {
    const m = new T.Mesh(geo, mat);
    stool.add(m);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
  const seatMat = new T.MeshStandardMaterial({ color: 0xb9c4d6, roughness: 0.9 }),
    legMat = new T.MeshStandardMaterial({ color: 0xb1bccd, roughness: 0.6 });
  const seat = furniture(
    new T.LatheGeometry(
      [
        [0, -0.055],
        [0.172, -0.055],
        [0.19, -0.052],
        [0.199, -0.043],
        [0.2, -0.019],
        [0.196, -0.008],
        [0.187, -0.002],
        [0.169, 0],
        [0, 0],
      ].map((a) => new T.Vector2(...a)),
      64,
    ),
    seatMat,
  );
  seat.position.set(0, 0.442, -0.017);
  const ground = new T.Mesh(new T.PlaneGeometry(8, 8), new T.ShadowMaterial({ opacity: 0.048 }));
  ground.rotation.x = -pi / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const tex = document.createElement('canvas');
  tex.width = tex.height = 128;
  const g = tex.getContext('2d'),
    grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, '#243d68');
  grad.addColorStop(0.45, 'rgba(52,73,97,.44)');
  grad.addColorStop(1, 'rgba(52,74,110,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const shadeMap = new T.CanvasTexture(tex);
  function shadow(x, z, w, h, opacity) {
    const s = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map: shadeMap, transparent: true, depthWrite: false, opacity }),
    );
    s.rotation.x = -pi / 2;
    s.position.set(x, 0.001, z);
    scene.add(s);
    return s;
  }
  shadow(0, 0.12, 0.98, 1.16, 0.135);
  for (const dx of [-1, 1])
    for (const dz of [-1, 1]) {
      const leg = furniture(new T.CylinderGeometry(0.016, 0.012, 0.4, 20), legMat);
      const a = V(dx * 0.112, 0.405, dz * 0.112 - 0.017),
        b = V(dx * 0.152, 0, dz * 0.152 - 0.017);
      leg.position.copy(a).lerp(b, 0.5);
      leg.scale.y = a.distanceTo(b) / 0.4;
      leg.quaternion.setFromUnitVectors(V(0, 1, 0), a.clone().sub(b).normalize());
      stool.add(shadow(b.x, b.z, 0.1, 0.095, 0.28));
    }
  const feet = [shadow(0, 0, 0.165, 0.39, 0.23), shadow(0, 0, 0.165, 0.39, 0.23)];
  const { world, articulate, stand } = seatedRig(T, rig, root, feet, { clothed: human });
  let room,
    idleStart = null,
    idleFrame = 0;
  let mode = 'home',
    states = [zero],
    levels = {},
    sec = 0,
    speed = 3,
    playing = false,
    move = 0,
    lastSent = 0,
    dirty = true;
  const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  let anchor = null;
  let yaw = side,
    pitch = 0.055,
    zoom = 1,
    wantYaw = yaw,
    wantPitch = pitch,
    wantZoom = 1,
    focus = '',
    pointer = new Map();
  const viewButtons = [...document.querySelectorAll('[data-yaw]')],
    pins = [...document.querySelectorAll('.pin')];
  const label = $('#hint');
  function choose(angle) {
    wantYaw = yaw + angleDiff(angle, yaw);
    wantPitch = mode === 'room' ? 0.13 : 0.055;
    dirty = true;
    viewButtons.forEach((b) =>
      b.setAttribute('aria-pressed', String(Math.abs(angleDiff(Number(b.dataset.yaw), angle)) < 0.04)),
    );
  }
  function clearSelection() {
    focus = '';
    $('#info').hidden = true;
    pins.forEach((b) => b.setAttribute('aria-expanded', 'false'));
    dirty = true;
  }
  let shopFocus = 'top';
  function reset() {
    clearSelection();
    wantZoom = mode === 'room' ? 3.65 : 1;
    // Use the same right-facing profile regardless of the camera used for capture.
    choose(side);
  }
  function scale(d) {
    wantZoom = clamp(d, 1, mode === 'shop' ? 5.8 : mode === 'room' ? 6 : human ? 4.4 : 2.7);
    dirty = true;
  }
  function setMode() {
    playbackFocus = null;
    document.body.dataset.mode = mode;
    if (mode === 'room') {
      document.body.dataset.playback = String(!!data.hasRecording);
      if (!room) room = makeRoom(scene);
      root.position.y = 0.021;
      stool.visible = false;
      Object.assign(sun.shadow.camera, { left: -2.7, right: 2.7, top: 2.7, bottom: -2.7, far: 10 });
      sun.shadow.camera.updateProjectionMatrix();
      hemi.intensity = 2.15;
      sun.intensity = 1.72;
    }
    if (mode === 'shop') {
      stool.visible = false;
      stand();
    }

    reset();
    yaw = wantYaw;
    pitch = wantPitch;
    zoom = wantZoom;
    if (mode === 'home' && !reduced) label.classList.add('intro');
  }
  // Smooth large scrub jumps with rotations, never by scaling the skinned geometry.
  let blendStart = 0,
    from = { ...zero },
    displayed = { ...zero },
    startHeat = strength.value.clone();
  let previousSpread = 0;
  function transition() {
    previousSpread = Math.max(0, spread.value);
    blendStart = clock();
    from = { ...displayed };
    startHeat.copy(strength.value);
  }
  const slider = $('#timeline'),
    steps = $('#steps'),
    buttons = [...steps.querySelectorAll('button')];
  let lastStage = -1;
  function showStep(phase) {
    const index = phase === 0 ? 0 : phase === 1 ? 1 : -1;
    slider.value = phase;
    slider.setAttribute(
      'aria-valuetext',
      phase === 0 ? '현재' : phase === 1 ? '다음 단계' : '변화 예시 ' + Math.round(phase * 100) + '%',
    );
    slider.style.setProperty('--fill', phase * 100 + '%');
    if (lastStage !== index) {
      lastStage = index;
      $('#basis').textContent = index === 0 ? data.source : '가상 시뮬레이션';
      $('#stageTitle').textContent = index === 0 ? '현재 자세' : '자세와 피부 변화';
      buttons.forEach((b, i) => {
        b.setAttribute('aria-pressed', String(i === index));
      });
    }
  }
  slider.oninput = () => {
    sec = slider.valueAsNumber;
    blendStart = -1000;
    dirty = true;
  };
  slider.onkeydown = (e) => e.stopPropagation();
  buttons.forEach((button, i) => (button.onclick = () => handle({ play: false, seek: i })));
  function updateFrame(now) {
    if (mode === 'shop') return;
    const sampleTime = sec;
    const k = Math.min(states.length - 1, Math.floor(sampleTime)),
      next = Math.min(k + 1, states.length - 1),
      t = sampleTime - k,
      f = mode === 'future' ? t : t * t * (3 - 2 * t);
    const current = { ...zero };
    if (mode === 'exercise') {
      const ph = (sec % 2) / 2,
        dir = Math.floor(sec / 2) % 2 ? -1 : 1;
      if (move === 0) current.turn = dir * 0.91 * Math.sin(pi * ph) ** 2;
      else {
        current.lift = 0.28 * Math.sin(pi * ph) ** 2;
        current.roll = 0.21 * dir * Math.sin(2 * pi * ph);
      }
    } else {
      for (const name in zero) current[name] = lerp(states[k][name] || 0, states[next][name] || 0, f);
    }
    const progress = reduced
      ? 1
      : clamp((now - blendStart) / (mode === 'home' ? 540 : mode === 'future' ? 560 : 285), 0, 1);
    const mix = progress * progress * (3 - 2 * progress);
    for (const key in zero) displayed[key] = lerp(from[key], current[key], mix);
    const idle = mode === 'room' && idleStart !== null ? (now - idleStart) / 1000 : null;
    articulate(displayed, !!data?.tracks, data?.arms, mode === 'room' ? room.keyboard : null, idle);
    const heat = (name) => lerp(levels[name]?.[k] || 0, levels[name]?.[next] || 0, f);
    strength.value.set(lerp(startHeat.x, heat('neck'), mix), lerp(startHeat.y, heat('back'), mix));
    if (mode === 'future') {
      const phase = lerp(previousSpread, k + f, mix);
      spread.value = phase;
      if (body.morphTargetInfluences) body.morphTargetInfluences[0] = phase;
      showStep(phase);
    }
    if (progress < 1) dirty = true;
  }

  // Keep the view anchored during playback, even when zoomed in.
  let playbackFocus;
  let studioVisible = false;
  let exerciseVisible = false;
  function draw() {
    const w = studio.clientWidth,
      h = studio.clientHeight;
    if (!w || !h) return;
    if (
      canvas.clientWidth !== w ||
      canvas.clientHeight !== h ||
      Math.abs(canvas.width / renderer.getPixelRatio() - w) > 1 ||
      Math.abs(canvas.height / renderer.getPixelRatio() - h) > 1
    )
      renderer.setSize(w, h, false);
    const isEx = mode === 'exercise',
      center = V(0, 0.657, 0.201);
    const neck = world('Neck'),
      sh = world(Math.sin(yaw) > 0 ? 'LeftArm' : 'RightArm'),
      head = world('Head');
    const upper = neck.clone().lerp(head, 0.18);
    upper.y -= 0.054;
    if (human) upper.lerp(head.clone().add(V(0, 0.073, 0.054)), clamp((zoom - 1.55) / 2.2, 0, 1));
    const replay = mode === 'compare' || mode === 'replay' || mode === 'home';
    if (replay && !playbackFocus) playbackFocus = upper.clone();
    center.lerp(replay ? playbackFocus : upper, isEx ? 1 : clamp((zoom - 1) * 1.18, 0, 1));
    if (mode === 'shop') {
      center.set(0, 0.87, 0.038);
      const focusPoint =
        shopFocus === 'face'
          ? V(0, 1.61, 0.08)
          : shopFocus === 'bottom'
            ? V(0, 0.52, 0.03)
            : V(0, 1.225, 0.05);
      center.lerp(
        focusPoint,
        clamp((zoom - 1) / (shopFocus === 'face' ? 3.5 : shopFocus === 'bottom' ? 0.57 : 0.72), 0, 1),
      );
    }
    if (mode === 'room') {
      room.orient(yaw, displayed.lean);
      center.set(0, 0.831, 0);
      center.lerp(V(0, data.hasRecording ? 0.55 : 0.692, 0.363), clamp((zoom - 1) * 0.8, 0, 1));
      center.lerp(V(0, 0.91, 0.17), clamp((zoom - 3.65) / 2.35, 0, 1));
    } else if (mode === 'compare') {
      center.set(0, data.upperOnly ? 0.944 : 0.666, data.upperOnly ? 0.12 : 0.19);
      center.lerp(playbackFocus, clamp(zoom - 1, 0, 1));
    }
    const height =
      mode === 'room'
        ? Math.max((4.94 * h) / w, data.hasRecording ? 7.28 : 6.25) / zoom
        : mode === 'compare'
          ? Math.max(data.upperOnly ? 0.84 : 1.48, ((data.upperOnly ? 0.53 : 0.93) * h) / w) / zoom
          : (mode === 'shop' ? 1.94 : isEx ? (move ? 0.805 : 0.705) : 1.469) / zoom;
    camera.top = height / 2;
    camera.bottom = -height / 2;
    camera.left = (-height * w) / h / 2;
    camera.right = -camera.left;
    camera.updateProjectionMatrix();
    const dir = V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    camera.position.copy(center).addScaledVector(dir, 3.5);
    camera.lookAt(center);
    camera.updateMatrixWorld();
    sun.position.set(2.35 * Math.sin(yaw - 0.91), 2.83, 2.35 * Math.cos(yaw - 0.91));
    sun.target.position.set(0, 0.72, 0);
    fill.position.set(-1.9 * Math.sin(yaw + 0.43), 1.82, -1.9 * Math.cos(yaw + 0.43));
    if (mode === 'room') {
      sun.position.set(-2.8, 4.8, 1.6);
      fill.position.set(1.3, 3, -1.2);
    }
    renderer.render(scene, camera);
    if (!studioVisible && (mode === 'room' || mode === 'compare')) {
      studioVisible = true;
      requestAnimationFrame(() => send({ studioVisible: true }));
    }
    if (mode === 'exercise' && !exerciseVisible) {
      exerciseVisible = true;
      requestAnimationFrame(() => send({ exerciseVisible: true }));
    }
    if (mode === 'home') {
      const points = [
        head.clone().lerp(neck, 0.8),
        sh.clone().lerp(world(Math.sin(yaw) > 0 ? 'LeftForeArm' : 'RightForeArm'), 0.075),
      ];
      points.forEach((p, i) => {
        const projected = p.project(camera),
          x = ((projected.x + 1) * w) / 2,
          y = ((1 - projected.y) * h) / 2;
        const pin = pins[i];

        const direction = x < 87 ? 1 : -1;
        const labelX = clamp(x + direction * (i ? 78 : 69), y < 77 ? 82 : 29, w - (y < 132 ? 82 : 30));
        const labelY = clamp(
          y + (i ? 6 : -8),
          i ? Math.min(h - 18, parseFloat(pins[0].style.top) + 34) : 18,
          h - 18,
        );
        pin.style.left = labelX + 'px';
        pin.style.top = labelY + 'px';
        pin.style.setProperty('--distance', Math.max(0, Math.hypot(x - labelX, y - labelY) - 6) + 'px');
        pin.style.setProperty('--angle', Math.atan2(y - labelY, x - labelX) + 'rad');
        pin.anchor = { x, y };

        if (pin.dataset.part === focus) {
          const tip = $('#info');
          tip.style.left =
            clamp(x + (labelX > x ? -tip.offsetWidth - 19 : 19), 7, w - tip.offsetWidth - 7) + 'px';
          tip.style.top =
            clamp(
              y - 22,
              tip.offsetLeft + tip.offsetWidth > w - 58 ? 136 : tip.offsetLeft < 60 ? 62 : 9,
              h - tip.offsetHeight - 10,
            ) + 'px';
        }
      });
    }
  }
  const dataPoint = (p, i) => V().fromArray(p, i * 3);
  const mid = (p, i) => dataPoint(p, i).lerp(dataPoint(p, i + 1), 0.5);
  function sample(p, base) {
    const sh = mid(p, 3),
      hip = mid(p, 9),
      ear = mid(p, 1);
    const torso = sh.clone().sub(hip),
      forward = dataPoint(p, 0).sub(ear);
    forward.y = 0;
    forward.normalize();
    const extension = ear.clone().sub(sh);
    const pitch = Math.atan2(torso.dot(forward), Math.max(0.2, torso.y));
    const neckPitch = Math.atan2(extension.dot(forward), Math.max(0.07, extension.y));
    return {
      lean: clamp(pitch, -0.14, 0.61),
      drop: clamp(neckPitch - pitch - 0.19, -0.09, 0.74),
      tilt: clamp((p[10] - p[13]) * 0.85, -0.08, 0.08),
      shoulder: clamp((p[10] + p[13] - base[10] - base[13]) * 0.54 + pitch * 0.16, -0.095, 0.21),
    };
  }
  function reply(m = {}) {
    lastSent = clock();
    if (mode === 'exercise') {
      const k = Math.min(9, Math.floor(sec / 2));
      send({ rep: 1 + Math.floor(k / 2), side: k % 2, playing, progress: sec / 20, ...m });
    } else if (mode === 'replay') send({ t: Math.round(sec * 100) / 100, playing, ...m });
  }
  let data = null;
  function duration() {
    if (mode === 'exercise') return 20;
    return states.length - 1;
  }
  function handle(d) {
    if (typeof d.idle === 'boolean' && mode === 'room') {
      idleStart = d.idle && !reduced ? clock() : null;
      dirty = true;
    }
    if (d.outfit) {
      outfit.value.fromArray(d.outfit);
      dirty = true;
    }
    if (d.target && mode === 'compare') {
      from = { ...displayed };
      blendStart = clock();
      states = [d.target];
      dirty = true;
    }
    if (d.studio) {
      data = d.studio;
      mode = data.room ? 'room' : 'compare';
      states = data.tracks?.length
        ? data.tracks
        : data.poses?.length
          ? data.poses.map((p) => sample(p, data.poses[0]))
          : [zero];
      playing = false;
      sec = 0;
      blendStart = -1000;
      setMode();
      dirty = true;
    }
    if (Number.isFinite(d.time) && (mode === 'room' || mode === 'compare')) {
      sec = clamp(d.time * (data.fps || 1) - 0.5, 0, states.length - 1);
      dirty = true;
    }
    if (d.shop) {
      mode = 'shop';
      data = d.shop;
      setMode();
      dirty = true;
    }
    if (mode === 'shop' && d.preview) {
      shopFocus = d.preview;
      scale(shopFocus === 'face' ? 5.1 : shopFocus === 'bottom' ? 1.57 : 1.72);
      choose(side);
    }
    if (d.future?.pose && d.future.base) {
      mode = 'future';
      data = d.future;
      lastStage = -1;
      states = postureSteps(sample(data.pose, data.base));
      levels = {};
      sec = 0;
      playing = false;
      setMode();
      blendStart = -1000;
      dirty = true;
    }
    if (d.home || d.init || d.exercise) {
      spread.value = -1;
      mode = d.home ? 'home' : d.init ? 'replay' : 'exercise';
      data = d.home || d.init || d.exercise;
      const poses = data.poses;
      levels = data.heat || {};
      states = poses?.length ? poses.map((p) => sample(p, poses[0])) : [zero];
      sec = clamp(data.start || 0, 0, states.length - 1);
      move = data.move || 0;
      playing = false;
      setMode();
      transition();
      reply();
      dirty = true;
    }
    const end = duration();
    if (d.speed) speed = d.speed;
    if ('seek' in d) {
      if (mode === 'future' || Math.abs(d.seek - sec) > 1.3) transition();
      sec = clamp(d.seek, 0, end);
      reply();
      dirty = true;
    }
    if ('play' in d && mode !== 'future') {
      playing = d.play;
      if (playing && sec >= end) {
        transition();
        sec = 0;
      }
      reply();
      dirty = true;
    }
    if (d.reset) reset();
  }
  const dist = () => {
    const [a, b] = [...pointer.values()];
    return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
  };
  canvas.onpointerdown = (e) => {
    if (e.button !== 0) return;
    anchor = pointer.size ? null : [e.clientX, e.clientY];
    canvas.setPointerCapture(e.pointerId);
    pointer.set(e.pointerId, { x: e.clientX, y: e.clientY });
    clearSelection();
    label.classList.remove('intro');
    label.hidden = true;
  };
  canvas.onpointermove = (e) => {
    const old = pointer.get(e.pointerId);
    if (!old) return;
    const pinch = pointer.size === 2 ? dist() : 0;
    pointer.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch) scale((wantZoom * dist()) / pinch);
    else {
      wantYaw -= (e.clientX - old.x) * 0.013;
      wantPitch = clamp(wantPitch + (e.clientY - old.y) * 0.008, mode === 'room' ? 0 : -0.24, 0.98);
      viewButtons.forEach((b) =>
        b.setAttribute('aria-pressed', String(Math.abs(angleDiff(+b.dataset.yaw, wantYaw)) < 0.13)),
      );
    }
    dirty = true;
  };
  canvas.onpointerup = (e) => {
    pointer.delete(e.pointerId);
    if (mode === 'home' && anchor && Math.hypot(anchor[0] - e.clientX, anchor[1] - e.clientY) < 5) {
      const d = pins.map((p) =>
        p.anchor ? Math.hypot(p.anchor.x - e.offsetX, p.anchor.y - e.offsetY) : Infinity,
      );
      if (Math.min(...d) < 20) pins[d.indexOf(Math.min(...d))].click();
    }
    anchor = null;
  };
  canvas.onpointercancel = canvas.onlostpointercapture = (e) => pointer.delete(e.pointerId);
  canvas.ondblclick = () => {
    if (mode === 'room' && wantZoom > 1.3) scale(1);
    else if (mode === 'room' || wantZoom > 1.3) reset();
    else scale(mode === 'shop' && shopFocus === 'face' ? 5.1 : 1.95);
  };
  canvas.onwheel = (e) => {
    e.preventDefault();
    scale(wantZoom * Math.exp(-e.deltaY * 0.0019));
  };
  viewButtons.forEach(
    (b) =>
      (b.onclick = () => {
        clearSelection();
        choose(+b.dataset.yaw);
        label.hidden = true;
      }),
  );
  $('#in').onclick = () => scale(wantZoom + 0.35);
  $('#out').onclick = () => scale(wantZoom - 0.35);
  $('#reset').onclick = reset;
  pins.forEach(
    (pin, i) =>
      (pin.onclick = () => {
        if (focus === pin.dataset.part) {
          clearSelection();
          return;
        }
        clearSelection();
        focus = pin.dataset.part;
        pin.setAttribute('aria-expanded', 'true');
        $('#info').hidden = false;
        $('#area').textContent = i ? '어깨' : '목';
        $('#description').textContent = data?.notes?.[i] || '촬영 후 이 부위의 변화를 확인해 보세요.';
        dirty = true;
      }),
  );
  $('#info').onclick = clearSelection;
  addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      wantYaw += e.key === 'ArrowLeft' ? 0.22 : -0.22;
      dirty = true;
    }
    if (e.key === '+' || e.key === '=') scale(wantZoom + 0.35);
    if (e.key === '-') scale(wantZoom - 0.35);
    if (e.key === 'Escape' || e.key === 'Home') reset();
  });
  let last = clock();
  function tick(now) {
    const dt = clamp((now - last) / 1000, 0, 0.09);
    last = now;
    const end = duration();
    if (playing) {
      sec += dt * (mode === 'exercise' ? 1 : speed);
      if (sec >= end) {
        sec = end;
        playing = false;
        reply({ ended: true });
      } else if (mode !== 'future' && now - lastSent > 95) reply();
      dirty = true;
    }
    const a = reduced ? 1 : 1 - Math.exp(-dt * (pointer.size ? 32 : 11));
    const smooth = (x, to) => (Math.abs(x - to) < 0.0006 ? to : lerp(x, to, a));
    if (yaw !== wantYaw || pitch !== wantPitch || zoom !== wantZoom) {
      yaw = smooth(yaw, wantYaw);
      pitch = smooth(pitch, wantPitch);
      zoom = smooth(zoom, wantZoom);
      dirty = true;
    }
    if (mode === 'room' && idleStart !== null && !document.hidden && now - idleFrame >= 40) {
      idleFrame = now;
      dirty = true;
    }
    if (dirty && data) {
      dirty = false;
      updateFrame(now);
      draw();
    }
    requestAnimationFrame(tick);
  }
  new ResizeObserver(() => (dirty = true)).observe(studio);
  window.cmd = handle;
  window.queue.splice(0).forEach(handle);
  send({ ready: true });
  requestAnimationFrame(tick);
}
main().catch((e) => {
  console.error('3D', e);
  send({ error: 'load' });
});
