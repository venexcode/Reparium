package sistema.reparium.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import sistema.reparium.enums.EstadoOrden;
import sistema.reparium.model.OrdenTrabajo;

@Repository
public interface IOrdenTrabajoRepository extends JpaRepository<OrdenTrabajo, Long> {

    Optional<OrdenTrabajo> findByCodigoSeguimiento(String codigoSeguimiento);

    List<OrdenTrabajo> findByEstadoOrden(EstadoOrden estadoOrden);

    boolean existsByClienteId(Long clienteId);

    boolean existsByTecnicoId(Long tecnicoId);
}