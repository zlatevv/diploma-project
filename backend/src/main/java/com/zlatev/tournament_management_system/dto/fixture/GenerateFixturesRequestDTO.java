package com.zlatev.tournament_management_system.dto.fixture;

public record GenerateFixturesRequestDTO(
        Boolean playsEachOtherTwice,
        Boolean doubleRoundRobin,
        Integer numberOfGroups,
        Integer teamsPerGroup,
        Integer qualifyingTeamsPerGroup
) {}
