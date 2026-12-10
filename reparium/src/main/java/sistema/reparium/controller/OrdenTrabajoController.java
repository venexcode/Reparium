package sistema.reparium.controller;

import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import sistema.reparium.dto.ActualizarOrdenRequest;
import sistema.reparium.dto.CrearOrdenRequest;
import sistema.reparium.dto.OrdenTrabajoDTO;
import sistema.reparium.enums.EstadoOrden;
import sistema.reparium.exception.OrdenNoEncontradaException;
import sistema.reparium.exception.TransicionInvalidaException;
import sistema.reparium.service.OrdenTrabajoService;

@RestController
@RequestMapping("/api/ordenes")
@CrossOrigin(origins = "*")
public class OrdenTrabajoController {

    private final OrdenTrabajoService ordenService;

    public OrdenTrabajoController(OrdenTrabajoService ordenService) {
        this.ordenService = ordenService;
    }

    @GetMapping
    public ResponseEntity<List<OrdenTrabajoDTO>> listarTodas() {
        return ResponseEntity.ok(ordenService.listarTodas());
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> buscarPorId(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(ordenService.buscarPorId(id));
        } catch (OrdenNoEncontradaException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/tracking/{codigo}")
    public ResponseEntity<?> buscarPorCodigo(@PathVariable String codigo) {
        return ordenService.buscarPorCodigo(codigo)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Map.of("error", "No existe una orden con el código: " + codigo.trim().toUpperCase())));
    }

    @GetMapping("/estado/{estado}")
    public ResponseEntity<List<OrdenTrabajoDTO>> listarPorEstado(@PathVariable EstadoOrden estado) {
        return ResponseEntity.ok(ordenService.listarPorEstado(estado));
    }

    @PostMapping
    public ResponseEntity<?> crear(@RequestBody CrearOrdenRequest request) {
        try {
            OrdenTrabajoDTO creada = ordenService.crearOrdenTrabajo(request);
            return ResponseEntity.status(HttpStatus.CREATED).body(creada);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> actualizar(@PathVariable Long id, @RequestBody ActualizarOrdenRequest request) {
        try {
            return ResponseEntity.ok(ordenService.actualizarOrden(id, request));
        } catch (OrdenNoEncontradaException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", e.getMessage()));
        } catch (TransicionInvalidaException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", e.getMessage()));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> eliminar(@PathVariable Long id) {
        try {
            ordenService.eliminarOrden(id);
            return ResponseEntity.noContent().build();
        } catch (OrdenNoEncontradaException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", e.getMessage()));
        } catch (TransicionInvalidaException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", e.getMessage()));
        }
    }
}