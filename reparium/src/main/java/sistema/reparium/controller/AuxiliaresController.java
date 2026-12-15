package sistema.reparium.controller;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import sistema.reparium.model.Cliente;
import sistema.reparium.model.Tecnico;
import sistema.reparium.repository.IClienteRepository;
import sistema.reparium.repository.IOrdenTrabajoRepository;
import sistema.reparium.repository.ITecnicoRepository;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class AuxiliaresController {

    private final IClienteRepository clienteRepository;
    private final ITecnicoRepository tecnicoRepository;
    private final IOrdenTrabajoRepository ordenRepository;

    public AuxiliaresController(IClienteRepository clienteRepository,
                                ITecnicoRepository tecnicoRepository,
                                IOrdenTrabajoRepository ordenRepository) {
        this.clienteRepository = clienteRepository;
        this.tecnicoRepository = tecnicoRepository;
        this.ordenRepository = ordenRepository;
    }

    @GetMapping("/clientes")
    public List<Cliente> listarClientes() {
        return clienteRepository.findAll();
    }

    @GetMapping("/clientes/{id}")
    public ResponseEntity<?> buscarCliente(@PathVariable Long id) {
        return clienteRepository.findById(id)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> error(HttpStatus.NOT_FOUND, "Cliente no encontrado: " + id));
    }

    @PostMapping("/clientes")
    public ResponseEntity<?> crearCliente(@RequestBody Cliente cliente) {
        if (cliente.getNombre() == null || cliente.getNombre().isBlank()) {
            return error(HttpStatus.BAD_REQUEST, "El nombre del cliente es obligatorio.");
        }
        cliente.setId(null);
        cliente.setNombre(cliente.getNombre().trim());
        return ResponseEntity.status(HttpStatus.CREATED).body(clienteRepository.save(cliente));
    }

    @PutMapping("/clientes/{id}")
    public ResponseEntity<?> actualizarCliente(@PathVariable Long id, @RequestBody Cliente datos) {
        if (datos.getNombre() == null || datos.getNombre().isBlank()) {
            return error(HttpStatus.BAD_REQUEST, "El nombre del cliente es obligatorio.");
        }
        Optional<Cliente> existente = clienteRepository.findById(id);
        if (existente.isEmpty()) {
            return error(HttpStatus.NOT_FOUND, "Cliente no encontrado: " + id);
        }
        Cliente cliente = existente.get();
        cliente.setNombre(datos.getNombre().trim());
        cliente.setTelefono(datos.getTelefono());
        cliente.setEmail(datos.getEmail());
        return ResponseEntity.ok(clienteRepository.save(cliente));
    }

    @DeleteMapping("/clientes/{id}")
    public ResponseEntity<?> eliminarCliente(@PathVariable Long id) {
        Optional<Cliente> existente = clienteRepository.findById(id);
        if (existente.isEmpty()) {
            return error(HttpStatus.NOT_FOUND, "Cliente no encontrado: " + id);
        }
        if (ordenRepository.existsByClienteId(id)) {
            return error(HttpStatus.CONFLICT, "No se puede eliminar un cliente con órdenes registradas.");
        }
        clienteRepository.delete(existente.get());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/tecnicos")
    public List<Tecnico> listarTecnicos() {
        return tecnicoRepository.findAll();
    }

    @GetMapping("/tecnicos/{id}")
    public ResponseEntity<?> buscarTecnico(@PathVariable Long id) {
        return tecnicoRepository.findById(id)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> error(HttpStatus.NOT_FOUND, "Técnico no encontrado: " + id));
    }

    @PostMapping("/tecnicos")
    public ResponseEntity<?> crearTecnico(@RequestBody Tecnico tecnico) {
        if (tecnico.getNombre() == null || tecnico.getNombre().isBlank()) {
            return error(HttpStatus.BAD_REQUEST, "El nombre del técnico es obligatorio.");
        }
        tecnico.setId(null);
        tecnico.setNombre(tecnico.getNombre().trim());
        return ResponseEntity.status(HttpStatus.CREATED).body(tecnicoRepository.save(tecnico));
    }

    @PutMapping("/tecnicos/{id}")
    public ResponseEntity<?> actualizarTecnico(@PathVariable Long id, @RequestBody Tecnico datos) {
        if (datos.getNombre() == null || datos.getNombre().isBlank()) {
            return error(HttpStatus.BAD_REQUEST, "El nombre del técnico es obligatorio.");
        }
        Optional<Tecnico> existente = tecnicoRepository.findById(id);
        if (existente.isEmpty()) {
            return error(HttpStatus.NOT_FOUND, "Técnico no encontrado: " + id);
        }
        Tecnico tecnico = existente.get();
        tecnico.setNombre(datos.getNombre().trim());
        tecnico.setEspecialidad(datos.getEspecialidad());
        return ResponseEntity.ok(tecnicoRepository.save(tecnico));
    }

    @DeleteMapping("/tecnicos/{id}")
    public ResponseEntity<?> eliminarTecnico(@PathVariable Long id) {
        Optional<Tecnico> existente = tecnicoRepository.findById(id);
        if (existente.isEmpty()) {
            return error(HttpStatus.NOT_FOUND, "Técnico no encontrado: " + id);
        }
        if (ordenRepository.existsByTecnicoId(id)) {
            return error(HttpStatus.CONFLICT, "No se puede eliminar un técnico asignado a órdenes.");
        }
        tecnicoRepository.delete(existente.get());
        return ResponseEntity.noContent().build();
    }

    private ResponseEntity<Map<String, String>> error(HttpStatus status, String mensaje) {
        return ResponseEntity.status(status).body(Map.of("error", mensaje));
    }
}
