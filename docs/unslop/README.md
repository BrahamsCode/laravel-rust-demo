# unslop en este proyecto

[unslop](https://github.com/heydamir/unslop) es una skill para Claude Code que convierte una interfaz genérica en una diseñada a partir del producto.
Creada por Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), licencia CC BY 4.0.

## Instalación

```bash
claude plugin install unslop --marketplace heydamir/unslop
```

Después, dentro de Claude Code: `/reload-plugins`.

## Uso

```
/unslop este dashboard
```

1. Revisa la pantalla y lista las señales de diseño genérico.
2. Propone una dirección y espera tu aprobación antes de editar.
3. Corrige por pasadas: espaciado, color, iconos, textos, tipografía, layout, detalles, visuales y movimiento.

## Qué cambió en `resources/js/pages/Dashboard.tsx`

| Antes | Después |
| --- | --- |
| Cuatro tarjetas de métricas iguales | Un bloque principal con pedidos en curso y barra por etapa, más una lista compacta de métricas |
| Tres botones verdes iguales | Un botón principal y dos secundarios, con foco visible |
| Pedidos como filas grises | Comandas en color papel para lo pendiente y apagadas para lo entregado |
| Etiquetas en mayúsculas | Texto normal |
| `6350`, `1 items`, `takeout` | `6,350`, `1 producto`, `Para llevar` |

La API y la lógica de actualización no cambiaron.

## Capturas

Se tomaron con distinto tamaño de ventana.

### Antes

![Antes](antes.png)

### Después

![Después](despues.png)

## Cómo verlo

```bash
npm ci
npm run build
cargo run
cargo run -- queue:work   # en otra terminal, para que los pedidos avancen
```

Abrir http://localhost:8000

## Pendiente conocido

`cargo test` falla en Windows al arrancar la aplicación de pruebas (`sqlx-sqlite: generated un-parseable URL: InvalidPort`).
El fallo se reproduce también sin estos cambios.
