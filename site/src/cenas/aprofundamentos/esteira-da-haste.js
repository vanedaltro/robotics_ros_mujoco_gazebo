import { br } from '../palco.js';

export const descricao = 'O ar passa por uma haste redonda dentro de um canal, calculado ponto a ponto na hora. Quanto mais claro, mais rápido; atrás da haste sobra uma mancha escura de ar quase parado.';
export const dica = 'Arraste a sonda para trás da haste e leia quanta força uma asa teria ali. Depois deixe o ar mais ou menos viscoso e veja a mancha mudar.';
export const opcoes = { plano: true, altura: 1.75, alvo: [0, 0, 0], proporcao: 2.05 };

const NY = 56, NX = 144, N = NX * NY, CX = [0, 1, 0, -1, 0, 1, -1, -1, 1], CY = [0, 0, 1, 0, -1, 1, 1, -1, -1], OPOSTA = [0, 3, 4, 1, 2, 7, 8, 5, 6], W = [4 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 36, 1 / 36, 1 / 36, 1 / 36], EMPURRAO = 1.4e-5, PASSOS = 3;

/** O Boltzmann em rede do capítulo: 56 × 144 casas, haste de raio 7 em (38, 27). */
export function criarCanal(tau = 0.62) {
  const solido = new Uint8Array(N), f = CX.map(() => new Float64Array(N)), g = CX.map(() => new Float64Array(N)), u = new Float64Array(N), v = new Float64Array(N);
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) solido[y * NX + x] = (x - 38) ** 2 + (y - 27) ** 2 <= 49 || y === 0 || y === NY - 1 ? 1 : 0;
  const eq = (i, r, a, b) => { const c = CX[i] * a + CY[i] * b; return W[i] * r * (1 + 3 * c + 4.5 * c * c - 1.5 * (a * a + b * b)); };
  for (let i = 0; i < 9; i++) for (let k = 0; k < N; k++) f[i][k] = solido[k] ? 0 : eq(i, 1, 0.045, 0);
  const c = { passos: 0, solido, u, v };
  c.passo = () => {
    for (let k = 0; k < N; k++) {
      if (solido[k]) continue;
      let r = 0, a = 0, b = 0; for (let i = 0; i < 9; i++) { const q = f[i][k]; r += q; a += CX[i] * q; b += CY[i] * q; } a /= r; b /= r; u[k] = a; v[k] = b;
      for (let i = 0; i < 9; i++) { const e = eq(i, r, a, b); g[i][k] = f[i][k] + (e - f[i][k]) / tau + eq(i, r, a + EMPURRAO, b) - e; }
    }
    for (let y = 1; y < NY - 1; y++) for (let x = 0; x < NX; x++) {
      const k = y * NX + x; if (solido[k]) continue;
      // Cada grupo anda uma casa; quem bateria num sólido volta pelo mesmo caminho.
      for (let i = 0; i < 9; i++) { const n = (y + CY[i]) * NX + ((x + CX[i] + NX) % NX); if (solido[n]) f[OPOSTA[i]][k] = g[i][k]; else f[i][n] = g[i][k]; }
    }
    c.passos++;
  };
  c.rapidez = (x, y = 27) => { const k = y * NX + x; return Math.hypot(u[k], v[k]); };
  return c;
}

