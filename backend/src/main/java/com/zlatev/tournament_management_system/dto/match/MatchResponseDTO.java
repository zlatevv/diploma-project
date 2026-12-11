package com.zlatev.tournament_management_system.dto.match;

import com.zlatev.tournament_management_system.entity.enums.match.MatchStatus;

import java.time.Instant;
import java.util.UUID;

import com.zlatev.tournament_management_system.dto.participant.ParticipantResponseDTO;

public record MatchResponseDTO(
        UUID id,
        Integer round,
        ParticipantResponseDTO participantOne,
        ParticipantResponseDTO participantTwo,
        Integer participantOneScore,
        Integer participantTwoScore,
        MatchStatus status,
        Instant scheduledAt
) {}
