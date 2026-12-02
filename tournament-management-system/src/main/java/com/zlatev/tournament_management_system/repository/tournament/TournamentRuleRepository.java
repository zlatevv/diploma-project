package com.zlatev.tournament_management_system.repository.tournament;

import com.zlatev.tournament_management_system.entity.model.tournament.TournamentRules;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface TournamentRuleRepository extends JpaRepository<TournamentRules, UUID> {
}
