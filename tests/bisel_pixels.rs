//! Validação por pixel do componente `Bisel` contra as telas de referência exportadas do FigCraft.
//!
//! Cada caso renderiza um `Bisel` sozinho (renderizador por software, sem janela, escala 1) no
//! tamanho de um elemento da referência e compara só os anéis da borda, porque o conteúdo de dentro
//! (texto, ícones) é de outros componentes. Em caso de diferença, grava `esperado`, `obtido` e `diff`
//! em `target/pixel-diff/`.

use std::fs::File;
use std::io::BufReader;
use std::path::{Path, PathBuf};
use std::rc::Rc;

use slint::platform::software_renderer::{MinimalSoftwareWindow, RepaintBufferType};
use slint::platform::{Platform, WindowAdapter, WindowEvent};
use slint::{PhysicalSize, Rgb8Pixel};

slint::slint! {
    #[edition = "1.19"]
    import { Bisel, TipoBisel } from "ui/componentes/bisel.slint";
    export { TipoBisel }

    export component BancadaBisel inherits Window {
        in property <TipoBisel> tipo;
        Bisel { x: 0; y: 0; width: root.width; height: root.height; tipo: root.tipo; }
    }
}

struct Caso {
    nome: &'static str,
    tipo: TipoBisel,
    tela: &'static str,
    /// Retângulo do elemento na tela de referência (px).
    x: u32,
    y: u32,
    w: u32,
    h: u32,
    /// Quantos anéis da borda comparar.
    aneis: u32,
    /// A borda de cima do grupo é cortada pelo título.
    ignorar_topo: bool,
}

const CASOS: &[Caso] = &[
    Caso {
        nome: "elevado-janela",
        tipo: TipoBisel::Elevado,
        tela: "01-selecao",
        x: 0,
        y: 0,
        w: 1200,
        h: 704,
        aneis: 3,
        ignorar_topo: false,
    },
    Caso {
        nome: "elevado-botao",
        tipo: TipoBisel::Elevado,
        tela: "02-copiando",
        x: 1026,
        y: 639,
        w: 75,
        h: 23,
        aneis: 2,
        ignorar_topo: false,
    },
    Caso {
        nome: "elevado-dialogo",
        tipo: TipoBisel::Elevado,
        tela: "04-procurar-pasta",
        x: 320,
        y: 84,
        w: 560,
        h: 380,
        aneis: 2,
        ignorar_topo: false,
    },
    // A lista de arquivos (304,125) não serve: no design a barra de rolagem cobre 1 px do anel interno.
    Caso {
        nome: "afundado-registro",
        tipo: TipoBisel::Afundado,
        tela: "01-selecao",
        x: 312,
        y: 495,
        w: 526,
        h: 167,
        aneis: 2,
        ignorar_topo: false,
    },
    Caso {
        nome: "painel-status",
        tipo: TipoBisel::Painel,
        tela: "01-selecao",
        x: 6,
        y: 677,
        w: 150,
        h: 21,
        aneis: 2,
        ignorar_topo: false,
    },
    Caso {
        nome: "padrao-botao",
        tipo: TipoBisel::Padrao,
        tela: "04-procurar-pasta",
        x: 688,
        y: 423,
        w: 88,
        h: 25,
        aneis: 4,
        ignorar_topo: false,
    },
    Caso {
        nome: "gravado-grupo",
        tipo: TipoBisel::Gravado,
        tela: "01-selecao",
        x: 304,
        y: 484,
        w: 542,
        h: 186,
        aneis: 2,
        ignorar_topo: true,
    },
];

struct Plataforma(Rc<MinimalSoftwareWindow>);

impl Platform for Plataforma {
    fn create_window_adapter(&self) -> Result<Rc<dyn WindowAdapter>, slint::PlatformError> {
        Ok(self.0.clone())
    }
}

struct Imagem {
    w: u32,
    h: u32,
    rgb: Vec<[u8; 3]>,
}

impl Imagem {
    fn px(&self, x: u32, y: u32) -> [u8; 3] {
        self.rgb[(y * self.w + x) as usize]
    }

    fn gravar(&self, caminho: &Path) {
        let arquivo = File::create(caminho).expect("criar PNG");
        let mut enc = png::Encoder::new(std::io::BufWriter::new(arquivo), self.w, self.h);
        enc.set_color(png::ColorType::Rgb);
        enc.set_depth(png::BitDepth::Eight);
        let dados: Vec<u8> = self.rgb.iter().flatten().copied().collect();
        enc.write_header()
            .unwrap()
            .write_image_data(&dados)
            .unwrap();
    }
}

fn raiz() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR"))
}

