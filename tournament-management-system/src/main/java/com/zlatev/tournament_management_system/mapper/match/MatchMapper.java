package com.zlatev.tournament_management_system.mapper.match;

import com.zlatev.tournament_management_system.dto.match.MatchEventResponseDTO;
import com.zlatev.tournament_management_system.dto.match.MatchResponseDTO;
import com.zlatev.tournament_management_system.entity.model.fixture.Fixture;
import com.zlatev.tournament_management_system.entity.model.match.Match;
import com.zlatev.tournament_management_system.entity.model.match.MatchEvent;
import com.zlatev.tournament_management_system.entity.model.participant.TournamentParticipant;
import com.zlatev.tournament_management_system.entity.model.tournament.Tournament;
import com.zlatev.tournament_management_system.mapper.participant.ParticipantMapper;

public class MatchMapper {

    public static Match toMatch(Fixture fixture, Tournament tournament) {
        return Match.builder()
                .tournament(tournament)
                .participantOne(fixture.participantOne())
                .participantTwo(fixture.participantTwo())
                .round(fixture.round())
                .group(fixture.group())
                .build();
    }

    public static MatchResponseDTO toResponse(Match match) {
        return new MatchResponseDTO(
                match.getId(),
                match.getRound(),
                ParticipantMapper.toResponse(match.getParticipantOne()),
                ParticipantMapper.toResponse(match.getParticipantTwo()),
                match.getParticipantOneScore(),
                match.getParticipantTwoScore(),
                match.getStatus(),
                match.getScheduledAt()
        );
    }

    public static MatchEventResponseDTO toEventResponse(MatchEvent event) {

        TournamentParticipant participant = event.getParticipant();

        String participantName = switch (participant.getParticipantType()) {
            case TEAM -> participant.getTeam().getName();
            case INDIVIDUAL -> participant.getAthlete().getFirstName()
                    + " " + participant.getAthlete().getLastName();
        };

        return new MatchEventResponseDTO(
                event.getId(),
                participant.getId(),
                participant.getParticipantType(),
                participantName,
                event.getScoringType().getName(),
                event.getScoringType().getPoints(),
                event.getMatchMinute(),
                event.getCreatedAt()
        );
    }
}
