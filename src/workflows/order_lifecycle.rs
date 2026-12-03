use laravel::model::update;
use laravel::queue::Queueable;
use laravel::time::ToSpan;
use laravel::workflow::{Run, workflow};

use crate::models::{Order, OrderStatus};

#[derive(Queueable)]
pub struct OrderLifecycle {
    pub order_id: i64,
}

#[workflow(name = "orders.lifecycle")]
impl OrderLifecycle {
    async fn handle(self, run: &Run) -> laravel::Result<()> {
        run.step("preparing", self.advance(OrderStatus::Preparing)).await?;

        run.sleep(4.seconds()).await?;

        run.step("ready", self.advance(OrderStatus::Ready)).await?;

        run.sleep(4.seconds()).await?;

        run.step("delivered", self.advance(OrderStatus::Delivered)).await?;

        Ok(())
    }
}

impl OrderLifecycle {
    async fn advance(&self, status: OrderStatus) -> laravel::Result<()> {
        let mut order = Order::find_or_fail(self.order_id).await?;

        update!(order { status: status }).await?;

        Ok(())
    }
}