fn ler_png(caminho: &Path) -> Imagem {
    let mut dec = png::Decoder::new(BufReader::new(
        File::open(caminho).expect("abrir referência"),
    ));
    dec.set_transformations(png::Transformations::EXPAND | png::Transformations::STRIP_16);
    let mut leitor = dec.read_info().unwrap();
    let mut buf = vec![0; leitor.output_buffer_size().unwrap()];
    let info = leitor.next_frame(&mut buf).unwrap();
    let canais = info.color_type.samples();
    let rgb = buf[..info.buffer_size()]
        .chunks(canais)
        .map(|p| {
            if canais >= 3 {
                [p[0], p[1], p[2]]
            } else {
                [p[0]; 3]
            }
        })
        .collect();
    Imagem {
        w: info.width,
        h: info.height,
        rgb,
    }
}

fn recortar(img: &Imagem, c: &Caso) -> Imagem {
    let mut rgb = Vec::with_capacity((c.w * c.h) as usize);
    for y in c.y..c.y + c.h {
        for x in c.x..c.x + c.w {
            rgb.push(img.px(x, y));
        }
    }
    Imagem {
        w: c.w,
        h: c.h,
        rgb,
    }
}

fn renderizar(janela: &MinimalSoftwareWindow, ui: &BancadaBisel, c: &Caso) -> Imagem {
    ui.set_tipo(c.tipo);
    janela.set_size(PhysicalSize::new(c.w, c.h));
    janela.request_redraw();
    let mut buf = vec![Rgb8Pixel::default(); (c.w * c.h) as usize];
    janela.draw_if_needed(|r| {
        r.render(&mut buf, c.w as usize);
    });
    Imagem {
        w: c.w,
        h: c.h,
        rgb: buf.iter().map(|p| [p.r, p.g, p.b]).collect(),
    }
}

fn na_borda(c: &Caso, x: u32, y: u32) -> bool {
    let dist = x.min(y).min(c.w - 1 - x).min(c.h - 1 - y);
    dist < c.aneis && !(c.ignorar_topo && y < c.aneis)
}

#[test]
fn bisel_igual_a_referencia() {
    let janela = MinimalSoftwareWindow::new(RepaintBufferType::NewBuffer);
    slint::platform::set_platform(Box::new(Plataforma(janela.clone()))).unwrap();
    janela.dispatch_event(WindowEvent::ScaleFactorChanged { scale_factor: 1.0 });
    let ui = BancadaBisel::new().unwrap();
    ui.show().unwrap();

    let saida = raiz().join("target/pixel-diff");
    let mut falhas = Vec::new();

    for c in CASOS {
        let tela = ler_png(&raiz().join(format!("referencia/telas/{}.png", c.tela)));
        let esperado = recortar(&tela, c);
        let obtido = renderizar(&janela, &ui, c);

        let mut diff = Imagem {
            w: c.w,
            h: c.h,
            rgb: vec![[0x40; 3]; (c.w * c.h) as usize],
        };
        let mut erros = Vec::new();
        let mut total = 0;
        for y in 0..c.h {
            for x in 0..c.w {
                if !na_borda(c, x, y) {
                    continue;
                }
                total += 1;
                let (e, o) = (esperado.px(x, y), obtido.px(x, y));
                let i = (y * c.w + x) as usize;
                if e == o {
                    diff.rgb[i] = [0xff; 3];
                } else {
                    diff.rgb[i] = [0xff, 0, 0];
                    erros.push((x, y, e, o));
                }
            }
        }

        let hex = |p: [u8; 3]| format!("#{:02x}{:02x}{:02x}", p[0], p[1], p[2]);
        if erros.is_empty() {
            println!("ok    {:<16} {total} px de borda", c.nome);
        } else {
            std::fs::create_dir_all(&saida).unwrap();
            esperado.gravar(&saida.join(format!("{}-esperado.png", c.nome)));
            obtido.gravar(&saida.join(format!("{}-obtido.png", c.nome)));
            diff.gravar(&saida.join(format!("{}-diff.png", c.nome)));
            let amostra: Vec<String> = erros
                .iter()
                .take(6)
                .map(|(x, y, e, o)| format!("({x},{y}) esperado {} obtido {}", hex(*e), hex(*o)))
                .collect();
            falhas.push(format!(
                "{}: {} de {total} px diferentes; {}",
                c.nome,
                erros.len(),
                amostra.join("; ")
            ));
        }
    }

    assert!(
        falhas.is_empty(),
        "Bisel diferente da referência (imagens em target/pixel-diff/):\n{}",
        falhas.join("\n")
    );
}
