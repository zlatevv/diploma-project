package com.zlatev.tournament_management_system.scheduler.groupplayoff;

import com.zlatev.tournament_management_system.entity.model.tournament.Tournament;

public record GroupsPlayoffConfig(
        int numberOfGroups,
        int qualifyingParticipantsPerGroup,
        int participantsPerGroup,
        boolean participantsPlayEachOtherTwice,
        Tournament tournament
) {}
