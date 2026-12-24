# Kept copies

The hand-written copies that stay, as `SKILL.md` beside this file and the shared skill it adds to describe.

| File that holds the copy | The fact | Its home | Why a pointer or a held copy will not do |
| --- | --- | --- | --- |
| `.claude-plugin/marketplace.json`, each entry's `name` | The plugin's name | The plugin's own manifest | Claude Code reads the entry to install `<plugin>@tinkerbench-studio`, so it cannot be a link, and no test holds it |
| `.claude-plugin/marketplace.json`, each entry's `description` | What the plugin is, in other words than its manifest's description | The plugin's own manifest | It is text for whoever browses the marketplace, so it cannot be a link, and no test holds it |
