# KKM source review log

This file records which KKM source each shared template in `lib/shared-seed.json` was written from, and when it was last checked against that source. Update it whenever the templates are re-checked or a new KKM version comes out.

## Sources in use (26 Nov 2026)

| Source | Templates | Where the link is stored |
|---|---|---|
| KKM counselling checklist, *Borang Penilaian Kemahiran Kaunseling* **ver. 1/2026** (`borang-penilaian-kemahiran-kaunseling-ver.1.2026.pdf`) | 156 | `checklistSource` / `checklistPage` |
| KKM methadone counselling manual (2019), codes 01–09 | 9 | `checklistSource` |
| KKM TB counselling guidance | 9 | `checklistSources` / `sourceReferences` |
| NDMaPS Protocol, 3rd edition (2026), with FUKKM for the 24-hour patch | 8 | `checklistSources` / `sourceReferences` |

## Last check against the source

| Date | Source version | Scope | Result |
|---|---|---|---|
| 26 Nov 2026 | Checklist ver. 1/2026 | All 181 templates, clinical review (PR #2) | 21 templates updated from manufacturer product information (SmPC/package insert) and BNF-style references. **Not yet compared line by line with the PDF**, because pharmacy.moh.gov.my refuses connections from the cloud environment. This row will be updated once the uploaded PDF has been checked. |

### Templates edited in PR #2, awaiting PDF check

| Template | id | Checklist page |
|---|---|---|
| Nystatin Oral Suspension | `kkm-87` | 289 |
| Apixaban | `kkm-14` | 51 |
| Carbamazepine | `kkm-24` | 79 |
| Lamotrigine | `kkm-68` | 225 |
| Methotrexate | `kkm-75` | 252 |
| Lithium | `kkm-72` | 234 |
| Iron Supplements, Oral | `kkm-63` | 213 |
| Glyceryl Trinitrate (GTN) Sublingual Spray | `kkm-57` | 191 |
| Glyceryl Trinitrate (GTN) Sublingual Tablet | `kkm-58` | 193 |
| Emergency Contraception | `kkm-130` | 414 |
| Fentanyl, Transdermal Patch | `kkm-47` | 159 |
| Buprenorphine, Transdermal Patch | `kkm-22` | 73 |
| Adapalene | `kkm-5` | 18 |
| Podophyllum Paint | `kkm-94` | 307 |
| Methoxy Polyethylene-glycol Epoetin Beta | `kkm-76` | 255 |
| Follitropin Alpha (Recombinant Human FSH) | `kkm-49` | 166 |
| Follitropin Beta (Recombinant Human FSH) | `kkm-50` | 169 |
| Amitriptyline | `kkm-7` | 23 |
| Mirtazapine | `kkm-78` | 267 |
| Minocycline | `kkm-77` | 264 |
| Non-steroidal Anti-inflammatory Drugs (NSAIDs) / COX-2 Inhibitors | `kkm-85` | 284 |

## How to re-check when KKM publishes a new version

1. Download the new PDF (the site may block cloud servers; download it on your own computer and upload it if so).
2. List the templates that cite the old file: search `lib/shared-seed.json` for the old file name in `checklistSource`.
3. For each template, open the page in `checklistPage` and compare every counselling point. The PDF's page numbers may shift between versions, so find the medicine by name.
4. Edit `text` and `checklist` together. `text` bullets become the selectable PHIS points; `checklist` holds the same points (often with **bold** labels). Keep each `text` at 1,800 characters or less (a test enforces this).
5. Update `source`, `checklistSource`, `checklistPage` and `sourceName` to the new version.
6. Run `npm test`, then add a row to the table above with the date, version, scope and result.

No database change is needed: shared templates are bundled with the app.
