
package com.zlatev.tournament_management_system.entity.model.participant;

import com.zlatev.tournament_management_system.entity.enums.participant.ParticipantType;
import com.zlatev.tournament_management_system.entity.model.athlete.Athlete;
import com.zlatev.tournament_management_system.entity.model.team.Team;
import com.zlatev.tournament_management_system.entity.model.tournament.Tournament;
import jakarta.persistence.*;
import lombok.*;

import java.util.UUID;

@Entity
@Table(
        name = "tournament_participant",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_tournament_team",
                        columnNames = {"tournament_id", "team_id"}
                ),
                @UniqueConstraint(
                        name = "uk_tournament_athlete",
                        columnNames = {"tournament_id", "athlete_id"}
                )
        }
)
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TournamentParticipant {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "tournament_id", nullable = false)
    private Tournament tournament;

    @Enumerated(EnumType.STRING)
    @Column(name = "participant_type", nullable = false)
    private ParticipantType participantType;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "team_id")
    private Team team;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "athlete_id")
    private Athlete athlete;

    @Builder.Default
    @Column(nullable = false)
    private Integer wins = 0;

    @Builder.Default
    @Column(nullable = false)
    private Integer draws = 0;

    @Builder.Default
    @Column(nullable = false)
    private Integer losses = 0;
}
