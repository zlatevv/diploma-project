
package com.zlatev.tournament_management_system.repository.participant;

import com.zlatev.tournament_management_system.entity.enums.participant.ParticipantType;
import com.zlatev.tournament_management_system.entity.model.participant.TournamentParticipant;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TournamentParticipantRepository
        extends JpaRepository<TournamentParticipant, UUID> {

    List<TournamentParticipant> findByTournamentId(UUID tournamentId);

    boolean existsByTournamentIdAndTeamId(
            UUID tournamentId,
            UUID teamId
    );

    boolean existsByTournamentIdAndAthleteId(
            UUID tournamentId,
            UUID athleteId
    );

    Optional<TournamentParticipant> findByTournamentIdAndTeamId(UUID tournamentId, UUID teamId);


    Integer countByTournamentIdAndParticipantType(
            UUID tournamentId,
            ParticipantType participantType
    );

    void deleteByTournamentIdAndParticipantType(
            UUID tournamentId,
            ParticipantType participantType
    );
}
