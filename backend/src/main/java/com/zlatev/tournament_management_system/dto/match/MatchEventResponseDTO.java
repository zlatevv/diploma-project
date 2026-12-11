
package com.zlatev.tournament_management_system.dto.match;

import com.zlatev.tournament_management_system.entity.enums.participant.ParticipantType;

import java.time.Instant;
import java.util.UUID;

public record MatchEventResponseDTO(
        UUID id,
        UUID participantId,
        ParticipantType participantType,
        String participantName,
        String scoringTypeName,
        Integer points,
        Integer matchMinute,
        Instant createdAt
) {}
