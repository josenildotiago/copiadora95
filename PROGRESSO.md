# Progresso do Copiadora 95

**Feito: 22% · Falta: 78%**

```
[██████░░░░░░░░░░░░░░░░░░░░░░] 22%
```

Cada tarefa tem um peso, em pontos percentuais, proporcional ao esforço. Os pesos somam 100.
Uma tarefa só conta quando está pronta e verificada (teste, pixel diff ou CI verde). Atualizado a cada tarefa concluída.

Última atualização: 2026-11-28

## Design: 15 de 15

| Peso | Tarefa | Status |
|---:|---|:---:|
| 4 | Protótipo HTML/CSS das 5 telas (`telas.html`, `w95.css`) | ✅ |
| 6 | Biblioteca de componentes Win95 no FigCraft (21 componentes, 27 ícones, estilos) | ✅ |
| 3 | 5 telas no FigCraft montadas com instâncias | ✅ |
| 2 | Referências exportadas (`referencia/telas/*.png`, `referencia/icones/*.svg`) | ✅ |

## Base do aplicativo: 3 de 8

| Peso | Tarefa | Status |
|---:|---|:---:|
| 3 | Esqueleto Rust + Slint: janela, fonte pixel embutida, tokens de cor | ✅ |
| 3 | CI verde nos 3 sistemas (fmt, clippy, build e testes) | ⬜ |
| 2 | Primeira release publicada (Windows, Linux, macOS) | ⬜ |

## Interface: 4 de 40

| Peso | Tarefa | Status |
|---:|---|:---:|
| 4 | `Bisel` validado por pixel diff (`cargo test --test bisel_pixels`) | ✅ |
| 7 | Componentes básicos: Botão, Botão grande, Botão de janela, Checkbox, Radio, Campo, Separador | ⬜ |
| 5 | Barras: Barra de título, Barra de menus, Ferramenta, Painel de status, Endereço | ⬜ |
| 6 | Listas: Coluna, Linha de arquivo, Item da árvore, Item da fila, Rolagem vertical | ⬜ |
| 3 | Progresso (em blocos), Grupo, Unidade | ⬜ |
| 2 | Ícones SVG nos tamanhos nativos | ⬜ |
| 3 | Janela sem moldura do sistema: arrastar, minimizar, fechar | ⬜ |
| 10 | 5 telas montadas (seleção, copiando, concluído, procurar pasta, erro) e validadas por pixel diff | ⬜ |

## Funcionamento: 0 de 32

| Peso | Tarefa | Status |
|---:|---|:---:|
| 6 | Navegação real: árvore de pastas, lista de arquivos com seleção, unidades e espaço livre | ⬜ |
| 3 | Diálogo *Procurar pasta* para escolher o destino | ⬜ |
| 8 | Motor de cópia em thread: arquivos, pastas ou ambos, subpastas, manter estrutura, sobrescrever | ⬜ |
| 5 | Progresso: bytes, MB/s, tempo restante, fila por item, gráfico dos últimos 60 s | ⬜ |
| 2 | Pausar e cancelar | ⬜ |
| 4 | Erros por item: Tentar novamente / Ignorar / Cancelar, "aplicar a todos", arquivo em uso no Windows | ⬜ |
| 2 | Registro (log) com horário | ⬜ |
| 2 | Tela *Sobre* com o crédito da fonte (CC BY-SA) | ⬜ |

## Lançamento: 0 de 5

| Peso | Tarefa | Status |
|---:|---|:---:|
| 2 | Testes automáticos do motor de cópia | ⬜ |
| 2 | Teste manual em Windows, Linux e macOS | ⬜ |
| 1 | Versão 1.0.0 publicada | ⬜ |
