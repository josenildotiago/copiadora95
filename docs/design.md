# Copiadora 95 — design

Fonte de verdade do visual: **`copiadora95.figcraft`** (abrir no FigCraft).
Protótipo navegável em HTML: `telas.html` + `w95.css` (abrir no navegador; `telas.html?only=2` mostra só a tela 2).

| Pasta / arquivo | Conteúdo |
|---|---|
| `copiadora95.figcraft` | páginas **Componentes** e **Telas** |
| `telas.html`, `w95.css` | protótipo HTML/CSS (as telas originais, com área de trabalho) |
| `referencia/telas/*.png` | render 1:1 de cada tela do FigCraft (1200×704) — referência para o Rust |
| `referencia/icones/*.svg` | os 27 ícones em SVG |
| `fonts/` | fonte pixel MS Sans Serif (TTF/WOFF2) — ver `NOTICE.md` |
| `figcraft-src/` | scripts que geram as telas do FigCraft a partir do HTML |

## As telas

| # | Tela | O que mostra |
|---|------|--------------|
| 01 | **Seleção** | Árvore de pastas do PC, lista de arquivos com checkboxes, destino, tipo de cópia, fila e registro |
| 02 | **Copiando** | Barra geral em 66%, item atual em 74%, 24,6 MB/s, tempo restante, gráfico de velocidade |
| 03 | **Concluído** | Janela de confirmação, resumo (26,8 MB em 00:00:11) e atalho para abrir o destino |
| 04 | **Procurar pasta** | Diálogo de escolha do destino com árvore de unidades e "Nova pasta" |
| 05 | **Erro de cópia** | Arquivo em uso, erro 32, "Tentar novamente / Ignorar / Cancelar" e item marcado como "Falhou" |

## O que foi acrescentado ao esboço

O esboço pedia: pastas à esquerda, destino à direita, escolha entre arquivo/pasta, botão enviar e barra de progresso. Mantive isso e completei o que um programa assim precisaria ter:

- **Lista de arquivos real** no centro (nome, tamanho, tipo, modificado), com breadcrumb, checkbox por item, seleção azul e barra de rolagem.
- **Rádio Arquivos / Pastas / Ambos** (o esboço tinha dois "Arquivo" soltos) + *Incluir subpastas*, *Manter estrutura de pastas* e *Sobrescrever existentes*.
- **Destino** com campo de caminho, botão Navegar, espaço livre e aviso de que a pasta será criada.
- **Fila de transferência** com progresso individual por item e status (Aguardando / Copiando / Concluído / Falhou).
- **Barra geral** com % , MB transferidos, velocidade e tempo restante; no estado "copiando", um **gráfico de velocidade** dos últimos 60 s.
- **Registro (log)** com carimbos de hora, no estilo dos programas da época.
- **Barra de status** com painéis e **taskbar** com Iniciar, botões de tarefa e relógio.
- **Estados de exceção**: conclusão e erro, com diálogos 95 autênticos.

## FigCraft (`copiadora95.figcraft`)

Só a **janela do programa** (1200 × 704), sem área de trabalho e sem barra de tarefas, montada com
**instâncias de componentes** tirados do kit do HTML.

### Página "Componentes"

