use app::models::{Order, OrderStatus};
use app::workflows::OrderLifecycle;
use laravel::model::create;
use laravel::testing::prelude::*;
use laravel::time::ToSpan;
use laravel::workflow;

#[laravel::test]
async fn placing_an_order_starts_its_lifecycle(app: Application) {
    let workflows = workflow::fake();

    app.post("/api/orders")
        .json(json!({
            "number": "0431",
            "customer": "Thomas R.",
            "kind": "delivery",
            "items_count": 3,
        }))
        .await
        .assert_accepted()
        .assert_json_fragment(json!({ "number": "0431", "status": "received" }));

    workflows.assert_started::<OrderLifecycle>();
}

#[laravel::test]
async fn orders_with_an_unknown_kind_are_rejected(app: Application) {
    app.post("/api/orders")
        .json(json!({
            "number": "0432",
            "customer": "Marjorie K.",
            "kind": "teleport",
            "items_count": 1,
        }))
        .await
        .assert_unprocessable();
}

#[laravel::test]
async fn an_order_moves_through_every_status(app: Application) -> laravel::Result<()> {
    let order = create!(Order {
        number: "0433",
        customer: "Table 6",
        kind: "dine-in",
        items_count: 2,
    })
    .await?;
    let order_id = order.id;

    let run = app.workflow(OrderLifecycle { order_id }).await;

    run.assert_sleeping();
    assert_eq!(Order::find_or_fail(order_id).await?.status, OrderStatus::Preparing);

    app.travel(4.seconds());
    run.advance().await;
    assert_eq!(Order::find_or_fail(order_id).await?.status, OrderStatus::Ready);

    app.travel(4.seconds());
    run.advance().await;
    run.assert_completed();
    assert_eq!(Order::find_or_fail(order_id).await?.status, OrderStatus::Delivered);

    Ok(())
}
