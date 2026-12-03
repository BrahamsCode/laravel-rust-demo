use std::time::Instant;

use laravel::console::{Console, command};

use crate::actions;

const KINDS: [&str; 3] = ["delivery", "takeout", "dine-in"];

/// Crea pedidos en masa para medir el rendimiento de ingesta.
#[command("orders:flood")]
pub async fn flood_orders(
    /// Cantidad de pedidos a crear.
    #[arg(default_value_t = 1000)]
    count: u32,
    console: &mut Console,
) -> laravel::Result<()> {
    let started = Instant::now();

    for index in 0..count {
        actions::place_order(
            format!("F{index:05}"),
            format!("Cliente {index}"),
            KINDS[index as usize % KINDS.len()].to_string(),
            1 + i64::from(index % 5),
        )
        .await?;
    }

    let seconds = started.elapsed().as_secs_f64();

    console.success(format!(
        "{count} pedidos en {seconds:.2}s ({:.0} pedidos/s)",
        f64::from(count) / seconds
    ));

    Ok(())
}
