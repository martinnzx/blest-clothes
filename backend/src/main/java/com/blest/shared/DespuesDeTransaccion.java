package com.blest.shared;

import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * Deja anotada una acción para cuando termine la transacción actual. Sirve para lo que vive FUERA de
 * la base, como los archivos de las fotos, que un rollback no puede deshacer:
 * - borrar un archivo recién cuando el cambio en la base quedó confirmado (si no, una imagen rota);
 * - borrar los archivos recién subidos si la base no llegó a guardar su fila (compensación).
 *
 * Es un bean, y no llamadas sueltas a TransactionSynchronizationManager, para poder reemplazarlo
 * por un doble en los tests unitarios, que no tienen transacción.
 */
@Component
public class DespuesDeTransaccion {

    /** Corre la acción solo si la transacción hace commit. Si hace rollback, no la corre. */
    public void alConfirmar(Runnable accion) {
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                accion.run();
            }
        });
    }

    /** Corre la acción solo si la transacción NO termina bien (rollback o error al confirmar). */
    public void alDeshacer(Runnable accion) {
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int estado) {
                if (estado != STATUS_COMMITTED) {
                    accion.run();
                }
            }
        });
    }
}
