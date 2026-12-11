package com.zlatev.tournament_management_system.scheduler.roundrobin;

import com.zlatev.tournament_management_system.entity.model.fixture.Fixture;
import com.zlatev.tournament_management_system.entity.model.participant.TournamentParticipant;
import com.zlatev.tournament_management_system.scheduler.Generator;

import java.util.ArrayList;
import java.util.List;

public class RoundRobinGenerator implements Generator {

    private final boolean doubleRoundRobin;

    public RoundRobinGenerator(boolean doubleRoundRobin) {
        this.doubleRoundRobin = doubleRoundRobin;
    }

    @Override
    public List<Fixture> generate(List<TournamentParticipant> participants) {
        List<Fixture> legs = generateLeg(participants);

        if (!doubleRoundRobin) {
            return legs;
        }

        int roundsPerLeg =
                (participants.size() % 2 == 0
                        ? participants.size()
                        : participants.size() + 1) - 1;

        List<Fixture> fixtures = new ArrayList<>(legs);

        for (Fixture fixture : legs) {
            fixtures.add(new Fixture(
                    fixture.round() + roundsPerLeg,
                    fixture.participantTwo(),
                    fixture.participantOne(),
                    null
            ));
        }

        return fixtures;
    }

    private List<Fixture> generateLeg(
            List<TournamentParticipant> participants) {

        List<TournamentParticipant> list =
                new ArrayList<>(participants);

        if (list.size() % 2 != 0) {
            list.add(null);
        }

        List<Fixture> fixtures = new ArrayList<>();

        int n = list.size();
        int rounds = n - 1;

        for (int round = 1; round <= rounds; round++) {

            for (int i = 0; i < n / 2; i++) {

                TournamentParticipant participantOne = list.get(i);
                TournamentParticipant participantTwo =
                        list.get(n - i - 1);

                // Null represents a bye when the number of participants is odd.
                if (participantOne != null && participantTwo != null) {

                    if (i == 0 && round % 2 == 0) {
                        fixtures.add(new Fixture(
                                round,
                                participantTwo,
                                participantOne,
                                null
                        ));
                    } else {
                        fixtures.add(new Fixture(
                                round,
                                participantOne,
                                participantTwo,
                                null
                        ));
                    }
                }
            }

            list.add(1, list.remove(n - 1));
        }

        return fixtures;
    }
}
