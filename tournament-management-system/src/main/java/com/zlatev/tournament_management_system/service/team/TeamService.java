
package com.zlatev.tournament_management_system.service.team;

import com.zlatev.tournament_management_system.dto.team.CreateTeamRequestDTO;
import com.zlatev.tournament_management_system.dto.team.TeamResponseDTO;
import com.zlatev.tournament_management_system.entity.enums.participant.ParticipantType;
import com.zlatev.tournament_management_system.entity.model.participant.TournamentParticipant;
import com.zlatev.tournament_management_system.entity.model.team.Team;
import com.zlatev.tournament_management_system.entity.model.tournament.Tournament;
import com.zlatev.tournament_management_system.exception.team.TeamAlreadyExistsException;
import com.zlatev.tournament_management_system.exception.team.TeamNotFoundException;
import com.zlatev.tournament_management_system.mapper.team.TeamMapper;
import com.zlatev.tournament_management_system.repository.participant.TournamentParticipantRepository;
import com.zlatev.tournament_management_system.repository.team.TeamRepository;
import com.zlatev.tournament_management_system.repository.user.UserRepository;
import com.zlatev.tournament_management_system.service.tournament.TournamentService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class TeamService {

    private final TeamRepository teamRepository;
    private final UserRepository userRepository;
    private final TournamentService tournamentService;
    private final TournamentParticipantRepository participantRepository;

    @Transactional
    @CacheEvict(value = {"tournamentTeams", "tournaments", "tournament"}, allEntries = true)
    public TeamResponseDTO addTeam(
            UUID tournamentId,
            CreateTeamRequestDTO dto,
            String username) {

        Tournament tournament =
                tournamentService.findOwnedDraftTournament(tournamentId, username);

        String name = dto.name().trim();

        if (teamRepository.existsByNameAndOrganizerEmail(name, username)) {
            throw new TeamAlreadyExistsException(
                    "You already have a team with this name!"
            );
        }

        var organizer = userRepository.findByEmail(username)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Organizer does not exist!"
                ));

        Team team = Team.builder()
                .name(name)
                .organizer(organizer)
                .build();

        teamRepository.save(team);

        TournamentParticipant participant = TournamentParticipant.builder()
                .tournament(tournament)
                .participantType(ParticipantType.TEAM)
                .team(team)
                .build();

        participantRepository.save(participant);

        return TeamMapper.toResponse(team);
    }

    @Transactional
    @CacheEvict(value = {"tournamentTeams", "tournaments", "tournament"}, allEntries = true)
    public void removeTeam(
            UUID tournamentId,
            UUID teamId,
            String username) {

        tournamentService.findOwnedDraftTournament(tournamentId, username);

        TournamentParticipant participant = participantRepository
                .findByTournamentIdAndTeamId(tournamentId, teamId)
                .orElseThrow(() -> new TeamNotFoundException(
                        "Team does not exist in this tournament!"
                ));

        participantRepository.delete(participant);

        // The team itself is NOT deleted.
        // It can still participate in other tournaments.
    }

    @Transactional(readOnly = true)
    @Cacheable(value = "tournamentTeams", key = "#tournamentId")
    public List<TeamResponseDTO> getTeams(UUID tournamentId) {
        if (!tournamentService.tournamentExists(tournamentId)) {
            throw new IllegalArgumentException("Tournament does not exist!");
        }

        return participantRepository.findByTournamentId(tournamentId)
                .stream()
                .filter(p -> p.getParticipantType() == ParticipantType.TEAM)
                .map(p -> TeamMapper.toResponse(p.getTeam()))
                .toList();
    }
}
