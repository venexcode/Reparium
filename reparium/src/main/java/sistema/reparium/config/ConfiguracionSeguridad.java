package sistema.reparium.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;

@Configuration
public class ConfiguracionSeguridad {

    @Bean
    SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .csrf(csrf -> csrf.ignoringRequestMatchers("/api/pruebas/**"))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/", "/seguimiento", "/css/**", "/js/**", "/img/**", "/api/pruebas/**").permitAll()
                .anyRequest().authenticated())
            .exceptionHandling(ex -> ex.defaultAuthenticationEntryPointFor(
                new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED),
                request -> request.getRequestURI().startsWith("/api/")))
            .formLogin(form -> form
                .loginPage("/")
                .loginProcessingUrl("/login")
                .failureUrl("/?error#login")
                .defaultSuccessUrl("/panel", true))
            .logout(logout -> logout
                .logoutSuccessUrl("/?logout#login"));
        return http.build();
    }
}
