use laravel::prelude::*;
use serde_json::json;

use crate::http::handlers::{order_stats, orders};

pub fn routes(route: &mut Router) {
    route.get("/version", async || Json(json!({ "laravel": laravel::VERSION })));

    route.get("/orders", orders::index);
    route.post("/orders", orders::store);
    route.get("/orders/stats", order_stats::show);
}
