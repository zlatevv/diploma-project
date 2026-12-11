package com.zlatev.tournament_management_system.web.athlete;

import com.zlatev.tournament_management_system.dto.athlete.AthleteCreateRequest;
import com.zlatev.tournament_management_system.dto.athlete.AthleteResponse;
import com.zlatev.tournament_management_system.service.athlete.AthleteService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/athletes")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ORGANIZER', 'ADMIN')")
public class AthleteController {

    private final AthleteService athleteService;

    @GetMapping
    public List<AthleteResponse> list() {
        return athleteService.findAll();
    }

    @GetMapping("/{id}")
    public AthleteResponse get(@PathVariable UUID id) {
        return athleteService.findById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AthleteResponse create(@Valid @RequestBody AthleteCreateRequest request) {
        return athleteService.create(request);
    }
}