| Componente | Variantes | Propriedades |
|---|---|---|
| Ícone/* (27) | — | 16 px (pastas, unidades, arquivos, toolbar) e 32 px (info, erro, aviso) |
| Botão | Estado = Normal · Padrão · Desabilitado · Pressionado | Rótulo, Mostrar ícone, Ícone |
| Botão grande | Estado = Normal · Desabilitado | Rótulo |
| Botão de janela | Tipo = Minimizar · Maximizar · Fechar | — |
| Barra de título | Estado = Ativa · Inativa | Título, Ícone, Minimizar e maximizar |
| Barra de menus | — | — |
| Ferramenta | Estado = Normal · Desabilitado | Rótulo, Ícone |
| Separador | Orientação = Vertical · Horizontal | — |
| Checkbox | Marcado × Habilitado | Rótulo, Mostrar rótulo |
| Radio | Selecionado × Habilitado | Rótulo |
| Campo | Tipo = Texto · Combo | Valor |
| Progresso | Tamanho = Normal · Mini · Fila | camada `Preenchimento` = largura do progresso |
| Coluna | Alinhamento = Esquerda · Direita | Rótulo, Ordenação |
| Linha de arquivo | Selecionado × Marcado | Nome, Tamanho, Tipo, Modificado, Ícone |
| Item da árvore | Expansor (Mais · Menos · Nenhum) × Selecionado | Rótulo, Ícone (recuo = padding esquerdo) |
| Item da fila | Status = Aguardando · Copiando · Concluído · Falhou | Nome, Estado, Ícone |
| Grupo (group box) | — | Título (redimensionável) |
| Rolagem vertical, Painel de status, Unidade, Endereço | — | textos / ícone |

**Estilos:** cores `Win95/*`, texto `Texto/*` (MS Sans Serif 11/10/12, DejaVu Sans Mono 10) e efeitos
`Bisel/Elevado · Afundado · Pressionado · Padrão · Painel · Gravado` — o bisel 3D do Win95 é feito só com
sombras internas, então qualquer frame vira "janela" ou "campo" aplicando o estilo.

### Página "Telas"

01 Seleção · 02 Copiando · 03 Concluído · 04 Escolher destino · 05 Erro de cópia — frames de 1200 × 704;
diálogos são frames internos (`Diálogo · …`) com sombra.

### Fontes

`fonts/ms_sans_serif.ttf` e `ms_sans_serif_bold.ttf` (família **MS Sans Serif**, Regular/Bold) — instaladas em
`~/.local/share/fonts`. DejaVu Sans Mono vem do sistema.

### Referência para o Rust

`referencia/telas/*.png` (render 1:1 de cada tela, via `figcraft-cli export`) e `referencia/icones/*.svg` (ícones 16/32 px).
Roteiro de implementação: [docs/implementacao-rust.md](implementacao-rust.md).

### Regenerar

- `figcraft-src/extract2.js` — roda dentro do `telas.html` (Chrome headless) e gera `screens.json`
  (árvore de componentes com variantes, propriedades e posições).
- `figcraft-src/gerar_telas.py screens.json saida/` — gera os lotes de comandos FigCraft (`tela1..5.json`)
  que montam cada tela com instâncias (ids dos componentes fixados no topo do script).
- `extract.js`, `fixids.py`, `thin.py` e `svg/` são da 1ª versão (importação vetorial da tela inteira).

## Tokens

| Token | Valor | Uso |
|-------|-------|-----|
| `--face` | `#C0C0C0` | fundo de janelas, botões, barras |
| `--light` | `#DFDFDF` | bisel claro externo |
| `--white` | `#FFFFFF` | brilho interno / fundo de campos |
| `--shadow` | `#808080` | bisel escuro interno |
| `--dark` | `#000000` | contorno / texto |
| `--navy` | `#000080` | barra de título, seleção, progresso |
| `--navy2` | `#1084D0` | fim do gradiente da barra de título |
| `--teal` | `#008080` | papel de parede |
| `--green` | `#008000` | setas, OK, gráfico |
| `--yellow` | `#FDCA00` | ícones de pasta |
| `#A00000` | vermelho | erros e estado "Falhou" |

- Tipografia: `PxSans` (Pixelated MS Sans Serif, 11 px), log em `DejaVu Sans Mono` 10 px.
- Ícones: 16 × 16 (UI), 32 × 32 (diálogos), pixel art em SVG com `shape-rendering` implícito.
- Grade: colunas 286 px / flexível / 336 px, gaps de 7–8 px.
- Barra de título 22 px, menus 20 px, toolbar 40 px, status 24 px, taskbar 30 px.

