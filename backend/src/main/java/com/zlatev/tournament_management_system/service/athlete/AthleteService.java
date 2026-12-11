package com.zlatev.tournament_management_system.service.athlete;

import com.zlatev.tournament_management_system.dto.athlete.AthleteCreateRequest;
import com.zlatev.tournament_management_system.dto.athlete.AthleteResponse;
import com.zlatev.tournament_management_system.entity.model.athlete.Athlete;
import com.zlatev.tournament_management_system.repository.athlete.AthleteRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AthleteService {

    private final AthleteRepository athleteRepository;

    @Transactional(readOnly = true)
    public List<AthleteResponse> findAll() {
        return athleteRepository.findAllByOrderByLastNameAscFirstNameAsc()
                .stream()
                .map(AthleteResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public AthleteResponse findById(UUID id) {
        return AthleteResponse.from(getEntity(id));
    }

    @Transactional
    public AthleteResponse create(AthleteCreateRequest request) {
        Athlete athlete = Athlete.builder()
                .firstName(request.firstName().trim())
                .lastName(request.lastName().trim())
                .dateOfBirth(request.dateOfBirth())
                .nationality(blankToNull(request.nationality()))
                .gender(request.gender())
                .build();

        return AthleteResponse.from(athleteRepository.save(athlete));
    }

    /** For other services (e.g. tournament registration) that need the entity itself. */
    @Transactional(readOnly = true)
    public Athlete getEntity(UUID id) {
        return athleteRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Athlete not found."));
    }

    private static String blankToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
