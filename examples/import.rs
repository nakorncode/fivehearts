//! Reads a playlist and prints how many tracks it holds, and adds them to a library file when one
//! is named: `cargo run --example import -- <link> [library.json]`.

use std::path::Path;

use anyhow::{Context, Result, ensure};
use fivehearts::catalog::Catalog;
use fivehearts::store::{self, Library};

#[tokio::main]
async fn main() -> Result<()> {
    let mut args = std::env::args().skip(1);
    let link = args.next().context("pass a playlist link")?;
    let data = Path::new(env!("CARGO_MANIFEST_DIR")).join("target/smoke-data");
    let (name, tracks) = Catalog::new(&data)?.playlist(&link).await?;
    ensure!(!tracks.is_empty(), "the playlist is empty");
    println!(
        "{name}: {} tracks, first: {}",
        tracks.len(),
        tracks[0].title
    );
    if let Some(path) = args.next() {
        let path = Path::new(&path);
        let _lock = store::lock(path)?;
        let mut library = Library::load(path)?;
        println!("added {} to {}", library.add(&tracks), path.display());
        library.save(path)?;
    }
    Ok(())
}
