
package com.zlatev.tournament_management_system.scheduler.groupplayoff;

import com.zlatev.tournament_management_system.entity.model.fixture.Fixture;
import com.zlatev.tournament_management_system.entity.model.group.Group;
import com.zlatev.tournament_management_system.entity.model.participant.TournamentParticipant;
import com.zlatev.tournament_management_system.scheduler.Generator;
import com.zlatev.tournament_management_system.scheduler.roundrobin.RoundRobinGenerator;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class GroupsPlayoffGenerator implements Generator {

    private final RoundRobinGenerator roundRobinGenerator;
    private final GroupsPlayoffConfig config;

    public GroupsPlayoffGenerator(GroupsPlayoffConfig config) {
        this.config = config;

        this.roundRobinGenerator =
                new RoundRobinGenerator(
                        config.participantsPlayEachOtherTwice()
                );
    }

    @Override
    public List<Fixture> generate(
            List<TournamentParticipant> participants) {

        if (participants.size() !=
                config.numberOfGroups() * config.participantsPerGroup()) {

            throw new IllegalArgumentException(
                    "Participant count doesn't match group configuration!"
            );
        }

        List<TournamentParticipant> shuffledParticipants =
                new ArrayList<>(participants);

        Collections.shuffle(shuffledParticipants);

        List<Group> groups = generateGroups(shuffledParticipants);

        return generateFixtures(groups);
    }

    private List<Fixture> generateFixtures(List<Group> groups) {

        List<Fixture> allFixtures = new ArrayList<>();

        for (Group group : groups) {

            roundRobinGenerator.generate(group.getParticipants())
                    .stream()
                    .map(fixture -> new Fixture(
                            fixture.round(),
                            fixture.participantOne(),
                            fixture.participantTwo(),
                            group
                    ))
                    .forEach(allFixtures::add);
        }

        return allFixtures;
    }

    private List<Group> generateGroups(
            List<TournamentParticipant> participants) {

        List<Group> groups = new ArrayList<>();

        for (int i = 0; i < config.numberOfGroups(); i++) {

            Group group = new Group();

            group.setTournament(config.tournament());
            group.setName(String.valueOf((char) ('A' + i)));

            for (int j = 0; j < config.participantsPerGroup(); j++) {
                group.getParticipants().add(participants.remove(0));
            }

            groups.add(group);
        }

        return groups;
    }
}
