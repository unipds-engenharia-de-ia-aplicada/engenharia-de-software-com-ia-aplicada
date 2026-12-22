# Traço · UniPDS

- **Data:** 21 de dezembro de 2026
- **Professor:** [**Aurélio Oliveira**](https://www.linkedin.com/in/aurelioolive/)

Abra o arquivo [Traco.html](Traco.html) no navegador. Ele contém a rede, os pesos e onze exemplos. O desenho é processado no dispositivo e desaparece quando você fecha a página. Não há cadastro, servidor, armazenamento de traços ou aprendizado durante a partida.

## Demonstração em 90 segundos

1. Desenhe um 7. Acrescente a barra horizontal. Pergunte quais filtros mudaram. Use **Desfazer** para tirar a barra.
2. Selecione F3 e clique no mapa. Cada posição recebe nove valores de entrada. A rede multiplica pelos pesos do filtro, soma o viés e aplica a ReLU. As setas movem o ponto selecionado.
3. Clique em **Ver um erro real da rede**. Pergunte quem concorda com o modelo. Use **Revelar rótulo do teste**. A base também pode conter exemplos ambíguos.
4. Pergunte à turma como mudaria o conjunto de treino se a tarefa fosse prever o estilo de escrita. Aqui o rótulo é o dígito. O programa não estima origem, idade ou identidade.

## Código para abrir na aula

- `index.html` abre a versão modular. Deixe os arquivos JS na mesma pasta.
- `app.js` transforma o traço em uma imagem de 28 × 28 e exibe os resultados. O desenho cabe em 20 × 20 e é centralizado pela distribuição da tinta. As amostras do MNIST já chegam normalizadas espacialmente.
- `rede.js` executa as duas convoluções, ReLU, max pooling, camada linear e softmax. As formas seguem a ordem canais × altura × largura.
- `modelo.js` contém pesos, rótulos e saídas do PyTorch para comparação. O exemplo de erro é o primeiro erro na ordem do teste. Os demais são os primeiros acertos de cada classe.
- `treinar.py` treina com 60 mil exemplos do [MNIST](https://www.tensorflow.org/api_docs/python/tf/keras/datasets/mnist/load_data) e avalia os pesos arredondados em 10 mil exemplos separados. Essa taxa de acerto descreve o teste do MNIST. Desenhos no celular ou mouse podem ter desempenho diferente.

```text
1×28×28 → 8×26×26 → 8×13×13 → 16×11×11 → 16×5×5 → 400 → 10
```

## Reproduzir

Para verificar o modelo entregue, rode `node conferir.js` na pasta traco. O teste compara os dez logits de cada exemplo com os do PyTorch. Tolerância absoluta de 0,0001.

Treino opcional em uma cópia da pasta com Python 3.12. A primeira execução baixa o MNIST. O treino substitui modelo.js e pode variar entre plataformas. O empacotamento grava Traco.html na pasta superior.

```sh
cd traco
python3.12 -m venv .venv
.venv/bin/python -m pip install torch==2.9.1 numpy==2.5.5
.venv/bin/python treinar.py
.venv/bin/python empacotar.py
node conferir.js
```

Para conferir a contagem de acertos em JavaScript com o mesmo arquivo de dados, execute também

```sh
.venv/bin/python -c "import numpy as np; d=np.load('mnist.npz'); np.column_stack((d['x_test'].reshape(-1,784),d['y_test'])).tofile('teste.bin')"
node conferir.js teste.bin
```
