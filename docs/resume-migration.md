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

## Competency contract (#255)

The Astro `skills` collection reads stable filename IDs from `src/content/skills`. Sveltia uses those slugs in role and
accomplishment `skills` lists and `skillDetails[].skill`. Its editor and preview call them competencies. Education uses
the same catalog IDs. Keep these keys and IDs when editing older entries. There is no second field to merge, migrate or
prefer.

In `experience.ts`, the selected IDs become role `competencies`. Optional details supply involvement and narrower dates
for `competencyUsage`. Missing details inherit Regular involvement and role dates. Validation rejects duplicate or
unselected details, invalid intervals and unknown IDs. Badges are derived, never stored. They show up to four eligible
technologies plus Core entries up to six total. Occasional use still contributes to technical evidence.

Only published roles contribute. Draft and hidden records, hidden or draft parents and unselected independent projects
stay out. Automatic selection applies to employment. The website, print view, Markdown and plain text share the role
selection and featured expertise. The homepage takes up to three names per featured group. Engineering practices and
leadership appear as qualitative work without meters or synthetic zero scores.

### Download compatibility

The JSON exporter maps the same role IDs and month dates to work and projects. Existing clients can use the following
fields in `/resume.json`.

- Read full competency names from `work[].skills` and `projects[].keywords`, including qualitative work. These lists are
  independent of badge limits.
- Read technical names and additional keyword groups from `skills[].keywords`. Join `skillEvidence[].roleIds` to work or
  project IDs. Each technical row retains its catalog ID, name, category, distinct months, last use month, numeric score
  and featured flag. Overlapping months use the strongest involvement. Missing evidence means unrated. A low score is
  still a rating.
- Use `experienceProjects[].roleIds` for project context and `leadership` for selected highlights. Neither supplies a
  familiarity score.

Repository checks consume the downloads and validate the official JSON Resume schema. Searches of indexed GitHub code
for the production download URL and the owner's evidence references identified no external requirement for a
competencies extension. Clients outside search results may still rely on the current keys. Keep the endpoint unchanged.

For rollback, revert the terminology commit and rebuild. No content rewrite or migration window is needed. To compare
releases, freeze the clock before importing the resume module as in `exports.test.ts` and compare serialized JSON for
the same content and month. December 2026 matched byte for byte.
