"""Review FotMob's selected league season and separately verified observations."""
import argparse
import json
from pathlib import Path

SEASON = "2026"
COMPETITION = 268
MINUTES = 900
INTERCEPTION_ROLES = {"ZAG", "LD", "LE", "VOL"}
OUTFIELD = {
    "scorer", "heading", "aerialDefense", "longShot", "longPass", "freeKick",
    "penalty", "interception", "tackle", "pace", "dribble", "playmaker",
}
KEEPER = {"penaltySave", "distribution", "agility", "wall", "sweeper"}


def read_profile(path):
    if not path.exists():
        return None
    player = json.loads(path.read_text())
    season = (player.get("statSeasons") or [{}])[0]
    tournament = (season.get("tournaments") or [{}])[0]
    if season.get("seasonName") != SEASON or tournament.get("tournamentId") != COMPETITION:
        return None
    raw = player.get("firstSeasonStats") or {}
    metrics = {item["localizedTitleId"]: item for section in (raw.get("statsSection") or {}).get("items", [])
               for item in section.get("items", [])}
    top = {item["localizedTitleId"]: item for item in (raw.get("topStatCard") or {}).get("items", [])}
    minutes = float(top.get("minutes_played", {}).get("statValue") or 0)
    if not minutes:
        # O cartão de goleiro omite a minutagem. As defesas totais e por 90
        # do mesmo recorte recuperam esse denominador, sem supor partidas completas.
        saves = metrics.get("saves") or {}
        if saves.get("per90"):
            minutes = round(90 * float(saves["statValue"]) / saves["per90"])
    return minutes, metrics, raw.get("shotmap") or [], raw.get("keeperShotmap") or []


