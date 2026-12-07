package com.muv.backend.service;

import com.muv.backend.dto.VehicleRequest;
import com.muv.backend.dto.VehicleResponse;
import com.muv.backend.repository.AuthRepository;
import com.muv.backend.repository.PrestadorRepository;
import com.muv.backend.repository.VehicleRepository;
import java.io.ByteArrayInputStream;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Locale;
import javax.imageio.ImageIO;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
public class VehicleService {
    private final VehicleRepository vehicles;
    private final AuthRepository accounts;
    private final PrestadorRepository providers;

    public VehicleService(VehicleRepository vehicles, AuthRepository accounts, PrestadorRepository providers) {
        this.vehicles = vehicles;
        this.accounts = accounts;
        this.providers = providers;
    }

    public List<VehicleResponse> list(String email) {
        return vehicles.findAllByProvider(providerId(email));
    }

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public VehicleResponse get(String email, long id) {
        return withGallery(vehicles.findByIdAndProvider(id, providerId(email))
                .orElseThrow(VehicleService::notFound));
    }

    @Transactional
    public VehicleResponse create(String email, VehicleRequest request) {
        long providerId = providerId(email);
        VehicleValues values = values(request);
        List<Photo> gallery = decodeGallery(request.photos());
        Photo photo = request.photos() == null ? decodePhoto(request.photo()) : firstPhoto(gallery);
        VehicleResponse created;
        try {
            created = vehicles.insert(providerId, request, values.plate(), values.modality(),
                    values.passengerCapacity(), values.cargoCapacity(),
                    photo == null ? null : photo.bytes(), photo == null ? null : photo.contentType());
        } catch (DataIntegrityViolationException exception) {
            throw duplicatePlate(exception);
        }
        insertAdditionalPhotos(created.id(), gallery);
        return gallery.isEmpty() ? created : created.withPhotos(request.photos());
    }

    @Transactional
    public VehicleResponse update(String email, long id, VehicleRequest request) {
        long providerId = providerId(email);
        VehicleValues values = values(request);
        List<Photo> gallery = decodeGallery(request.photos());
        Photo photo = request.photos() == null ? decodePhoto(request.photo()) : firstPhoto(gallery);
        String currentModality = vehicles.findModalityByIdAndProvider(id, providerId)
                .orElseThrow(VehicleService::notFound);
        if ("AMBOS".equals(currentModality) && "carga".equals(request.type())) {
            values = new VehicleValues(values.plate(), "AMBOS", 0, values.cargoCapacity());
        }
        try {
            if (!vehicles.update(id, providerId, request, values.plate(), values.modality(),
                    values.passengerCapacity(), values.cargoCapacity(),
                    photo == null ? null : photo.bytes(), photo == null ? null : photo.contentType())) {
                throw notFound();
            }
        } catch (DataIntegrityViolationException exception) {
            throw duplicatePlate(exception);
        }
        if (request.photos() != null) {
            vehicles.clearAdditionalPhotos(id);
            insertAdditionalPhotos(id, gallery);
        }
        return get(email, id);
    }

    @Transactional
    public void deactivate(String email, long id) {
        long providerId = providerId(email);
        if (!vehicles.deactivate(id, providerId)) {
            throw notFound();
        }
    }

    private VehicleResponse withGallery(VehicleResponse vehicle) {
        var additional = vehicles.findAdditionalPhotos(vehicle.id());
        if (additional.isEmpty()) return vehicle;
        var photos = new ArrayList<String>();
        if (vehicle.photo() != null) photos.add(vehicle.photo());
        photos.addAll(additional);
        return vehicle.withPhotos(photos);
    }

    private static List<Photo> decodeGallery(List<String> photos) {
        if (photos == null) return List.of();
        if (photos.size() > 8) throw invalidPhoto("Adicione até 8 fotos.");
        return photos.stream().map(value -> {
            var photo = decodePhoto(value);
            if (photo == null) throw invalidPhoto("Arquivo de foto inválido.");
            return photo;
        }).toList();
    }

    private static Photo firstPhoto(List<Photo> photos) {
        return photos.isEmpty() ? null : photos.getFirst();
    }

    private void insertAdditionalPhotos(long id, List<Photo> photos) {
        for (int index = 1; index < photos.size(); index++) {
            var photo = photos.get(index);
            vehicles.insertAdditionalPhoto(id, index + 1, photo.bytes(), photo.contentType());
        }
    }

    private long providerId(String email) {
        long id = accounts.findAccount(AuthService.normalizeEmail(email))
                .map(AuthRepository.Account::id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                        "A conta autenticada não foi encontrada."));
        if (!providers.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "A gestão de veículos é exclusiva de prestadores.");
        }
        return id;
    }

    private static VehicleValues values(VehicleRequest request) {
        String plate = request.plate().replace("-", "").trim().toUpperCase(java.util.Locale.ROOT);
        if ("passageiros".equals(request.type())) {
            try {
                return new VehicleValues(plate, "PESSOA", request.capacity().intValueExact(), BigDecimal.ZERO);
            } catch (ArithmeticException exception) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "A capacidade de passageiros deve ser um número inteiro.");
            }
        }
        return new VehicleValues(plate, "ENCOMENDA", 0, request.capacity());
    }

    private static ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Veículo não encontrado.");
    }

    private static ResponseStatusException duplicatePlate(Exception cause) {
        return new ResponseStatusException(HttpStatus.CONFLICT,
                "Já existe um veículo cadastrado com essa placa.", cause);
    }

    private static Photo decodePhoto(String dataUri) {
        if (dataUri == null || dataUri.isBlank()) return null;
        try {
            String[] parts = dataUri.split(",", 2);
            if (parts.length != 2 || !parts[0].matches("data:image/(png|jpeg|gif);base64")) {
                throw invalidPhoto("Use uma foto PNG, JPEG ou GIF.");
            }
            byte[] bytes = Base64.getDecoder().decode(parts[1]);
            if (bytes.length > 1_048_576) throw invalidPhoto("A foto deve ter no máximo 1 MB.");
            String contentType = parts[0].substring(5, parts[0].indexOf(';'));
            try (var input = ImageIO.createImageInputStream(new ByteArrayInputStream(bytes))) {
                var readers = ImageIO.getImageReaders(input);
                if (!readers.hasNext()) throw invalidPhoto("Arquivo de foto inválido.");
                var reader = readers.next();
                try {
                    reader.setInput(input);
                    if (reader.getWidth(0) > 4096 || reader.getHeight(0) > 4096) {
                        throw invalidPhoto("A foto deve ter até 4096 pixels por dimensão.");
                    }
                    String format = reader.getFormatName().toLowerCase(Locale.ROOT);
                    if (!contentType.equals("image/" + format)) {
                        throw invalidPhoto("O formato da foto não corresponde ao arquivo.");
                    }
                    if (reader.read(0) == null) throw invalidPhoto("Arquivo de foto inválido.");
                } finally {
                    reader.dispose();
                }
            }
            return new Photo(bytes, contentType);
        } catch (ResponseStatusException exception) {
            throw exception;
        } catch (Exception exception) {
            throw invalidPhoto("Arquivo de foto inválido.");
        }
    }

    private static ResponseStatusException invalidPhoto(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private record Photo(byte[] bytes, String contentType) {}

    private record VehicleValues(String plate, String modality, int passengerCapacity,
            BigDecimal cargoCapacity) {}
}
