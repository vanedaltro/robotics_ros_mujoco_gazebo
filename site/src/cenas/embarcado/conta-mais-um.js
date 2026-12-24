export const descricao = 'Uma caixa de memória no meio e duas tarefas, A e B, uma de cada lado. Cada tarefa lê o número da memória, soma 1 na própria mão e guarda de volta.';
export const dica = 'Faça A ler, depois B ler, e só então termine as duas. Depois use a chave e tente repetir o acidente.';
export const opcoes = { camera: [0, -6.6, 3.2], alvo: [0, 0, 0.85], proporcao: 1.6 };
export const estatica = true;

const PASSOS = ['ler', 'somar 1', 'guardar', 'pronta'], X = [-2.3, 2.3];

export default function (p) {
  const { COR } = p; p.piso(12, 24);
  const caixa = p.caixote(1.1, 0.9, 0.9, COR.turquesa); caixa.position.z = 0.45;
  const valor = p.rotulo('0', [0, -0.46, 0.5], COR.claro); p.rotulo('memória', [0, 0, 1.15], COR.turquesa);
  const mao = X.map((x, i) => { const c = p.caixote(0.8, 0.7, 0.6, COR.risco); c.position.set(x, 0, 0.3); return { c, r: p.rotulo('', [x, -0.36, 0.33], COR.claro), s: p.rotulo('', [x, 0, 0.92], COR.laranja), nome: p.rotulo(`na mão de ${'AB'[i]}`, [x, -0.75, 0], COR.apagado) }; });
  const seta = p.seta([0, 0, 0], [1, 0, 0], COR.laranja, 0.035);
  let memoria, passo, tem, chave = false, dono, ultimo, aviso;
  const zerar = () => { memoria = 0; passo = [0, 0]; tem = [null, null]; dono = null; ultimo = null; aviso = ''; };
  const fim = () => passo[0] === 3 && passo[1] === 3;
  function anda(i) {
    aviso = '';
    if (fim()) { zerar(); mostrar(); return; }
    if (passo[i] === 3) return;
    if (chave && dono !== null && dono !== i) { aviso = i; ultimo = null; mostrar(); return; }
    if (chave) dono = i;
    if (passo[i] === 0) tem[i] = memoria; else if (passo[i] === 1) tem[i]++; else { memoria = tem[i]; dono = null; }
    ultimo = [i, passo[i]++]; mostrar();
  }
  const bt = [0, 1].map((i) => p.botao('', () => anda(i), { destaque: true }));
  const bc = p.botao('Usar a chave', () => { chave = !chave; zerar(); mostrar(); });
  const lm = p.leitura('Na memória'), ld = p.leitura('Deveria ser');

  function mostrar() {
    const prontas = passo.filter((k) => k === 3).length, perdeu = fim() && memoria !== 2;
    valor.texto(`${memoria}`); caixa.material.color.setHex(perdeu ? COR.vermelho : COR.turquesa);
    mao.forEach(({ c, r, s }, i) => {
      r.texto(tem[i] === null ? 'vazia' : `${tem[i]}`); c.material.color.setHex(dono === i ? COR.laranja : tem[i] === null ? COR.risco : COR.azul);
      s.texto(aviso === i ? 'espera a chave' : dono === i ? 'com a chave' : passo[i] === 3 ? 'terminou' : '');
      bt[i].textContent = fim() ? 'Começar de novo' : `${'AB'[i]}: ${PASSOS[passo[i]]}`; bt[i].hidden = fim() && i === 1;
    });
    seta.visible = false;
    if (ultimo && ultimo[1] !== 1) { const s = Math.sign(X[ultimo[0]]), a = [s * 0.65, 0, 0.45], b = [s * 1.8, 0, 0.45]; seta.mover(...(ultimo[1] === 0 ? [a, b] : [b, a])); }
    bc.textContent = chave ? 'Tirar a chave' : 'Usar a chave';
    lm(`${memoria}${perdeu ? ', uma soma sumiu' : ''}`); ld(`${prontas}`); p.desenhar();
  }
  zerar(); mostrar();
}
