---
name: principal
base: principal
---

- The public interface is the marketplace itself: the marketplace name `tinkerbench-studio`, each plugin's `name` and `source` in `.claude-plugin/marketplace.json`, and the arguments of `scripts/pin.mjs`. Projects install `<plugin>@tinkerbench-studio`, so BLOCKING: a rename or removal the change does not say is breaking, or an entry, input or refusal changed without the README sections that describe it.
- BLOCKING: a break with this repository's conventions: scripts are plain Node ES modules (`.mjs`) using built-in modules only; a refusal prints one line to stderr, exits 1 and writes nothing (`Refusal` in `scripts/pin.mjs`); a pin is a full release tag `v<major>.<minor>.<patch>` and never moves down.
- BLOCKING: an edit to the text of `plugins/vibesec/skills/VibeSec-Skill/` that is not a new copy of the upstream skill: the README says it is redistributed unchanged.
- Extra care: `scripts/pin.mjs` merges to `main` once the `test` check of `ci.yml` passes, so a check a pin must pass goes in that job. Follow each call of `land` that can fail (branch, commit, pull request, check, merge) to what it leaves behind.
- The Tick-it memory tools may not be available to you: if so, leave out `recall`.

- Fetch the base branch (`origin/main`) before judging the diff. A defect another reviewer owns is raised once, by that reviewer.

- Accepted findings are not raised again. When your prompt lists findings of the ticket a person decided accepted (with their ids), do not raise one again, not as BLOCKING or OPTIONAL and not with a verdict of open: Tick-it drops a verdict of open on an accepted finding when the run is recorded and leaves it out of your blocking count. A new finding with different text is still raised.
