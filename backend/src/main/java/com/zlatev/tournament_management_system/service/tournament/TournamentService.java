
package com.zlatev.tournament_management_system.service.tournament;

import com.zlatev.tournament_management_system.dto.tournament.CreateTournamentRequestDTO;
import com.zlatev.tournament_management_system.dto.tournament.TournamentResponseDTO;
import com.zlatev.tournament_management_system.entity.enums.participant.ParticipantType;
import com.zlatev.tournament_management_system.entity.enums.tournament.TournamentStatus;
import com.zlatev.tournament_management_system.entity.model.sport.Sport;
import com.zlatev.tournament_management_system.entity.model.tournament.Tournament;
import com.zlatev.tournament_management_system.entity.model.user.User;
import com.zlatev.tournament_management_system.exception.sport.SportDoesNotExistException;
import com.zlatev.tournament_management_system.exception.tournament.NotTournamentOwnerException;
import com.zlatev.tournament_management_system.exception.tournament.TournamentNotEditableException;
import com.zlatev.tournament_management_system.exception.tournament.TournamentNotFoundException;
import com.zlatev.tournament_management_system.exception.user.UserNotFoundException;
import com.zlatev.tournament_management_system.mapper.tournament.TournamentMapper;
import com.zlatev.tournament_management_system.repository.sport.SportRepository;
import com.zlatev.tournament_management_system.repository.tournament.TournamentRepository;
import com.zlatev.tournament_management_system.repository.user.UserRepository;
import com.zlatev.tournament_management_system.repository.participant.TournamentParticipantRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class TournamentService {

    private final TournamentRepository tournamentRepository;
    private final TournamentParticipantRepository tournamentParticipantRepository;
    private final SportRepository sportRepository;
    private final UserRepository userRepository;

    @Transactional
    @CacheEvict(value = {"tournaments", "tournament"}, allEntries = true)
    public TournamentResponseDTO createTournament(CreateTournamentRequestDTO dto, String email) {
        Sport sport = sportRepository.findById(dto.sportId())
                .orElseThrow(() -> new SportDoesNotExistException("Sport does not exist!"));

        User creator = userRepository.findByEmail(email)
                .orElseThrow(() -> new UserNotFoundException("User not found!"));

        Tournament saved = tournamentRepository.save(
                TournamentMapper.toTournament(dto, sport, creator)
        );

        return TournamentMapper.toResponse(saved, 0);
    }

    @Transactional(readOnly = true)
    @Cacheable("tournaments")
    public List<TournamentResponseDTO> getAllTournaments() {
        return tournamentRepository.findAll().stream()
                .map(t -> TournamentMapper.toResponse(
                        t,
                        tournamentParticipantRepository
                                .countByTournamentIdAndParticipantType(
                                        t.getId(), ParticipantType.TEAM
                                )
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    @Cacheable(value = "tournament", key = "#tournamentId")
    public TournamentResponseDTO getTournamentById(UUID tournamentId) {
        Tournament t = tournamentRepository.findById(tournamentId)
                .orElseThrow(() -> new TournamentNotFoundException("Tournament does not exist!"));

        int teamCount = tournamentParticipantRepository
                .countByTournamentIdAndParticipantType(
                        tournamentId, ParticipantType.TEAM
                );

        return TournamentMapper.toResponse(t, teamCount);
    }

    @Transactional
    @CacheEvict(value = {"tournaments", "tournament"}, allEntries = true)
    public TournamentResponseDTO updateTournament(
            UUID tournamentId,
            CreateTournamentRequestDTO dto,
            String username
    ) {
        Tournament tournament = findOwnedDraftTournament(tournamentId, username);

        Sport sport = sportRepository.findById(dto.sportId())
                .orElseThrow(() -> new SportDoesNotExistException("Sport does not exist!"));

        tournament.setName(dto.name().trim());
        tournament.setFormat(dto.tournamentFormat());
        tournament.setSport(sport);

        Tournament saved = tournamentRepository.save(tournament);

        int teamCount = tournamentParticipantRepository
                .countByTournamentIdAndParticipantType(
                        tournamentId, ParticipantType.TEAM
                );

        return TournamentMapper.toResponse(saved, teamCount);
    }

    @Transactional
    @CacheEvict(value = {"tournaments", "tournament", "tournamentTeams"}, allEntries = true)
    public void deleteTournament(UUID tournamentId, String username) {
        Tournament tournament = findOwnedDraftTournament(tournamentId, username);

        tournamentParticipantRepository
                .deleteByTournamentIdAndParticipantType(
                        tournamentId, ParticipantType.TEAM
                );

        // Also remove individual registrations, if any.
        tournamentParticipantRepository
                .deleteByTournamentIdAndParticipantType(
                        tournamentId, ParticipantType.INDIVIDUAL
                );

        tournamentRepository.delete(tournament);
    }

    public Tournament findOwnedDraftTournament(UUID tournamentId, String email) {
        Tournament tournament = tournamentRepository.findById(tournamentId)
                .orElseThrow(() -> new TournamentNotFoundException("Tournament does not exist!"));

        if (!tournament.getOrganizer().getEmail().equals(email)) {
            throw new NotTournamentOwnerException(
                    "You are not the organizer of this tournament!"
            );
        }

        if (tournament.getStatus() != TournamentStatus.DRAFT) {
            throw new TournamentNotEditableException(
                    "Tournament can only be changed while in DRAFT!"
            );
        }

        return tournament;
    }

    public boolean tournamentExists(UUID tournamentId) {
        return tournamentRepository.existsById(tournamentId);
    }

    @Transactional(readOnly = true)
    public List<TournamentResponseDTO> searchByName(String query) {
        String q = query == null ? "" : query.trim();
        if (q.length() < 2) return List.of();

        return tournamentRepository.findTop10ByNameContainingIgnoreCaseOrderByNameAsc(q)
                .stream()
                .map(t -> TournamentMapper.toResponse(
                        t,
                        tournamentParticipantRepository.countByTournamentIdAndParticipantType(t.getId(), ParticipantType.TEAM)
                ))
                .toList();
    }
}
