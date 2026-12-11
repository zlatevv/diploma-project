package com.zlatev.tournament_management_system.repository.athlete;

import com.zlatev.tournament_management_system.entity.model.athlete.Athlete;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface AthleteRepository extends JpaRepository<Athlete, UUID> {

    List<Athlete> findAllByOrderByLastNameAscFirstNameAsc();
}