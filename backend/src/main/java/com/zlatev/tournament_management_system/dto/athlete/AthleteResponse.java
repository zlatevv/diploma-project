package com.zlatev.tournament_management_system.dto.athlete;

import com.zlatev.tournament_management_system.entity.enums.athlete.AthleteGender;
import com.zlatev.tournament_management_system.entity.model.athlete.Athlete;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record AthleteResponse(
        UUID id,
        String firstName,
        String lastName,
        LocalDate dateOfBirth,
        String nationality,
        AthleteGender gender,
        Instant createdAt
) {
    public static AthleteResponse from(Athlete a) {
        return new AthleteResponse(
                a.getId(),
                a.getFirstName(),
                a.getLastName(),
                a.getDateOfBirth(),
                a.getNationality(),
                a.getGender(),
                a.getCreatedAt()
        );
    }
}