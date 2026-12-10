package sistema.reparium.controller;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import java.security.Principal;

@Controller
public class PanelController {

    @GetMapping("/panel")
    public String panel(Principal principal, Model model) {
        model.addAttribute("usuario", principal.getName());
        return "panel";
    }
}
