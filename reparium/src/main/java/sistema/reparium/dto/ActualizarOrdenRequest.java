package sistema.reparium.dto;

import sistema.reparium.enums.EstadoOrden;

public record ActualizarOrdenRequest(
        String dispositivo,
        String problemaReportado,
        Long tecnicoId,
        EstadoOrden nuevoEstado,
        String observaciones
) {}