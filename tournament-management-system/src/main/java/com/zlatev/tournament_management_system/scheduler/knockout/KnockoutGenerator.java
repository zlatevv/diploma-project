package com.zlatev.tournament_management_system.scheduler.knockout;

import com.zlatev.tournament_management_system.entity.model.fixture.Fixture;
import com.zlatev.tournament_management_system.entity.model.participant.TournamentParticipant;
import com.zlatev.tournament_management_system.exception.tournament.InvalidNumberOfTeamsException;
import com.zlatev.tournament_management_system.scheduler.Generator;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Random;

public class KnockoutGenerator implements Generator {

    private final Random random = new Random();

    @Override
    public List<Fixture> generate(
            List<TournamentParticipant> participants) {

        List<TournamentParticipant> list =
                new ArrayList<>(participants);

        List<Fixture> fixtures = new ArrayList<>();

        int n = list.size();

        if (!isPowerOfTwo(n)) {
            throw new InvalidNumberOfTeamsException(
                    "Number of participants must be 2, 4, 8, 16, etc."
            );
        }

        Collections.shuffle(list);

        while (!list.isEmpty()) {

            int firstIndex = random.nextInt(list.size());
            int secondIndex = random.nextInt(list.size());

            if (firstIndex == secondIndex) {
                continue;
            }

            TournamentParticipant participantOne = list.get(firstIndex);
            TournamentParticipant participantTwo = list.get(secondIndex);

            fixtures.add(new Fixture(
                    null,
                    participantOne,
                    participantTwo,
                    null
            ));

            int lowerIndex = Math.min(firstIndex, secondIndex);
            int higherIndex = Math.max(firstIndex, secondIndex);

            list.remove(higherIndex);
            list.remove(lowerIndex);
        }

        return fixtures;
    }

    public static boolean isPowerOfTwo(int n) {
        return n > 1 && (n & (n - 1)) == 0;
    }
}
