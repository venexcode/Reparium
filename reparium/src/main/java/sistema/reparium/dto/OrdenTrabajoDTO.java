package sistema.reparium.dto;

import java.time.LocalDateTime;
import java.util.List;
import sistema.reparium.enums.EstadoOrden;

public record OrdenTrabajoDTO(
        Long id,
        String codigoSeguimiento,
        EstadoOrden estadoOrden,
        String estadoEtiqueta,
        String estadoDescripcion,
        String dispositivo,
        String problemaReportado,
        LocalDateTime fechaCreacion,
        LocalDateTime fechaUltimaActualizacion,
        Long clienteId,
        String clienteNombre,
        String clienteTelefono,
        Long tecnicoId,
        String tecnicoNombre,
        List<HistorialEstadoDTO> historial
) {}