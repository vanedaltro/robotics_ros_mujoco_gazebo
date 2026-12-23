import { br } from '../palco.js';

export const descricao = 'Sessenta robôs seguem o caminho que o professor ensinou, cada um com pequenos erros. Dentro da faixa clara, onde houve aula, eles corrigem. Fora dela, não sabem voltar e vão embora.';
export const dica = 'Deixe o erro igual e alargue só a faixa das aulas. O robô não ficou mais preciso: ele aprendeu a voltar.';
export const opcoes = { plano: true, altura: 2.9, alvo: [0, 0, 0], proporcao: 1.9 };

const N = 60, PASSOS = 100, X0 = -2.4, X1 = 2.4, meio = (x) => 0.35 * Math.sin(1.5 * x);
export default function (p) {
  const { COR, THREE } = p; let sorte = 1; const acaso = () => { sorte = (sorte * 16807) % 2147483647; return sorte / 2147483647; }, normal = () => Math.sqrt(-2 * Math.log(acaso())) * Math.cos(2 * Math.PI * acaso());
  const curva = (d) => Array.from({ length: 61 }, (_, k) => { const x = X0 + ((X1 - X0) * k) / 60; return [x, 0, meio(x) + d]; }), geo = new THREE.BufferGeometry(), chao = p.adicionar(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: COR.turquesa, transparent: true, opacity: 0.16, side: 2 })));
  chao.position.y = 0.1; p.linha(curva(0), COR.turquesa, 3); p.rotulo('caminho do professor', [-1.45, 0, -0.75], COR.turquesa); p.rotulo('onde houve aula', [1.6, 0, -0.55], COR.apagado);
  const bolas = Array.from({ length: N }, () => { const m = p.adicionar(new THREE.Mesh(new THREE.CircleGeometry(0.035, 16), new THREE.MeshBasicMaterial({ color: COR.amarelo, side: 2 }))); m.rotation.x = Math.PI / 2; return m; });
  const erro = p.faixa('Erro em cada passo', { min: 1, max: 8, passo: 1, valor: 4, unidade: ' cm', aoMudar: () => p.recomecar() }), aula = p.faixa('Meia largura das aulas', { min: 5, max: 60, passo: 5, valor: 10, unidade: ' cm', aoMudar: () => p.recomecar() });
  const lp = p.leitura('Passo'), ld = p.leitura('Ainda no caminho'); let e, passo;
  function mostrar() { const x = X0 + ((X1 - X0) * passo) / PASSOS; bolas.forEach((m, i) => { m.position.set(x, -0.05, meio(x) + Math.max(-2, Math.min(2, e[i]))); m.material.color.setHex(Math.abs(e[i]) > aula.valor / 100 ? COR.vermelho : COR.amarelo); }); lp(`${passo} de ${PASSOS}`); ld(`${br(e.filter((v) => Math.abs(v) <= aula.valor / 100).length, 0)} de ${N}`); }
  p.inicio(() => {
    sorte = 7; e = new Float32Array(N); passo = 0; const a = aula.valor / 100, c = curva(-a), d = curva(a), v = []; for (let k = 0; k < 60; k++) v.push(...c[k], ...c[k + 1], ...d[k], ...d[k], ...c[k + 1], ...d[k + 1]); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); mostrar();
  });
  // dentro da faixa: tira 30% do desvio por passo; fora: foge 6% por passo
  p.quadro((t) => { const alvo = Math.min(PASSOS, Math.floor(t * 14)); if (alvo === passo) return; for (; passo < alvo; passo++) for (let i = 0; i < N; i++) e[i] = e[i] * (Math.abs(e[i]) <= aula.valor / 100 ? 0.7 : 1.06) + (erro.valor / 100) * normal(); mostrar(); });
}
