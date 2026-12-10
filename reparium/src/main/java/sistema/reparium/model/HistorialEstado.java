package sistema.reparium.model;

import java.time.LocalDateTime;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import sistema.reparium.enums.EstadoOrden;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "historial_estados")
public class HistorialEstado {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    private EstadoOrden estadoAnterior;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private EstadoOrden estadoNuevo;

    private String observaciones;

    @Column(nullable = false)
    private LocalDateTime fechaCambio;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "orden_trabajo_id", nullable = false)
    private OrdenTrabajo ordenTrabajo;

    public HistorialEstado(EstadoOrden estadoAnterior, EstadoOrden estadoNuevo, String observaciones,
                           LocalDateTime fechaCambio, OrdenTrabajo ordenTrabajo) {
        this.estadoAnterior = estadoAnterior;
        this.estadoNuevo = estadoNuevo;
        this.observaciones = observaciones;
        this.fechaCambio = fechaCambio;
        this.ordenTrabajo = ordenTrabajo;
    }
}
