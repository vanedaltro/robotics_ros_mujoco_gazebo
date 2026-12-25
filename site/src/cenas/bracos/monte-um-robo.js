import { br } from '../palco.js';
import { TIPOS, escrever, ler, liberdades, posto, resolver, simples } from './_cadeia.js';

export const descricao = 'Um laboratório para montar um robô peça por peça. Cada junta tem tipo e eixo, e cada elo tem direção e comprimento. O painel mostra os graus de liberdade, a posição da ponta, as matrizes e o Jacobiano.';
export const dica = 'Escolha um robô pronto ou monte o seu. Toque em uma junta para editá-la: ela fica laranja. Os controles de baixo mexem as juntas.';
export const opcoes = { camera: [1.08, -1.42, 0.9], alvo: [0.12, 0, 0.32], proporcao: 1.3, zoom: true };

const G = Math.PI / 180, MAX_PECAS = 8, MAX_LIVRES = 9, R = 0.042;
/** Nome, receita e postura inicial em graus ou metros. */
export const PRONTOS = {
  seis: ['braço de 6 juntas', 'Rz:z0.35 Ry:z0.30 Ry:x0.25 Rx:x0.10 Ry:x0.08 Rx:x0.05', [20, 25, 10, 0, 35, 0]],
  dois: ['braço de 2 elos', 'Rz:x0.30 Rz:x0.30', [0, 90]],
  scara: ['SCARA', 'F:z0.40 Rz:x0.30 Rz:x0.25 Pz:z-0.15 Rz:z-0.05', [-30, 70, 0, 0]],
  cartesiano: ['cartesiano (impressora)', 'Px:z0.25 Py:z0.15 Pz:x0.20', [0.1, 0.05, 0.1]],
  cilindrico: ['cilíndrico', 'F:z0.25 Cz:x0.25 Px:x0.10', [30, 0.1, 0.1]],
  humano: ['braço humano', 'F:z0.75 S:z-0.30 Ry:z-0.26 Rz:z-0.02 Uz:z-0.10', [0, -35, 0, -50, 0, 0, 0]],
  um: ['começar com uma junta', 'Rz:z0.30', [0]],
};

