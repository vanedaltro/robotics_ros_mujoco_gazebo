import { bits } from './_comum.js';

export const descricao = 'Um círculo com os 256 valores de um número de 8 bits. Uma seta mostra o valor atual e anda a cada soma. Um risco vermelho marca o lugar onde o número dá a volta.';
export const dica = 'Some 10 até passar do risco vermelho. Depois leia os mesmos bits com sinal: o círculo é igual, e a volta muda de lugar.';
export const opcoes = { plano: true, altura: 4.4, alvo: [0, 0, 0], proporcao: 1.6 };
export const estatica = true;

const CX = -1.45, R = 1.3;
const ponto = (v, r) => { const a = (2 * Math.PI * v) / 256; return [CX + r * Math.sin(a), 0, r * Math.cos(a)]; };

export default function (p) {
  const { COR } = p;
  p.linha(Array.from({ length: 129 }, (_, k) => ponto(2 * k, R)), COR.risco, 3);
  for (let v = 0; v < 256; v += 8) p.linha([ponto(v, R - 0.06), ponto(v, R + 0.06)], COR.apagado, 2);
  const marcas = [0, 64, 128, 192].map((v) => p.rotulo('', ponto(v, R + (v % 128 ? 0.34 : 0.24)), COR.apagado));
  const muro = p.linha([], COR.vermelho, 5), seta = p.seta([CX, 0, 0], ponto(0, R), COR.turquesa, 0.035);
  const casas = Array.from({ length: 8 }, (_, k) => {
    const x = 0.75 + 0.3 * k, c = p.caixote(0.26, 0.02, 0.4, COR.risco); c.position.set(x, 0, 0.2);
    if (k % 2 === 0) p.rotulo(`${2 ** (7 - k)}`, [x, 0, -0.18], COR.apagado); // um sim, um não: no celular não cabem os oito
    return { c, r: p.rotulo('0', [x, -0.1, 0.2], COR.claro) };
  });
  p.rotulo('os 8 bits da variável', [1.8, 0, 0.66], COR.claro); const nota = p.rotulo('', [1.8, 0, -0.75], COR.vermelho);

  let cru = 230, cabeca = 230, sinal = false;
  const valor = () => (sinal && cru > 127 ? cru - 256 : cru);
  const soma = (d) => () => { cru = (cru + d + 256) % 256; cabeca += d; mostrar(); };
  p.botao('Somar 10', soma(10), { destaque: true }); p.botao('Tirar 10', soma(-10));
  const bs = p.botao('Ler com sinal', () => { sinal = !sinal; cabeca = valor(); mostrar(); });
  const lc = p.leitura('Conta de cabeça'), lv = p.leitura('Na variável');

  function mostrar() {
    const v = valor(), errou = v !== cabeca, borda = sinal ? 127.5 : 255.5;
    bs.textContent = sinal ? 'Ler sem sinal' : 'Ler com sinal';
    [0, 64, sinal ? -128 : 128, sinal ? -64 : 192].forEach((n, i) => marcas[i].texto(`${n}`.replace('-', '−')));
    muro.pontos([ponto(borda, R - 0.28), ponto(borda, R + 0.12)]); seta.mover([CX, 0, 0], ponto(cru, R - 0.08));
    bits(cru).forEach((b, k) => { casas[k].c.material.color.setHex(b ? COR.turquesa : COR.risco); casas[k].r.texto(`${b}`); });
    nota.texto(errou ? 'deu a volta' : ''); nota.visible = errou;
    lc(`${cabeca}`.replace('-', '−')); lv(`${v}`.replace('-', '−'));
    p.desenhar();
  }
  mostrar();
}
