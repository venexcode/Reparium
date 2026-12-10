package sistema.reparium.service;

import java.util.List;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import sistema.reparium.dto.ActualizarOrdenRequest;
import sistema.reparium.dto.CrearOrdenRequest;
import sistema.reparium.dto.HistorialEstadoDTO;
import sistema.reparium.dto.OrdenTrabajoDTO;
import sistema.reparium.enums.EstadoOrden;
import sistema.reparium.exception.OrdenNoEncontradaException;
import sistema.reparium.exception.TransicionInvalidaException;
import sistema.reparium.model.Cliente;
import sistema.reparium.model.OrdenTrabajo;
import sistema.reparium.model.Tecnico;
import sistema.reparium.repository.IClienteRepository;
import sistema.reparium.repository.IOrdenTrabajoRepository;
import sistema.reparium.repository.ITecnicoRepository;
import sistema.reparium.util.GeneradorCodigoSeguimiento;

@Service
@Transactional
public class OrdenTrabajoServiceImpl implements OrdenTrabajoService {

    private final IOrdenTrabajoRepository ordenRepository;
    private final IClienteRepository clienteRepository;
    private final ITecnicoRepository tecnicoRepository;

    public OrdenTrabajoServiceImpl(IOrdenTrabajoRepository ordenRepository,
                                   IClienteRepository clienteRepository,
                                   ITecnicoRepository tecnicoRepository) {
        this.ordenRepository = ordenRepository;
        this.clienteRepository = clienteRepository;
        this.tecnicoRepository = tecnicoRepository;
    }

    @Override
    public OrdenTrabajoDTO crearOrdenTrabajo(CrearOrdenRequest request) {
        if (request.dispositivo() == null || request.dispositivo().isBlank()) {
            throw new IllegalArgumentException("El dispositivo es obligatorio.");
        }
        if (request.problemaReportado() == null || request.problemaReportado().isBlank()) {
            throw new IllegalArgumentException("El problema reportado es obligatorio.");
        }

        Cliente cliente = clienteRepository.findById(request.clienteId())
                .orElseThrow(() -> new RuntimeException("Cliente no encontrado: " + request.clienteId()));

        Tecnico tecnico = null;
        if (request.tecnicoId() != null) {
            tecnico = tecnicoRepository.findById(request.tecnicoId())
                    .orElseThrow(() -> new RuntimeException("Técnico no encontrado: " + request.tecnicoId()));
        }

        OrdenTrabajo orden = new OrdenTrabajo();
        orden.setCodigoSeguimiento(generarCodigoUnico());
        orden.setDispositivo(request.dispositivo().trim());
        orden.setProblemaReportado(request.problemaReportado().trim());
        orden.setCliente(cliente);
        orden.setTecnico(tecnico);
        orden.cambiarEstado(EstadoOrden.RECIBIDO, "Ingreso inicial del equipo al taller");

        return toDTO(ordenRepository.save(orden));
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrdenTrabajoDTO> listarTodas() {
        return ordenRepository.findAll().stream().map(this::toDTO).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrdenTrabajoDTO> listarPorEstado(EstadoOrden estado) {
        return ordenRepository.findByEstadoOrden(estado).stream().map(this::toDTO).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public OrdenTrabajoDTO buscarPorId(Long id) {
        return toDTO(obtenerEntidadPorId(id));
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<OrdenTrabajoDTO> buscarPorCodigo(String codigoSeguimiento) {
        if (codigoSeguimiento == null || codigoSeguimiento.isBlank()) {
            return Optional.empty();
        }
        String normalizado = codigoSeguimiento.trim().toUpperCase();
        return ordenRepository.findByCodigoSeguimiento(normalizado)
                .map(this::toDTO);
    }

    @Override
    public OrdenTrabajoDTO actualizarOrden(Long id, ActualizarOrdenRequest request) {
        OrdenTrabajo orden = obtenerEntidadPorId(id);

        if (orden.getEstadoOrden() == EstadoOrden.ENTREGADO || orden.getEstadoOrden() == EstadoOrden.CANCELADO) {
            throw new TransicionInvalidaException(
                    "No se puede modificar una orden en estado " + orden.getEstadoOrden() + ".");
        }

        if (request.dispositivo() != null && !request.dispositivo().isBlank()) {
            orden.setDispositivo(request.dispositivo().trim());
        }
        if (request.problemaReportado() != null && !request.problemaReportado().isBlank()) {
            orden.setProblemaReportado(request.problemaReportado().trim());
        }
        if (request.tecnicoId() != null) {
            Tecnico tecnico = tecnicoRepository.findById(request.tecnicoId())
                    .orElseThrow(() -> new RuntimeException("Técnico no encontrado: " + request.tecnicoId()));
            orden.setTecnico(tecnico);
        }
        boolean tieneObservaciones = request.observaciones() != null && !request.observaciones().isBlank();
        String observaciones = tieneObservaciones ? request.observaciones().trim() : null;

        if (request.nuevoEstado() != null && request.nuevoEstado() != orden.getEstadoOrden()) {
            orden.cambiarEstado(request.nuevoEstado(), observaciones);
        } else if (tieneObservaciones) {
            orden.agregarObservacion(observaciones);
        } else if (request.nuevoEstado() != null) {
            orden.cambiarEstado(request.nuevoEstado(), null);
        }

        return toDTO(ordenRepository.saveAndFlush(orden));
    }

    @Override
    public void eliminarOrden(Long id) {
        OrdenTrabajo orden = obtenerEntidadPorId(id);
        if (orden.getEstadoOrden() == EstadoOrden.ENTREGADO) {
            throw new TransicionInvalidaException("No se puede eliminar una orden ya entregada.");
        }
        ordenRepository.delete(orden);
    }

    private OrdenTrabajo obtenerEntidadPorId(Long id) {
        return ordenRepository.findById(id)
                .orElseThrow(() -> new OrdenNoEncontradaException(id));
    }

    private String generarCodigoUnico() {
        String codigo;
        do {
            codigo = GeneradorCodigoSeguimiento.generar();
        } while (ordenRepository.findByCodigoSeguimiento(codigo).isPresent());
        return codigo;
    }

    private OrdenTrabajoDTO toDTO(OrdenTrabajo orden) {
        List<HistorialEstadoDTO> historialDTO = orden.getHistorial().stream()
                .map(h -> new HistorialEstadoDTO(
                        h.getId(),
                        h.getEstadoAnterior(),
                        h.getEstadoAnterior() != null ? h.getEstadoAnterior().getEtiqueta() : "Inicio",
                        h.getEstadoNuevo(),
                        h.getEstadoNuevo().getEtiqueta(),
                        h.getObservaciones(),
                        h.getFechaCambio()
                ))
                .toList();

        return new OrdenTrabajoDTO(
                orden.getId(),
                orden.getCodigoSeguimiento(),
                orden.getEstadoOrden(),
                orden.getEstadoOrden().getEtiqueta(),
                orden.getEstadoOrden().getDescripcion(),
                orden.getDispositivo(),
                orden.getProblemaReportado(),
                orden.getFechaCreacion(),
                orden.getFechaUltimaActualizacion(),
                orden.getCliente() != null ? orden.getCliente().getId() : null,
                orden.getCliente() != null ? orden.getCliente().getNombre() : null,
                orden.getCliente() != null ? orden.getCliente().getTelefono() : null,
                orden.getTecnico() != null ? orden.getTecnico().getId() : null,
                orden.getTecnico() != null ? orden.getTecnico().getNombre() : "Sin asignar",
                historialDTO
        );
    }
}