export default function (p) {
  const { COR } = p, { THREE } = p, LARG = 3.6, CASA = LARG / NX, ALT = NY * CASA, P = 160;
  const X = (x) => (x + 0.5) * CASA - LARG / 2, Z = (y) => (y + 0.5) * CASA - ALT / 2;
  const dados = new Uint8Array(N * 4), textura = new THREE.DataTexture(dados, NX, NY); textura.magFilter = THREE.LinearFilter; textura.colorSpace = THREE.SRGBColorSpace;
  const tela = p.adicionar(new THREE.Mesh(new THREE.PlaneGeometry(LARG, ALT), new THREE.MeshBasicMaterial({ map: textura }))); tela.rotation.x = Math.PI / 2;
  const haste = p.adicionar(new THREE.Mesh(new THREE.CircleGeometry(7.5 * CASA, 48), new THREE.MeshBasicMaterial({ color: COR.apagado }))); haste.rotation.x = Math.PI / 2; haste.position.set(X(38), -0.02, Z(27)); p.rotulo('haste', [X(38), -0.1, Z(27)]);
  const fumaca = p.adicionar(new THREE.InstancedMesh(new THREE.CircleGeometry(0.011, 8), new THREE.MeshBasicMaterial({ color: COR.claro }), P)); fumaca.frustumCulled = false;
  const graos = Array.from({ length: P }, (_, i) => ({ x: (i * 0.7548777 % 1) * NX, y: 2 + ((i * 0.618034) % 1) * (NY - 4) }));
  const linha = p.linha([], COR.laranja, 2), alvo = p.adicionar(new THREE.Mesh(new THREE.RingGeometry(0.035, 0.055, 24), new THREE.MeshBasicMaterial({ color: COR.laranja }))); alvo.rotation.x = Math.PI / 2; const nome = p.rotulo('sonda', [0, 0, 0], COR.laranja);
  const sonda = p.faixa('Sonda: casas depois do centro da haste', { min: -25, max: 95, passo: 1, valor: 25, casas: 0 });
  const ar = p.escolha('Ar', [['0.62', 'O do capítulo, Reynolds 16'], ['0.56', 'Menos viscoso, Reynolds 32'], ['0.8', 'Mais viscoso, Reynolds 6']], { aoMudar: () => p.recomecar() });
  const lp = p.leitura('Passos'), lr = p.leitura('Rapidez: sonda / 20 casas antes'), lf = p.leitura('Força de uma asa na sonda');
  let canal; const m = new THREE.Matrix4(), giro = new THREE.Matrix4().makeRotationX(Math.PI / 2), fundo = [16, 24, 29], meio = [46, 196, 182], claro = [232, 239, 238];
  p.inicio(() => { canal = criarCanal(Number(ar.valor)); canal.passo(); });
  p.fisica(1 / 60, () => {
    if (canal.passos >= 6400) return;
    for (let i = 0; i < PASSOS; i++) canal.passo();
    for (const q of graos) { const k = Math.floor(q.y) * NX + Math.floor(q.x); q.x += PASSOS * canal.u[k]; q.y += PASSOS * canal.v[k]; if (q.x >= NX) q.x -= NX; if (q.x < 0) q.x += NX; }
  });
  p.quadro(() => {
    for (let k = 0; k < N; k++) {
      const r = canal.solido[k] ? 0 : Math.min(1, Math.hypot(canal.u[k], canal.v[k]) / 0.075), a = r < 0.6 ? fundo : meio, b = r < 0.6 ? meio : claro, t = r < 0.6 ? r / 0.6 : (r - 0.6) / 0.4;
      for (let c = 0; c < 3; c++) dados[4 * k + c] = canal.solido[k] ? 71 : a[c] + (b[c] - a[c]) * t; dados[4 * k + 3] = 255;
    }
    textura.needsUpdate = true;
    graos.forEach((q, i) => { m.copy(giro).setPosition(X(q.x - 0.5), -0.01, Z(q.y - 0.5)); fumaca.setMatrixAt(i, m); }); fumaca.instanceMatrix.needsUpdate = true;
    const x = X(38 + sonda.valor), dentro = Math.abs(sonda.valor) <= 7, r = dentro ? 0 : canal.rapidez(38 + sonda.valor), antes = canal.rapidez(18);
    linha.pontos([[x, -0.03, ALT / 2], [x, -0.03, Z(27) + 0.055]]); alvo.position.set(x, -0.03, Z(27)); nome.position.set(x, -0.05, ALT / 2 + 0.07);
    lp(String(canal.passos)); lr(`${br(r, 4)} / ${br(antes, 4)}`); lf(dentro ? 'dentro da haste' : `${br((100 * r * r) / (antes * antes), 0)}% da normal`);
  });
}
