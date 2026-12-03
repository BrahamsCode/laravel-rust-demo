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
    { status: 'received', label: 'Recibido', color: 'bg-sky-400' },
    { status: 'preparing', label: 'Preparando', color: 'bg-amber-400' },
    { status: 'ready', label: 'Listo', color: 'bg-emerald-400' },
    { status: 'delivered', label: 'Entregado', color: 'bg-zinc-400' },
];

// Etapas que todavía requieren trabajo en cocina
const activeColumns = columns.filter((column) => column.status !== 'delivered');

const kinds = ['delivery', 'takeout', 'dine-in'];

// Solo cambia el texto visible; los valores de la API siguen igual
const kindLabels: Record<string, string> = { delivery: 'Delivery', takeout: 'Para llevar', 'dine-in': 'En local' };

const numberFormat = new Intl.NumberFormat('es-PE');

export default function Dashboard() {
    const [stats, setStats] = useState<Stats | null>(null);
    const [orders, setOrders] = useState<Order[]>([]);
    const [latencyMs, setLatencyMs] = useState(0);
    const [perSecond, setPerSecond] = useState(0);
    const lastTotal = useRef<{ total: number; at: number } | null>(null);

    const refresh = useCallback(async () => {
        const startedAt = performance.now();
        const [statsResponse, ordersResponse] = await Promise.all([fetch('/api/orders/stats'), fetch('/api/orders')]);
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

    const active = activeColumns.reduce((sum, column) => sum + (stats?.[column.status] ?? 0), 0);

    return (
        <div className="min-h-screen bg-[#141415] text-[#ededed]">
            <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/8 px-8 py-4">
                <div>
                    <h1 className="text-lg font-medium">Order Flow Engine</h1>
                    <p className="text-sm text-[#a1a1a6]">Pedidos en vivo, de la caja a la entrega</p>
                </div>

                <div className="flex gap-2">
                    {[1, 10, 100].map((count) => (
                        <button
                            key={count}
                            onClick={() => void createOrders(count)}
                            className={`h-9 rounded-lg px-4 text-sm font-medium tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 ${
                                count === 1
                                    ? 'bg-[#f4efe4] text-[#1f1b16] hover:bg-white'
                                    : 'border border-white/8 bg-[#232325] hover:bg-[#2b2b2e]'
                            }`}
                        >
                            +{count} {count === 1 ? 'pedido' : 'pedidos'}
                        </button>
                    ))}
                </div>
            </header>

            <main className="mx-auto max-w-[1600px] p-8">
                <section className="mb-8 grid gap-4 lg:grid-cols-[2fr_1fr]">
                    <div className="rounded-2xl border border-white/8 bg-[#19191b] p-6">
                        <div className="flex items-baseline gap-3">
                            <span className="text-7xl leading-none font-medium tabular-nums">
                                {numberFormat.format(active)}
                            </span>
                            <span className="text-[#a1a1a6]">
                                {active === 1 ? 'pedido en curso' : 'pedidos en curso'}
                            </span>
                        </div>

                        <div className="mt-6 flex h-3 gap-1 overflow-hidden rounded-full bg-[#232325]">
                            {activeColumns.map((column) => (
                                <div
                                    key={column.status}
                                    className={column.color}
                                    style={{ flexGrow: stats?.[column.status] ?? 0 }}
                                />
                            ))}
                        </div>

                        <div className="mt-4 flex flex-wrap gap-6 text-sm">
                            {activeColumns.map((column) => (
                                <span key={column.status} className="flex items-center gap-2 text-[#a1a1a6]">
                                    <span className={`size-2 rounded-full ${column.color}`} />
                                    {column.label}
                                    <span className="text-[#ededed] tabular-nums">
                                        {numberFormat.format(stats?.[column.status] ?? 0)}
                                    </span>
                                </span>
                            ))}
                        </div>
                    </div>

                    <dl className="divide-y divide-white/8 rounded-2xl border border-white/8 bg-[#19191b] px-6">
                        <Metric label="Pedidos totales" value={numberFormat.format(stats?.total ?? 0)} />
                        <Metric label="Pedidos por segundo" value={perSecond.toFixed(1)} />
                        <Metric label="Latencia de la API" value={`${latencyMs.toFixed(0)} ms`} />
                    </dl>
                </section>

                <section className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {columns.map((column) => {
                        const items = orders.filter((order) => order.status === column.status);
                        const done = column.status === 'delivered';

                        return (
                            <div key={column.status}>
                                <div className="mb-3 flex items-center justify-between border-b border-white/8 pb-3">
                                    <h2 className="flex items-center gap-2 text-sm font-medium">
                                        <span className={`size-2 rounded-full ${column.color}`} />
                                        {column.label}
                                    </h2>
                                    <span className="font-mono text-sm text-[#a1a1a6] tabular-nums">
                                        {numberFormat.format(stats?.[column.status] ?? 0)}
                                    </span>
                                </div>

                                {items.length === 0 && (
                                    <p className="rounded-lg border border-dashed border-white/10 p-4 text-sm text-[#a1a1a6]">
                                        Sin pedidos en este estado
                                    </p>
                                )}

                                <ul className="space-y-2">
                                    {items.slice(0, 8).map((order) => (
                                        <Ticket key={order.id} order={order} color={column.color} done={done} />
                                    ))}
                                </ul>
                            </div>
                        );
                    })}
                </section>
            </main>
        </div>
    );
}

function Metric({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex items-center justify-between py-4">
            <dt className="text-sm text-[#a1a1a6]">{label}</dt>
            <dd className="font-mono text-2xl tabular-nums">{value}</dd>
        </div>
    );
}

/** Comanda de cocina: papel para lo pendiente, apagada cuando ya se entregó. */
function Ticket({ order, color, done }: { order: Order; color: string; done: boolean }) {
    const muted = done ? 'text-[#a1a1a6]' : 'text-[#5e554a]';

    return (
        <li
            className={`overflow-hidden rounded-lg text-sm ${done ? 'border border-white/8 bg-[#19191b]' : 'bg-[#f4efe4] text-[#1f1b16]'}`}
        >
            {!done && <div className={`h-1 ${color}`} />}
            <div className="p-3">
                <div className="flex justify-between gap-2">
                    <span className="font-mono font-medium">#{order.number}</span>
                    <span className={`tabular-nums ${muted}`}>{kindLabels[order.kind] ?? order.kind}</span>
                </div>
                <div
                    className={`mt-2 flex justify-between gap-2 border-t border-dashed pt-2 text-xs ${muted} ${done ? 'border-white/10' : 'border-black/20'}`}
                >
                    <span>{order.customer}</span>
                    <span className="tabular-nums">
                        {order.items_count} {order.items_count === 1 ? 'producto' : 'productos'}
                    </span>
                </div>
            </div>
        </li>
    );
}
