# Vibe Diary - Code Review Demo

Vibe Diary is a lightweight playground for showcasing structured code review output. It ships with a deliberately broken PHP file (`code.php`), a JSON schema that describes review payloads, and a small static UI that renders the review data. Use it to practice writing automated review summaries or to demo code review tooling without needing external services.

## Quick start

1. Install Node.js 18 or newer.
2. From the project root run `node server.js`.
3. Visit `http://localhost:3000` to open the review dashboard.
4. The dashboard serves whatever lives in `data/code_review_data.json`, so edit that file to see live updates and refresh the browser.

## Reviewer walkthrough

The `screenshot` directory captures each major surface of the demo UI.

![Dashboard hero card showing review metadata and status pills](screenshot/5.png)
![Summary card pairing the blocked status with key takeaways](screenshot/4.png)
![Key findings called out in the summary bullet list](screenshot/3.png)
![Issue detail card describing the malformed PHP opening tag](screenshot/1.png)
![Metrics grid highlighting total issues and blocking count](screenshot/2.png)

These screens walk a reviewer from the high level status through the specific blockers found in `code.php`. Use them in slide decks or pull requests to illustrate how the JSON response renders in the UI.

## Creating a code review result

1. Review the schema in `code_review.json` to understand every field the UI consumes.
2. Start from `sample_code_review.json` or `data/code_review_data.json` and duplicate the structure for your own run.
3. Populate the `metadata` block with reviewer identity, tool info, and review scope so the header renders properly.
4. List issues in the `issues` array. Tie each issue to files via the `files[].issue_ids` mapping and add corrective guidance in `recommendation`.
5. Update `summary.severity_counts` and `metrics` to reflect the severity breakdown and aggregate stats. The dashboard derives the pills and metric tiles from these values.
6. Save your JSON to `data/code_review_data.json` (or another file in `data/`), then refresh the browser to preview the result.
7. Optionally validate the document with AJV or a compatible JSON Schema validator: `npx ajv validate -s code_review.json -d data/code_review_data.json`.

Following these steps ensures your review payload renders cleanly and conveys the critical findings for the reviewer or developer consuming it.

## Useful artifacts

- `code.php` - the intentionally flawed PHP script that reviewers analyze.
- `sample_code_review.json` - a fuller reference review demonstrating blockers, majors, nits, actions, and notes.
- `review_response.json` - an example of a blocked review when source code was unavailable.
- `daily_vibe.json` and `diet_response.json` - auxiliary datasets you can swap into the UI if you experiment with other visualizations.
- `schema.json` - base schema definitions shared across multiple demo payloads.

## Contributing

Updates are welcome. Keep the JSON payloads valid against `code_review.json`, and prefer ASCII text so the CLI tooling remains friendly across environments.
