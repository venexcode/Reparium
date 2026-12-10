package sistema.reparium.dto;

public record CrearOrdenRequest(
        String dispositivo,
        String problemaReportado,
        Long clienteId,
        Long tecnicoId
) {}