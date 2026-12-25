import { placa } from './_placas.js';

export const descricao = 'A divisão do CRC feita por quem recebe a mensagem 1101001 com o divisor 1011. Cada linha aplica o divisor uma vez. Embaixo fica o resto: zero quer dizer aceita. Você vira até três bits e vê se a conta percebe.';
export const dica = 'Vire um bit, depois dois: o resto nunca é zero. Com três, tente 1, 3 e 4: a conta fecha, e a mensagem está errada.';
export const opcoes = { plano: true, altura: 4.1, alvo: [0, 0, 0], proporcao: 1.6 };
export const estatica = true;

const CERTA = [1, 1, 0, 1, 0, 0, 1], DIV = [1, 0, 1, 1], X = (k) => -1.0 + 0.47 * k, Z = (l) => 1.55 - 0.62 * l;

export default function (p) {
  const { COR } = p, grade = Array.from({ length: 5 }, (_, l) => CERTA.map((_, k) => placa(p, X(k), Z(l), 0.41, 0.4))), nota = Array.from({ length: 5 }, (_, l) => p.rotulo('', [-2.05, 0, Z(l)], COR.apagado));
  const vira = [1, 2, 3].map((n) => p.faixa(`${n}º bit virado (0 é nenhum)`, { min: 0, max: 7, passo: 1, valor: 0, aoMudar: mostrar })), lm = p.leitura('Chegou'), lr = p.leitura('Resto'), lv = p.leitura('Quem recebe');
  function mostrar() {
    const troca = new Set(vira.map((v) => v.valor).filter(Boolean)); let m = CERTA.map((b, k) => (troca.has(k + 1) ? 1 - b : b)); const veio = m.join('');
    grade[0].forEach((t, k) => t.pintar(`${m[k]}`, troca.has(k + 1) ? COR.vermelho : COR.claro)); nota[0].texto('chegou');
    for (let l = 0; l < 4; l++) { const usa = m[l] === 1, novo = m.map((b, k) => (usa && k >= l && k < l + 4 ? b ^ DIV[k - l] : b)); nota[l + 1].texto(usa ? `divide no bit ${l + 1}` : `bit ${l + 1} é 0: pula`); grade[l + 1].forEach((t, k) => t.pintar(`${novo[k]}`, l === 3 && k >= 4 ? COR.laranja : usa && k >= l && k < l + 4 ? COR.turquesa : null)); m = novo; }
    const resto = m.slice(4).join(''), ok = resto === '000'; lm(veio); lr(resto); lv(!ok ? 'joga fora' : troca.size ? 'aceita, e está errada!' : 'aceita'); p.desenhar();
  }
  mostrar();
}
