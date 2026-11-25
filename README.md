# Copiadora 95

Copia arquivos e pastas para o destino que você escolher, com a cara dos programas do **Windows 95**:
biséis 3D, fonte pixel, barra de título azul e barra de progresso em blocos.

Feito em **Rust** + **[Slint](https://slint.dev)** para **Windows, Linux e macOS**.

> **Status:** prévia (`0.1.0-alpha`). O design está pronto e a interface está sendo construída a partir dele.
> Os executáveis de prévia ainda não copiam arquivos.

![Tela principal](referencia/telas/01-selecao.png)

## Baixar

Os executáveis ficam em **[Releases](https://github.com/josenildotiago/copiadora95/releases)**:

| Sistema | Arquivo |
|---|---|
| Windows 10/11 (64 bits) | `copiadora95-<versão>-windows-x86_64.zip` |
| Linux (x86_64, glibc ≥ 2.35) | `copiadora95-<versão>-linux-x86_64.tar.gz` |
| macOS 11+ (Intel e Apple Silicon) | `copiadora95-<versão>-macos-universal.dmg` |

Cada release traz um `SHA256SUMS.txt` para conferir os downloads.

<details>
<summary>Os executáveis ainda não são assinados digitalmente</summary>

- **Windows:** se aparecer "O Windows protegeu o computador", clique em *Mais informações → Executar assim mesmo*.
- **macOS:** na primeira vez, clique com o botão direito no app → *Abrir*, ou rode
  `xattr -dr com.apple.quarantine "/Applications/Copiadora 95.app"`.
- **Linux:** `tar xzf copiadora95-*.tar.gz && ./copiadora95/copiadora95`.
</details>

## O que ele faz (planejado)

- Escolher arquivos e pastas de origem numa árvore e numa lista com caixas de seleção
- Escolher o destino (com diálogo *Procurar pasta* no estilo da época)
- Copiar arquivos, pastas ou ambos, com opções de incluir subpastas, manter a estrutura e sobrescrever
- Fila com progresso por item, velocidade, tempo restante e gráfico dos últimos 60 s
- Registro (log) com horário e tratamento de erros: *Tentar novamente / Ignorar / Cancelar*

![Copiando](referencia/telas/02-copiando.png)

## Compilar a partir do código

Requer [Rust](https://rustup.rs) estável.

```bash
git clone https://github.com/josenildotiago/copiadora95
cd copiadora95
cargo run --release
```

No Linux, instale antes as dependências de sistema:

```bash
sudo apt install libfontconfig1-dev libxkbcommon-dev
```

## Design

O visual é definido no arquivo **`copiadora95.figcraft`**: uma biblioteca de componentes Win95 e as 5 telas do programa.
Detalhes em [docs/design.md](docs/design.md). O plano para levar o design ao Rust com fidelidade está em
[docs/implementacao-rust.md](docs/implementacao-rust.md).

## Lançar uma nova versão

1. Atualize `version` no `Cargo.toml` e a seção do `CHANGELOG.md`.
2. `git tag vX.Y.Z && git push origin vX.Y.Z`
3. O workflow **Release** compila para os 3 sistemas e publica a release com os arquivos e as notas do changelog.
   Tags com hífen (`v1.0.0-beta.1`) saem como *pré-lançamento*.

## Licença

Código sob [MIT](LICENSE). A fonte pixel tem licença própria (CC BY-SA 3.0); veja [NOTICE.md](NOTICE.md).
