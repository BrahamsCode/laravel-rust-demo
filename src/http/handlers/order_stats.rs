use laravel::prelude::*;
use laravel::task;
use serde_json::{Value, json};

use crate::models::{Order, OrderStatus};

pub async fn show() -> laravel::Result<Json<Value>> {
    let (received, preparing, ready, delivered) = task::try_join!(
        count(OrderStatus::Received),
        count(OrderStatus::Preparing),
        count(OrderStatus::Ready),
        count(OrderStatus::Delivered),
    )?;

    Ok(Json(json!({
        "total": received + preparing + ready + delivered,
        "received": received,
        "preparing": preparing,
        "ready": ready,
        "delivered": delivered,
    })))
}

async fn count(status: OrderStatus) -> laravel::Result<u64> {
    Order::query().filter(Order::status.eq(status)).count().await
}
