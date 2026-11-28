# Changelog

Todas as mudanças relevantes deste projeto ficam aqui.
O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o projeto usa [SemVer](https://semver.org/lang/pt-BR/).

## [Não lançado]

### Adicionado
- Bisel: tipos `padrao` (botão padrão, 3 px pretos) e `gravado` (moldura de grupo); anéis genéricos de 1 px.
- Teste `tests/bisel_pixels.rs`: renderiza o Bisel sem janela e compara pixel a pixel com `referencia/telas/`.

### Corrigido
- CI e Release: runner do macOS trocado de `macos-14` (não suportado mais) para `macos-15`.

## [0.1.0-alpha.1] - 2026-11-25

### Adicionado
- Design completo das telas no FigCraft (`copiadora95.figcraft`): biblioteca de componentes no estilo Windows 95
  e 5 telas (seleção, copiando, concluído, escolher destino, erro de cópia).
- Protótipo em HTML/CSS (`telas.html`, `w95.css`) e referências exportadas (`referencia/`).
- Esqueleto do aplicativo em Rust + Slint: janela, fonte pixel embutida, componente de bisel 3D e barra de status.
- Builds automáticos para Windows, Linux e macOS publicados nas Releases.

[Não lançado]: https://github.com/josenildotiago/copiadora95/compare/v0.1.0-alpha.1...HEAD
[0.1.0-alpha.1]: https://github.com/josenildotiago/copiadora95/releases/tag/v0.1.0-alpha.1
