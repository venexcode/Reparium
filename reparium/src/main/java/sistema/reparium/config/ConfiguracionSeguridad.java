package sistema.reparium.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;

@Configuration 
public class ConfiguracionSeguridad {

    @Bean
    SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/", "/seguimiento", "/css/**", "/js/**", "/img/**").permitAll()
                .anyRequest().authenticated())
            .formLogin(form -> form
                .loginPage("/")
                .loginProcessingUrl("/login")
                // El fragmento reabre la card, que solo se muestra con :target
                .failureUrl("/?error#login")
                .defaultSuccessUrl("/panel", true))
            .logout(logout -> logout
                .logoutSuccessUrl("/?logout#login"));
        return http.build();
    }
}
