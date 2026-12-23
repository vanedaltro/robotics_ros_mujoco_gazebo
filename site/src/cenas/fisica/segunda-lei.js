import { br } from '../palco.js';

export const descricao = 'Um carrinho é empurrado por dois segundos e depois solto. Marcas no chão mostram onde ele estava a cada meio segundo.';
export const dica = 'O empurrão dura 2 s; depois o carrinho segue sozinho por mais 1 s. Sem resistência, as últimas marcas ficam igualmente espaçadas: é a primeira lei.';
export const opcoes = { camera: [3, -9.6, 4.4], alvo: [4, 0, 0.3] };

const EMPURRAO = 2, FIM = 3, ESCALA = 0.3; // s, s, metros de seta por newton

export default function (p) {
  const { COR } = p;
  const piso = p.piso(60, 60);
  const carro = p.adicionar(new p.THREE.Group());
  const caixa = p.caixote(1, 0.55, 0.36, COR.turquesa); caixa.position.z = 0.4;
  carro.add(caixa);
  const rodas = [-0.32, 0.32].flatMap((x) => [-0.32, 0.32].map((y) => {
    const roda = p.roda(0.18, 0.09, COR.claro), raio = p.caixote(0.3, 0.1, 0.05, COR.risco);
    roda.position.set(x, y, 0.18); roda.add(raio); carro.add(roda);
    return roda;
  }));
  const setaF = p.seta([0, 0, 0], [1, 0, 0], COR.laranja, 0.05), nomeF = p.rotulo('', [0, 0, 0], COR.laranja);
  const setaR = p.seta([0, 0, 0], [1, 0, 0], COR.azul, 0.05), nomeR = p.rotulo('', [0, 0, 0], COR.azul);
  const marcas = [1, 2, 3, 4, 5, 6].map((i) => ({ t: i / 2, bola: p.bola(0.09, COR.amarelo), nome: p.rotulo('') }));

  const refazer = { aoMudar: () => p.recomecar() };
  const forca = p.faixa('Empurrão', { min: 0, max: 6, passo: 0.5, valor: 4, unidade: 'N', ...refazer });
  const massa = p.faixa('Massa', { min: 1, max: 6, passo: 0.5, valor: 2, unidade: 'kg', ...refazer });
  const resistencia = p.faixa('Resistência', { min: 0, max: 3, passo: 0.5, valor: 0, unidade: 'N', ...refazer });
  const lerA = p.leitura('Aceleração'), lerV = p.leitura('Velocidade'), lerX = p.leitura('Posição');

  let n, x, v, a, camera = 0;
  p.inicio(() => {
    n = x = v = a = 0;
    for (const { bola, nome } of marcas) bola.visible = nome.visible = false;
  });
  const passo = (h) => {
    if (n * h >= FIM - 1e-9) return;
    const F = n * h < EMPURRAO - 1e-9 ? forca.valor : 0, R = resistencia.valor;
    // Parado, a resistência só devolve o que recebe; ela nunca puxa o carrinho para trás.
    a = v > 0 || F > R ? (F - R) / massa.valor : 0;
    const nova = Math.max(0, v + a * h);
    x += ((v + nova) / 2) * h; v = nova; n++;
    const marca = marcas.find((m) => Math.abs(m.t - n * h) < h / 2);
    if (marca) {
      marca.bola.visible = marca.nome.visible = true;
      marca.bola.position.set(x, -0.75, 0.09); marca.nome.position.set(x, -1.2, 0);
      marca.nome.texto(marca.t % 1 ? '' : `${marca.t} s: ${br(x, 2)} m`);
      marca.nome.visible = marca.t % 1 === 0;
    }
  };
  p.fisica(0.002, passo);
  p.quadro((_, dt) => {
    const empurra = n * 0.002 < EMPURRAO - 1e-9, F = empurra ? forca.valor : 0;
    const R = v > 0 ? resistencia.valor : Math.min(F, resistencia.valor);
    carro.position.x = x;
    rodas.forEach((r) => { r.rotation.y = x / 0.18; });
    setaF.mover([x, 0, 0.95], [x + F * ESCALA, 0, 0.95]); nomeF.visible = F > 0;
    nomeF.texto(`empurrão ${br(F, 1)} N`); nomeF.position.set(x + 0.4, 0, 1.3);
    setaR.mover([x - 0.5, 0, 0.4], [x - 0.5 - R * ESCALA, 0, 0.4]); nomeR.visible = R > 0;
    nomeR.texto(`resistência ${br(R, 1)} N`); nomeR.position.set(x - 0.9, 0, 0.75);
    // A câmera só anda quando o carrinho passa do meio do quadro.
    const meta = Math.max(0, x - 6.5), d = dt ? (meta - camera) * Math.min(1, 5 * dt) : meta - camera;
    camera += d; p.camera.position.x += d; p.orbita.target.x += d; piso.position.x = Math.round(camera);
    lerA(`${br(n * 0.002 >= FIM - 1e-9 && !v ? 0 : a, 2)} m/s²`); lerV(`${br(v, 2)} m/s`); lerX(`${br(x, 2)} m`);
  });
}
