import { br } from '../palco.js';

export const descricao = 'Duas pilhas de placas, uma por canal. À esquerda, uma saída lê um bloco de 3 por 3 que atravessa todos os canais. À direita, lê 3 por 3 em um canal só e depois uma agulha de 1 por 1 que atravessa todos.';
export const dica = 'Cada cubo aceso é uma multiplicação para fazer uma saída. Aumente os canais: o bloco da esquerda engorda nove vezes mais rápido que a agulha da direita.';
export const opcoes = { camera: [1.3, -5.9, 3.5], alvo: [0, 0, 1.3], proporcao: 1.3 };
export const estatica = true;

const LADO = 5, C = 0.24, MAIOR = 16, ANDAR = 0.17;

export default function (p) {
  const { COR, THREE } = p, M = new THREE.Matrix4(), cor = new THREE.Color();
  p.piso(12, 24);
  const pilhas = [-1.15, 1.15].map((x) => {
    const cubos = p.adicionar(new THREE.InstancedMesh(new THREE.BoxGeometry(C * 0.86, C * 0.86, ANDAR * 0.62), new THREE.MeshStandardMaterial({ roughness: 0.6 }), LADO * LADO * MAIOR));
    cubos.frustumCulled = false; return { x, cubos };
  });
  p.rotulo('tudo de uma vez', [-1.15, -0.85, 0], COR.laranja); p.rotulo('em duas partes', [1.15, -0.85, 0], COR.turquesa);
  const canais = p.faixa('Canais', { min: 2, max: MAIOR, passo: 1, valor: 8, aoMudar: mostrar });
  const la = p.leitura('Uma saída, de uma vez'), lb = p.leitura('Em duas partes'), lc = p.leitura('A camada fica');

  function mostrar() {
    const n = canais.valor;
    pilhas.forEach(({ x, cubos }, lado) => {
      let i = 0;
      for (let c = 0; c < n; c++) for (let a = 0; a < LADO; a++) for (let b = 0; b < LADO; b++) {
        const perto = Math.abs(a - 2) <= 1 && Math.abs(b - 2) <= 1, meio = a === 2 && b === 2;
        const aceso = lado === 0 ? perto : meio || (c === n - 1 && perto);
        // Quem está na frente do corte some, para mostrar o miolo da pilha.
        if (b < 2 && !(aceso && b >= 1 && (lado === 0 || c === n - 1))) continue;
        cubos.setMatrixAt(i, M.makeTranslation(x + (a - 2) * C, (b - 2) * C, 0.12 + c * ANDAR));
        cubos.setColorAt(i++, cor.setHex(!aceso ? COR.risco : lado === 0 ? COR.laranja : meio && c < n - 1 ? COR.azul : COR.turquesa));
      }
      cubos.count = i; cubos.instanceMatrix.needsUpdate = cubos.instanceColor.needsUpdate = true;
    });
    la(`${9 * n} contas`); lb(`9 + ${n} = ${9 + n}`); lc(`${br((9 * n) / (9 + n), 1)}× mais leve`);
    p.desenhar();
  }
  mostrar();
}
