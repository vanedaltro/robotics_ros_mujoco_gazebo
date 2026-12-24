import { br, limitar } from '../palco.js';
import { BARRA, C, G, KF, D, montarBarra, montarHaste, setaCurva } from './_bancada.js';

export const descricao = 'Uma barra com um motor em cada ponta, enfiada em uma haste vertical. Ela sobe, desce e gira em torno da haste. Setas retas mostram os empuxos, e setas curvas mostram para onde o ar empurra cada motor.';
export const dica = 'Iguale os dois empuxos em 2,94 N: ela para no ar. Agora ponha as hélices no mesmo sentido, sem mudar mais nada.';
export const opcoes = { camera: [-0.95, -1.2, 1.35], alvo: [0, 0, 0.56], proporcao: 1.4 };

const ALTURA = 1.05, K = 0.05, BAIXO = 0.08, ALTO = 0.95;

/** Acelerações da barra na haste. sentidos: a reação de cada hélice, 1 é anti-horária vista de cima. */
export const acelerar = (fe, fd, [se, sd] = [1, -1]) => ({ z: (fe + fd) / BARRA.massa - G, giro: (C * (se * fe + sd * fd)) / BARRA.inercia });

export default function (p) {
  const { COR } = p; p.piso(4, 16); montarHaste(p, ALTURA); const barra = montarBarra(p);
  const lados = barra.helices.map((h, i) => {
    const y = (i ? -1 : 1) * D, seta = p.seta([0, 0, 0], [0, 0, 1], COR.turquesa, 0.008); barra.grupo.add(seta);
    return { y, seta, curva: setaCurva(p, COR.laranja, 0.075, 0.09, h.grupo) };
  });
  const outra = { aoMudar: () => p.recomecar() };
  const fe = p.faixa('Empuxo esquerdo', { min: 0, max: 6, passo: 0.01, valor: 3.4, unidade: 'N', ...outra }), fd = p.faixa('Empuxo direito', { min: 0, max: 6, passo: 0.01, valor: 2.6, unidade: 'N', ...outra });
  let sentidos = [1, -1], z, v, a, w;
  const chave = p.botao('Hélices no mesmo sentido', () => { sentidos = sentidos[1] < 0 ? [1, 1] : [1, -1]; chave.textContent = sentidos[1] < 0 ? 'Hélices no mesmo sentido' : 'Hélices em sentidos opostos'; p.recomecar(); }, { destaque: true });
  const lz = p.leitura('Aceleração vertical'), lg = p.leitura('Aceleração do giro'), lw = p.leitura('Giro agora');
  p.inicio(() => { z = 0.5; v = a = w = 0; });
  p.fisica(0.002, (h) => {
    if (p.tempo > 5) { p.recomecar(); return; }
    const ac = acelerar(fe.valor, fd.valor, sentidos); v += h * ac.z; z += h * v; w += h * ac.giro; a += h * w;
    if (z < BAIXO || z > ALTO) { z = limitar(z, BAIXO, ALTO); v = 0; }
  });
  p.quadro((_, dt) => {
    barra.grupo.position.z = z; barra.grupo.rotation.z = a;
    [fe.valor, fd.valor].forEach((f, i) => {
      const { y, seta, curva } = lados[i]; seta.mover([0, y, 0.07], [0, y, 0.07 + K * f]);
      curva(sentidos[i] * f * 0.7); barra.helices[i].girar(dt, Math.sqrt(f / KF), -sentidos[i]);
    });
    const ac = acelerar(fe.valor, fd.valor, sentidos); lz(`${br(ac.z, 2)} m/s²`); lg(`${br(ac.giro, 2)} rad/s²`); lw(`${br(w, 1)} rad/s`);
  });
}
