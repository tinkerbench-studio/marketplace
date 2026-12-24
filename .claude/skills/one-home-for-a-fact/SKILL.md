---
name: one-home-for-a-fact
description: The marketplace's additions to the shared one-home-for-a-fact skill, which gives a fact one home and makes every other statement of it a pointer, a held copy or a registered kept copy. Adds where the plugin list and a plugin's name, version, description, source and pin have their home, what the README restates, and the register file. Use together with ways-of-working:one-home-for-a-fact when a change writes or alters a statement of one of those facts.
---

This is the marketplace's overlay on the shared skill `ways-of-working:one-home-for-a-fact`. Follow that skill first: its order for choosing a home, its three kinds of other statement (a pointer, a held copy, a kept copy) and its rule that converting a copy already there is its own change. This file adds only what is particular to this repository.

## The homes

| Fact | Its home |
| --- | --- |
| The plugin list: which plugins the marketplace offers | `plugins` in `.claude-plugin/marketplace.json` |
| Where a plugin is fetched from, and the release it is pinned to | That entry's `source` in `.claude-plugin/marketplace.json` (`vibesec` is a folder here and has no pin) |
| A plugin's own name, version and description | The plugin's own manifest. For `vibesec`: `plugins/vibesec/.claude-plugin/plugin.json`. For a plugin fetched from another repository: the manifest in that repository, under the folder its `source` gives |
| The marketplace's name | `name` in `.claude-plugin/marketplace.json` |

A fact that is not in this table gets its row in the change that first needs one.

## No test holds a copy here

No test holds a copy of any of these facts to its home. The tests in `scripts/` (run by `.github/workflows/ci.yml`) do not compare the README or an entry's description with a manifest, or the README's plugin list with `.claude-plugin/marketplace.json`. So a statement of one of these facts is a pointer, or it is a copy that only a person keeps right. A test that holds one is its own change.

## What the README restates

| Where in `README.md` | What it says | Pointer or copy |
| --- | --- | --- |
| The introduction | The marketplace's name, in `<plugin>@tinkerbench-studio` | Copy |
| The plugin table | Each plugin's name, repository or folder, and what it is in other words than its description; for `vibesec` also its author and licence, which its manifest holds | Copy |
| "Using it in a project", the settings example | The marketplace's name and the three plugin names | Copy |
| "Using it in a project", the setup script | The three plugin names and the marketplace's name | Copy |
| "Using it in a project", the paragraph on `vibesec` | The name `vibesec` | Copy |
| "Adding a plugin" | That `vibesec` lives here, and its `source` | Copy |
| "Adding a plugin", on a new entry | Add it to `.claude-plugin/marketplace.json` | Pointer |
| "How a pin lands" | That `vibesec` has no pin; the names `tick-it` and `drawing-board` and the repositories they come from | Copy |

The README states no plugin's current version or pin: the tags in its commands and refusals are examples.

These copies were here before the rule and are converted one at a time, each in its own change. A change that touches one brings it up to date and does not convert it. `.tick-it/skills/acceptance/SKILL.md` names the README parts that change together with a plugin entry.

## The register of kept copies

The register is `.claude/skills/one-home-for-a-fact/kept-copies.md`, with the columns the shared skill names. A new kept copy gets its row there in the change that writes it.
