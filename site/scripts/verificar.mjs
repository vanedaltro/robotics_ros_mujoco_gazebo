// Confere o site construído em dist/: links, números de capítulo, âncoras, mídias, fórmulas e nomes de cena.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const base = (process.env.BASE ?? '/').replace(/\/$/, '');
const paginas = readdirSync('dist', { recursive: true }).filter((f) => f.endsWith('.html'));
const cenas = new Set(readdirSync('src/cenas', { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => f.split('/').pop().slice(0, -3)));
const roteiro = JSON.parse(readFileSync('src/roteiro.json', 'utf8'));
const defeitos = [];
const html = new Map(paginas.map((p) => [p, readFileSync(join('dist', p), 'utf8')]));
const ids = new Map([...html].map(([p, t]) => [p, new Set([...t.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))]));
const usadas = new Set();

for (const { paginas: capitulos } of roteiro) for (const c of capitulos) if (!html.has(`${c}/index.html`)) defeitos.push(`roteiro: falta ${c}`);
// Pré-requisito ("Antes de começar", "Antes daqui") nunca aponta para um capítulo posterior do caminho principal.
const ordem = roteiro.filter(({ nome }) => nome.startsWith('Parte')).flatMap(({ paginas: capitulos }) => capitulos);
for (const [i, c] of ordem.entries()) {
  const [antes = ''] = readFileSync(`src/content/docs/${c}.md`, 'utf8').match(/\*\*Antes d[^\n]*/) ?? [];
  for (const [, pre] of antes.matchAll(/\]\(\/([^)#]+)\//g)) if (ordem.indexOf(pre) > i) defeitos.push(`${c}: pede ${pre}, que só vem depois`);
}

// "[5.9 · Polos](/controle/...)" e "[capítulo 9.7](/...)" trazem o número que está no título do capítulo.
const numero = new Map(roteiro.flatMap(({ paginas: capitulos }) => capitulos).filter((c) => existsSync(`src/content/docs/${c}.md`))
  .map((c) => [c, readFileSync(`src/content/docs/${c}.md`, 'utf8').match(/^title: "([A-Z]?\d+(?:\.\d+)?) · /m)?.[1]]));
for (const f of readdirSync('src/content/docs', { recursive: true }).filter((n) => n.endsWith('.md'))) {
  for (const [, dito, c] of readFileSync(`src/content/docs/${f}`, 'utf8').matchAll(/\[(?:capítulo )?(\d+\.\d+)(?: ·[^\]]*)?\]\(\/([^)#]+)\//g)) {
    if (numero.get(c) && numero.get(c) !== dito) defeitos.push(`${f}: chama ${c} de ${dito}, e ele é o ${numero.get(c)}`);
  }
}

/** Caminho em dist/ do endereço, ou undefined quando não existe. */
function arquivoDe(caminho) {
  const limpo = decodeURI(caminho).replace(/^\//, '');
  return [limpo, join(limpo, 'index.html')].find((f) => existsSync(join('dist', f)) && statSync(join('dist', f)).isFile());
}

function conferirEndereco(pagina, endereco) {
  if (/^(https?:|mailto:|data:|\/\/)/.test(endereco)) return;
  const [caminho, ancora] = endereco.replaceAll('&amp;', '&').split('#');
  if (caminho && !caminho.startsWith(`${base}/`)) return defeitos.push(`${pagina}: endereço fora da base: ${endereco}`);
  const alvo = caminho ? arquivoDe(caminho.slice(base.length).split('?')[0]) : pagina;
  if (!alvo) defeitos.push(`${pagina}: não existe: ${endereco}`);
  else if (ancora && ids.has(alvo) && !ids.get(alvo).has(decodeURIComponent(ancora))) defeitos.push(`${pagina}: âncora não existe: ${endereco}`);
}

for (const [pagina, texto] of html) {
  const semCodigo = texto.replace(/<(script|style)[\s\S]*?<\/\1>/g, '');
  for (const [, endereco] of semCodigo.matchAll(/\s(?:href|src|poster)="([^"]+)"/g)) conferirEndereco(pagina, endereco);
  for (const [, nome] of semCodigo.matchAll(/<cena-3d nome="([^"]*)"/g)) {
    usadas.add(nome);
    if (!cenas.has(nome)) defeitos.push(`${pagina}: cena não existe: ${nome}`);
  }
  if (semCodigo.includes('katex-error')) defeitos.push(`${pagina}: fórmula com erro`);
  const prosa = semCodigo.replace(/<pre[\s\S]*?<\/pre>|<code[\s\S]*?<\/code>|<annotation[\s\S]*?<\/annotation>/g, '');
  const sobra = prosa.match(/\$\$|\{% |:::|&lt;cena-3d|\]\(\//);
  if (sobra) defeitos.push(`${pagina}: marcação que não virou página: ${prosa.substr(sobra.index, 60)}`);
}

console.log(`${paginas.length} páginas, ${usadas.size} cenas em uso, ${defeitos.length} defeitos`);
if (defeitos.length) { console.log(defeitos.join('\n')); process.exit(1); }
