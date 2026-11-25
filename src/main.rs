// Esconde o console no Windows em builds de release.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

slint::include_modules!();

fn main() -> Result<(), slint::PlatformError> {
    let janela = JanelaPrincipal::new()?;
    janela.set_versao(env!("CARGO_PKG_VERSION").into());
    janela.run()
}
