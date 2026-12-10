# Project report sources

The academic project reports use original project materials inspected on 2026-09-18. Reference article screenshots supplied by the author guided typography and layout only; their text and benchmark numbers are not project evidence.

## Presentation and maintenance

- `assets/js/academic-reports.js`: bilingual report copy as ordered blocks (paragraphs, headline numbers, charts, figures, tables, code), captions, sources and downloads. All seven reports, including Library, live here.
- `assets/js/academic-report.js`: full-page report renderer (contents, current-section bar, facts column, full-size image viewer).
- `assets/js/academic-charts.js`: interactive, animated SVG charts drawn in the browser. Every chart view reads `window.ACADEMIC_CHART_DATA`; nothing is plotted from hand-entered or simulated values.
- `node scripts/build-chart-data.mjs`: regenerates `assets/js/academic-chart-data.js` from `wro-training.csv`, `flower-training.json` and `library-evidence.json`. Run it whenever those files change.
- `assets/reports/`: published diagrams, authentic screenshots, notebook outputs and extracted training records.
- `node scripts/build-report-diagrams.mjs`: rebuild seven editable SVG diagrams from the documented project structures. Slightly irregular outlines are intentional; these are explanatory reconstructions, not screenshots of software.

Generated SVGs embed the locally licensed Inter font so exported figures retain their typography. Figure dimensions are declared in the report data to reserve space before lazy-loaded images arrive.

The browser charts replaced the earlier Matplotlib SVGs (`build-report-plots.py`, `build-library-plots.py`), which were removed. Chart views and their sources:

| View | Data |
| --- | --- |
| `wro-map`, `wro-loss` | `wro-training.csv`: mAP@0.5, mAP@0.5:0.95, train / val box loss per epoch |
| `flower-val`, `flower-gap` | `flower-training.json`: validation accuracy, and training minus validation accuracy, per epoch for cells 52 and 71 |
| `library-genres`, `library-returns`, `library-calendar` | `library-evidence.json`: completed loans by genre, on-time / late returns, loans per calendar day by month and weekday |
| `library-queries`, `library-storage` | `library-evidence.json` benchmark: the transcribed SHOW PROFILES and DATA_LENGTH observations below (log axis for time) |
| `library-distinct` | `library-evidence.json`: exact vs summed monthly distinct titles |

Source paths below identify the local material used for verification. They are not needed to serve the site. Only selected public-facing evidence was copied, not whole repositories, credentials or machine configuration.

## Library OLTP / OLAP

Source root: `D:/Singapore_Polytechnic/year2_sem1/DENG/CA2`.

Expanded on 2026-09-19 into a design study (now the `library` entry of `assets/js/academic-reports.js`). The operational schema is supplied course material, as identified in `OLTP_create.sql`; it is not attributed to the author as an original design. `DW_create.sql` credits the author's warehouse design. Both full ERDs use the final DDL field names, types, keys and relationships. Earlier screenshots in `erd_reasons.docx` explain the rationale but contain some superseded names; the final DDL takes precedence.

The warehouse uses a completed-loan grain, decimal duration and event-time age. Member history is Type 2-ready; `DW_insert.sql` currently joins the current member version. Future historical reporting needs both captured versions and event-time joins. Date_Dim covers 2020–2030; the analytical heatmap's denominator is restricted to the 2020–2025 observation period.

### Reconstructed data

`scripts/extract-library-evidence.py` loads the archived cleaned INSERT statements into an in-memory SQLite database solely to reconstruct aggregates. It does not execute MySQL procedures, connect to the original server or publish individual records. Published `library-evidence.json` includes the source SHA-256, aggregate counts, schema metadata and manually transcribed benchmark observations. Loan duration is computed from seconds and rounded to two decimal days, matching the warehouse measure.

- Source: 500 books, 1,265 copies, 301 members, 51 staff, 4 tiers, 12,344 loans; 14,465 rows in total.
- Completed loans: 12,343; open loans: 1.
- On time: 11,298; late: 1,045 (return calendar date after DueDate).
- Weekend starts: 8,614 / 12,343, or 69.79%.
- Calendar denominator: 2,192 days in 2020–2025, including 602 zero-loan days. Heatmap cells pool matching months and weekdays across those six years and divide by all corresponding calendar days.
- Weighted mean / mean of monthly means: Business 8.9279 / 8.7039 days; Research Journal 9.2618 / 9.2007 days.
- Exact / summed monthly distinct titles: Business 37 / 479; Research Journal 96 / 1,265. An exact distinct count at a fixed grain is valid; summing overlapping groups is the error.

### Archived materialized-aggregate experiment

The expanded inspection found the individual Word submission `CA2_individual_template.docx`, including its original result screenshots. This supersedes the earlier note that only profiling scripts were available. The report and screenshots were read locally; no experiment was rerun or performance inferred from the offline reconstruction.

The `word/media/image11.png` SHOW PROFILES capture contains six observations, transcribed without rounding before converting seconds to milliseconds:

| Query | Base, ms | Aggregate, ms |
| --- | ---: | ---: |
| Q5 genre volume | 1234.16825 | 0.469 |
| Q8 genre late-return rate | 1097.81475 | 0.352 |
| Q2 weekday volume | 411.04550 | 0.36375 |

The submitted report specifies MySQL 8.0.43, a warm buffer pool, one machine and no concurrent workload. These are individual recorded executions, not repeated-run averages or production guarantees. `create_loanFactBig.sql` makes six doublings: 12,343 × 64 = 789,952 rows. Dimensions and value cardinalities remain unchanged.

