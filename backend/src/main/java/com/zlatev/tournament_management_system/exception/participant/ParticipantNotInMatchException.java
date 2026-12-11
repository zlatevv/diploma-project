package com.zlatev.tournament_management_system.exception.participant;

public class ParticipantNotInMatchException extends RuntimeException {
    public ParticipantNotInMatchException(String message) {
        super(message);
    }
}
