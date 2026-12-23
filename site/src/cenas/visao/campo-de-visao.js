import { br } from '../palco.js';

export const descricao = 'Uma fatia da rede. Embaixo, os pixels da foto; em cima, as camadas. As casas acesas são as que influenciam uma única casa da última camada, formando um cone que abre para baixo.';
export const dica = 'A barra laranja é uma caixa de 15 pixels. Com passo 1, cinco camadas ainda não enxergam a caixa inteira. Ligue o passo 2 e o cone abre bem mais depressa.';
export const opcoes = { plano: true, altura: 3.2, alvo: [0, 0, 1.15] };
export const estatica = true;

const PIXELS = 33, L = 0.135;
/** Tamanho em pixels e distância entre casas vizinhas, camada por camada. */
export function crescer(camadas, comPasso2) {
  const saida = [{ campo: 1, salto: 1 }];
  for (let i = 1; i <= camadas; i++) { const { campo, salto } = saida[i - 1], passo = comPasso2 && (i === 2 || i === 3) ? 2 : 1; saida.push({ campo: campo + 2 * salto, salto: salto * passo }); }
  return saida;
}

export default function (p) {
  const { COR, THREE } = p, M = new THREE.Matrix4(), c = new THREE.Color(), casas = p.adicionar(new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.01, 0.15), new THREE.MeshBasicMaterial(), 6 * PIXELS));
  casas.frustumCulled = false; const cone = [p.linha([], COR.amarelo, 2), p.linha([], COR.amarelo, 2)];
  p.linha([[-7.5 * L, 0, -0.2], [7.5 * L, 0, -0.2]], COR.laranja, 6); p.rotulo('caixa de 15 px', [0, 0, -0.34], COR.laranja);
  const nomes = Array.from({ length: 6 }, () => p.rotulo('', [0, 0, 0], COR.apagado));
  let dois = true;
  const n = p.faixa('Camadas', { min: 1, max: 5, passo: 1, valor: 5, aoMudar: atualizar });
  const botao = p.botao('Tirar o passo 2', () => { dois = !dois; botao.textContent = dois ? 'Tirar o passo 2' : 'Usar o passo 2'; atualizar(); }, { destaque: true });
  const lc = p.leitura('Uma casa enxerga'), lv = p.leitura('Vê a caixa inteira?');

  function atualizar() {
    const camadas = crescer(n.valor, dois), z = (i) => i * 0.46; let k = 0, raio = 0; const alcance = [];
    // De cima para baixo: quantos pixels para cada lado ainda influenciam a casa do meio.
    for (let i = n.valor; i >= 0; i--) { alcance[i] = raio; if (i > 0) raio += camadas[i - 1].salto; }
    camadas.forEach(({ salto }, i) => {
      const meio = Math.floor((PIXELS - 1) / 2 / salto);
      for (let q = -meio; q <= meio; q++) { const x = q * salto; casas.setMatrixAt(k, M.makeScale(L * salto * 0.88, 1, 1).setPosition(x * L, 0, z(i))); casas.setColorAt(k++, c.setHex(Math.abs(x) <= alcance[i] ? COR.turquesa : 0x24353d)); }
      nomes[i].visible = true; nomes[i].texto(i ? `camada ${i}` : 'foto'); nomes[i].position.set(-1.95, -0.1, z(i) + 0.19);
    });
    nomes.forEach((r, i) => { if (i > n.valor) r.visible = false; });
    casas.count = k; casas.instanceMatrix.needsUpdate = casas.instanceColor.needsUpdate = true;
    const { campo } = camadas[n.valor]; cone.forEach((l, i) => { const s = i ? 1 : -1; l.pontos([[s * 0.5 * L * camadas[n.valor].salto, -0.05, z(n.valor)], [(s * campo * L) / 2, -0.05, 0]]); });
    lc(`${br(campo, 0)} pixels`); lv(campo >= 15 ? 'sim' : 'não'); p.desenhar();
  }
  atualizar();
}