The `word/media/image12.png` storage capture reports `DATA_LENGTH / 1024 / 1024` rounded to two decimals: 46.56 MiB for the large fact and 0.02 MiB for each aggregate (10 genre rows and 7 weekday rows). Index storage is excluded. Its 787,384 `TABLE_ROWS` value is an InnoDB estimate, not a contradictory exact count.

`cron_task.sql` builds a shadow table and swaps names with one `RENAME TABLE` statement. The actual procedure refreshes only Agg_Genre, from the original Loan_Fact; the benchmark aggregates were populated from Loan_Fact_Big. The 02:00 MySQL event assumes ETL completion but does not enforce a dependency. The report explicitly identifies coordinating both aggregates with successful ETL as future work. The rename can wait for metadata locks; it is not a claim of zero blocking.

Technical semantics were checked against primary documentation: [MySQL 8.0 view support](https://dev.mysql.com/doc/refman/8.0/en/faqs-views.html), [RENAME TABLE](https://dev.mysql.com/doc/refman/8.0/en/rename-table.html), and [TABLES metadata](https://dev.mysql.com/doc/refman/8.0/en/information-schema-tables-table.html).

### Rebuild

```powershell
python scripts/extract-library-evidence.py --source 'D:/Singapore_Polytechnic/year2_sem1/DENG/CA2'
node scripts/build-library-diagrams.mjs
node scripts/build-chart-data.mjs
```

Only the first step needs the local source project. The diagram builder and chart-data builder consume the committed aggregate JSON. Four SVG design diagrams are generated; the six quantitative views are drawn in the browser from the generated chart data. Quantitative geometry is exact; the hand-drawn treatment is confined to diagram outlines.

## WRO robot and detector

Control source: `D:/Singapore_Polytechnic/competitions/WRO2025/python/clone/WRO2025_ComputerSC` (`comm.py`, `jetson_main.py`, `drive.py`, `arm.py`).

Experiment archive: `D:/Singapore_Polytechnic/competitions/WRO2025/computer_vision/jetson_nano/yolov5-master/runs/train/lego_yolov11_custom`.

- `wro-training.csv`: copied recorded `results.csv`, 143 epochs.
- Configuration checked against `args.yaml`: 640-pixel input, batch 8, AdamW. Do not infer that cosine scheduling was active in this particular experiment.
- Best recorded mAP@0.5: **0.79995 at epoch 114**; mAP@0.5:0.95 at that epoch: **0.44646**. Final mAP@0.5: **0.75563**.
- `wro-predictions.jpg`: original `val_batch0_pred.jpg`.
- `wro-confusion.png`: original `confusion_matrix_normalized.png`.

These are validation artifacts from one archived experiment. They are not independent test-set results, embedded inference latency, or competition mission success rates. No ablation comparison is made across different archived runs.

## SPCO website

Source: `D:/Singapore_Polytechnic/cca/spco/website/SPCO-website`, including `public/index.html` and `public/works.html`.

`spco-website.webp` is a browser screenshot of the actual deployed homepage at `https://sgpolyco.vercel.app/`, captured 2026-09-18 at 1440 × 960. The layer diagram is a design interpretation of the existing implementation. Performance and accessibility measurement suggestions describe future evaluation, not completed audits of the SPCO site.

## GoodFarm

Source: `D:/Singapore_Polytechnic/year1_sem2/BED/EXAM/CA2/bed-ca2-YuYiYang07`.

`health-website.webp` is the original `public/index.html` rendered in Chrome at 1440 × 960. This capture demonstrates the frontend, not a running authenticated backend session. The MVC and failure-path diagrams follow `src/routes/challengeRoutes.js` and `src/controllers/challengeController.js`.

The challenge-creation controller attempts a compensating delete when reward deduction fails. This must not be described as a true atomic database transaction. The report identifies transaction and concurrency work as a next iteration.

## Computing notes

Source: `D:/computer_Sc_learning/github_computer_notes/computer_study_notes` (README and directory listing). The directory excerpt uses the actual topic folder names. Fork attribution to Goh An Jun is retained from the author's project record. The reading / running / explaining / revisiting diagram describes intended editorial practice, not a verified automated execution pipeline.

## Flower CNN

Source: `D:/computer_Sc_learning/AI/deep_learning/training_python_script/basic/图像分类系统.ipynb`.

`flower-training.json` contains the 30 saved epoch records from each of notebook cells 52 and 71, parsed from output text. The same seeded 90/10 directory split is used in both experiments (seed 111, 180 × 180 RGB, five classes). The regularized model adds augmentation and two Dropout(0.2) layers.

| Recorded run | Best validation accuracy | Final training accuracy | Final validation accuracy |
| --- | ---: | ---: | ---: |
| Baseline | 69.48% | 99.97% | 68.12% |
| Augmentation + Dropout | 77.93% | 81.62% | 77.93% |

Final train–validation gaps: 31.85 and 3.69 percentage points. These are two single runs, not multi-seed or independent test-set claims. `flower-notebook-67.png` is the original saved augmentation-grid output.

## Job-posting analysis

Source: the author's PDAS CA1 notebook under `D:/Singapore_Polytechnic/year1_sem2/PDAS/CA1`, named `“DAAA1B06-2526458-YUYIYANG.ipynb`.

`statistics-notebook-113.png` and `statistics-notebook-125.png` are the original saved histogram and state-comparison box plot. The report describes cleaning, hourly-salary normalization and the filtered technology-posting population. Interpretations about remote work or company location remain hypotheses. The charts are not a representative labour-market ranking or causal evidence.
