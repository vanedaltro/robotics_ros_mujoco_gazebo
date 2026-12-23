# Teoria com exemplos mínimos

**Começando do zero?** Abra o [tutorial de Newton e Lagrange](T00-tutorial-newton-lagrange.ipynb). Ele tem ilustrações, sete animações e exercícios com correção automática. As figuras ficam em [desenhos.py](desenhos.py).

**Animações.** O tutorial e os cadernos T01 a T17 trazem vídeos já gravados. As animações dos cadernos curtos ficam em [animacoes.py](animacoes.py), [animacoes_kalman.py](animacoes_kalman.py), [animacoes_imu.py](animacoes_imu.py), [animacoes_ppo.py](animacoes_ppo.py) e [animacoes_rede.py](animacoes_rede.py). Para regenerá-los é preciso ter FFmpeg. Sem ele, defina `ver_animacoes = False` no início do caderno.

Cada um dos cadernos curtos abaixo começa com um exemplo de brinquedo, volta aos números do R180 e termina com um experimento. Os cadernos curtos usam só NumPy, SciPy e Matplotlib (T01, T08, T09 e T10 também usam SymPy), rodam nesta pasta e não dependem do MuJoCo.

Os números seguem a ordem de estudo. **T00 a T06** cobrem mecânica e controle básico, **T07 a T10** os sensores, **T11 e T12** controle ótimo e aprendizado, e **T13 a T17** as pernas e a rede única.

| Caderno | Pergunta | Leia |
|---|---|---|
| [T00](T00-tutorial-newton-lagrange.ipynb) | O que são as equações de Newton e de Lagrange? | primeiro, se for iniciante |
| [T01](T01-resumo-newton-lagrange.ipynb) | Como Newton e Lagrange chegam às mesmas equações? | antes do 01 |
| [T02](T02-centro-de-massa.ipynb) | O centro de massa das caixas é o das peças? | após o 01 |
| [T03](T03-amostragem-e-atraso.ipynb) | Quanto atraso cabe entre medir e agir? | após o 02 |
| [T04](T04-recuar-para-avancar.ipynb) | Por que a malha de velocidade precisa ser lenta? | após o 03 |
| [T05](T05-motor-dc.ipynb) | O que muda ao comandar tensão em vez de torque? | após o 03 |
| [T06](T06-giro-diferencial.ipynb) | Como virar sem perder o equilíbrio? | antes do 04 |
| [T07](T07-sensores.ipynb) | Como estimar pitch e velocidade com sensores reais? | antes do 06 |
| [T08](T08-kalman.ipynb) | Como juntar modelo e sensor? Filtro de Kalman, com pitch e viés da IMU | após o T07 |
| [T09](T09-kalman-estendido.ipynb) | E quando há senos e cossenos? Filtro de Kalman estendido | antes do 07 |
| [T10](T10-modulos-imu.ipynb) | O que muda com um MPU6050 ou BNO055 de verdade? | após o 09, antes de montar o hardware |
| [T11](T11-lqr.ipynb) | Como escolher os ganhos por custo? | antes do 10 |
| [T12](T12-ppo.ipynb) | Se o LQR já equilibra, o que o PPO aprende? | antes do 15 |
| [T13](T13-quatro-barras.ipynb) | Para onde a perna leva a roda e quanto pesa no servo? | antes do 17 |
| [T14](T14-perna-mola.ipynb) | Por que a perna vibra e como evitar? | junto com o 17 |
| [T15](T15-rede-unica.ipynb) | Como uma só rede atende a muitos pedidos? | antes do 18 |
| [T16](T16-memoria-e-curriculo.ipynb) | Como a rede percebe o que não mede, e em que ordem treinar? | após o 20 |
| [T17](T17-professor-e-fusao.ipynb) | E se a roda patina, ou se o professor sabe mais que o aluno? | antes do 22 |

Os resultados do MuJoCo citados nos textos vieram de ensaios avulsos, que não estão nestes cadernos.

Para repetir, na raiz do projeto: `jupyter nbconvert --to notebook --execute --inplace teoria/T*.ipynb`
