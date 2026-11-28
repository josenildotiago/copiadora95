# Implementação em Rust (Slint) fiel ao design

## Contexto
As telas do Copiadora 95 estão prontas em `copiadora95.figcraft`: página **Componentes** (21 componentes, 27 ícones,
estilos `Win95/*`, `Texto/*`, `Bisel/*`) e página **Telas** (5 estados, 1200×704). O programa será em Rust e
precisa ficar **igual ao design**, pixel a pixel: bisel 3D do Win95, fonte bitmap, sem antialias nas bordas.

## Opções consideradas
1. **Slint**: UI declarativa (`.slint`) com componentes, propriedades e estados (o mesmo modelo do FigCraft), lógica em Rust,
   fontes TTF embutidas, SVG nativo, janela sem moldura do SO, preview ao vivo. Licença royalty-free para desktop (ou GPLv3).
2. **egui/eframe**: modo imediato. Desenhar retângulos de 1 px é trivial, mas cada componente vira código de pintura
   e o layout é manual. Bom plano B.
3. **iced**: arquitetura Elm. O bisel de 4 cores exige `canvas`/widgets próprios e dá mais atrito que as duas acima.

## Decisão e porquê
**Slint** (proposta, confirmar antes de começar). Cada componente do FigCraft vira um componente `.slint` com o mesmo nome,
as mesmas propriedades e as mesmas variantes (enum `estado`). O motor de cópia fica em Rust puro, separado da UI.

## Como levar fielmente (roteiro)
**Fontes de verdade, nesta ordem:** `copiadora95.figcraft` → `referencia/telas/*.png` (render 1:1 do FigCraft) →
`figcraft-src/screens.json` (posição, tamanho, variante e textos de cada elemento) → `w95.css` (medidas finas).

1. **Projeto**: `cargo new copiadora95-rs`, deps `slint`, `slint-build`; `ui/` com `tokens.slint`, `componentes/*.slint`, `telas/*.slint`.
2. **Tokens** (`global Win95`): face `#C0C0C0`, luz `#DFDFDF`, branco, sombra `#808080`, preto, azul marinho `#000080`,
   título `#000080→#1084D0` (inativo `#808080→#B5B5B5`), verde `#008000`, amarelo pasta `#FDCA00`, erro `#A00000`,
   texto secundário `#303030`. Tabela também no README do projeto.
3. **Bisel**: um componente `Bisel { tipo: elevado|afundado|pressionado|padrao|painel|gravado }` feito com retângulos de 1 px
   (2 anéis × 4 lados). É o equivalente dos estilos `Bisel/*`. Ordem e cores:
   - elevado: externo luz (cima/esq.) e preto (baixo/dir.); interno branco e sombra
   - afundado: externo sombra e branco; interno preto e luz
   - pressionado: externo preto e luz; interno sombra e branco
   - padrão: contorno preto de 1 px + elevado
4. **Fontes**: `import "../fonts/ms_sans_serif.ttf"` e `ms_sans_serif_bold.ttf` (família *MS Sans Serif*), 11 px, 10 px nos textos pequenos,
   12 px negrito no Enviar. Registro em DejaVu Sans Mono 10/14. Licença da TTF: CC BY-SA 3.0 (FontStruct, autor "lou"),
   que exige crédito no "Sobre".
5. **Ícones**: `referencia/icones/*.svg` (16 px; info, erro e aviso em 32 px) via `@image-url(...)`, sempre no tamanho nativo ou em escala inteira.
6. **Componentes** (mesmos nomes):
   Botão, Botão grande, Botão de janela, Barra de título, Barra de menus, Ferramenta, Separador, Checkbox, Radio, Campo,
   Progresso (blocos 8+2 / 5+1 / 4+1 px), Coluna, Linha de arquivo, Item da árvore, Item da fila, Grupo, Rolagem vertical,
   Painel de status, Unidade, Endereço. As propriedades são as da tabela do README (Rótulo, Estado, Ícone…).
7. **Telas**: um `Janela` com estado `enum Tela { selecao, copiando, concluido, procurar, erro }`. Diálogos são overlays modais
   desenhados dentro da janela, como no design, e não diálogos do SO. Dá para **gerar o esqueleto** de cada tela a partir de
   `screens.json`, do mesmo jeito que o `gerar_telas.py` gera o FigCraft (fazer um `gerar_slint.py`).
8. **Janela**: `no-frame: true` com a barra de título própria (arrastar, minimizar e fechar via API da janela). Tamanho 1200×704.
9. **Nitidez**: escala 1 (`SLINT_SCALE_FACTOR=1`) ou só escalas inteiras; coordenadas inteiras; nada de cantos arredondados nem sombras borradas.
   A sombra do diálogo é um retângulo preto a 25% deslocado 6 px.
10. **Validação**: tirar print da janela e comparar com `referencia/telas/NN.png`
    (`compare -metric AE ref.png app.png diff.png`, ImageMagick). Meta: diferença só em texto dinâmico.
11. **Motor de cópia** (Rust, thread separada): `walkdir` + `std::fs::copy` em blocos com progresso (bytes, MB/s, tempo restante) via canal
    → `slint::invoke_from_event_loop`. Opções: incluir subpastas, manter estrutura, sobrescrever. Erros por item
    (Tentar novamente / Ignorar / Cancelar, com "aplicar a todos"). O "arquivo em uso" (erro 32) só existe no Windows: tratar `ErrorKind`/`raw_os_error`.
    Pausar e cancelar via `AtomicBool`.

## Consequências
- Mudança visual: muda primeiro no FigCraft, exporta de novo a `referencia/` e depois ajusta o `.slint`. O design continua sendo a fonte.
- Slint não tem bisel de 4 cores pronto, então o componente `Bisel` é a peça-chave. **Feito e validado** (2026-11-28):
  `cargo test --test bisel_pixels` compara elevado, afundado, painel, padrão e gravado com a referência (0 px de diferença
  nas bordas). `pressionado` ainda sem gabarito: o único caso nas telas está em coordenada fracionária.
- No design, a barra de rolagem da lista de arquivos cobre 1 px do anel interno do afundado. Decidir na `Rolagem vertical`
  se isso é fiel ao Win95 ou se corrige no FigCraft.
- Pendente: confirmar a plataforma-alvo (Windows? Linux?) antes do motor de cópia; ela define o erro "em uso" e os diálogos de pasta.
