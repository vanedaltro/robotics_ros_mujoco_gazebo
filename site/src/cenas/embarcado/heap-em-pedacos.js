export const descricao = 'Uma prateleira com 32 casas de 1 kB. Mensagens de 3 kB, em turquesa, e registros de 1 kB, em laranja, ocupam as casas. Um bloco de 8 kB flutua em cima e desce se couber.';
export const dica = 'Solte as mensagens: sobram 24 kB, e o bloco de 8 não desce. Agora reserve os registros antes e solte de novo.';
export const opcoes = { camera: [0, -7.2, 4.2], alvo: [0, 0, 0.7], proporcao: 1.65 };
export const estatica = true;

const N = 32, L = 0.2, PEDIDO = 8, X = (i) => (i - (N - 1) / 2) * L;

export default function (p) {
  const { COR } = p; p.piso(14, 28);
  const casas = Array.from({ length: N }, (_, i) => { const c = p.caixote(L * 0.88, 0.7, 1, COR.risco); c.position.x = X(i); return c; });
  const bloco = p.caixote(L * PEDIDO * 0.98, 0.7, 0.45, COR.claro), nome = p.rotulo('', [0, 0, 0], COR.claro);
  p.rotulo('0', [X(-1), -0.5, 0], COR.apagado); p.rotulo('32 kB', [X(N + 0.4), -0.5, 0], COR.apagado);
  let soltas = false, reservado = false;
  const chegaram = p.faixa('Mensagens que chegaram', { min: 0, max: 8, passo: 1, valor: 8, aoMudar: mostrar });
  const bs = p.botao('Soltar as mensagens', () => { soltas = !soltas; mostrar(); }, { destaque: true });
  const br = p.botao('Reservar os registros antes', () => { reservado = !reservado; mostrar(); });
  const ll = p.leitura('Livre'), lm = p.leitura('Maior pedaço'), lp = p.leitura('Pedido de 8 kB');

  function mostrar() {
    const uso = new Array(N).fill(null);
    const pede = (kb, quem) => { for (let i = 0, n = 0; i < N; i++) { n = uso[i] ? 0 : n + 1; if (n === kb) { uso.fill(quem, i - kb + 1, i + 1); return; } } };
    if (reservado) pede(8, 'registro');
    for (let k = 0; k < chegaram.valor; k++) { pede(3, 'mensagem'); if (!reservado) pede(1, 'registro'); }
    if (soltas) uso.forEach((u, i) => { if (u === 'mensagem') uso[i] = null; });
    let maior = 0, onde = -1, livre = 0;
    for (let i = 0, n = 0; i < N; i++) { n = uso[i] ? 0 : n + 1; livre += !uso[i]; maior = Math.max(maior, n); if (n === PEDIDO && onde < 0) onde = i - PEDIDO + 1; }
    casas.forEach((c, i) => { const h = uso[i] ? 0.45 : 0.04; c.scale.z = h; c.position.z = h / 2; c.material.color.setHex({ mensagem: COR.turquesa, registro: COR.laranja }[uso[i]] ?? COR.risco); });
    const cabe = onde >= 0; bloco.material.color.setHex(cabe ? COR.claro : COR.vermelho);
    bloco.position.set(cabe ? X(onde + (PEDIDO - 1) / 2) : 0, 0, cabe ? 0.27 : 1.5); nome.position.set(bloco.position.x, 0, bloco.position.z + 0.5);
    nome.texto(cabe ? 'o pedido de 8 kB coube' : 'o pedido de 8 kB não entra em lugar nenhum');
    bs.textContent = soltas ? 'Trazer as mensagens de volta' : 'Soltar as mensagens'; br.textContent = reservado ? 'Um registro por vez' : 'Reservar os registros antes';
    ll(`${livre} kB`); lm(`${maior} kB`); lp(cabe ? 'cabe' : 'não cabe'); p.desenhar();
  }
  mostrar();
}
