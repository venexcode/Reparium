package sistema.reparium.controller;

import java.util.Optional;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import sistema.reparium.dto.OrdenTrabajoDTO;
import sistema.reparium.service.OrdenTrabajoService;

@Controller
public class InicioController {

    private final OrdenTrabajoService ordenService;

    public InicioController(OrdenTrabajoService ordenService) {
        this.ordenService = ordenService;
    }

    @GetMapping("/")
    public String vistaReparium() {
        return "inicio";
    }

    @GetMapping("/seguimiento")
    public String consultarPorCodigo(
            @RequestParam(name = "codigo", required = false) String codigo,
            Model model) {
        String normalizado = codigo != null ? codigo.trim().toUpperCase() : "";
        model.addAttribute("codigo", normalizado);
        model.addAttribute("consultaActiva", true);

        if (normalizado.isEmpty()) {
            model.addAttribute("errorConsulta", "Ingresa un código de seguimiento.");
            return "inicio";
        }

        Optional<OrdenTrabajoDTO> orden = ordenService.buscarPorCodigo(normalizado);
        if (orden.isPresent()) {
            model.addAttribute("orden", orden.get());
        } else {
            model.addAttribute("errorConsulta", "No existe una orden con el código: " + normalizado);
        }
        return "inicio";
    }
}