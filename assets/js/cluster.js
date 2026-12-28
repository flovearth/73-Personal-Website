import {
  Scene, PerspectiveCamera, WebGLRenderer, BufferGeometry, BufferAttribute,
  Points, LineSegments, ShaderMaterial, AdditiveBlending, NormalBlending,
  Color, Vector3, Quaternion, Group,
} from '../vendor/three.min.js';
import { GROUPS, NODES, LINKS, ME } from './data.js';

const POINT_VERT = /* glsl */`
  attribute float size;
  attribute float alpha;
  attribute vec3 color;
  uniform float uScale;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = size * uScale / -mv.z;
    gl_Position = projectionMatrix * mv;
    vColor = color;
    vAlpha = alpha;
  }`;

const POINT_FRAG = /* glsl */`
  uniform float uLight;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float glow = pow(1.0 - d * 2.0, 2.2);
    float core = smoothstep(0.17, 0.11, d);
    if (uLight > 0.5) {
      float disc = smoothstep(0.2, 0.16, d);
      float ring = smoothstep(0.5, 0.2, d) * 0.22;
      gl_FragColor = vec4(vColor, (disc + ring) * vAlpha);
    } else {
      vec3 c = vColor * (0.35 + glow) + vec3(core * 0.85);
      gl_FragColor = vec4(c, (glow * 0.85 + core) * vAlpha);
    }
  }`;

