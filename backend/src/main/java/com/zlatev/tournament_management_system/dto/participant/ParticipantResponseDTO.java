package com.zlatev.tournament_management_system.dto.participant;

import com.zlatev.tournament_management_system.entity.enums.participant.ParticipantType;

import java.util.UUID;

public record ParticipantResponseDTO(
        UUID id,
        ParticipantType type,
        String name
) {
}