def review(player, profile, extra):
    keeper = player["role"] == "GOL"
    relevant = KEEPER if keeper else OUTFIELD
    if profile:
        minutes, stats, shots, keeper_shots = profile
    else:
        minutes, stats, shots, keeper_shots = 0, {}, [], []
    confirmed, checked = {}, set()

    def fields(key):
        row = stats.get(key) or {}
        return float(row.get("statValue") or 0), float(row.get("per90") or 0), float(row.get("percentileRankPer90") or 0)

    def count(key):
        return fields(key)[0]

    def result(key, supported, evidence, enough=True):
        if not enough:
            return
        checked.add(key)
        if supported:
            confirmed[key] = evidence

    def saves_group():
        made = count("penalty_saves")
        seen = sum(s.get("situation") == "Penalty" for s in keeper_shots)
        # Saved and conceded are both reported by the provider. A shot off target
        # does not count as a save, and shootouts are outside this slice.
        attempts = max(seen, made + count("penalty_goals_conceded"))
        result("penaltySave", made >= 3 and made / max(attempts, 1) >= .30,
               f"{made:g}/{attempts:g} pênaltis defendidos", attempts >= 10)
        balls, rate, rank = fields("long_balls_accurate")
        accuracy = count("long_ball_succeeeded_accuracy")
        result("distribution", rank >= 75 and accuracy >= 45,
               f"{balls:g} bolas longas certas, {accuracy:g}% de acerto", minutes >= MINUTES and balls >= 30)
        actions, per90, rank = fields("keeper_sweeper")
        result("sweeper", rank >= 80 and per90 >= .50 and actions >= 8,
               f"{actions:g} intervenções fora do gol, {per90:.2f}/90",
               minutes >= MINUTES and "keeper_sweeper" in stats)

    def open_play():
        non_penalty = [s for s in shots if s.get("situation") != "Penalty" and not s.get("isOwnGoal")]
        shot_sample = "shots" in stats and len(shots) >= max(15, .9 * count("shots"))
        scoring_shots = [s for s in shots if s.get("eventType") == "Goal" and not s.get("isOwnGoal")]
        goals = len(scoring_shots)
        scoring_matches = len({s["matchId"] for s in scoring_shots if s.get("matchId")})
        role = player["role"]
        # Pênaltis entram na frequência de gols; seu aproveitamento tem selo próprio.
        scorer_minimum = {
            "ATA": (1500, 8, .30),
            "PE": (1800, 10, .40),
            "PD": (1800, 10, .40),
            "MEI": (2000, 12, .40),
            "ME": (2000, 12, .40),
            "MD": (2000, 12, .40),
        }
        if role in scorer_minimum:
            sample, total, rate = scorer_minimum[role]
            result("scorer", goals >= total and goals * 90 / max(1, minutes) >= rate
                   and scoring_matches >= (total + 1) // 2,
                   f"{goals} gols em {scoring_matches} partidas com gol, {goals * 90 / max(1, minutes):.2f}/90",
                   minutes >= sample and shot_sample)
        headers = [s for s in non_penalty if s.get("shotType") == "Header"]
        headed_goals = sum(s.get("eventType") == "Goal" for s in headers)
        result("heading", headed_goals >= 3 and headed_goals / max(1, len(headers)) >= .15 and
               headed_goals * 90 / max(minutes, 1) >= .08,
               f"{headed_goals} gols em {len(headers)} cabeceios", minutes >= MINUTES and shot_sample and len(headers) >= 15)
        wins, aerial_per90, rank = fields("aerials_won")
        accuracy = count("aerials_won_percent")
        result("aerialDefense", (rank >= 80 and accuracy >= 60 or aerial_per90 >= 1.8 and accuracy >= 68), f"{wins:g} duelos aéreos ganhos, {accuracy:g}% de acerto",
               minutes >= MINUTES and accuracy > 0 and wins / (accuracy / 100) >= 30 and role in {"ZAG", "LD", "LE", "VOL", "MC"})
        outside = [s for s in non_penalty if s.get("isFromInsideBox") is False and s.get("situation") != "FreeKick"]
        outside_goals = sum(s.get("eventType") == "Goal" for s in outside)
        result("longShot", outside_goals >= 3 and outside_goals / max(1, len(outside)) >= .08,
               f"{outside_goals} gols em {len(outside)} chutes de fora", shot_sample and len(outside) >= 20)
        free = [s for s in non_penalty if s.get("situation") == "FreeKick"]
        free_goals = sum(s.get("eventType") == "Goal" for s in free)
        result("freeKick", free_goals >= 2 and free_goals / max(1, len(free)) >= .10,
               f"{free_goals} gols em {len(free)} faltas diretas", shot_sample and len(free) >= 15)
        penalties = [s for s in shots if s.get("situation") == "Penalty"]
        converted = sum(s.get("eventType") == "Goal" for s in penalties)
        result("penalty", converted / max(1, len(penalties)) >= .80,
               f"{converted}/{len(penalties)} pênaltis convertidos", shot_sample and len(penalties) >= 10)
        long, per90, rank = fields("long_balls_accurate")
        long_accuracy = count("long_ball_succeeeded_accuracy")
        result("longPass", rank >= 80 and per90 >= 1.25 and long_accuracy >= 50,
               f"{long:g} passes longos certos, {long_accuracy:g}% de acerto", minutes >= MINUTES and long >= 25)
        interceptions, rate, rank = fields("interceptions")
        result("interception", interceptions >= 20 and rate >= .65 and rank >= 80,
               f"{interceptions:g} interceptações, {rate:.2f}/90",
               role in INTERCEPTION_ROLES and minutes >= 1200 and "interceptions" in stats)
        tackles, rate, rank = fields("matchstats.headers.tackles")
        result("tackle", tackles >= 20 and rate >= 1.10 and rank >= 80,
               f"{tackles:g} desarmes, {rate:.2f}/90",
               minutes >= MINUTES and "matchstats.headers.tackles" in stats)
        dribbles, rate, rank = fields("dribbles_succeeded")
        dribble_accuracy = count("won_contest_subtitle")
        result("dribble", rank >= 80 and rate >= .90 and dribbles >= 20 and dribble_accuracy >= 48,
               f"{dribbles:g} dribles certos, {dribble_accuracy:g}% de acerto",
               minutes >= MINUTES and dribble_accuracy > 0 and dribbles / (dribble_accuracy / 100) >= 29.5)
        chances, chance_rate, chance_rank = fields("chances_created")
        _, xa, xa_rank = fields("expected_assists")
        _, big, big_rank = fields("big_chance_created_team_title")
        # Criação de chances de um lateral ou de um atacante não basta para
        # caracterizar a função de organizar o jogo.
        result("playmaker", chances >= 25 and chance_rate >= 1.25 and xa_rank >= 80 and xa >= .13
               and (chance_rank >= 80 or big_rank >= 80 and big >= .22),
               f"{chances:g} chances criadas, {chance_rate:.2f}/90 e {xa:.2f} xA/90",
               role in {"VOL", "MC", "MEI", "ME", "MD"} and minutes >= 1500
               and {"chances_created", "expected_assists"} <= stats.keys())

    if keeper:
        saves_group()
    else:
        open_play()
    sources = {}
    for key, evidence in extra.items():
        if key not in relevant:
            raise ValueError(f"Invalid extra trait {key} for {player['name']}")
        confirmed[key], sources[key] = evidence
        checked.add(key)
    return {"minutes": round(minutes), "confirmed": confirmed, "checked": sorted(checked), "sources": sources}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("roster", "identities", "profiles", "extras", "output"):
        parser.add_argument(name, type=Path)
    args = parser.parse_args()
    roster = json.loads(args.roster.read_text())
    mapping = {(club, player): provider for club, player, provider in json.loads(args.identities.read_text())}
    extras = json.loads(args.extras.read_text())
    data = []
    for club, team in enumerate(roster):
        reviewed = {}
        for player in team:
            provider = mapping.get((club, player["id"]))
            profile = read_profile(args.profiles / f"{provider}.json") if provider else None
            entry = review(player, profile, extras.get(f"{club}:{player['id']}", {}))
            if profile:
                entry["sourceId"] = provider
            entry["eligible"] = len(KEEPER if player["role"] == "GOL" else OUTFIELD)
            reviewed[player["id"]] = entry
        data.append(reviewed)
    lines = ["// Auditoria de pontos fortes. Gerado por trait-review.py.", "export const traitAudit=["]
    for team in data:
        lines.append("  {")
        lines.extend(f"    {id}:" + json.dumps(item, ensure_ascii=False,separators=(",", ":")) + "," for id,item in team.items())
        lines.append("  },")
    lines.append("];")
    args.output.write_text("\n".join(lines) + "\n")


if __name__ == "__main__":
    main()
