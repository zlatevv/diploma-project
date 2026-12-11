package com.zlatev.tournament_management_system.dto.sport;

import com.zlatev.tournament_management_system.entity.enums.match.MatchFormat;
import com.zlatev.tournament_management_system.entity.enums.restrictions.ResultDirection;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record CreateSportRequestDTO(
        @NotBlank String sportName,
        @NotNull MatchFormat matchFormat,
        @NotNull ResultDirection resultDirection
) {
}