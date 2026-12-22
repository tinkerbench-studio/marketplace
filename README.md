# tinkerbench-studio plugins

One Claude Code marketplace for every tinkerbench-studio plugin. Each plugin lives and is released in
its own repository; this repository only lists them, so a project adds one marketplace and names
each plugin as `<plugin>@tinkerbench-studio`.

| Plugin | Repository | What it is |
| --- | --- | --- |
| `tick-it` | [tinkerbench-studio/tick-it-claude-mod](https://github.com/tinkerbench-studio/tick-it-claude-mod) | Tick-it tickets, board and review agents in the session |
| `drawing-board` | [tinkerbench-studio/drawing-board](https://github.com/tinkerbench-studio/drawing-board) (`plugin/`) | Design workflows: prototype first, canvas and Storybook in step, flow pages, UX pictures |
| `vibesec` | this repository (`plugins/vibesec/`) | `VibeSec-Skill` by [BehiSecc](https://github.com/BehiSecc/VibeSec-Skill), redistributed unchanged under Apache 2.0: secure-web-application guidance, for any project that writes or audits web code |

## Using it in a project

In the project's `.claude/settings.json`:

```json
{
  "extraKnownMarketplaces": {
    "tinkerbench-studio": { "source": { "source": "github", "repo": "tinkerbench-studio/marketplace" } }
  },
  "enabledPlugins": {
    "tick-it@tinkerbench-studio": true,
    "drawing-board@tinkerbench-studio": true,
    "vibesec@tinkerbench-studio": true
  }
}
```

In a cloud environment's setup script:

```bash
claude plugin marketplace add tinkerbench-studio/marketplace
claude plugin install tick-it@tinkerbench-studio
claude plugin install drawing-board@tinkerbench-studio
claude plugin install vibesec@tinkerbench-studio
```

A project that adds `vibesec` deletes its own `.claude/skills/VibeSec-Skill`: the plugin's skill is that
same text, and a local copy would be a second one to keep in step.

All the repositories are private. Claude Code clones them with the git credentials the machine
already has (an SSH key, or an HTTPS credential such as `gh auth setup-git`), so the environment's
GitHub access must cover this repository and every plugin repository it lists.

## Adding a plugin

A plugin whose source is small and used only through this marketplace can live here, in `plugins/<name>/`
(`vibesec` does), with a relative `source` such as `"./plugins/vibesec"`. Otherwise add an entry to
`.claude-plugin/marketplace.json` with a `git-subdir` source (its repository and the
folder holding `.claude-plugin/plugin.json`), then run `claude plugin validate .`.

## How a pin lands

The `pin` workflow (`.github/workflows/pin.yml`) moves one entry's `ref` in
`.claude-plugin/marketplace.json` to a release tag, opens a pull request titled `Pin <plugin> to <ref>`
and merges it, so no person merges. No `CI` run starts on that pull request: its commit message says
`[skip ci]`, because GitHub holds a run on a pull request opened with `GITHUB_TOKEN` until a person approves it,
and the immediate merge would end it as a failure with no jobs. The workflow runs the checks of `ci.yml` itself
before it opens the pull request. It takes two inputs, which reach `scripts/pin.mjs` through the
environment only:

- `plugin`: the name of an entry whose source has a `ref` (`vibesec` has none).
- `ref`: a release tag written exactly `v<major>.<minor>.<patch>`.

It refuses, with a one-line reason and no change: a `plugin` that is not such an entry; a `ref` of any
other form (`v0.50.44-pre.2` included); a `ref` lower than the entry's pin. A `ref` equal to the pin
ends the run as a success that says it is already pinned, and opens no pull request. Otherwise it
changes that `ref` and nothing else, runs `node --test scripts/*.test.mjs` and `claude plugin validate .` (no pull
request is opened if either fails), opens and merges the pull request, and succeeds only once the new `ref` is on `main`. If the merge
is refused the run fails and the pull request stays open with the reason as a comment.

Start it by hand, for `drawing-board` say:

```bash
gh workflow run pin.yml -f plugin=drawing-board -f ref=v0.8.2
```

A release of the mod (`tinkerbench-studio/tick-it-claude-mod`) cut in Tick-it does not start this workflow: it makes a Ready ticket
here, "Pin tick-it to <tag>", whose work is to run it with `plugin` `tick-it` and `ref` the tag. `.tick-it/config.json` lists the mod
under `automations.accepts`, which lets the mod's automations make tickets here; the rule that makes it is in the mod's repository
(`.tick-it/config.json`, `Ticket to pin in the marketplace`). The ticket step is Tick-it's (`docs/automations-contract.md` in tinkerbench-studio/tick-it). The workflow's run shows in
this repository's Actions tab, under the `Pin a plugin` workflow.

A release of drawing-board (`tinkerbench-studio/drawing-board`) makes a Ready ticket here too, "Pin drawing-board to <tag>", whose
work is to run the workflow with `plugin` `drawing-board` and `ref` the tag. `.tick-it/config.json` lists drawing-board under
`automations.accepts` as well; the rule that makes the ticket belongs to drawing-board's repository and is added by
tinkerbench-studio/drawing-board#TCK-20.

The workflow cannot check that the tag exists in a plugin's repository, which is private: a pin to a
tag that was never pushed lands, and fails only when a project installs the plugin. Check the tag first.
Its tests run with `node --test scripts/*.test.mjs`, beside `claude plugin validate .`, in `ci.yml` on a pull request
and in `pin.yml` before it opens one.
