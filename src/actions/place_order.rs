use laravel::model::create;

use crate::models::Order;
use crate::workflows::OrderLifecycle;

pub async fn place_order(
    number: String,
    customer: String,
    kind: String,
    items_count: i64,
) -> laravel::Result<Order> {
    let order = create!(Order { number, customer, kind, items_count }).await?;

    OrderLifecycle { order_id: order.id }
        .start()
        .unique(format!("orders.{}", order.id))
        .await?;

    Ok(order)
}
