
package com.zlatev.tournament_management_system.controller.participant;

import com.zlatev.tournament_management_system.dto.participant.ParticipantResponseDTO;
import com.zlatev.tournament_management_system.dto.participant.RegisterParticipantRequestDTO;
import com.zlatev.tournament_management_system.service.participant.ParticipantService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/tournaments/{tournamentId}/participants")
@RequiredArgsConstructor
public class ParticipantController {

    private final ParticipantService participantService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ORGANIZER', 'ADMIN')")
    public ParticipantResponseDTO registerParticipant(
            @PathVariable UUID tournamentId,
            @Valid @RequestBody RegisterParticipantRequestDTO request,
            @AuthenticationPrincipal UserDetails userDetails) {

        return participantService.registerParticipant(
                tournamentId,
                request,
                userDetails.getUsername()
        );
    }
}
