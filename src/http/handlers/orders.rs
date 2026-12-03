use laravel::prelude::*;

use crate::actions;
use crate::models::Order;

#[laravel::input]
#[validate(anyone)]
pub struct NewOrder {
    #[validate(required, max_length(32))]
    pub number: String,
    #[validate(required, max_length(120))]
    pub customer: String,
    #[validate(required, one_of("delivery", "takeout", "dine-in"))]
    pub kind: String,
    #[validate(min_value(1), max_value(500))]
    pub items_count: i64,
}

pub async fn index() -> laravel::Result<Json<Vec<Order>>> {
    let orders = Order::query()
        .order_by(Order::updated_at.desc())
        .order_by(Order::id.desc())
        .limit(40)
        .get()
        .await?;

    Ok(Json(orders))
}

pub async fn store(Valid(input): Valid<NewOrder>) -> laravel::Result<(StatusCode, Json<Order>)> {
    let order = actions::place_order(input.number, input.customer, input.kind, input.items_count).await?;

    Ok((StatusCode::ACCEPTED, Json(order)))
}
