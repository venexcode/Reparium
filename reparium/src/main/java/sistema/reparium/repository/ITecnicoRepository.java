package sistema.reparium.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import sistema.reparium.model.Tecnico;

@Repository
public interface ITecnicoRepository extends JpaRepository<Tecnico, Long> {
}