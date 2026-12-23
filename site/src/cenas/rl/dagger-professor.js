import { br } from '../palco.js';

export const descricao = 'Um robô de duas rodas segue uma pista em curva copiando as anotações de um professor. Um esbarrão o tira da linha. Só com o vídeo do professor ele sai da pista; depois de duas aulas de correção, volta para a linha.';
export const dica = 'No chão ficam as anotações do professor: em branco, as do vídeo; em laranja, as das aulas. Veja o robô sair da pista só com o vídeo. Depois dê duas aulas e repare onde as novas aparecem: fora da linha, onde faltava resposta.';
export const opcoes = { camera: [0.35, -1.15, 1.05], alvo: [0.35, 0, 0] };

// Mesma conta do programa do capítulo
const V = 0.3, H = 0.02, VOLTA = 500, BORDA = 0.1;
const AULAS = [-6, 6, -10, 10, -4, 4, -8, 8]; // esbarrão de cada aula, em graus
const curva = (k) => 2 * Math.sin((2 * Math.PI * V * H * k) / 1.5);
const professor = (lado, rumo, c) => Math.min(2, Math.max(-2, V * c - 12 * lado - 4 * rumo));
const rad = (graus) => (graus * Math.PI) / 180;

function aluno(caderno, lado, rumo, c) {
  let melhor = Infinity, resposta = 0;
  for (const n of caderno) {
    const d = ((n.lado - lado) / 0.02) ** 2 + ((n.rumo - rumo) / 0.1) ** 2 + (n.c - c) ** 2;
    if (d < melhor) { melhor = d; resposta = n.giro; }
  }
  return resposta;
}

/** Um passo de 20 ms. Sem caderno, quem dirige é o professor. Devolve a anotação dele. */
function passo(r, caderno, tranco) {
  if (r.k === 50) r.rumo += tranco;
  const c = curva(r.k), nota = { k: r.k, lado: r.lado, rumo: r.rumo, c, giro: professor(r.lado, r.rumo, c) };
  const giro = caderno ? aluno(caderno, r.lado, r.rumo, c) : nota.giro;
  r.lado += V * Math.sin(r.rumo) * H;
  r.rumo += (giro - V * c) * H;
  r.k += 1;
  return nota;
}

export function volta(caderno, tranco) {
  const r = { k: 0, lado: 0, rumo: 0 }, notas = [];
  while (r.k < VOLTA && Math.abs(r.lado) <= BORDA) notas.push(passo(r, caderno, tranco));
  return notas;
}

// Linha central da pista: a curvatura somada dá o rumo, e o rumo somado dá a posição
const pista = [{ x: 0, y: 0, rumo: -0.477 }];
for (let k = 0; k < VOLTA; k++) {
  const { x, y, rumo } = pista[k];
  pista.push({ x: x + V * H * Math.cos(rumo), y: y + V * H * Math.sin(rumo), rumo: rumo + V * H * curva(k) });
}
const lugar = (k, lado, z) => { const { x, y, rumo } = pista[k]; return [x - lado * Math.sin(rumo), y + lado * Math.cos(rumo), z]; };

export default function (p) {
  const { COR, THREE } = p;
  p.piso(10, 100).position.x = 1.5;
  for (const lado of [-BORDA, BORDA]) p.linha(pista.map((_, k) => lugar(k, lado, 0.004)), COR.claro, 2.5);

  const robo = p.adicionar(new THREE.Group());
  const corpo = p.caixote(0.1, 0.07, 0.07, COR.turquesa); corpo.position.z = 0.075;
  const rodas = [-0.05, 0.05].map((y) => { const r = p.roda(0.04, 0.015, COR.apagado); r.position.set(0, y, 0.04); return r; });
  robo.add(corpo, ...rodas);
  const rastro = p.linha([], COR.turquesa, 3);

  const pontos = p.adicionar(new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ size: 4, sizeAttenuation: false, vertexColors: true })));
  let caderno, aulas, r, caminho, espera;
  const cores = { video: new THREE.Color(COR.claro), aula: new THREE.Color(COR.laranja) };

  const esbarrao = p.faixa('Esbarrão', { min: 0, max: 12, passo: 1, valor: 8, unidade: '°', aoMudar: largar });
  const ensinar = p.botao('Dar uma aula de correção', () => {
    caderno = caderno.concat(volta(caderno, rad(AULAS[aulas])));
    aulas += 1;
    anotar(); largar();
  }, { destaque: true });
  p.botao('Só o vídeo', () => { soVideo(); largar(); });
  const mostrarAulas = p.leitura('Aulas'), mostrarNotas = p.leitura('Anotações'), mostrarLado = p.leitura('Fora da linha'), mostrarFim = p.leitura('Andou');

  function anotar() {
    pontos.geometry.dispose();
    pontos.geometry = new THREE.BufferGeometry()
      .setAttribute('position', new THREE.Float32BufferAttribute(caderno.flatMap((n) => lugar(n.k, n.lado, 0.008)), 3))
      .setAttribute('color', new THREE.Float32BufferAttribute(caderno.flatMap((_, i) => (i < VOLTA ? cores.video : cores.aula).toArray()), 3));
    ensinar.disabled = aulas === AULAS.length;
    mostrarAulas(String(aulas)); mostrarNotas(String(caderno.length));
  }
  function soVideo() { caderno = volta(null, 0); aulas = 0; anotar(); }
  function largar() { r = { k: 0, lado: 0, rumo: 0 }; caminho = []; espera = 0; mostrar(); }
  function mostrar() {
    const fora = Math.abs(r.lado) > BORDA, k = Math.min(r.k, VOLTA);
    robo.position.set(...lugar(k, r.lado, 0)); robo.rotation.z = pista[k].rumo + r.rumo;
    corpo.material.color.set(fora ? COR.vermelho : COR.turquesa);
    rastro.pontos(caminho);
    mostrarLado(`${br(100 * Math.abs(r.lado), 1)} cm`);
    mostrarFim(`${br(V * H * r.k, 2)} m${fora ? ' e saiu' : r.k >= VOLTA ? ', completou' : ''}`);
  }

  // A câmera anda junto com o robô, sem desfazer o giro que o leitor deu com o mouse
  function acompanhar() {
    const alvo = p.orbita.target, anda = Math.min(Math.max(robo.position.x + 0.15, 0.35), 2.6) - alvo.x;
    alvo.x += anda; p.camera.position.x += anda;
  }

  soVideo();
  p.inicio(largar);
  p.fisica(H, () => {
    if (r.k >= VOLTA || Math.abs(r.lado) > BORDA) {
      espera += H;
      if (espera > 2) largar();
      return;
    }
    passo(r, caderno, rad(esbarrao.valor));
    if (r.k % 5 === 0) caminho.push(lugar(r.k, r.lado, 0.012));
  });
  p.quadro(() => { mostrar(); acompanhar(); });
}
