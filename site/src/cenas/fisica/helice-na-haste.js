import { br } from '../palco.js';
import { grafico } from './_comum.js';
import { G, KF, montarHaste, montarHelice } from './_bancada.js';

export const descricao = 'Uma hélice presa a uma haste vertical, com a seta do empuxo para cima e a do peso para baixo. Ao lado, um gráfico em que cada soltura vira um ponto: rotação na horizontal, aceleração medida na vertical.';
export const dica = 'Meça em cinco rotações bem diferentes. Os pontos fazem uma curva. Troque o eixo para rotação ao quadrado e veja a curva virar reta.';
export const opcoes = { camera: [0.62, -2.75, 1.05], alvo: [0.62, 0, 0.74], proporcao: 1.55 };

const MASSA = 0.3, MEIO = 0.72, CURSO = 0.55, ALTURA = 1.42, K = 0.055, LENTA = 2, MAXIMA = 800;

/** Aceleração da hélice na haste, em m/s². */
export const subir = (rotacao) => (KF * rotacao ** 2) / MASSA - G;

export default function (p) {
  const { COR } = p; p.piso(5, 20); montarHaste(p, ALTURA);
  const helice = montarHelice(p, 0.4), corpo = p.caixote(0.09, 0.09, 0.07, COR.turquesa); corpo.position.z = -0.03; helice.grupo.add(corpo);
  const empuxo = p.seta([0, 0, 0], [0, 0, 1], COR.turquesa, 0.012), peso = p.seta([0, 0, 0], [0, 0, -1], COR.azul, 0.012);
  const nE = p.rotulo('empuxo', [0, 0, 0], COR.turquesa), nP = p.rotulo('peso', [0, 0, 0], COR.azul); nE.center.set(1.15, 0.5); nP.center.set(1.15, 0.5);
  let quadrado = false;
  const em = grafico(p, { canto: [0.55, 0, 0.2], largura: 1.05, altura: 1.1, xs: [0, 1], ys: [-10, 12], titulo: 0, nomes: ['', 'aceleração (m/s²)'] });
  const nomeX = p.rotulo('', em(1, -10)); nomeX.center.set(1, -0.3);
  const bolinhas = Array.from({ length: 12 }, () => { const b = p.bola(0.022, COR.laranja); b.visible = false; return b; });
  const reta = p.linha([], COR.turquesa, 2, { tracejada: true });
  let medidas = [], conta = false, z, t, solta, feito;
  const no = (w) => (quadrado ? (w / MAXIMA) ** 2 : w / MAXIMA);
  const pontilhar = () => {
    nomeX.texto(quadrado ? 'Ω² (até 640.000)' : 'Ω (até 800 rad/s)');
    bolinhas.forEach((b, i) => { b.visible = i < medidas.length; if (b.visible) b.position.set(...em(no(medidas[i].w), medidas[i].a)); });
    reta.pontos(conta ? Array.from({ length: 41 }, (_, i) => (i / 40) * MAXIMA).map((w) => em(no(w), subir(w))) : []);
  };
  const rotacao = p.faixa('Rotação Ω', { min: 0, max: MAXIMA, passo: 0.5, valor: 600, casas: 1, unidade: 'rad/s', aoMudar: () => p.recomecar() });
  p.botao('Soltar e medir', () => { p.recomecar(); solta = true; }, { destaque: true });
  const eixo = p.botao('Usar Ω² no eixo', () => { quadrado = !quadrado; eixo.textContent = quadrado ? 'Usar Ω no eixo' : 'Usar Ω² no eixo'; pontilhar(); });
  const ver = p.botao('Mostrar a conta', () => { conta = !conta; ver.textContent = conta ? 'Esconder a conta' : 'Mostrar a conta'; pontilhar(); });
  const lE = p.leitura('Empuxo'), lA = p.leitura('Aceleração medida');
  p.inicio(() => { z = t = 0; solta = feito = false; lA('solte para medir'); });
  p.fisica(0.002, (h) => {
    if (!solta) return;
    t += h / LENTA;
    if (feito) { if (t > feito + 0.4) { z = t = 0; solta = feito = false; } return; }
    z = (subir(rotacao.valor) * t * t) / 2;
    if (Math.abs(z) < CURSO && t < 1) return;
    z = Math.sign(z) * Math.min(CURSO, Math.abs(z)); feito = t; // mede como na bancada: distância e cronômetro
    const a = (2 * z) / (t * t); medidas = [...medidas.filter((m) => m.w !== rotacao.valor), { w: rotacao.valor, a }].slice(-12);
    lA(`${br(a, 2)} m/s²`); pontilhar();
  });
  p.quadro((_, dt) => {
    const f = KF * rotacao.valor ** 2, alto = MEIO + z; helice.grupo.position.z = alto; helice.girar(dt, rotacao.valor);
    empuxo.mover([0, 0, alto + 0.06], [0, 0, alto + 0.06 + K * f]); peso.mover([0, 0, alto - 0.07], [0, 0, alto - 0.07 - K * MASSA * G]);
    nE.position.set(-0.03, 0, alto + 0.1 + K * f); nP.position.set(-0.03, 0, alto - 0.07 - K * MASSA * G); lE(`${br(f, 2)} N (peso: 2,94 N)`);
  });
  pontilhar();
}
