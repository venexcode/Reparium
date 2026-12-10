package sistema.reparium.controller;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import sistema.reparium.model.Cliente;
import sistema.reparium.model.Tecnico;
import sistema.reparium.repository.IClienteRepository;
import sistema.reparium.repository.ITecnicoRepository;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class AuxiliaresController {

    private final IClienteRepository clienteRepository;
    private final ITecnicoRepository tecnicoRepository;

    public AuxiliaresController(IClienteRepository clienteRepository, ITecnicoRepository tecnicoRepository) {
        this.clienteRepository = clienteRepository;
        this.tecnicoRepository = tecnicoRepository;
    }

    @GetMapping("/clientes")
    public List<Cliente> listarClientes() {
        return clienteRepository.findAll();
    }

    @PostMapping("/clientes")
    public ResponseEntity<Cliente> crearCliente(@RequestBody Cliente cliente) {
        return ResponseEntity.status(HttpStatus.CREATED).body(clienteRepository.save(cliente));
    }

    @GetMapping("/tecnicos")
    public List<Tecnico> listarTecnicos() {
        return tecnicoRepository.findAll();
    }

    @PostMapping("/tecnicos")
    public ResponseEntity<Tecnico> crearTecnico(@RequestBody Tecnico tecnico) {
        return ResponseEntity.status(HttpStatus.CREATED).body(tecnicoRepository.save(tecnico));
    }
}