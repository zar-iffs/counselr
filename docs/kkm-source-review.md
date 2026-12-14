# KKM source review log

This file records which KKM source each shared template in `lib/shared-seed.json` was written from, and when it was last checked against that source. Update it whenever the templates are re-checked or a new KKM version comes out.

## Sources in use (26 Nov 2026)

| Source | Templates | Where the link is stored |
|---|---|---|
| KKM counselling checklist, *Borang Penilaian Kemahiran Kaunseling* **ver. 1/2026** (`borang-penilaian-kemahiran-kaunseling-ver.1.2026.pdf`) | 156 | `checklistSource` / `checklistPage` |
| KKM methadone counselling manual (2019), codes 01–09 | 9 | `checklistSource` |
| KKM TB counselling guidance | 9 | `checklistSources` / `sourceReferences` |
| NDMaPS Protocol, 3rd edition (2026), with FUKKM for the 24-hour patch | 8 | `checklistSources` / `sourceReferences` |
| KKM *Topical Preparations Counselling Guide for Pharmacist*, 1st edition (2018, file dated 01.08.2019, `topical-preparation-counselling-guide-pharmacist-ed1.2018-01.08.2019.pdf`) | 5 new (`kkm-topical-*`), plus extra points in Tar and Emollient | `checklistSource` / `sourceReferences` (PDF page = printed page + 7) |

## Last check against the source

| Date | Source version | Scope | Result |
|---|---|---|---|
| 26 Nov 2026 | Checklist ver. 1/2026 (text copy of the PDF supplied by Zar) | The 21 templates edited in PR #2, plus a storage check of every template sourced from the checklist | The 21 edits were compared section by section with the checklist and corrected to match it (for example: GTN 3-dose rule, emergency contraception 2-hour vomiting window, iron and lithium interaction intervals). The checklist marks Storage as mandatory, and 48 templates had no storage point, so one was added from each checklist page. 7 templates were moved to a better-fitting category. The other templates were not re-read line by line in this pass. |
| 11 Dec 2026 | Checklist ver. 1/2026 (text copy) | Cleaning section (marked mandatory) of all 9 inhaler and VHC checklists | Added a Cleaning point to each from its KKM page: dry wipe for Accuhaler, Breezhaler, Ellipta and Turbuhaler (Turbuhaler also matches the Symbicort insert); damp wipe for Respimat; weekly casing rinse for pMDI; weekly cleaning per product insert for the three VHCs, because KKM gives no generic VHC steps. |
| 11 Dec 2026 | Topical Preparations Counselling Guide for Pharmacist, 1st ed. (copy supplied by Zar via Google Drive; the KKM site blocks cloud downloads) | Every preparation with a counselling monograph in the guide (30 entries) compared with the library | 25 were already covered by a KKM checklist ver. 1/2026 template. 5 were missing because the KKM checklist has no page for them, so they were added from the guide: potassium permanganate (dilution table, colour check, fresh use), Whitfield ointment, tacrolimus ointment, silver nitrate solution and dithranol. Storage and safety points not in the guide come from the product information or patient leaflet listed on each Source tab. Tar gained the LPC, coal tar 20% bath (1 capful in 10 L, soak 20 min), Ung Cocois Co and shampoo steps; Emollient gained the cotton-wool soap-substitute method, 2–4 times daily and fall precautions. Items only in the guide's Appendix ii dispensing list (e.g. Castellani's paint, magnesium sulphate paste, hydroquinone, methoxsalen, sulfacetamide, zinc oxide, calamine with menthol) have no counselling points in the guide and were not added. |

Points that are kept but are **not** in the checklist (taken from product information or standard practice): nystatin denture and feeding-item hygiene; methotrexate trimethoprim/co-trimoxazole warning; lamotrigine and oestrogen-containing contraceptives; amitriptyline and mirtazapine usually taken at night.

Asthma inhaler points added 11 Dec 2026 from the **GINA Summary Guide 2026** (pp22–25, 29–30, 33–34), because the KKM checklist ver. 1/2026 has no SMART/MART content and no interval between a salbutamol and a budesonide inhaler: SMART/MART with ICS-formoterol (pMDI and Turbuhaler) and the two-inhaler point (pMDI). No time gap between a salbutamol and an ICS inhaler is stated in KKM checklist ver. 1/2026, the KKM/MaHTAS CPG Management of Asthma in Adults (2nd ed., 2024), GINA 2026 or the Symbicort Turbuhaler Malaysian package insert (NPRA Quest3+, revised 30 Sep 2024), so the note gives no gap (Zar, 11 Dec 2026). A "bronchodilator first, wait about 5 minutes" rule appears only in nursing study material, not in guidelines. GINA says to take ICS straight after SABA where ICS is prescribed with each reliever use; the CPG says SABA should always be taken together with ICS. The Turbuhaler SMART point follows the Symbicort insert (age 12+, max 6 per occasion, usually ≤8 and up to 12 a day briefly), which is stricter than GINA for children 6–11.

## How to re-check when KKM publishes a new version

1. Download the new PDF (the site may block cloud servers; download it on your own computer and upload it if so).
2. List the templates that cite the old file: search `lib/shared-seed.json` for the old file name in `checklistSource`.
3. For each template, open the page in `checklistPage` and compare every counselling point. The PDF's page numbers may shift between versions, so find the medicine by name.
4. Edit `text` and `checklist` together. `text` bullets become the selectable MyPhIS points; `checklist` holds the same points (often with **bold** labels). Keep each `text` at 1,800 characters or less (a test enforces this).
5. Update `source`, `checklistSource`, `checklistPage` and `sourceName` to the new version.
6. Run `npm test`, then add a row to the table above with the date, version, scope and result.

No database change is needed: shared templates are bundled with the app.
