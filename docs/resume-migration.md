# Experience migration review

<!-- cspell:ignore wxconnect mktemp -->

The December 2026 audit compared the flat records at `c804c046` with `e61e11f`. The migration was already applied. Do
not regenerate IDs or reapply the rewrite. Each start month below identifies one baseline file. Its **entire filename
stem** remains the role ID and web fragment. Each of the 45 accomplishment anchors combines that stem, `--` and the
local ID.

| Organization              | Project                                  | Role file prefixes        |
| ------------------------- | ---------------------------------------- | ------------------------- |
| l3harris                  | gccs                                     | 2026-07, 2025-06, 2024-05 |
| l3harris                  | l3harris-rfims                           | 2021-09, 2019-06          |
| aws                       | aws-marketing-technology                 | 2021-08                   |
| harris                    | harris-rfims                             | 2018-07                   |
| harris                    | gwsas                                    | 2016-09                   |
| harris                    | goes-r                                   | 2016-04                   |
| harris                    | wxconnect                                | 2014-01                   |
| harris                    | harris-internal-research-and-development | 2013-07                   |
| professor-charles-killian | tcp-keep-alive-research                  | 2012-09                   |
| boston-scientific         | clinical-study-data-migration            | 2012-05                   |

## Read-only review

Compare each old file with the same path at HEAD using `git show`. Join the new role to its project and organization by
ID before comparing. Review differences before any write. Never merge RFIMS across employers.

- Organization and project URLs matched, including the TCP article. The SOLAR-1, architecture paper and spectrum
  references stay on projects. The poster moved to the GOES-R accomplishment with an absolute site URL. The CloudWatch
  pull request moved to the AWS accomplishment. WxConnect adds the observed data reference. JSON groups these links by
  project.
- GCCS and L3Harris RFIMS had different scope lists across roles. Each project retains the union. All five scope IDs
  survive. The latest leadership wording changed, retaining the 30+ engineer count.
- Freeze the clock before importing the résumé module in each revision at `2026-12-01T00:00:00Z`. Compare published
  entries and JSON work by ID, then skill evidence by skill ID. All 13 employment roles retained their dates, titles,
  employer, eligibility, leadership counts and badges. Global ordering now places AWS between the overlapping advisory
  role and the earlier chief role. All 39 existing scores, months, last use and supporting IDs matched. Only the deputy
  adds Amazon EKS (Regular, 14 months, last used June 2025). String highlights and skill keywords remain.

## Rollback rehearsal

Run from the repository root in a checkout with both commits available. This restores the 13 files in a disposable
directory and compares them byte for byte with a second extraction. It leaves the checkout untouched.

```sh
scratch=$(mktemp -d) || exit 1
mkdir "$scratch/old" "$scratch/trial"
git archive c804c046 src/content/experience | tar -x -C "$scratch/old"
git archive e61e11f src/content/experience | tar -x -C "$scratch/trial"
git archive c804c046 src/content/experience | tar -x -C "$scratch/trial"
diff -r "$scratch/old" "$scratch/trial"
```

For a full rollback, stage the entire baseline in isolation so its CMS, schemas and renderers travel together. Preserve
subsequent edits separately. Keep legacy flat reads and string highlights until replacement data passes unit, build,
schema and browser checks. Use the local CMS fixtures only.
