package com.zlatev.tournament_management_system.dto.athlete;

import com.zlatev.tournament_management_system.entity.enums.athlete.AthleteGender;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record AthleteCreateRequest(
        @NotBlank(message = "First name is required.")
        @Size(max = 100, message = "First name must be at most 100 characters.")
        String firstName,

        @NotBlank(message = "Last name is required.")
        @Size(max = 100, message = "Last name must be at most 100 characters.")
        String lastName,

        @PastOrPresent(message = "Date of birth cannot be in the future.")
        LocalDate dateOfBirth,

        @Size(max = 100, message = "Nationality must be at most 100 characters.")
        String nationality,

        AthleteGender gender
) {
}
