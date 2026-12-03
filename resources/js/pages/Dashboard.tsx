import { useCallback, useEffect, useRef, useState } from 'react';

type Status = 'received' | 'preparing' | 'ready' | 'delivered';

interface Order {
    id: number;
    number: string;
    customer: string;
    kind: string;
    items_count: number;
    status: Status;
}

interface Stats {
    total: number;
    received: number;
    preparing: number;
    ready: number;
    delivered: number;
}

const columns: { status: Status; label: string; color: string }[] = [
    { status: 'received', label: 'Recibido', color: 'bg-sky-500' },
    { status: 'preparing', label: 'Preparando', color: 'bg-amber-500' },
    { status: 'ready', label: 'Listo', color: 'bg-emerald-500' },
    { status: 'delivered', label: 'Entregado', color: 'bg-zinc-400' },
];

const kinds = ['delivery', 'takeout', 'dine-in'];

export default function Dashboard() {
    const [stats, setStats] = useState<Stats | null>(null);
    const [orders, setOrders] = useState<Order[]>([]);
    const [latencyMs, setLatencyMs] = useState(0);
    const [perSecond, setPerSecond] = useState(0);
    const lastTotal = useRef<{ total: number; at: number } | null>(null);

    const refresh = useCallback(async () => {
        const startedAt = performance.now();
        const [statsResponse, ordersResponse] = await Promise.all([
            fetch('/api/orders/stats'),
            fetch('/api/orders'),
        ]);
        const nextStats: Stats = await statsResponse.json();
        const nextOrders: Order[] = await ordersResponse.json();
        const now = performance.now();

        setLatencyMs(now - startedAt);
        setStats(nextStats);
        setOrders(nextOrders);

        const previous = lastTotal.current;

        if (previous) {
            const seconds = (now - previous.at) / 1000;
            setPerSecond(Math.max(0, (nextStats.total - previous.total) / seconds));
        }

        lastTotal.current = { total: nextStats.total, at: now };
    }, []);

    useEffect(() => {
        void refresh();
        const timer = setInterval(() => void refresh(), 1000);

        return () => clearInterval(timer);
    }, [refresh]);

    async function createOrders(count: number) {
        const base = Date.now() % 100000;

        await Promise.all(
            Array.from({ length: count }, (_, index) =>
                fetch('/api/orders', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                    body: JSON.stringify({
                        number: `W${base}-${index}`,
                        customer: `Cliente ${index + 1}`,
                        kind: kinds[index % kinds.length],
                        items_count: 1 + (index % 5),
                    }),
                }),
            ),
        );

        await refresh();
    }

    return (
        <div className="min-h-screen bg-zinc-950 p-6 text-zinc-100">
            <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold">Order Flow Engine</h1>
                    <p className="text-sm text-zinc-400">
                        Laravel for Rust · workflows duraderos · SQLite · un solo binario
                    </p>
                </div>

                <div className="flex gap-2">
                    {[1, 10, 100].map((count) => (
                        <button
                            key={count}
                            onClick={() => void createOrders(count)}
                            className="rounded-md bg-emerald-600 px-3 py-2 text-sm font-medium transition hover:bg-emerald-500"
                        >
                            +{count} {count === 1 ? 'pedido' : 'pedidos'}
                        </button>
                    ))}
                </div>
            </header>

            <section className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
                <Metric label="Pedidos totales" value={stats?.total ?? 0} />
                <Metric label="Pedidos / segundo" value={perSecond.toFixed(1)} />
                <Metric label="Latencia API (stats + lista)" value={`${latencyMs.toFixed(0)} ms`} />
                <Metric label="En proceso" value={(stats?.preparing ?? 0) + (stats?.ready ?? 0)} />
            </section>

            <section className="grid gap-4 md:grid-cols-4">
                {columns.map((column) => {
                    const items = orders.filter((order) => order.status === column.status);

                    return (
                        <div key={column.status} className="rounded-lg bg-zinc-900 p-3">
                            <div className="mb-3 flex items-center justify-between">
                                <span className="flex items-center gap-2 text-sm font-medium">
                                    <span className={`size-2 rounded-full ${column.color}`} />
                                    {column.label}
                                </span>
                                <span className="text-sm text-zinc-400">{stats?.[column.status] ?? 0}</span>
                            </div>

                            <ul className="space-y-2">
                                {items.slice(0, 8).map((order) => (
                                    <li key={order.id} className="rounded-md bg-zinc-800 p-2 text-sm">
                                        <div className="flex justify-between">
                                            <span className="font-medium">#{order.number}</span>
                                            <span className="text-zinc-400">{order.items_count} items</span>
                                        </div>
                                        <div className="text-xs text-zinc-400">
                                            {order.customer} · {order.kind}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    );
                })}
            </section>
        </div>
    );
}

function Metric({ label, value }: { label: string; value: string | number }) {
    return (
        <div className="rounded-lg bg-zinc-900 p-4">
            <div className="text-xs uppercase tracking-wide text-zinc-400">{label}</div>
            <div className="mt-1 text-2xl font-semibold tabular-nums">{value}</div>
        </div>
    );
}
