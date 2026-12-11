package com.zlatev.tournament_management_system.service.participant;

import com.zlatev.tournament_management_system.dto.participant.ParticipantResponseDTO;
import com.zlatev.tournament_management_system.dto.participant.RegisterParticipantRequestDTO;
import com.zlatev.tournament_management_system.entity.enums.participant.ParticipantType;
import com.zlatev.tournament_management_system.entity.model.athlete.Athlete;
import com.zlatev.tournament_management_system.entity.model.participant.TournamentParticipant;
import com.zlatev.tournament_management_system.entity.model.team.Team;
import com.zlatev.tournament_management_system.entity.model.tournament.Tournament;
import com.zlatev.tournament_management_system.mapper.participant.ParticipantMapper;
import com.zlatev.tournament_management_system.repository.athlete.AthleteRepository;
import com.zlatev.tournament_management_system.repository.participant.TournamentParticipantRepository;
import com.zlatev.tournament_management_system.repository.team.TeamRepository;
import com.zlatev.tournament_management_system.service.tournament.TournamentService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ParticipantService {

    private final TournamentService tournamentService;
    private final TournamentParticipantRepository participantRepository;
    private final TeamRepository teamRepository;
    private final AthleteRepository athleteRepository;

    @Transactional
    public ParticipantResponseDTO registerParticipant(
            UUID tournamentId,
            RegisterParticipantRequestDTO request,
            String email) {

        if (request == null || request.participantType() == null) {
            throw new IllegalArgumentException(
                    "Participant type is required!"
            );
        }

        Tournament tournament =
                tournamentService.findOwnedDraftTournament(tournamentId, email);

        return switch (request.participantType()) {
            case TEAM -> registerTeam(tournament, request);
            case INDIVIDUAL -> registerAthlete(tournament, request);
        };
    }

    private ParticipantResponseDTO registerTeam(
            Tournament tournament,
            RegisterParticipantRequestDTO request) {

        if (request.teamId() == null || request.athleteId() != null) {
            throw new IllegalArgumentException(
                    "TEAM registration requires teamId and must not contain athleteId!"
            );
        }

        UUID tournamentId = tournament.getId();
        UUID teamId = request.teamId();

        if (participantRepository.existsByTournamentIdAndTeamId(
                tournamentId, teamId)) {
            throw new IllegalArgumentException(
                    "This team is already registered in the tournament!"
            );
        }

        Team team = teamRepository.findById(teamId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Team does not exist!"
                ));

        if (!team.getOrganizer().getEmail()
                .equals(tournament.getOrganizer().getEmail())) {
            throw new AccessDeniedException(
                    "You cannot register another organizer's team!"
            );
        }

        TournamentParticipant participant = TournamentParticipant.builder()
                .tournament(tournament)
                .participantType(ParticipantType.TEAM)
                .team(team)
                .athlete(null)
                .build();

        return ParticipantMapper.toResponse(
                participantRepository.save(participant)
        );
    }

    private ParticipantResponseDTO registerAthlete(
            Tournament tournament,
            RegisterParticipantRequestDTO request) {

        if (request.athleteId() == null || request.teamId() != null) {
            throw new IllegalArgumentException(
                    "INDIVIDUAL registration requires athleteId and must not contain teamId!"
            );
        }

        UUID tournamentId = tournament.getId();
        UUID athleteId = request.athleteId();

        if (participantRepository.existsByTournamentIdAndAthleteId(
                tournamentId, athleteId)) {
            throw new IllegalArgumentException(
                    "This athlete is already registered in the tournament!"
            );
        }

        Athlete athlete = athleteRepository.findById(athleteId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Athlete does not exist!"
                ));

        TournamentParticipant participant = TournamentParticipant.builder()
                .tournament(tournament)
                .participantType(ParticipantType.INDIVIDUAL)
                .team(null)
                .athlete(athlete)
                .build();

        return ParticipantMapper.toResponse(
                participantRepository.save(participant)
        );
    }
}