export default function (p) {
  const { COR, THREE } = p, eixoDe = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
  p.piso(4, 20).position.z = -0.1; const pedestal = p.roda(0.09, 0.1, COR.risco); pedestal.rotation.x = Math.PI / 2; pedestal.position.z = -0.05;
  const triade = (n, e) => { const g = new THREE.Group(); [COR.vermelho, COR.turquesa, COR.azul].forEach((c, i) => { const f = [0, 0, 0]; f[i] = n; g.add(p.seta([0, 0, 0], f, c, e)); }); g.matrixAutoUpdate = false; return p.adicionar(g); };
  triade(0.16, 0.005); const mao = triade(0.13, 0.006);
  for (const s of [-1, 1]) { const d = p.caixote(0.05, 0.012, 0.03, COR.laranja); d.position.set(0.03, s * 0.03, 0); mao.add(d); }
  const nuvem = p.adicionar(new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: COR.azul, size: 0.012, transparent: true, opacity: 0.55, depthWrite: false }))); nuvem.frustumCulled = false; nuvem.visible = false;
  let pecas = [], nos = [], raiz, atual = 0, livres = 0, sozinho = false, fase = 0, inicial = [], alvoVista = new THREE.Vector3(...opcoes.alvo);

  p.grupo('Montar');
  const pronto = p.escolha('Robô', [...Object.entries(PRONTOS).map(([k, [n]]) => [k, n]), ['meu', 'o meu robô']], { aoMudar: carregar });
  const qual = p.escolha('Junta para editar', [['0', '1']], { aoMudar: (v) => { atual = Number(v); sincronizar(); pintar(); } });
  const editar = (campo) => (v) => { const antes = pecas[atual][campo]; pecas[atual][campo] = v; if (liberdades(pecas) > MAX_LIVRES) pecas[atual][campo] = antes; meu(); };
  const tipo = p.escolha('Tipo', Object.entries(TIPOS).filter(([k]) => k !== 'L').map(([k, t]) => [k, t.nome]), { aoMudar: editar('tipo') });
  const eixo = p.escolha('Eixo', ['x', 'y', 'z'].map((e) => [e, e]), { aoMudar: editar('eixo') }), para = p.escolha('Elo segue em', ['x', 'y', 'z'].map((e) => [e, e]), { aoMudar: editar('para') });
  const elo = p.faixa('Comprimento do elo', { min: -0.8, max: 0.8, passo: 0.01, valor: 0.3, unidade: 'm', aoMudar: (v) => { pecas[atual].elo = v; meu(); } });
  const mais = p.botao('Pôr uma junta', () => { pecas.push({ tipo: 'R', eixo: 'y', para: 'x', elo: 0.2 }); atual = pecas.length - 1; meu(); }, { destaque: true });
  const menos = p.botao('Tirar a última', () => { pecas.pop(); atual = Math.min(atual, pecas.length - 1); meu(); });
  p.grupo('Mexer');
  const faixas = Array.from({ length: MAX_LIVRES }, () => p.faixa('', { min: 0, max: 1, aoMudar: () => { if (sozinho) alternar(); } }));
  const bs = p.botao('Mexer sozinho', alternar), bn = p.botao('Mostrar o alcance', () => { nuvem.visible = !nuvem.visible; bn.textContent = nuvem.visible ? 'Esconder o alcance' : 'Mostrar o alcance'; if (nuvem.visible) espalhar(); });
  p.grupo('Medir');
  const ll = p.leitura('Graus de liberdade'), lp = p.leitura('A ponta consegue agora'), lx = p.leitura('Ponta (x; y; z)'), ver = p.escolha('Matriz', [['T', 'base → ponta']]), tabela = p.matriz('Matriz'), lr = p.leitura('Receita, para o Python');

  function alternar() { sozinho = !sozinho; fase = 0; bs.textContent = sozinho ? 'Parar' : 'Mexer sozinho'; }
  function carregar(k) { if (k === 'meu') return; const [, receita, q] = PRONTOS[k]; pecas = ler(receita); atual = Math.min(atual, pecas.length - 1); montar(q); }
  /** O leitor mudou uma peça: guarda a postura das juntas que continuam e redesenha. */
  function meu() { pronto.definir('meu'); montar(faixas.slice(0, livres).map((f) => f.valor)); }
  const movimentos = () => pecas.flatMap((c, i) => simples(c).map((m) => ({ m, i })));

  function montar(q) {
    raiz?.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); if (raiz) p.cena.remove(raiz);
    const cil = (raio, comp, e, cor) => { const m = p.malha(new THREE.CylinderGeometry(raio, raio, comp, 28), cor); m.quaternion.setFromUnitVectors(eixoDe.y, eixoDe[e]); return m; };
    raiz = p.adicionar(new THREE.Group()); let onde = raiz;
    nos = pecas.map((c, i) => {
      const fixo = new THREE.Group(), movel = new THREE.Group(), fim = new THREE.Group(), corpo = []; movel.matrixAutoUpdate = false; onde.add(fixo); fixo.add(movel); movel.add(fim); fim.position.copy(eixoDe[c.para]).multiplyScalar(c.elo);
      const por = (g, m) => { m.userData.peca = i; corpo.push(m); g.add(m); return m; }; let haste;
      if (c.tipo === 'F') por(fixo, p.caixote(0.06, 0.06, 0.06, COR.risco));
      if (c.tipo === 'R') por(fixo, cil(R, 0.1, c.eixo, COR.turquesa));
      if (c.tipo === 'S') por(fixo, p.bola(0.055, COR.turquesa));
      if (c.tipo === 'U') simples(c).forEach(([, e]) => por(fixo, cil(0.022, 0.13, e, COR.turquesa)));
      if (c.tipo === 'E') { const t = [0.3, 0.3, 0.3]; t['xyz'.indexOf(c.eixo)] = 0.014; por(fixo, p.caixote(...t, COR.turquesa)); por(movel, cil(0.035, 0.05, c.eixo, COR.turquesa)); }
      if (c.tipo === 'P') { const t = [0.07, 0.07, 0.07]; t['xyz'.indexOf(c.eixo)] = 0.14; por(fixo, p.caixote(...t, COR.turquesa)); }
      if (c.tipo === 'C') por(fixo, cil(R, 0.17, c.eixo, COR.turquesa));
      if (c.tipo === 'H') [-0.05, 0, 0.05].forEach((d) => { por(fixo, cil(d ? 0.034 : R, 0.035, c.eixo, COR.turquesa)).position.copy(eixoDe[c.eixo]).multiplyScalar(d); });
      if ('PCH'.includes(c.tipo)) { haste = cil(0.018, 1, c.eixo, COR.claro); fixo.add(haste); }
      if (Math.abs(c.elo) > 0.005) { const l = cil(0.02, Math.abs(c.elo), c.para, COR.claro); l.position.copy(eixoDe[c.para]).multiplyScalar(c.elo / 2); movel.add(l); }
      onde = fim; return { movel, haste, corpo, eixo: c.eixo };
    });
    const ms = movimentos(); livres = ms.length;
    faixas.forEach((f, k) => {
      f.mostrar(k < livres); if (k >= livres) return; const { m: [t, e], i } = ms[k], anda = t === 'P', lim = anda ? 0.25 : t === 'H' ? 720 : 180;
      f.ajustar({ rotulo: `${i + 1}: ${anda ? 'anda' : t === 'H' ? 'parafusa' : 'gira'} em ${e}`, min: -lim, max: lim, passo: anda ? 0.01 : 1, valor: Math.max(-lim, Math.min(lim, q[k] ?? 0)), unidade: anda ? 'm' : '°' });
    });
    inicial = faixas.slice(0, livres).map((f) => f.valor);
    const antes = ver.valor, vistas = [['T', 'base → ponta'], ['J', 'Jacobiano'], ...pecas.map((_, i) => [`${i}`, `só a peça ${i + 1}`])]; ver.trocar(vistas, vistas.some(([k]) => k === antes) ? antes : 'T');
    mais.disabled = pecas.length >= MAX_PECAS || livres >= MAX_LIVRES; menos.disabled = pecas.length <= 1; lr(escrever(pecas));
    const alcance = pecas.reduce((s, c) => s + Math.abs(c.elo), 0); alvoVista.set(alcance * 0.12, 0, Math.min(0.5, alcance * 0.3));
    sincronizar(); pintar(); if (nuvem.visible) espalhar();
  }
  function sincronizar() { const c = pecas[atual]; qual.trocar(pecas.map((x, i) => [`${i}`, `${i + 1}: ${TIPOS[x.tipo].nome}`]), `${atual}`); tipo.definir(c.tipo); eixo.definir(c.eixo); para.definir(c.para); elo.definir(c.elo); }
  function pintar() { nos.forEach((n, i) => n.corpo.forEach((m) => m.material.color.set(i === atual ? COR.laranja : pecas[i].tipo === 'F' ? COR.risco : COR.turquesa))); }
  const emSI = (v, k, ms) => (ms[k].m[0] === 'P' ? v : v * G);
  /** Sorteia posturas e marca onde a ponta caiu. */
  function espalhar() {
    const ms = movimentos(), pts = new Float32Array(3 * 5000);
    for (let n = 0; n < 5000; n++) { const { T } = resolver(pecas, ms.map(({ m: [t] }) => (Math.random() * 2 - 1) * (t === 'P' ? 0.25 : t === 'H' ? 4 * Math.PI : Math.PI))); pts.set([T[0][3], T[1][3], T[2][3]], 3 * n); }
    nuvem.geometry.dispose(); nuvem.geometry = new THREE.BufferGeometry(); nuvem.geometry.setAttribute('position', new THREE.BufferAttribute(pts, 3));
  }
  // Toque sem arrastar escolhe a junta.
  const tela = p.desenhista.domElement, raio = new THREE.Raycaster(); let aperto;
  tela.addEventListener('pointerdown', (e) => { aperto = [e.clientX, e.clientY]; });
  tela.addEventListener('pointerup', (e) => {
    if (!aperto || Math.hypot(e.clientX - aperto[0], e.clientY - aperto[1]) > 6) return;
    const q = tela.getBoundingClientRect(); raio.setFromCamera(new THREE.Vector2((2 * (e.clientX - q.left)) / q.width - 1, 1 - (2 * (e.clientY - q.top)) / q.height), p.camera);
    const [achou] = raio.intersectObjects(nos.flatMap((n) => n.corpo)); if (!achou) return;
    atual = achou.object.userData.peca; sincronizar(); pintar(); p.repintar();
  });

  p.inicio(() => { if (sozinho) alternar(); if (!pecas.length) carregar('seis'); else inicial.forEach((v, k) => faixas[k].definir(v)); });
  p.quadro((_, dt) => {
    const ms = movimentos();
    if (sozinho) { fase += dt; ms.forEach(({ m: [t] }, k) => faixas[k].definir(inicial[k] + (t === 'P' ? 0.12 : t === 'H' ? 360 : 40) * Math.sin(fase * (0.7 + 0.17 * k)))); }
    const q = ms.map((_, k) => emSI(faixas[k].valor, k, ms)), { T, partes, J } = resolver(pecas, q); let k = 0;
    nos.forEach((n, i) => {
      const c = pecas[i], meus = q.slice(k, (k += simples(c).length)), P = resolver([{ ...c, elo: 0 }], meus).T; n.movel.matrix.set(...P.flat());
      if (n.haste) { const e = 'xyz'.indexOf(c.eixo), d = P[e][3]; n.haste.position.copy(eixoDe[c.eixo]).multiplyScalar(d / 2); n.haste.scale.y = Math.abs(d) + 0.2; }
    });
    mao.matrix.set(...T.flat()); p.orbita.target.lerp(alvoVista, p.tocando ? Math.min(1, 4 * dt) : 1);
    ll(`${livres}`); const anda = posto(J.slice(0, 3)), gira = posto(J.slice(3)), tudo = posto(J); lp(`${tudo} de 6: andar em ${anda}, girar em ${gira}`); lx(`(${[0, 1, 2].map((l) => br(T[l][3], 2)).join('; ')}) m`);
    if (ver.valor === 'J') tabela(J, { titulo: 'Jacobiano: uma coluna por movimento', colunas: ms.map((_, i) => `q${i + 1}`), linhas: ['vx', 'vy', 'vz', 'ωx', 'ωy', 'ωz'] });
    else tabela(ver.valor === 'T' ? T : partes[Number(ver.valor)], { titulo: ver.valor === 'T' ? 'Da base até a ponta' : `Junta ${Number(ver.valor) + 1} e o elo dela`, colunas: ['x', 'y', 'z', 'posição'] });
  });
}
