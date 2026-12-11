package com.zlatev.tournament_management_system.dto.participant;

import com.zlatev.tournament_management_system.entity.enums.participant.ParticipantType;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record RegisterParticipantRequestDTO(

        @NotNull
        ParticipantType participantType,

        UUID teamId,

        UUID athleteId

) {}
