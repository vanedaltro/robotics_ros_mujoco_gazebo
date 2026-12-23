import { br } from '../palco.js';

export const descricao = 'Uma placa quadrada em 3D. A altura mostra a solução da equação da onda, que oscila, ou da equação do calor, que se espalha e some.';
export const dica = 'Mesma placa, mesma cutucada. A onda usa a segunda derivada no tempo; o calor, só a primeira.';
export const opcoes = { camera: [4.6, -5.6, 4.2], alvo: [0, 0, -0.1] };

const N = 61, LADO = 5, H = LADO / (N - 1), C = 1.6, ALFA = 0.12;

export default function (p) {
  const { THREE, COR } = p;
  let u = new Float32Array(N * N), v = new Float32Array(N * N), onda = true;
  const malha = p.adicionar(new THREE.Mesh(new THREE.PlaneGeometry(LADO, LADO, N - 1, N - 1), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, side: THREE.DoubleSide })));
  const pos = malha.geometry.attributes.position;
  const cores = new THREE.BufferAttribute(new Float32Array(N * N * 3), 3);
  malha.geometry.setAttribute('color', cores);
  const frio = new THREE.Color(0x24505a), meio = new THREE.Color(COR.turquesa), quente = new THREE.Color(COR.laranja), c = new THREE.Color();
  const b = LADO / 2;
  p.linha([[-b, -b, 0], [b, -b, 0], [b, b, 0], [-b, b, 0], [-b, -b, 0]], COR.claro, 3);

  const cutucar = (cx = 0, cy = 0, forca = 1.3) => {
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
      const x = i * H - b - cx, y = j * H - b - cy;
      u[j * N + i] += forca * Math.exp(-(x * x + y * y) / 0.18);
    }
  };
  const chave = p.botao('Trocar para o calor', () => { onda = !onda; p.recomecar(); });
  p.botao('Cutucar em outro lugar', () => cutucar((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3), { destaque: true });
  const pico = p.leitura('Maior altura');

  p.inicio(() => { u.fill(0); v.fill(0); cutucar(-0.8, 0.4); chave.textContent = onda ? 'Trocar para o calor' : 'Trocar para a onda'; });
  // Passo menor que H²/(4α) e que H/(C√2): os dois esquemas ficam estáveis.
  p.fisica(0.008, (h) => {
    const novo = onda ? v : new Float32Array(N * N);
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
      const k = j * N + i, lap = (u[k - 1] + u[k + 1] + u[k - N] + u[k + N] - 4 * u[k]) / (H * H);
      if (onda) v[k] += h * (C * C * lap - 0.12 * v[k]);
      else novo[k] = u[k] + h * ALFA * lap;
    }
    if (onda) for (let k = 0; k < u.length; k++) u[k] += h * v[k];
    else u = novo;
  });
  p.quadro(() => {
    let maior = 0;
    for (let k = 0; k < u.length; k++) {
      const z = u[k];
      maior = Math.max(maior, Math.abs(z));
      pos.setZ(k, z);
      if (z > 0) c.lerpColors(meio, quente, Math.min(1, z * 1.6)); else c.lerpColors(meio, frio, Math.min(1, -z * 2.5));
      cores.setXYZ(k, c.r, c.g, c.b);
    }
    pos.needsUpdate = cores.needsUpdate = true;
    malha.geometry.computeVertexNormals();
    pico(br(maior, 2));
  });
}
