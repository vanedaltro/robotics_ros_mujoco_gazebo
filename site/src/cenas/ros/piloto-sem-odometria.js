import { br, limitar } from '../palco.js';
import { baseDiferencial } from '../moveis/_comum.js';

export const descricao = 'Um robô anda até um alvo. As bolinhas são mensagens: a odometria sobe do robô para o nó piloto, e o comando desce. Quando a odometria é cortada, o robô para ou segue às cegas até a parede.';
export const dica = 'Corte a odometria no meio do caminho: com a conferência da idade, o robô para em 0,3 s. Depois escolha "usar a última" e corte de novo.';
export const opcoes = { camera: [0.2, -4.5, 3.1], alvo: [0.2, 0.2, 0.5], proporcao: 1.6 };

const ALVO = [1.2, 0.4], PAREDE = 2.1, PERIODO = 0.05, VELHA = 0.3;
/** A lei ir_ate do capítulo. */
export function irAte(x, y, psi, ax, ay, vMax = 0.3, wMax = 1) {
  const dx = ax - x, dy = ay - y, d = Math.hypot(dx, dy); if (d < 0.05) return [0, 0];
  let e = Math.atan2(dy, dx) - psi; e = Math.atan2(Math.sin(e), Math.cos(e));
  return [Math.min(vMax, 0.8 * d) * Math.max(0, Math.cos(e)), limitar(2 * e, -wMax, wMax)];
}

export default function (p) {
  const { COR } = p, NO = [0.2, 1.3, 1.35]; p.piso(9, 18);
  const { robo, rodas } = baseDiferencial(p, COR.turquesa), alvo = p.roda(0.12, 0.01, COR.laranja); alvo.rotation.x = Math.PI / 2; alvo.position.set(...ALVO, 0.01); p.rotulo('alvo', [ALVO[0], ALVO[1] - 0.32, 0], COR.laranja);
  const parede = p.caixote(0.08, 2.6, 0.5, COR.risco); parede.position.set(PAREDE + 0.24, 0.2, 0.25);
  const no = p.caixote(0.9, 0.2, 0.34, COR.risco); no.position.set(...NO); p.rotulo('nó piloto', [NO[0], NO[1], NO[2] + 0.36]);
  const sobe = p.linha([], COR.azul, 2), desce = p.linha([], COR.laranja, 2), nomeO = p.rotulo('/odom', [0, 0, 0], COR.azul), nomeC = p.rotulo('/cmd_vel', [0, 0, 0], COR.laranja);
  const bolas = Array.from({ length: 6 }, (_v, i) => p.bola(0.045, i < 3 ? COR.azul : COR.laranja)), rastro = p.linha([], COR.turquesa, 3);
  let cortada, x, y, psi, t, chegou, vista, cmd, conta, trilha, giro, bateu;
  const chave = p.botao('Cortar a odometria', () => { cortada = !cortada; chave.textContent = cortada ? 'Religar a odometria' : 'Cortar a odometria'; }, { destaque: true });
  const regra = p.escolha('Se ela sumir', [['parar', 'conferir a idade'], ['seguir', 'usar a última']], { aoMudar: () => p.recomecar() });
  const li = p.leitura('Idade da odometria'), lv = p.leitura('Comando'), ls = p.leitura('O robô');
  p.inicio(() => { cortada = bateu = false; chave.textContent = 'Cortar a odometria'; [x, y, psi, t, chegou, conta, giro] = [-1.9, -0.5, 0, 0, 0, 0, 0]; vista = [x, y, psi]; cmd = [0, 0]; trilha = [[x, y, 0.01]]; });
  p.fisica(0.01, (h) => {
    t += h; conta += h; if (!cortada) { vista = [x, y, psi]; chegou = t; }
    if (conta >= PERIODO - 1e-9) { conta = 0; cmd = regra.valor === 'parar' && t - chegou >= VELHA ? [0, 0] : irAte(...vista, ...ALVO); }
    if (x > PAREDE - 0.02) bateu = true; if (bateu) return;
    x += cmd[0] * Math.cos(psi) * h; y += cmd[0] * Math.sin(psi) * h; psi += cmd[1] * h; giro += (cmd[0] * h) / 0.1;
    const f = trilha.at(-1); if (Math.hypot(x - f[0], y - f[1]) > 0.03) trilha.push([x, y, 0.01]);
  });
  p.quadro((tempo) => {
    robo.position.set(x, y, 0); robo.rotation.z = psi; rodas.forEach((r) => { r.rotation.y = giro; }); rastro.pontos(trilha);
    const a = [x - 0.08, y, 0.25], b = [NO[0] - 0.3, NO[1] - 0.1, NO[2] - 0.17], c = [NO[0] + 0.3, NO[1] - 0.1, NO[2] - 0.17], d = [x + 0.12, y, 0.25];
    sobe.pontos([a, b]); sobe.material.color.set(cortada ? COR.vermelho : COR.azul); desce.pontos([c, d]);
    bolas.forEach((o, i) => { const s = (tempo * 0.9 + i / 3) % 1, [m, n] = i < 3 ? [a, b] : [c, d]; o.position.set(...m.map((v, k) => v + (n[k] - v) * s)); o.visible = i >= 3 || !cortada; });
    nomeO.position.set(b[0] - 0.42, b[1], b[2] - 0.12); nomeC.position.set(c[0] + 0.48, c[1], c[2] - 0.12); nomeO.texto(cortada ? 'cortado' : '/odom');
    const idade = t - chegou; li(`${br(idade, 2)} s`); lv(`${br(cmd[0], 2)} m/s`); robo.children[0].material.color.set(bateu ? COR.vermelho : COR.turquesa);
    ls(bateu ? 'bateu na parede' : cmd[0] === 0 && cmd[1] === 0 ? (cortada && Math.hypot(ALVO[0] - x, ALVO[1] - y) > 0.06 ? 'parou: dado velho' : 'chegou') : cortada ? 'anda às cegas' : 'a caminho');
  });
}
