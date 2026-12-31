# Fond de Cale

A bluffing card game for 2 to 6 players, in English and French, on phones or a computer.
You are on a ship short of everything, with two hidden sailors. Claim any sailor you like,
true or not, and stay on board longer than the others.

It is an original game in the family of hidden-role bluffing games: its own crew, rules text
and drawings. The whole game is in `index.html`: open it to play against bots.

**[Play now](https://jeanclawd.github.io/fond-de-cale/)**

## Install

- **Android, desktop Chrome or Edge:** tap **Install the app** on the first screen.
- **iPhone and iPad:** tap Share, then **Add to Home Screen**.

Once installed, games against bots work offline.

## Rules in short

- You start with 2 hidden sailors and 2 coins. No sailors left: overboard. Last one on board wins.
- One action per turn. If it needs a sailor, anyone can answer "Liar!". Whoever is wrong loses a sailor.
- The hold gains a coin every turn, and spent coins fall into it (6 at most).
- With 10 coins or more you must start a mutiny.

| Sailor (3 of each) | Action | Stops |
| --- | --- | --- |
| Rat | take 3 coins | emptying the hold |
| Octopus | take 2 coins from a player | the Octopus |
| Swordfish | pay 3: a player loses a sailor | |
| Turtle | draw a sailor, give one back | the Swordfish |
| Gull | look at a hidden sailor, may force a swap | the Octopus |

Without a sailor: scavenge 1 coin, empty the hold, or pay 7 for a mutiny (a player loses a sailor).

## Playing with friends

The host opens a table and the others scan the QR
code. Phones talk directly over WebRTC, introduced by public Nostr relays through
[Trystero](https://github.com/dmotz/trystero). If a direct connection is blocked, moves go through
those relays, encrypted per phone. The host's phone runs the game, checks every move and never sends
a player someone else's hidden sailors. The host's own phone does hold the full state.

## Develop

```sh
npm install
node build.mjs          # writes index.html from src/
node test/rules.cjs     # rule cases, then 3,000 simulated games
node test/solo.mjs      # whole games against bots in Chrome
node test/relay.cjs     # local relay and web server, needed by the next one
node test/p2p.mjs       # a game on 3 phones; BLOCK=1 without direct connections
```

## Licence

BSD-3-Clause, see `LICENSE`. Bundled libraries and fonts keep their own licences, listed in `THIRD_PARTY_LICENSES.txt`.
