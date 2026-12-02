package com.zlatev.tournament_management_system.dto.sport;

import com.zlatev.tournament_management_system.dto.scoring.ScoringTypeResponseDTO;
import com.zlatev.tournament_management_system.entity.enums.match.MatchFormat;
import com.zlatev.tournament_management_system.entity.enums.restrictions.ResultDirection;
import com.zlatev.tournament_management_system.entity.model.scoring.ScoringType;

import java.util.List;
import java.util.UUID;

public record SportResponseDTO(
        UUID id,
        String sportName,
        MatchFormat matchFormat,
        ResultDirection resultDirection,
        List<ScoringTypeResponseDTO> scoringTypes
) {}
