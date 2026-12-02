
package com.zlatev.tournament_management_system.mapper.participant;

import com.zlatev.tournament_management_system.dto.participant.ParticipantResponseDTO;
import com.zlatev.tournament_management_system.entity.model.athlete.Athlete;
import com.zlatev.tournament_management_system.entity.model.participant.TournamentParticipant;

public class ParticipantMapper {

    public static ParticipantResponseDTO toResponse(
            TournamentParticipant participant
    ) {

        if (participant == null || participant.getParticipantType() == null) {
            throw new IllegalArgumentException(
                    "Tournament participant or participant type cannot be null!"
            );
        }

        String name = switch (participant.getParticipantType()) {

            case TEAM -> {
                if (participant.getTeam() == null) {
                    throw new IllegalStateException(
                            "TEAM participant must have a team!"
                    );
                }

                yield participant.getTeam().getName();
            }

            case INDIVIDUAL -> {
                Athlete athlete = participant.getAthlete();

                if (athlete == null) {
                    throw new IllegalStateException(
                            "INDIVIDUAL participant must have an athlete!"
                    );
                }

                yield athlete.getFirstName() + " "
                        + athlete.getLastName();
            }
        };

        return new ParticipantResponseDTO(
                participant.getId(),
                participant.getParticipantType(),
                name
        );
    }
}
