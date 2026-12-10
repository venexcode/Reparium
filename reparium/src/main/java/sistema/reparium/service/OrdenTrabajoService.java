package sistema.reparium.service;

import java.util.List;
import java.util.Optional;

import sistema.reparium.dto.ActualizarOrdenRequest;
import sistema.reparium.dto.CrearOrdenRequest;
import sistema.reparium.dto.OrdenTrabajoDTO;
import sistema.reparium.enums.EstadoOrden;

public interface OrdenTrabajoService {

    OrdenTrabajoDTO crearOrdenTrabajo(CrearOrdenRequest request);

    List<OrdenTrabajoDTO> listarTodas();

    List<OrdenTrabajoDTO> listarPorEstado(EstadoOrden estado);

    OrdenTrabajoDTO buscarPorId(Long id);

    Optional<OrdenTrabajoDTO> buscarPorCodigo(String codigoSeguimiento);

    OrdenTrabajoDTO actualizarOrden(Long id, ActualizarOrdenRequest request);

    void eliminarOrden(Long id);
}