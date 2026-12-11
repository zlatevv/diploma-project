package com.zlatev.tournament_management_system.entity.model.tournament;


import com.zlatev.tournament_management_system.entity.enums.restrictions.DrawResolution;
import jakarta.persistence.*;
import lombok.*;

import java.util.UUID;

@Entity
@Table(name = "tournament_rules")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TournamentRules {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "tournament_id", unique = true)
    private Tournament tournament;

    @Enumerated(EnumType.STRING)
    private DrawResolution drawResolution;

    private boolean mustDetermineWinner;
}

