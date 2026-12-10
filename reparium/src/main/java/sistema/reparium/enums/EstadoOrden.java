package sistema.reparium.enums;

public enum EstadoOrden {
    RECIBIDO("Recibido", "El equipo fue recibido en el taller"),
    EN_DIAGNOSTICO("En diagnóstico", "El equipo está siendo evaluado"),
    EN_REPARACION("En reparación", "El equipo está siendo reparado"),
    LISTO_PARA_RETIRAR("Listo para retirar", "El equipo está listo para ser retirado"),
    ENTREGADO("Entregado", "El equipo fue entregado al cliente"),
    CANCELADO("Cancelado", "La orden fue cancelada");

    private final String etiqueta;
    private final String descripcion;

    EstadoOrden(String etiqueta, String descripcion) {
        this.etiqueta = etiqueta;
        this.descripcion = descripcion;
    }

    public String getEtiqueta() {
        return etiqueta;
    }

    public String getDescripcion() {
        return descripcion;
    }
}
