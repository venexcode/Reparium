# Diagrama Entidad-Relación — Reparium

```mermaid
erDiagram
    clientes {
        BIGINT id PK "AUTO_INCREMENT"
        VARCHAR(255) nombre
        VARCHAR(255) telefono
        VARCHAR(255) email
    }

    tecnicos {
        BIGINT id PK "AUTO_INCREMENT"
        VARCHAR(255) nombre "NOT NULL"
        VARCHAR(255) especialidad
    }

    ordenes_trabajo {
        BIGINT id PK "AUTO_INCREMENT"
        VARCHAR(10) codigo_seguimiento UK "NOT NULL, UNIQUE"
        VARCHAR(30) estado "NOT NULL (EstadoOrden)"
        VARCHAR(255) dispositivo
        VARCHAR(255) problema_reportado
        TIMESTAMP fecha_creacion
        TIMESTAMP fecha_ultima_actualizacion
        BIGINT cliente_id FK "NOT NULL -> clientes.id"
        BIGINT tecnico_id FK "NULL -> tecnicos.id"
    }

    historial_estados {
        BIGINT id PK "AUTO_INCREMENT"
        VARCHAR(255) estado_anterior "EstadoOrden (NULL en inicio)"
        VARCHAR(255) estado_nuevo "NOT NULL (EstadoOrden)"
        VARCHAR(255) observaciones
        TIMESTAMP fecha_cambio "NOT NULL"
        BIGINT orden_trabajo_id FK "NOT NULL -> ordenes_trabajo.id"
    }

    clientes ||--o{ ordenes_trabajo : "posee (cliente_id)"
    tecnicos |o--o{ ordenes_trabajo : "atiende (tecnico_id, opcional)"
    ordenes_trabajo ||--|{ historial_estados : "registra (orden_trabajo_id)"
```

## Cardinalidades y Reglas del Modelo

1. **`clientes` 1 : N `ordenes_trabajo`**
   - Cada orden de trabajo pertenece obligatoriamente a un cliente (`cliente_id NOT NULL`).
   - Un cliente puede tener cero o múltiples órdenes de trabajo.
2. **`tecnicos` 0..1 : N `ordenes_trabajo`**
   - Una orden de trabajo puede tener un técnico asignado (`tecnico_id` nullable) o quedar sin asignar.
   - Un técnico puede tener asignadas cero o múltiples órdenes.
3. **`ordenes_trabajo` 1 : N `historial_estados`**
   - Toda orden registra su evolución de estados y observaciones en `historial_estados` (`orden_trabajo_id NOT NULL`, con `CascadeType.ALL` y `orphanRemoval = true`).
   - Los valores válidos de `estado`, `estado_anterior` y `estado_nuevo` corresponden al enum `EstadoOrden`: `RECIBIDO`, `EN_DIAGNOSTICO`, `EN_REPARACION`, `LISTO_PARA_RETIRAR`, `ENTREGADO`, `CANCELADO`.
