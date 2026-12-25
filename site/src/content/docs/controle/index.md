---
title: "Parte 5 · Controle"
description: "Medir, comparar, agir, repetir. É isso. O resto da parte é descobrir quanto agir, porque de menos o robô não chega e de mais ele treme. A gente começa com um…"
---

Medir, comparar, agir, repetir. É isso. O resto da parte é descobrir quanto agir, porque de menos o robô não chega e de mais ele treme. A gente começa com um controlador de uma linha e termina com um que planeja o futuro a cada passo. Cada método novo só entra quando o anterior apanha.

**Antes de começar:** equações diferenciais, estado e Laplace, na Parte 2; autovalores e gradiente, na Parte 1; e a base diferencial, na Parte 3.

São 16 capítulos, em cinco assuntos:

| Assunto | Capítulos | No fim, você consegue |
| --- | --- | --- |
| **Medir e corrigir** | 5.1 a 5.4 | fechar uma malha, ajustar um PID, somar o que o modelo já sabe e seguir um caminho |
| **Tempo e frequência** | 5.5 a 5.8 | saber quanto atraso a malha aguenta, achar um tremor e filtrar sem derrubar o robô |
| **Escolher o melhor ganho** | 5.9 a 5.11 | escolher polos, trocar chute por custo e descer um vale até o mínimo |
| **Planejar com limites** | 5.12 a 5.14 | repartir força entre motores e planejar já sabendo onde o motor para |
| **Garantir** | 5.15 a 5.16 | provar que o robô chega e impedir que ele bata |

**Com pressa?** Os cinco primeiros bastam para um robô de rodas com PID. O resto faz falta quando ele se equilibra, treme ou tem limite para respeitar.

**No fim, você consegue** ajustar um PID, achar e tirar um tremor, projetar um LQR, escrever um MPC pequeno, pôr uma barreira que não deixa o robô bater e explicar o que a saturação e o atraso fazem com cada um.