const LINE_VERT = /* glsl */`
  attribute float alpha;
  attribute vec3 color;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vColor = color;
    vAlpha = alpha;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

const LINE_FRAG = /* glsl */`
  varying vec3 vColor;
  varying float vAlpha;
  void main() { gl_FragColor = vec4(vColor, vAlpha); }`;

function seeded(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function buildGraph() {
  const rand = seeded(42);
  const nodes = [];
  const byId = new Map();
  const add = (n) => { nodes.push(n); byId.set(n.id, n); return n; };

  add({ ...ME, kind: 'me', pos: new Vector3(), size: 3.0 });

  const R = 9.5;
  GROUPS.forEach((g, i) => {
    // Fibonacci sphere keeps hubs evenly spread
    const y = 1 - ((i + 0.5) / GROUPS.length) * 2;
    const r = Math.sqrt(1 - y * y);
    const phi = i * Math.PI * (3 - Math.sqrt(5));
    const dir = new Vector3(Math.cos(phi) * r, y * 0.8, Math.sin(phi) * r).normalize();
    add({ id: `g:${g.id}`, label: g.label, group: g.id, info: g.info, kind: 'hub', pos: dir.clone().multiplyScalar(R), size: 1.9, dir });
  });

  for (const n of NODES) {
    const hub = byId.get(`g:${n.group}`);
    const offset = new Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize().multiplyScalar(2.2 + rand() * 2.2);
    const pos = hub.dir.clone().multiplyScalar(R + 1.6 + rand() * 1.4).add(offset);
    add({ ...n, kind: 'leaf', pos, size: 0.95 });
  }

  const edges = [];
  for (const g of GROUPS) edges.push(['me', `g:${g.id}`, 'spine']);
  for (const n of NODES) edges.push([`g:${n.group}`, n.id, 'branch']);
  for (const [a, b] of LINKS) if (byId.has(a) && byId.has(b)) edges.push([a, b, 'cross']);

  const neighbours = new Map(nodes.map((n) => [n.id, new Set()]));
  for (const [a, b] of edges) { neighbours.get(a).add(b); neighbours.get(b).add(a); }
  nodes.forEach((n, i) => { n.index = i; });
  return { nodes, byId, edges, neighbours };
}

export function createCluster({ canvas, labelLayer, onSelect, onHover, reducedMotion }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
  renderer.setPixelRatio(dpr);

  const scene = new Scene();
  const camera = new PerspectiveCamera(50, 1, 0.1, 200);
  camera.position.set(0, 0, 34);
  const world = new Group();
  scene.add(world);

  const graph = buildGraph();
  const { nodes, byId, edges, neighbours } = graph;
  const N = nodes.length;

  const theme = { light: false };
  const colorOf = (n) => {
    if (n.kind === 'me') return new Color(theme.light ? '#111827' : '#ffffff');
    const g = GROUPS.find((x) => x.id === n.group);
    return new Color(theme.light ? g.light : g.dark);
  };

  // Nodes
  const nodePos = new Float32Array(N * 3);
  const nodeCol = new Float32Array(N * 3);
  const nodeSize = new Float32Array(N);
  const nodeAlpha = new Float32Array(N).fill(1);
  nodes.forEach((n, i) => { n.pos.toArray(nodePos, i * 3); nodeSize[i] = n.size; });
  const nodeGeo = new BufferGeometry();
  nodeGeo.setAttribute('position', new BufferAttribute(nodePos, 3));
  nodeGeo.setAttribute('color', new BufferAttribute(nodeCol, 3));
  nodeGeo.setAttribute('size', new BufferAttribute(nodeSize, 1));
  nodeGeo.setAttribute('alpha', new BufferAttribute(nodeAlpha, 1));
  const pointUniforms = { uScale: { value: 400 }, uLight: { value: 0 } };
  const pointMat = new ShaderMaterial({
    uniforms: pointUniforms, vertexShader: POINT_VERT, fragmentShader: POINT_FRAG,
    transparent: true, depthWrite: false, blending: AdditiveBlending,
  });
  const nodePoints = new Points(nodeGeo, pointMat);
  nodePoints.renderOrder = 2;
  world.add(nodePoints);

  // Edges
  const E = edges.length;
  const edgePos = new Float32Array(E * 6);
  const edgeCol = new Float32Array(E * 6);
  const edgeAlpha = new Float32Array(E * 2);
  const edgeBase = new Float32Array(E);
  edges.forEach(([a, b, type], i) => {
    byId.get(a).pos.toArray(edgePos, i * 6);
    byId.get(b).pos.toArray(edgePos, i * 6 + 3);
    edgeBase[i] = type === 'spine' ? 0.5 : type === 'branch' ? 0.38 : 0.16;
  });
  const edgeGeo = new BufferGeometry();
  edgeGeo.setAttribute('position', new BufferAttribute(edgePos, 3));
  edgeGeo.setAttribute('color', new BufferAttribute(edgeCol, 3));
  edgeGeo.setAttribute('alpha', new BufferAttribute(edgeAlpha, 1));
  const lineMat = new ShaderMaterial({
    vertexShader: LINE_VERT, fragmentShader: LINE_FRAG,
    transparent: true, depthWrite: false, blending: AdditiveBlending,
  });
  const edgeLines = new LineSegments(edgeGeo, lineMat);
  world.add(edgeLines);

  // Packets: small pulses doing a random walk along edges, like traffic through the system
  const P = reducedMotion ? 0 : 46;
  const packets = [];
  const pktPos = new Float32Array(Math.max(P, 1) * 3);
  const pktCol = new Float32Array(Math.max(P, 1) * 3);
  const pktSize = new Float32Array(Math.max(P, 1)).fill(0.55);
  const pktAlpha = new Float32Array(Math.max(P, 1)).fill(0);
  const rand = seeded(7);
  const edgeList = edges.map(([a, b]) => [byId.get(a), byId.get(b)]);
  const spawn = (p, from) => {
    const start = from || nodes[Math.floor(rand() * N)];
    const opts = [...neighbours.get(start.id)];
    p.from = start;
    p.to = byId.get(opts[Math.floor(rand() * opts.length)]);
    p.t = 0;
    p.speed = 0.25 + rand() * 0.45;
  };
  for (let i = 0; i < P; i++) { const p = {}; spawn(p, edgeList[Math.floor(rand() * edgeList.length)][0]); p.t = rand(); packets.push(p); }
  const pktGeo = new BufferGeometry();
  pktGeo.setAttribute('position', new BufferAttribute(pktPos, 3));
  pktGeo.setAttribute('color', new BufferAttribute(pktCol, 3));
  pktGeo.setAttribute('size', new BufferAttribute(pktSize, 1));
  pktGeo.setAttribute('alpha', new BufferAttribute(pktAlpha, 1));
  const pktPoints = new Points(pktGeo, pointMat);
  pktPoints.renderOrder = 3;
  if (P) world.add(pktPoints);

  // Dust: distant particles for depth
  const D = 420;
  const dustPos = new Float32Array(D * 3);
  const dustCol = new Float32Array(D * 3);
  const dustSize = new Float32Array(D);
  const dustAlpha = new Float32Array(D);
  for (let i = 0; i < D; i++) {
    const v = new Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize().multiplyScalar(16 + rand() * 40);
    v.toArray(dustPos, i * 3);
    dustSize[i] = 0.2 + rand() * 0.35;
    dustAlpha[i] = 0.15 + rand() * 0.35;
  }
  const dustBase = dustAlpha.slice();
  const dustGeo = new BufferGeometry();
  dustGeo.setAttribute('position', new BufferAttribute(dustPos, 3));
  dustGeo.setAttribute('color', new BufferAttribute(dustCol, 3));
  dustGeo.setAttribute('size', new BufferAttribute(dustSize, 1));
  dustGeo.setAttribute('alpha', new BufferAttribute(dustAlpha, 1));
  const dust = new Points(dustGeo, pointMat);
  scene.add(dust);

  // Labels (HTML overlay so they stay crisp and selectable by screen readers if needed)
  const labels = nodes.map((n) => {
    const el = document.createElement('span');
    el.className = `node-label node-label--${n.kind}`;
    el.textContent = n.label;
    el.setAttribute('aria-hidden', 'true');
    labelLayer.appendChild(el);
    return el;
  });

  function applyTheme() {
    theme.light = document.documentElement.dataset.theme === 'light';
    pointUniforms.uLight.value = theme.light ? 1 : 0;
    const blending = theme.light ? NormalBlending : AdditiveBlending;
    pointMat.blending = blending;
    lineMat.blending = blending;
    pointMat.needsUpdate = true;
    lineMat.needsUpdate = true;
    nodes.forEach((n, i) => colorOf(n).toArray(nodeCol, i * 3));
    edges.forEach(([a, b], i) => {
      const ca = colorOf(byId.get(a)); const cb = colorOf(byId.get(b));
      ca.toArray(edgeCol, i * 6); cb.toArray(edgeCol, i * 6 + 3);
    });
    const dc = new Color(theme.light ? '#64748b' : '#9fb4ff');
    for (let i = 0; i < D; i++) { dc.toArray(dustCol, i * 3); dustAlpha[i] = dustBase[i] * (theme.light ? 0.45 : 1); }
    dustGeo.attributes.alpha.needsUpdate = true;
    nodeGeo.attributes.color.needsUpdate = true;
    edgeGeo.attributes.color.needsUpdate = true;
    dustGeo.attributes.color.needsUpdate = true;
  }
  applyTheme();

  // Interaction state
  const state = {
    focusGroup: null, selected: null, hovered: null,
    targetQ: null, vel: { x: 0, y: 0 }, dragging: false, moved: 0,
    shift: 0, targetShift: 0, lift: 0, targetLift: 0, interactive: true, width: 1, height: 1,
  };
  const tmpV = new Vector3();
  const tmpQ = new Quaternion();
  const yAxis = new Vector3(0, 1, 0);
  const xAxis = new Vector3(1, 0, 0);
  const facing = new Vector3(0.05, 0.12, 1).normalize();

  world.quaternion.setFromAxisAngle(yAxis, -0.5);

  function faceNode(node) {
    if (!node || node.kind === 'me') { state.targetQ = null; return; }
    state.targetQ = new Quaternion().setFromUnitVectors(node.pos.clone().normalize(), facing);
  }

  function resize() {
    const w = window.innerWidth; const h = window.innerHeight;
    state.width = w; state.height = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = w < 700 ? 50 : w < 1200 ? 44 : 40;
    camera.updateProjectionMatrix();
    pointUniforms.uScale.value = h * dpr * 0.9;
  }
  resize();
  window.addEventListener('resize', resize);

  // Screen-space picking: robust for points of varying size
  function pick(clientX, clientY) {
    let best = null; let bestD = Infinity;
    for (const n of nodes) {
      tmpV.copy(n.pos).applyQuaternion(world.quaternion).add(world.position);
      const depth = camera.position.z - tmpV.z;
      tmpV.project(camera);
      const sx = (tmpV.x * 0.5 + 0.5) * state.width;
      const sy = (-tmpV.y * 0.5 + 0.5) * state.height;
      const radius = Math.max(14, (n.size * pointUniforms.uScale.value / depth / dpr) * 0.35);
      const d = Math.hypot(sx - clientX, sy - clientY);
      if (d < radius && d - depth * 0.02 < bestD) { best = n; bestD = d - depth * 0.02; }
    }
    return best;
  }

  let last = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (!state.interactive) return;
    state.dragging = true; state.moved = 0; last = { x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!state.interactive) return;
    if (state.dragging && last) {
      const dx = e.clientX - last.x; const dy = e.clientY - last.y;
      state.moved += Math.abs(dx) + Math.abs(dy);
      if (state.moved > 4) {
        state.targetQ = null;
        state.vel.x = dx * 0.005; state.vel.y = dy * 0.005;
        rotate(state.vel.x, state.vel.y);
      }
      last = { x: e.clientX, y: e.clientY };
      return;
    }
    const hit = pick(e.clientX, e.clientY);
    if (hit !== state.hovered) {
      state.hovered = hit;
      canvas.style.cursor = hit ? 'pointer' : 'grab';
      onHover?.(hit);
    }
  });
  const endDrag = (e) => {
    if (!state.dragging) return;
    state.dragging = false;
    if (state.moved <= 4) {
      const hit = pick(e.clientX, e.clientY);
      if (hit) select(hit.id, true);
    }
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', () => { state.dragging = false; });
  canvas.addEventListener('pointerleave', () => { if (!state.dragging && state.hovered) { state.hovered = null; onHover?.(null); } });

  function rotate(dx, dy) {
    tmpQ.setFromAxisAngle(yAxis, dx); world.quaternion.premultiply(tmpQ);
    tmpQ.setFromAxisAngle(xAxis, dy); world.quaternion.premultiply(tmpQ);
  }

  function select(id, notify = false) {
    const node = id ? byId.get(id) : null;
    state.selected = node;
    faceNode(node);
    if (notify && node) onSelect?.(publicNode(node));
  }

  function setFocus(groupId) {
    if (state.selected) return;
    state.focusGroup = groupId;
    faceNode(groupId ? byId.get(`g:${groupId}`) : null);
  }

  function publicNode(n) {
    const group = n.group ? GROUPS.find((g) => g.id === n.group) : null;
    return {
      id: n.id, label: n.label, info: n.info, link: n.link, kind: n.kind,
      group: group && { id: group.id, label: group.label, color: theme.light ? group.light : group.dark },
      related: [...neighbours.get(n.id)].map((k) => byId.get(k)).filter((x) => x.kind !== 'me')
        .map((x) => ({ id: x.id, label: x.label })),
    };
  }

  // Which nodes are "lit" right now
  function targetAlpha(n) {
    const anchor = state.hovered || state.selected;
    if (anchor) {
      if (n === anchor) return 1;
      return neighbours.get(anchor.id).has(n.id) ? 0.95 : 0.12;
    }
    if (state.focusGroup) {
      if (n.kind === 'me') return 0.8;
      return n.group === state.focusGroup ? 1 : 0.16;
    }
    return 1;
  }

  let running = true;
  let lastT = performance.now();
  const time0 = lastT;

  function frame(now) {
    if (!running) return;
    const dt = Math.min((now - lastT) / 1000, 0.05);
    lastT = now;
    const t = (now - time0) / 1000;
    const ease = reducedMotion ? 1 : 1 - Math.pow(0.002, dt);

    if (!state.dragging) {
      if (state.targetQ) {
        world.quaternion.slerp(state.targetQ, reducedMotion ? 1 : 1 - Math.pow(0.08, dt));
      } else if (!reducedMotion) {
        state.vel.x *= Math.pow(0.04, dt); state.vel.y *= Math.pow(0.04, dt);
        rotate(state.vel.x + dt * 0.06, state.vel.y);
      }
    }

    state.shift += (state.targetShift - state.shift) * ease;
    state.lift += (state.targetLift - state.lift) * ease;
    world.position.x = state.shift;
    world.position.y = state.lift + (reducedMotion ? 0 : Math.sin(t * 0.4) * 0.35);

    for (let i = 0; i < N; i++) {
      const n = nodes[i];
      const target = targetAlpha(n);
      nodeAlpha[i] += (target - nodeAlpha[i]) * ease;
      const pulse = n.kind === 'me' && !reducedMotion ? 1 + Math.sin(t * 2) * 0.08 : 1;
      const boost = n === state.hovered || n === state.selected ? 1.45 : 1;
      nodeSize[i] += (n.size * pulse * boost - nodeSize[i]) * ease;
    }
    nodeGeo.attributes.alpha.needsUpdate = true;
    nodeGeo.attributes.size.needsUpdate = true;

    edges.forEach(([a, b], i) => {
      const al = Math.min(nodeAlpha[byId.get(a).index], nodeAlpha[byId.get(b).index]);
      const v = edgeBase[i] * al * (theme.light ? 1.3 : 1);
      edgeAlpha[i * 2] = v; edgeAlpha[i * 2 + 1] = v;
    });
    edgeGeo.attributes.alpha.needsUpdate = true;

    for (let i = 0; i < P; i++) {
      const p = packets[i];
      p.t += dt * p.speed;
      if (p.t >= 1) spawn(p, p.to);
      tmpV.copy(p.from.pos).lerp(p.to.pos, p.t).toArray(pktPos, i * 3);
      const c = colorOf(p.to.kind === 'me' ? p.from : p.to);
      c.toArray(pktCol, i * 3);
      const lit = Math.min(nodeAlpha[p.from.index], nodeAlpha[p.to.index]);
      pktAlpha[i] = Math.sin(p.t * Math.PI) * lit * 0.95;
    }
    if (P) {
      pktGeo.attributes.position.needsUpdate = true;
      pktGeo.attributes.color.needsUpdate = true;
      pktGeo.attributes.alpha.needsUpdate = true;
    }

    dust.rotation.y = t * 0.01;

    // Labels: hubs and centre always; leaves when highlighted
    const anchor = state.hovered || state.selected;
    for (let i = 0; i < N; i++) {
      const n = nodes[i];
      tmpV.copy(n.pos).applyQuaternion(world.quaternion).add(world.position);
      const depth = camera.position.z - tmpV.z;
      tmpV.project(camera);
      const x = (tmpV.x * 0.5 + 0.5) * state.width;
      const y = (-tmpV.y * 0.5 + 0.5) * state.height;
      let show = n.kind !== 'leaf'
        || (anchor && (n === anchor || neighbours.get(anchor.id).has(n.id)))
        || (!anchor && state.focusGroup === n.group);
      if (n.kind === 'hub' && anchor && !(n === anchor || neighbours.get(anchor.id).has(n.id))) show = false;
      const depthFade = Math.max(0, Math.min(1, (camera.position.z + 14 - depth) / 20));
      const o = show ? nodeAlpha[i] * depthFade : 0;
      const el = labels[i];
      el.style.opacity = o.toFixed(2);
      if (o > 0.01) el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    }

    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { running = false; } else if (!running) { running = true; lastT = performance.now(); requestAnimationFrame(frame); }
  });

  return {
    setFocus,
    select: (id) => { select(id); return id ? publicNode(byId.get(id)) : null; },
    clearSelection: () => { state.selected = null; faceNode(state.focusGroup ? byId.get(`g:${state.focusGroup}`) : null); },
    setShift: (x, y = 0) => { state.targetShift = x; state.targetLift = y; },
    setInteractive: (v) => { state.interactive = v; if (!v && state.hovered) { state.hovered = null; onHover?.(null); } },
    applyTheme,
    getNode: (id) => publicNode(byId.get(id)),
  };
}
