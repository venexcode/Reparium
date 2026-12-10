package sistema.reparium.model;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.*;
import lombok.*;
import sistema.reparium.enums.EstadoOrden;
import sistema.reparium.exception.TransicionInvalidaException;
import sistema.reparium.util.GeneradorCodigoSeguimiento;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "ordenes_trabajo")
public class OrdenTrabajo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "codigo_seguimiento", nullable = false, unique = true, length = 10)
    private String codigoSeguimiento;

    @Enumerated(EnumType.STRING)
    @Column(name = "estado", nullable = false, length = 30)
    private EstadoOrden estadoOrden;

    private String dispositivo;

    private String problemaReportado;

    private LocalDateTime fechaCreacion;
    private LocalDateTime fechaUltimaActualizacion;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "cliente_id", nullable = false)
    private Cliente cliente;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tecnico_id")
    private Tecnico tecnico;

    @OneToMany(mappedBy = "ordenTrabajo", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("fechaCambio DESC")
    private List<HistorialEstado> historial = new ArrayList<>();

    @PrePersist
    protected void asignarValoresIniciales() {
        LocalDateTime ahora = LocalDateTime.now();
        this.fechaCreacion = ahora;
        this.fechaUltimaActualizacion = ahora;

        if (this.estadoOrden == null) {
            this.estadoOrden = EstadoOrden.RECIBIDO;
        }

        if (this.codigoSeguimiento == null) {
            this.codigoSeguimiento = GeneradorCodigoSeguimiento.generar();
        }
    }

    @PreUpdate
    protected void actualizarFechaModificacion() {
        this.fechaUltimaActualizacion = LocalDateTime.now();
    }

    public void cambiarEstado(EstadoOrden nuevoEstado, String observaciones) {
        if (nuevoEstado == null) {
            throw new IllegalArgumentException("El nuevo estado es obligatorio.");
        }
        if (this.estadoOrden != null) {
            verificarEditable();
            if (this.estadoOrden == nuevoEstado) {
                throw new TransicionInvalidaException("La orden ya se encuentra en estado " + nuevoEstado + ".");
            }
        }

        registrarHistorial(this.estadoOrden, nuevoEstado, observaciones);
        this.estadoOrden = nuevoEstado;
    }

    public void agregarObservacion(String observaciones) {
        if (observaciones == null || observaciones.isBlank()) {
            throw new IllegalArgumentException("Las observaciones son obligatorias.");
        }
        verificarEditable();
        registrarHistorial(this.estadoOrden, this.estadoOrden, observaciones.trim());
    }

    private void verificarEditable() {
        if (this.estadoOrden == EstadoOrden.ENTREGADO || this.estadoOrden == EstadoOrden.CANCELADO) {
            throw new TransicionInvalidaException(
                    "No se puede modificar una orden en estado " + this.estadoOrden + ".");
        }
    }

    private void registrarHistorial(EstadoOrden estadoAnterior, EstadoOrden estadoNuevo, String observaciones) {
        LocalDateTime ahora = LocalDateTime.now();
        HistorialEstado registro = new HistorialEstado(estadoAnterior, estadoNuevo, observaciones, ahora, this);
        this.historial.add(0, registro);
        this.fechaUltimaActualizacion = ahora;
    }
}