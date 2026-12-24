import { br } from '../palco.js';
import { TRAVESSIAS } from './_dados-gente.js';

export const descricao = 'Um robô anda para a direita enquanto uma pessoa cruza na frente dele. Círculos vazados mostram onde o robô acha que ela estará nos próximos 3 segundos. Só com a foto do agora, ele bate. Prevendo, passa. Com o freio de segurança, para no caminho e a pessoa esbarra nele.';
export const dica = 'Troque o robô e repita a mesma travessia. Olhe os círculos vazados: é tudo o que ele sabe do futuro.';
export const opcoes = { plano: true, altura: 6.6, alvo: [4.2, 0, 0], proporcao: 1.7 };

const MODOS = [['foto', 'só a foto'], ['previsao', 'prevê'], ['freio', 'prevê e freia']], R = 0.24, H = 0.3;
export default function (p) {
  const { COR, THREE } = p, dados = Object.fromEntries(Object.entries(TRAVESSIAS).map(([n, d]) => [n, { bateu: d.bateu, q: Float32Array.from(new Int16Array(Uint8Array.from(atob(d.q), (c) => c.charCodeAt(0)).buffer), (v) => v / 1000) }]));
  const plano = (geo, cor, o = 1) => { const m = p.adicionar(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: cor, side: 2, transparent: o < 1, opacity: o }))); m.rotation.x = Math.PI / 2; return m; };
  p.linha([[8, 0.1, -2.4], [8, 0.1, 2.4]], COR.apagado, 2, { tracejada: true }); p.rotulo('chegada', [8, 0, 2.6], COR.claro);
  const robo = plano(new THREE.CircleGeometry(R, 40), COR.turquesa), nariz = p.linha([], COR.fundo, 4), pessoa = plano(new THREE.CircleGeometry(H, 40), COR.laranja), futuro = Array.from({ length: 6 }, (_, i) => plano(new THREE.RingGeometry(H - 0.03, H, 40), COR.laranja, 0.75 - 0.1 * i)), rastro = p.linha([], COR.turquesa, 3), passos = p.linha([], COR.laranja, 3);
  const nr = p.rotulo('robô', [0, 0, 0], COR.turquesa), np = p.rotulo('pessoa', [0, 0, 0], COR.laranja); let qual = 0, d, t, n; const b = p.botao('Robô: só a foto', () => { qual = (qual + 1) % 3; b.textContent = `Robô: ${MODOS[qual][1]}`; p.recomecar(); }, { destaque: true }), lt = p.leitura('Tempo'), lv = p.leitura('Velocidade do robô'), lf = p.leitura('Folga até a pessoa');
  function mostrar() {
    const f = Math.min(n - 1, t / 0.1), k = Math.min(n - 2, Math.floor(f)), s = f - k, v = Array.from({ length: 7 }, (_, i) => d.q[7 * k + i] + s * (d.q[7 * k + 7 + i] - d.q[7 * k + i])), folga = Math.hypot(v[0] - v[3], v[1] - v[4]) - R - H, acabou = f >= n - 1;
    robo.position.set(v[0], -0.2, v[1]); nariz.pontos([[v[0], -0.3, v[1]], [v[0] + R * Math.cos(v[2]), -0.3, v[1] + R * Math.sin(v[2])]]); pessoa.position.set(v[3], -0.1, v[4]); nr.position.set(v[0], -0.4, v[1] + 0.5); np.position.set(v[3] + 1.2, -0.4, v[4]);
    futuro.forEach((c, i) => { const h = qual ? 0.5 * (i + 1) : 0; c.visible = qual > 0; c.position.set(v[3] + v[5] * h, -0.05, v[4] + v[6] * h); });
    const l = (a, z) => Array.from({ length: k + 1 }, (_, i) => [d.q[7 * i + a], z, d.q[7 * i + a + 1]]); rastro.pontos(l(0, 0)); passos.pontos(l(3, 0.02));
    robo.material.color.set(acabou && d.bateu ? COR.vermelho : COR.turquesa); lt(`${br(f * 0.1, 1)} s`); lv(`${br(Math.hypot(d.q[7 * k + 7] - d.q[7 * k], d.q[7 * k + 8] - d.q[7 * k + 1]) / 0.1, 1)} m/s`); lf(acabou && d.bateu ? 'encostou' : `${br(100 * Math.max(0, folga), 0)} cm`);
  }
  p.inicio(() => { d = dados[MODOS[qual][0]]; n = d.q.length / 7; t = 0; mostrar(); });
  p.quadro((_, dt) => { if (dt <= 0) return; t += dt; if (t > 0.1 * n + 2) p.recomecar(); else mostrar(); });
}
