use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("orders", |table| {
            table.id();
            table.string("number");
            table.string("customer");
            table.string("kind");
            table.integer("items_count");
            table.string("status").default("received");
            table.timestamps();

            table.index("status");
        })
        .await
}
