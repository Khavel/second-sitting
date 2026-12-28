# Using the AWS Amplify skill for Second Sitting

## Installation

The [Agent Toolkit for AWS](https://github.com/aws/agent-toolkit-for-aws) provides the [Amplify skill](https://github.com/aws/agent-toolkit-for-aws/tree/554ab0a7d67c5f12181c09873c1cf19afa3b270a/plugins/aws-core/skills/aws-amplify). I used the [documented project-local installation for Codex](https://github.com/aws/agent-toolkit-for-aws/blob/main/skills/README.md) and a sparse checkout of the official repository. I copied `plugins/aws-core/skills/aws-amplify` to `.agents/skills/aws-amplify` before implementing this application.

The [UTC installation record](skill-install.txt) lists the revision, folder, count and digest. All 99 files were compared to the pinned checkout. The later [verification log](verification.txt) reports the skill and four reference digests with LF line endings. The installation digest records the original file bytes on Windows.

## Decisions informed by the skill

| Reference | Design decision | Where to check |
| --- | --- | --- |
| [Getting started](https://github.com/aws/agent-toolkit-for-aws/blob/554ab0a7d67c5f12181c09873c1cf19afa3b270a/plugins/aws-core/skills/aws-amplify/references/getting-started.md) | Use the current Amplify project configuration, a Node build and a client that needs no API or end-user account. | [Manifest](../package.json) and [builder](../scripts/build.mjs) |
| [App configuration](https://github.com/aws/agent-toolkit-for-aws/blob/554ab0a7d67c5f12181c09873c1cf19afa3b270a/plugins/aws-core/skills/aws-amplify/references/core-app.md) | Install the locked runtime and test dependencies. Check decisions, replay the examples and 5,764 shift interruptions and rebuild the grid before emitting three static pages in `dist`. | [Configuration](../amplify.jsonc) and [local output](build.txt) |
| [Routing](https://github.com/aws/agent-toolkit-for-aws/blob/554ab0a7d67c5f12181c09873c1cf19afa3b270a/plugins/aws-core/skills/aws-amplify/references/core-routes.md) | The volunteer needs a list on a phone. An explicit `/desk` route points to `/desk.html`. The planner is the fallback. No broad rewrite swallows the checklist. | [Link generation](../src/share.mjs), [desk page](../src/desk.mjs), [phone view](../docs/deskPhone.jpg) |
| [Deploying](https://github.com/aws/agent-toolkit-for-aws/blob/554ab0a7d67c5f12181c09873c1cf19afa3b270a/plugins/aws-core/skills/aws-amplify/references/deployment-deploy.md) | Keep local dependencies, unreleased outputs, editor resources and documentation out of uploads. Retain all five reference CSV files so the build and replay commands can compare every row. | [Ignore list](../.amplifyignore), [grid](grid.csv), [incident replays](shift-replay.csv), [early counts](early-count.csv), [the last check](last-check.csv) and [alternative spare counts](spare-options.csv) |

The planner and desk share validation, scheduling and stock calculations. The desk checks feasibility again from the URL fragment. It includes six practice shifts, the recovery logic and a way to reconstruct a simulated day from its line number. The page needs no illustration, full simulation grid, QR generator or web fonts. The same route can open a plan, load a handover, start a practice shift or replay any of the 5,764 interruptions. A volunteer can carry the saved file without a connection. The static server used for local testing is [here](../scripts/serve.mjs).

### Why the route matters

A volunteer receiving a short link should be able to check the counts without opening the whole planning screen. In the [local build](build.txt) the desk is 63,703 bytes and the planner is 898,531 bytes. The separate HTML response is about 93% smaller before transfer compression. These are measured file sizes. We have no network timing or cloud billing measurements.

The planner includes a filter index, the [early-count comparison](../src/timing.mjs) and the [search for flexible plans](../src/reserve.mjs). These stay on the planner side of the route. For a simulation it passes only a line number and type of incident in the fragment, for example [line 5403 on localhost](http://127.0.0.1:3201/desk#trial.5403.short1). The small page recovers the six numbers, recomputes the original accepted order and replays the incident itself. The build compares these inputs against every row of the study. For a volunteer's own plan, the fragment carries the necessary counts and times. The user must verify them before acting.

## Live release

The [planner](https://main.d1y5r7za0sxewu.amplifyapp.com/) and [desk](https://main.d1y5r7za0sxewu.amplifyapp.com/desk#trial.5403.short1) went live on 27 December 2026. The project was on the AWS Free Plan. It had a zero app quota for Gen 3, so I used [Amplify Hosting’s manual deployment](https://docs.aws.amazon.com/amplify/hosting/userguide/manual-deploys.html) for the public site.

I built the [application source](../src/) locally and put only `dist/index.html`, `dist/desk.html` and `dist/team.html` at the ZIP root. Hosting serves them as a static website. Visitors need no account. The planner and desk run locally after loading. The optional [Scan My Shift](../scan/README.md) feature has its own Lambda function URL, a DynamoDB counter and EU Bedrock inference. Deployment of these resources is independent of the static ZIP. At release, Bedrock rejected the request due to its daily token quota. The app did not import any numbers. The Gen 3 configuration in this repository records the original build and routing choices. For the live site I set [Hosting rewrites](https://docs.aws.amazon.com/amplify/hosting/userguide/redirects.html) separately.

| Request | Target | Status |
| --- | --- | --- |
| `/desk` | `/desk.html` | 200 |
| `/desk/` | `/desk.html` | 200 |
| `/<*>` | `/index.html` | 404-200 |

Hosting job 19 added the [mobile handover and direct recount](../study/link/README.md). Only the three static files were deployed. The six paths matched the local build byte for byte. The Lambda, quotas and access remained unchanged.

Hosting job 18 added [fixed inspection sequences and a shared refusal](../study/incident/README.md). I verified the deployed Lambda template differed only in code and matched the local template after updating. The table, access, caps and expiry stayed unchanged. All six paths below matched the uploaded files byte for byte.

Hosting job 17 added direct register setup, [two local incident exercises](../study/incident/README.md) and retention of a competing driver report in the open tab. I checked the six routes below against the build byte for byte. The Lambda, quotas and permissions were unchanged.

Hosting job 16 on main deployed the shared driver update. Both [write orders](../study/start/live.txt) occurred when a pickup competed with a delay. The [browser trials](../study/start/README.md) include a request limit interruption. The Lambda update changed code only. The table, role, time limits and counters remain in place. [See the live competition between a change and a pickup](../study/release/live.txt). I matched six paths to the build byte for byte. The [shared rehearsal](../team/README.md) uses its own Lambda function and DynamoDB table in Stockholm. The optional [queue check](../scan/README.md) runs separately in Stockholm. I checked the live register against all 5,040 orders. The original queue check used one slot. I also tested [One Check Left](https://main.d1y5r7za0sxewu.amplifyapp.com/#one-check) live and received agreement on 57 after checking the plates and 48 when skipping the check in the second example. The earlier queue check update changed only the scanner function code. The fragment in [the new desk exercise](https://main.d1y5r7za0sxewu.amplifyapp.com/desk#takeover) stays on the device. The desk also accepts the existing handover links and checks the recorded lines before applying a new shelf count.

| Path | Bytes | SHA-256 |
| --- | ---: | --- |
| `/`, `/index.html` | 898,531 | `21723df736c7512264850d0dbefc5efb4154eef2c65a430d28e62acc50a6a883` |
| `/desk`, `/desk/`, `/desk.html` | 63,703 | `7987b28a5edf45ee7dfa438bcfd297fc9364f5e7be8148e6f8001032703f6b9e` |
| `/team.html`, `/team` | 31,127 | `513936184a4840377b4febc94610da9a16d576c3671b80f064d22e6ebd94a00d` |

[Compare both orders](https://main.d1y5r7za0sxewu.amplifyapp.com/desk#room) on the same standalone route. The phone enumerates 5,040 orders, previews the trade-off and replays the chosen order from the handover file. No inventory or model endpoint is required.

On the updated site, the [combined-risk example](https://main.d1y5r7za0sxewu.amplifyapp.com/#both) opened a desk checklist for 59 sets at 14:00 with 180 still booked for 15:45. The phone needs no copy of the experimental grid or reserve search. It reads the resulting revised schedule and quantity.

I reopened the [checked slip](../scan/hand-reopen.png) after the school collected its 57 sets and verified that the unchecked crate and five-minute cost survived. I also compared the [unchanged queue on shift 12](../study/raw/twelve.png) with the printed order.

For the original release, an Astra reviewer used Chrome on the live site to try the one-minute delay, the [last-crate choice](https://main.d1y5r7za0sxewu.amplifyapp.com/#last), the 60-versus-59 spare plates and the [no-spares shift](https://main.d1y5r7za0sxewu.amplifyapp.com/desk#swap). These checks establish behaviour in simulated scenarios. They do not measure results for a real tableware bank.

[Five-minute buffer](https://main.d1y5r7za0sxewu.amplifyapp.com/desk#five) opens on the same small route. In the deployed test, the two-swap plan still had three minutes to spare under a five-minute overrun. The one-swap plan missed the pickup by five minutes.

## Optional verification

To repeat the check, obtain revision `554ab0a7d67c5f12181c09873c1cf19afa3b270a` from the linked repository and install its Amplify skill into the project as described above. Run `npm run check:skill`. It checks the count and skill digest, reports the reference digests, and asserts the route and output settings. Compare them to [verification.txt](verification.txt).

The development skill is excluded from distribution. The ordinary build and tests need neither that checkout nor cloud credentials. These records establish local use of the skill. The live checks above are separate from that installation record.
