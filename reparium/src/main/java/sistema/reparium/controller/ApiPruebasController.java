package sistema.reparium.controller;

import java.util.Arrays;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import sistema.reparium.dto.ActualizarOrdenRequest;
import sistema.reparium.dto.CrearOrdenRequest;
import sistema.reparium.dto.OrdenTrabajoDTO;
import sistema.reparium.enums.EstadoOrden;
import sistema.reparium.exception.OrdenNoEncontradaException;
import sistema.reparium.exception.TransicionInvalidaException;
import sistema.reparium.model.Cliente;
import sistema.reparium.model.Tecnico;
import sistema.reparium.repository.IClienteRepository;
import sistema.reparium.repository.ITecnicoRepository;
import sistema.reparium.service.OrdenTrabajoService;

@RestController
@RequestMapping("/api/pruebas")
@CrossOrigin(origins = "*")
public class ApiPruebasController {

    private final OrdenTrabajoService ordenService;
    private final IClienteRepository clienteRepository;
    private final ITecnicoRepository tecnicoRepository;

    public ApiPruebasController(OrdenTrabajoService ordenService,
                                IClienteRepository clienteRepository,
                                ITecnicoRepository tecnicoRepository) {
        this.ordenService = ordenService;
        this.clienteRepository = clienteRepository;
        this.tecnicoRepository = tecnicoRepository;
    }

    @GetMapping("/auth/csrf")
    public Map<String, String> csrf(CsrfToken csrfToken) {
        if (csrfToken == null) {
            return Map.of();
        }
        return Map.of(
                "token", csrfToken.getToken(),
                "parameterName", csrfToken.getParameterName(),
                "headerName", csrfToken.getHeaderName()
        );
    }

    @GetMapping("/auth/estado")
    public Map<String, Object> estadoAuth(Authentication auth) {
        boolean autenticado = auth != null
                && auth.isAuthenticated()
                && !(auth instanceof AnonymousAuthenticationToken);
        return Map.of(
                "autenticado", autenticado,
                "usuario", autenticado ? auth.getName() : ""
        );
    }

    @GetMapping("/resumen")
    public Map<String, Object> resumen() {
        List<Map<String, String>> estados = Arrays.stream(EstadoOrden.values())
                .map(e -> Map.of("codigo", e.name(), "etiqueta", e.getEtiqueta(), "descripcion", e.getDescripcion()))
                .toList();

        return Map.of(
                "totalClientes", clienteRepository.count(),
                "totalTecnicos", tecnicoRepository.count(),
                "totalOrdenes", ordenService.listarTodas().size(),
                "estados", estados
        );
    }

    @GetMapping("/clientes")
    public List<Cliente> listarClientes() {
        return clienteRepository.findAll();
    }

    @GetMapping("/clientes/{id}")
    public ResponseEntity<?> buscarClientePorId(@PathVariable Long id) {
        return clienteRepository.findById(id)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> error(HttpStatus.NOT_FOUND, "Cliente no encontrado: " + id));
    }

    @PostMapping("/clientes")
    public ResponseEntity<?> crearCliente(@RequestBody Cliente cliente) {
        if (cliente.getNombre() == null || cliente.getNombre().isBlank()) {
            return error(HttpStatus.BAD_REQUEST, "El nombre del cliente es obligatorio.");
        }
        cliente.setNombre(cliente.getNombre().trim());
        return ResponseEntity.status(HttpStatus.CREATED).body(clienteRepository.save(cliente));
    }

    @GetMapping("/tecnicos")
    public List<Tecnico> listarTecnicos() {
        return tecnicoRepository.findAll();
    }

    @GetMapping("/tecnicos/{id}")
    public ResponseEntity<?> buscarTecnicoPorId(@PathVariable Long id) {
        return tecnicoRepository.findById(id)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> error(HttpStatus.NOT_FOUND, "Técnico no encontrado: " + id));
    }

    @PostMapping("/tecnicos")
    public ResponseEntity<?> crearTecnico(@RequestBody Tecnico tecnico) {
        if (tecnico.getNombre() == null || tecnico.getNombre().isBlank()) {
            return error(HttpStatus.BAD_REQUEST, "El nombre del técnico es obligatorio.");
        }
        tecnico.setNombre(tecnico.getNombre().trim());
        return ResponseEntity.status(HttpStatus.CREATED).body(tecnicoRepository.save(tecnico));
    }

    @GetMapping("/ordenes")
    public List<OrdenTrabajoDTO> listarOrdenes() {
        return ordenService.listarTodas();
    }

    @GetMapping("/ordenes/{id}")
    public OrdenTrabajoDTO buscarOrdenPorId(@PathVariable Long id) {
        return ordenService.buscarPorId(id);
    }

    @GetMapping("/ordenes/seguimiento/{codigo}")
    public ResponseEntity<?> buscarPorCodigo(@PathVariable String codigo) {
        String normalizado = codigo != null ? codigo.trim().toUpperCase() : "";
        return ordenService.buscarPorCodigo(normalizado)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> error(HttpStatus.NOT_FOUND, "No existe una orden con el código: " + normalizado));
    }

    @GetMapping("/ordenes/estado/{estado}")
    public List<OrdenTrabajoDTO> listarPorEstado(@PathVariable EstadoOrden estado) {
        return ordenService.listarPorEstado(estado);
    }

    @PostMapping("/ordenes")
    public ResponseEntity<OrdenTrabajoDTO> crearOrden(@RequestBody CrearOrdenRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ordenService.crearOrdenTrabajo(request));
    }

    @PutMapping("/ordenes/{id}")
    public OrdenTrabajoDTO actualizarOrden(@PathVariable Long id, @RequestBody ActualizarOrdenRequest request) {
        return ordenService.actualizarOrden(id, request);
    }

    @DeleteMapping("/ordenes/{id}")
    public ResponseEntity<Void> eliminarOrden(@PathVariable Long id) {
        ordenService.eliminarOrden(id);
        return ResponseEntity.noContent().build();
    }

    @ExceptionHandler(OrdenNoEncontradaException.class)
    public ResponseEntity<Map<String, String>> handleNoEncontrada(OrdenNoEncontradaException e) {
        return error(HttpStatus.NOT_FOUND, e.getMessage());
    }

    @ExceptionHandler(TransicionInvalidaException.class)
    public ResponseEntity<Map<String, String>> handleTransicionInvalida(TransicionInvalidaException e) {
        return error(HttpStatus.CONFLICT, e.getMessage());
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<Map<String, String>> handleTipoInvalido(MethodArgumentTypeMismatchException e) {
        return error(HttpStatus.BAD_REQUEST, "Parámetro inválido: " + e.getName());
    }

    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<Map<String, String>> handleRuntime(RuntimeException e) {
        return error(HttpStatus.BAD_REQUEST, e.getMessage());
    }

    private ResponseEntity<Map<String, String>> error(HttpStatus status, String mensaje) {
        return ResponseEntity.status(status).body(Map.of("error", mensaje));
    }
}
