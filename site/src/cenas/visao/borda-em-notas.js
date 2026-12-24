import { br } from '../palco.js';

export const descricao = 'Dezesseis colunas, uma para cada distância de 0 a 15, mostram a chance que a rede dá a cada uma. Uma linha marca a distância certa, 6,3, e uma seta marca a média, que é a resposta.';
export const dica = 'Aumente o borrão: a média quase não muda, e a perda sobe. Com duas bordas possíveis a média acerta por sorte, e a DFL não se deixa enganar.';
export const opcoes = { plano: true, altura: 3.6, alvo: [0, 0, 1.2], proporcao: 1.35 };
export const estatica = true;

export const CERTA = 6.3;
export function softmax(logits) { const teto = Math.max(...logits), e = logits.map((l) => Math.exp(l - teto)), s = e.reduce((a, b) => a + b); return e.map((v) => v / s); }
export const media = (chances) => chances.reduce((a, c, k) => a + c * k, 0);
/** Cobra chance nos dois inteiros vizinhos da distância certa. */
export function dfl(logits, d) {
  const teto = Math.max(...logits), base = Math.log(logits.reduce((a, l) => a + Math.exp(l - teto), 0)) + teto, k = Math.floor(d), w = d - k;
  return -(1 - w) * (logits[k] - base) - w * (logits[k + 1] - base);
}
export const umaBorda = (centro, borrao) => Array.from({ length: 16 }, (_, k) => -((k - centro) ** 2) / borrao);
export const duasBordas = () => Array.from({ length: 16 }, (_, k) => Math.log(Math.exp(-((k - 3) ** 2)) + Math.exp(-((k - 9.6) ** 2))));

export default function (p) {
  const { COR, THREE } = p, X = (d) => (d - 7.5) * 0.26, ALTO = 3.2;
  p.linha([[X(-0.7), 0.05, 0], [X(15.7), 0.05, 0]], COR.risco, 2);
  const colunas = Array.from({ length: 16 }, (_, k) => {
    const m = p.adicionar(new THREE.Mesh(new THREE.PlaneGeometry(0.2, 1), new THREE.MeshBasicMaterial({ color: k === 6 || k === 7 ? COR.turquesa : COR.risco, side: 2 }))); m.rotation.x = Math.PI / 2; m.position.x = X(k);
    p.rotulo(`${k}`, [X(k), 0, -0.13], k === 6 || k === 7 ? COR.turquesa : COR.apagado); return m;
  });
  p.linha([[X(CERTA), -0.05, 0], [X(CERTA), -0.05, 2.45]], COR.amarelo, 2.5, { tracejada: true }); p.rotulo('certa: 6,3', [X(CERTA), 0, 2.6], COR.amarelo);
  const seta = p.seta([0, -0.1, -0.6], [0, -0.1, -0.25], COR.laranja, 0.04), nome = p.rotulo('média', [0, 0, -0.45], COR.laranja);

  let duas = false;
  const centro = p.faixa('Centro do palpite', { min: 0, max: 15, passo: 0.1, valor: 6.3, unidade: 'px', aoMudar: umaSo });
  const borrao = p.faixa('Borrão', { min: 1, max: 40, passo: 1, valor: 1, aoMudar: umaSo });
  const troca = p.botao('Duas bordas possíveis', () => { duas = !duas; mostrar(); }, { destaque: true });
  const lm = p.leitura('Resposta (média)'), ld = p.leitura('Perda DFL'), lp = p.leitura('A menor possível');
  function umaSo() { duas = false; mostrar(); }
  function mostrar() {
    const logits = duas ? duasBordas() : umaBorda(centro.valor, borrao.valor), c = softmax(logits), m = media(c);
    colunas.forEach((q, k) => { const h = Math.max(0.006, ALTO * c[k]); q.scale.y = h; q.position.z = h / 2; });
    seta.mover([X(m), -0.1, -0.6], [X(m), -0.1, -0.24]); nome.position.set(X(m) + 0.34, 0, -0.5);
    troca.textContent = duas ? 'Uma borda só' : 'Duas bordas possíveis';
    lm(`${br(m, 1)} px`); ld(br(dfl(logits, CERTA), 2)); lp(br(-0.7 * Math.log(0.7) - 0.3 * Math.log(0.3), 2)); p.desenhar();
  }
  mostrar();
}
