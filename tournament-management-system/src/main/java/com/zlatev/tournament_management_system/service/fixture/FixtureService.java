package com.zlatev.tournament_management_system.service.fixture;

import com.zlatev.tournament_management_system.dto.fixture.GenerateFixturesRequestDTO;
import com.zlatev.tournament_management_system.dto.match.MatchResponseDTO;
import com.zlatev.tournament_management_system.entity.enums.tournament.TournamentStatus;
import com.zlatev.tournament_management_system.entity.model.fixture.Fixture;
import com.zlatev.tournament_management_system.entity.model.group.Group;
import com.zlatev.tournament_management_system.entity.model.match.Match;
import com.zlatev.tournament_management_system.entity.model.participant.TournamentParticipant;
import com.zlatev.tournament_management_system.entity.model.tournament.Tournament;
import com.zlatev.tournament_management_system.exception.tournament.NotEnoughTeamsException;
import com.zlatev.tournament_management_system.exception.tournament.TournamentNotFoundException;
import com.zlatev.tournament_management_system.mapper.match.MatchMapper;
import com.zlatev.tournament_management_system.repository.group.GroupRepository;
import com.zlatev.tournament_management_system.repository.match.MatchRepository;
import com.zlatev.tournament_management_system.repository.participant.TournamentParticipantRepository;
import com.zlatev.tournament_management_system.repository.tournament.TournamentRepository;
import com.zlatev.tournament_management_system.scheduler.Generator;
import com.zlatev.tournament_management_system.scheduler.groupplayoff.GroupsPlayoffConfig;
import com.zlatev.tournament_management_system.scheduler.groupplayoff.GroupsPlayoffGenerator;
import com.zlatev.tournament_management_system.scheduler.knockout.KnockoutGenerator;
import com.zlatev.tournament_management_system.scheduler.roundrobin.RoundRobinGenerator;
import com.zlatev.tournament_management_system.service.tournament.TournamentService;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class FixtureService {

    private final TournamentService tournamentService;
    private final TournamentRepository tournamentRepository;
    private final TournamentParticipantRepository tournamentParticipantRepository;
    private final MatchRepository matchRepository;
    private final GroupRepository groupRepository;

    @Transactional
    @CacheEvict(
            value = {"tournaments", "tournament", "tournamentTeams"},
            allEntries = true
    )
    public List<MatchResponseDTO> generateFixtures(
            UUID tournamentId,
            GenerateFixturesRequestDTO request,
            String username) {

        Tournament tournament =
                tournamentService.findOwnedDraftTournament(tournamentId, username);

        List<TournamentParticipant> participants =
                tournamentParticipantRepository.findByTournamentId(tournamentId);

        if (participants.size() < 2) {
            throw new NotEnoughTeamsException(
                    "A tournament needs at least 2 participants!"
            );
        }

        boolean playsTwice = shouldPlayTwice(request);

        Generator generator = switch (tournament.getFormat()) {
            case LEAGUE -> new RoundRobinGenerator(playsTwice);

            case KNOCKOUT -> new KnockoutGenerator();

            case GROUPS_PLAYOFF ->
                    new GroupsPlayoffGenerator(
                            buildGroupsConfig(request, tournament)
                    );
        };

        List<Fixture> fixtures = generator.generate(participants);

        // Save generated groups before saving matches that reference them.
        List<Group> groups = fixtures.stream()
                .map(Fixture::group)
                .filter(Objects::nonNull)
                .distinct()
                .toList();

        if (!groups.isEmpty()) {
            groupRepository.saveAll(groups);
        }

        List<Match> matches = fixtures.stream()
                .map(fixture -> MatchMapper.toMatch(fixture, tournament))
                .toList();

        matchRepository.saveAll(matches);

        tournament.setStatus(TournamentStatus.ONGOING);
        tournamentRepository.save(tournament);

        return matches.stream()
                .map(MatchMapper::toResponse)
                .toList();
    }

    private boolean shouldPlayTwice(GenerateFixturesRequestDTO request) {
        return request == null
                || (request.playsEachOtherTwice() == null
                && request.doubleRoundRobin() == null)
                || Boolean.TRUE.equals(request.playsEachOtherTwice())
                || Boolean.TRUE.equals(request.doubleRoundRobin());
    }

    private GroupsPlayoffConfig buildGroupsConfig(
            GenerateFixturesRequestDTO request,
            Tournament tournament) {

        if (request == null
                || request.numberOfGroups() == null
                || request.teamsPerGroup() == null
                || request.qualifyingTeamsPerGroup() == null) {

            throw new IllegalArgumentException(
                    "numberOfGroups, teamsPerGroup and " +
                            "qualifyingTeamsPerGroup are required for GROUPS_PLAYOFF!"
            );
        }

        int numberOfGroups = request.numberOfGroups();
        int participantsPerGroup = request.teamsPerGroup();
        int qualifiersPerGroup = request.qualifyingTeamsPerGroup();

        if (numberOfGroups < 1 || participantsPerGroup < 2) {
            throw new IllegalArgumentException(
                    "There must be at least one group with at least two participants!"
            );
        }

        if (qualifiersPerGroup < 1
                || qualifiersPerGroup > participantsPerGroup) {

            throw new IllegalArgumentException(
                    "Qualifying participants must be between 1 and the number of participants per group!"
            );
        }

        int expectedParticipants = numberOfGroups * participantsPerGroup;

        List<TournamentParticipant> participants =
                tournamentParticipantRepository.findByTournamentId(tournament.getId());

        if (participants.size() != expectedParticipants) {
            throw new IllegalArgumentException(
                    "The group configuration requires exactly "
                            + expectedParticipants + " participants, but the tournament has "
                            + participants.size() + "!"
            );
        }

        int totalQualifiers = numberOfGroups * qualifiersPerGroup;

        if (!KnockoutGenerator.isPowerOfTwo(totalQualifiers)) {
            throw new IllegalArgumentException(
                    "Total qualifiers must be 2, 4, 8, 16, etc. for the playoff!"
            );
        }

        return new GroupsPlayoffConfig(
                numberOfGroups,
                qualifiersPerGroup,
                participantsPerGroup,
                shouldPlayTwice(request),
                tournament
        );
    }

    @Transactional(readOnly = true)
    public List<MatchResponseDTO> getMatches(UUID tournamentId) {

        if (!tournamentRepository.existsById(tournamentId)) {
            throw new TournamentNotFoundException(
                    "Tournament does not exist!"
            );
        }

        return matchRepository
                .findByTournamentIdOrderByRoundAsc(tournamentId)
                .stream()
                .map(MatchMapper::toResponse)
                .toList();
    }
}
