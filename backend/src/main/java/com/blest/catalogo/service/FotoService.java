package com.blest.catalogo.service;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.time.Clock;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.blest.catalogo.domain.FotoPrenda;
import com.blest.catalogo.domain.Prenda;
import com.blest.catalogo.dto.FotoResponse;
import com.blest.catalogo.dto.OrdenFotosRequest;
import com.blest.catalogo.foto.FotoStorage;
import com.blest.catalogo.foto.FotoUrls;
import com.blest.catalogo.foto.ProcesadorImagen;
import com.blest.catalogo.foto.ProcesadorImagen.ImagenProcesada;
import com.blest.catalogo.repository.PrendaRepository;
import com.blest.shared.ConflictoException;
import com.blest.shared.DatosInvalidosException;
import com.blest.shared.DespuesDeTransaccion;
import com.blest.shared.RecursoNoEncontradoException;

/**
 * Las fotos de una prenda (HU-002.6): subir, reordenar y borrar.
 *
 * Cada foto vive en dos lugares: la fila en la base y sus 3 archivos en FotoStorage. La base se puede
 * deshacer con un rollback, los archivos no. Por eso el orden de las cosas importa:
 * - al subir, primero los archivos y después la fila; si la fila no llega a guardarse, se borran los
 *   archivos (compensación);
 * - al borrar, primero la fila y los archivos recién después del commit.
 * Así, ante una falla, como mucho queda un archivo huérfano en el disco, nunca una foto rota en la pantalla.
 */
@Service
public class FotoService {

    static final int MAX_FOTOS = 8;
    static final String LIMITE_ALCANZADO = "La prenda ya tiene 8 fotos, el máximo. Borrá una para agregar otra.";
    static final String ARCHIVO_VACIO = "El archivo está vacío.";
    static final String ULTIMA_FOTO = "Es la última foto de una prenda activa. Desactivá la prenda primero.";
    static final String LISTA_DESACTUALIZADA = "La lista de fotos cambió. Recargá la pantalla y probá de nuevo.";

    private final PrendaRepository prendaRepository;
    private final FotoStorage storage;
    private final ProcesadorImagen procesador;
    private final DespuesDeTransaccion despues;
    private final Clock clock;

    public FotoService(PrendaRepository prendaRepository, FotoStorage storage, ProcesadorImagen procesador,
            DespuesDeTransaccion despues, Clock clock) {
        this.prendaRepository = prendaRepository;
        this.storage = storage;
        this.procesador = procesador;
        this.despues = despues;
        this.clock = clock;
    }

    /** Sube una foto al final de la lista (CA-17 a CA-19 y CA-22). */
    @Transactional
    public FotoResponse subir(Long prendaId, MultipartFile archivo) {
        Prenda prenda = buscar(prendaId);
        if (prenda.getFotos().size() >= MAX_FOTOS) {
            throw new ConflictoException(LIMITE_ALCANZADO); // antes de procesar: no gasta tiempo en vano
        }
        if (archivo.isEmpty()) {
            throw new DatosInvalidosException(ARCHIVO_VACIO);
        }
        ImagenProcesada imagen = procesador.procesar(bytes(archivo)); // 400 si no es una imagen válida

        String clave = UUID.randomUUID().toString();
        despues.alDeshacer(() -> borrarArchivos(clave)); // compensación: se anota ANTES de escribir
        storage.guardar(FotoUrls.archivoGrande(clave), imagen.grande());
        storage.guardar(FotoUrls.archivoMediana(clave), imagen.mediana());
        storage.guardar(FotoUrls.archivoMiniatura(clave), imagen.miniatura());

        int orden = prenda.getFotos().stream().mapToInt(FotoPrenda::getOrden).max().orElse(0) + 1;
        FotoPrenda foto = new FotoPrenda(clave, orden);
        prenda.agregarFoto(foto);
        prenda.registrarCambio(clock.instant());
        prendaRepository.flush(); // si la fila falla, falla acá adentro y se dispara la compensación
        return FotoResponse.de(foto);
    }

    /**
     * Reordena todas las fotos (CA-20): la primera de la lista pasa a ser la portada.
     * Igual que los talles: la lista tiene que traer todas las fotos de la prenda, una vez cada una.
     */
    @Transactional
    public List<FotoResponse> reordenar(Long prendaId, OrdenFotosRequest request) {
        Prenda prenda = buscar(prendaId);
        List<Long> ids = request.ids();
        Map<Long, FotoPrenda> fotos = prenda.getFotos().stream()
                .collect(Collectors.toMap(FotoPrenda::getId, Function.identity()));

        boolean sinRepetidos = new HashSet<>(ids).size() == ids.size();
        if (!sinRepetidos || ids.size() != fotos.size() || !fotos.keySet().containsAll(ids)) {
            throw new ConflictoException(LISTA_DESACTUALIZADA);
        }
        for (int i = 0; i < ids.size(); i++) {
            fotos.get(ids.get(i)).cambiarOrden(i + 1);
        }
        prenda.registrarCambio(clock.instant()); // la portada puede haber cambiado
        return enOrden(prenda);
    }

    /**
     * Borra una foto (CA-21): la fila ahora y los archivos después del commit. Las que quedan se
     * renumeran 1, 2, 3... para que la portada siga siendo la de orden 1.
     * Una prenda activa necesita al menos 1 foto, así que la última no se puede borrar (CA-25).
     */
    @Transactional
    public void borrar(Long prendaId, Long fotoId) {
        Prenda prenda = buscar(prendaId);
        FotoPrenda foto = prenda.getFotos().stream()
                .filter(f -> f.getId().equals(fotoId))
                .findFirst()
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe la foto"));
        if (prenda.isActiva() && prenda.getFotos().size() == 1) {
            throw new ConflictoException(ULTIMA_FOTO);
        }

        prenda.quitarFoto(foto); // orphanRemoval: se borra la fila
        List<FotoPrenda> restantes = prenda.getFotos().stream()
                .sorted(Comparator.comparingInt(FotoPrenda::getOrden))
                .toList();
        for (int i = 0; i < restantes.size(); i++) {
            restantes.get(i).cambiarOrden(i + 1);
        }
        prenda.registrarCambio(clock.instant());

        String clave = foto.getClave();
        despues.alConfirmar(() -> borrarArchivos(clave));
    }

    /** Borra los 3 archivos de una foto. También lo usa el borrado de una prenda (PrendaService). */
    void borrarArchivos(String clave) {
        storage.borrar(FotoUrls.archivoGrande(clave));
        storage.borrar(FotoUrls.archivoMediana(clave));
        storage.borrar(FotoUrls.archivoMiniatura(clave));
    }

    /** Bloquea la prenda antes de traerla: ver PrendaRepository.bloquear (dos subidas a la vez). */
    private Prenda buscar(Long prendaId) {
        prendaRepository.bloquear(prendaId);
        return prendaRepository.findDetalleById(prendaId)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe la prenda"));
    }

    private static List<FotoResponse> enOrden(Prenda prenda) {
        return prenda.getFotos().stream()
                .sorted(Comparator.comparingInt(FotoPrenda::getOrden))
                .map(FotoResponse::de)
                .toList();
    }

    private static byte[] bytes(MultipartFile archivo) {
        try {
            return archivo.getBytes();
        } catch (IOException e) {
            throw new UncheckedIOException("No se pudo leer el archivo subido", e);
        }
    }
}
