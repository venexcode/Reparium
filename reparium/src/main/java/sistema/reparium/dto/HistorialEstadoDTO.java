package sistema.reparium.dto;

import java.time.LocalDateTime;
import sistema.reparium.enums.EstadoOrden;

public record HistorialEstadoDTO(
        Long id,
        EstadoOrden estadoAnterior,
        String estadoAnteriorEtiqueta,
        EstadoOrden estadoNuevo,
        String estadoNuevoEtiqueta,
        String observaciones,
        LocalDateTime fechaCambio
) {}