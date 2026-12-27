# Using the AWS Amplify skill for Second Sitting

## Installation

The [Agent Toolkit for AWS](https://github.com/aws/agent-toolkit-for-aws) provides the [Amplify skill](https://github.com/aws/agent-toolkit-for-aws/tree/554ab0a7d67c5f12181c09873c1cf19afa3b270a/plugins/aws-core/skills/aws-amplify). I used the [documented project-local installation for Codex](https://github.com/aws/agent-toolkit-for-aws/blob/main/skills/README.md) and a sparse checkout of the official repository. I copied `plugins/aws-core/skills/aws-amplify` to `.agents/skills/aws-amplify` before implementing this application.

The [UTC installation record](skill-install.txt) lists the revision, folder, count and digest. All 99 files were compared to the pinned checkout. The later [verification log](verification.txt) reports the skill and four reference digests with LF line endings. The installation digest records the original file bytes on Windows.

## Decisions informed by the skill

| Reference | Design decision | Where to check |
| --- | --- | --- |
| [Getting started](https://github.com/aws/agent-toolkit-for-aws/blob/554ab0a7d67c5f12181c09873c1cf19afa3b270a/plugins/aws-core/skills/aws-amplify/references/getting-started.md) | Use the current Amplify project configuration, a Node build and a client that needs no API or end-user account. | [Manifest](../package.json) and [builder](../scripts/build.mjs) |
| [App configuration](https://github.com/aws/agent-toolkit-for-aws/blob/554ab0a7d67c5f12181c09873c1cf19afa3b270a/plugins/aws-core/skills/aws-amplify/references/core-app.md) | Install the locked runtime and test dependencies. Check decisions, replay the examples and 5,764 shift interruptions and rebuild the grid before emitting two static pages in `dist`. | [Configuration](../amplify.jsonc) and [local output](build.txt) |
| [Routing](https://github.com/aws/agent-toolkit-for-aws/blob/554ab0a7d67c5f12181c09873c1cf19afa3b270a/plugins/aws-core/skills/aws-amplify/references/core-routes.md) | The volunteer needs a list on a phone. An explicit `/desk` route points to `/desk.html`. The planner is the fallback. No broad rewrite swallows the checklist. | [Link generation](../src/share.mjs), [desk page](../src/desk.mjs), [phone view](../docs/deskPhone.jpg) |
| [Deploying](https://github.com/aws/agent-toolkit-for-aws/blob/554ab0a7d67c5f12181c09873c1cf19afa3b270a/plugins/aws-core/skills/aws-amplify/references/deployment-deploy.md) | Keep local dependencies, unreleased outputs, editor resources and documentation out of uploads. Retain all five reference CSV files so the build and replay commands can compare every row. | [Ignore list](../.amplifyignore), [grid](grid.csv), [incident replays](shift-replay.csv), [early counts](early-count.csv), [the last check](last-check.csv) and [alternative spare counts](spare-options.csv) |

The planner and desk share validation, scheduling and stock calculations. The desk checks feasibility again from the URL fragment. It includes three practice shifts, the recovery logic and a way to reconstruct a simulated day from its line number. The page needs no illustration, full simulation grid, QR generator or web fonts. The same route can open a plan, load a handover, start a practice shift or replay any of the 5,764 interruptions. A volunteer can carry the saved file without a connection. The static server used for local testing is [here](../scripts/serve.mjs).

### Why the route matters

A volunteer receiving a short link should be able to check the counts without opening the whole planning screen. In the [local build](build.txt) the desk is 50,444 bytes and the planner is 843,069 bytes. The separate HTML response is about 94% smaller before transfer compression. These are measured file sizes. We have no network timing or cloud billing measurements.

The planner includes a filter index, the [early-count comparison](../src/timing.mjs) and the [search for flexible plans](../src/reserve.mjs). These stay on the planner side of the route. For a simulation it passes only a line number and type of incident in the fragment, for example [line 5403 on localhost](http://127.0.0.1:3201/desk#trial.5403.short1). The small page recovers the six numbers, recomputes the original accepted order and replays the incident itself. The build compares these inputs against every row of the study. For a volunteer's own plan, the fragment carries the necessary counts and times. The user must verify them before acting.

## Optional verification

To repeat the check, obtain revision `554ab0a7d67c5f12181c09873c1cf19afa3b270a` from the linked repository and install its Amplify skill into the project as described above. Run `npm run check:skill`. It checks the count and skill digest, reports the reference digests, and asserts the route and output settings. Compare them to [verification.txt](verification.txt).

The development skill is excluded from distribution. The ordinary build and tests need neither that checkout nor cloud credentials. These records establish local use of the skill. A successful cloud release and publicly reachable URLs require independent verification.
