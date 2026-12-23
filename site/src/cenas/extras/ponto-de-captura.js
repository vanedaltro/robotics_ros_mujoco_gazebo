import { br, rk4 } from '../palco.js';

export const descricao = 'Um corpo em altura fixa cai para a frente e apoia um pé. Se o pé cai no ponto de captura, ele para; se cai antes ou depois, ele tomba ou dá outro passo.';
export const dica = 'Erro negativo é pé curto: o corpo passa por cima e continua caindo. Ligue a caminhada e veja que andar é errar o ponto de captura de propósito. O tempo corre pela metade.';
export const opcoes = { camera: [0.7, -3, 1.15], alvo: [0.3, 0, 0.42] };

const H = 0.8, W = Math.sqrt(9.81 / H), PASSO = 0.4; // altura (m), ω (1/s) e duração de cada apoio (s)
export const captura = ([x, v]) => x + v / W;
export const andar = (x, pe, h) => rk4(([a, v]) => [v, W * W * (a - pe)], x, h);

export default function (p) {
  const { THREE, COR } = p;
  const piso = p.piso(8, 40), corpo = p.bola(0.1, COR.claro), perna = p.linha([], COR.claro, 7), antiga = p.linha([], COR.apagado, 4);
  const pe = p.caixote(0.16, 0.1, 0.03, COR.turquesa), alvo = p.malha(new THREE.RingGeometry(0.05, 0.075, 40), COR.laranja, { side: THREE.DoubleSide }), nome = p.rotulo('ponto de captura', [0, 0, 0], COR.laranja);
  const trilho = p.linha([], COR.risco, 1.5, { tracejada: true });
  const erro = p.faixa('Erro do pé', { min: -8, max: 8, passo: 1, valor: -5, casas: 0, unidade: 'cm', aoMudar: () => p.recomecar() });
  const chave = p.botao('Dar passos', () => { andando = !andando; p.recomecar(); }, { destaque: true });
  const tempo = p.leitura('Tempo'), posicao = p.leitura('Corpo'), xi = p.leitura('Ponto de captura');
  let andando = false, x, apoio, anterior, t, noPasso, caiu, camera = 0;

  p.inicio(() => {
    x = [0.05, 0.7]; anterior = 0; apoio = captura(x) + erro.valor / 100; t = noPasso = 0; caiu = false;
    p.camera.position.x -= camera; p.orbita.target.x -= camera; camera = 0;
    chave.textContent = andando ? 'Dar um passo só' : 'Dar passos';
  });
  p.fisica(0.002, () => {
    if (caiu) return;
    x = andar(x, apoio, 0.001); t += 0.001; noPasso += 0.001;
    if (andando && noPasso >= PASSO) { anterior = apoio; apoio = captura(x) + erro.valor / 100; noPasso = 0; }
    caiu = Math.abs(x[0] - apoio) > 0.8;
  });
  p.quadro((_, dt) => {
    const c = captura(x), vai = ((andando ? x[0] : 0) - camera) * Math.min(1, 5 * dt);
    camera += vai; p.camera.position.x += vai; p.orbita.target.x += vai; piso.position.x = Math.round(camera / 0.2) * 0.2;
    corpo.position.set(x[0], 0, H); corpo.material.color.set(caiu ? COR.vermelho : COR.claro); pe.position.set(apoio, 0, 0.015);
    perna.pontos([[x[0], 0, H], [apoio, 0, 0.03]]); trilho.pontos([[camera - 3, 0, H], [camera + 3, 0, H]]);
    // A outra perna sai do apoio anterior e chega ao próximo.
    const s = andando ? noPasso / PASSO : 1, livre = andando ? anterior + (c + erro.valor / 100 - anterior) * s : anterior;
    antiga.pontos([[x[0], 0, H], [livre, 0, andando ? 0.12 * Math.sin(Math.PI * s) : 0.03]]); antiga.visible = !caiu && (andando || t < 0.15);
    alvo.position.set(c, 0, 0.034); alvo.visible = nome.visible = Math.abs(c - camera) < 1.4; nome.position.set(c, -0.35, 0);
    tempo(`${br(t, 2)} s${caiu ? ' (caiu)' : ''}`); posicao(`${br(x[0], 3)} m`); xi(`${br(c, 3)} m`);
  });
}
