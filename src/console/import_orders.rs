use std::collections::HashMap;
use std::path::PathBuf;

use laravel::console::{Console, command};
use serde::Deserialize;

use crate::actions;

#[derive(Deserialize)]
struct Export {
    orders: Vec<ExportedOrder>,
}

#[derive(Deserialize)]
struct ExportedOrder {
    number: String,
    customer: String,
    #[serde(rename = "type")]
    kind: String,
    items: HashMap<String, Vec<String>>,
}

/// Importa los pedidos del kitchen-display de NeoTech y arranca el workflow de cada uno.
#[command("orders:import")]
pub async fn import_orders(
    /// Ruta del db.json exportado por kitchen-display.
    #[arg(default_value = r"D:\Repos\NeoTech\kitchen-display-peru\db.json")]
    path: PathBuf,
    console: &mut Console,
) -> laravel::Result<()> {
    let raw = tokio::fs::read_to_string(&path).await?;
    let export: Export = serde_json::from_str(&raw)?;
    let total = export.orders.len();

    for order in export.orders {
        let items_count = items_count(&order.items);

        actions::place_order(order.number, order.customer, order.kind, items_count).await?;
    }

    console.success(format!("{total} pedidos importados desde {}.", path.display()));

    Ok(())
}

fn items_count(items: &HashMap<String, Vec<String>>) -> i64 {
    items
        .values()
        .flatten()
        .map(|line| {
            line.split_whitespace()
                .next()
                .and_then(|quantity| quantity.parse::<i64>().ok())
                .unwrap_or(1)
        })
        .sum::<i64>()
        .max(1)
}
