# Como escrever uma cena 3D

Uma cena é um arquivo em `src/cenas/<assunto>/<nome>.js`. No capítulo, uma linha sozinha a mostra:

```html
<cena-3d nome="limite"></cena-3d>
```

O arquivo exporta:

| Nome | O que é |
| --- | --- |
| `descricao` | frase para quem não vê a cena (leitor de tela) |
| `dica` | uma ou duas frases embaixo da cena: o que olhar ou tentar |
| `opcoes` | `{ camera, alvo }` em 3D ou `{ plano: true, altura, alvo }` em 2D; `zoom`, `girar`; `proporcao` (largura ÷ altura que a cena precisa mostrar no celular; 1,6 se omitida) |
| `estatica` | `true` quando nada anda sozinho (sem Pausar e Recomeçar) |
| `default (p)` | monta a cena no palco `p`; pode ser `async` |

Exemplos: `matematica/limite.js` (plana, sem tempo), `matematica/onda-e-calor.js` (3D com física) e `r180/r180-equilibrio.js` (CAD com controle).

## Regras

1. **Uma cena responde uma pergunta do capítulo.** O leitor mexe em algo e vê a conta mudar. Enfeite que só gira não entra.
2. **A física é de verdade.** Unidades SI, z para cima. Integre com `p.fisica(h, fn)` e passo fixo; `rk4` está em `palco.js`. Os números têm de bater com os do capítulo: use os mesmos parâmetros.
3. **Cores com significado.** Turquesa é o assunto principal, laranja é a comparação ou o que o leitor controla; o vermelho só para queda ou erro. Tudo vem de `p.COR`.
4. **Poucos controles.** De um a três deslizantes ou botões e até três leituras. `faixa` e `botao` já cuidam do teclado e do celular.
   Exceção: um laboratório, como `monte-um-robo`, separa os controles com `p.grupo(titulo)` e usa `escolha`, `matriz` e `faixa.ajustar`.
5. **Funciona pausada.** Mudar um controle com a cena pausada redesenha. Em cena `estatica`, o `aoMudar` chama `p.desenhar()` no fim.
6. **Nada de criar objetos a cada quadro** sem necessidade: atualize posições, `linha.pontos()` e `seta.mover()`. Se criar algo fora do palco (evento, timer), registre a limpeza em `p.limpezas`.
7. **Leve.** Sem texturas externas e sem outra biblioteca além de `three`.
8. **Escrita na voz do livro**, em português, com vírgula decimal (`br(n, casas)`).

## Conferir

```bash
npm run dev
node scripts/foto.mjs /tmp/fotos --cenas /matematica/limites/            # só as cenas
node scripts/foto.mjs /tmp/fotos --cenas --celular /matematica/limites/
```

Olhe as imagens: rótulo cortado, objeto fora do quadro e texto sobreposto são defeitos.
