# Shop manager's guide

Everything here happens on github.com. You do not need to install anything.

## Turn the site on (once)

1. Open **Settings**, then **Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. Open **Actions**, pick **Publish the site**, press **Run workflow**.
4. Two minutes later it is live at https://just8anwar.github.io/used-to-be-free/

## Someone sends in a rip-off

1. The form becomes an issue. A robot checks it for missing fields, duplicates and dead links, and replies.
2. If the robot finds a problem, the sender edits the issue and the robot checks again.
3. If it passes, **open both links yourself**. The robot knows a link works. It does not know if it tells the truth.
4. Add the label **approved**. The robot saves it, publishes the site and closes the issue.

Not good enough? Close the issue.

## Add or change a deal yourself

- **Add:** use the same form as everyone else, then label it **approved**.
- **Change:** open `data/entries/`, click the file, click the pencil, edit, commit. The site updates by itself.
- **Remove:** open the file, press the three dots, **Delete file**, commit.

If a price changed, change `amount` and set `checked` under `priceSource` to today.

| Field | Meaning |
| --- | --- |
| `status` | `paid` = fully paywalled. `extra` = was included, now costs extra. `limited` = still free with limits. |
| `changed` | When it stopped being free: `2024`, `2024-05` or `2024-05-31`. |
| `plan` | The paid plan. Deals from one company with the same plan are only charged once on its receipt. |
| `coveredBy` | Optional. A bigger plan that already includes this one, so the receipt does not count both. |
| `featured` | Optional. `true` makes it a wide deal. One in ten is plenty. |
| `freeSince` | Optional. Only if a source says when it started being free. |

## Every Monday

The robot opens every link and looks for prices nobody checked in six months. If something needs you, it opens an issue called **Weekly shelf check**, and closes it once everything is fixed. Links that "refused robots" are usually fine.

GitHub pauses timed jobs after 60 days without changes in the repo. If that happens, open **Actions**, pick the job, press **Enable workflow**.

## When something is red

Open **Actions**, click the red run, read the last lines. It nearly always names the file and what is wrong with it, like `Missing: price link`. Fix that file and it runs again. The live site keeps showing the last good version until then.

## House rules

- No proof, no shelf space.
- Say `limited` if any free version is left. Being fair is what makes the jokes work.
- Joke about paywalls, not people. No logos.
