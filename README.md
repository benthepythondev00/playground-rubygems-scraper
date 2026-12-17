# RubyGems Scraper JSON schema explorer

Compare downloads for one gem version with the total across all versions. Inspect 14 fields in a RubyGems dataset, then generate a JSON input or a capped Python or cURL request for [RubyGems Scraper on Apify](https://apify.com/benthepythondev/rubygems-scraper).

## Open the explorer

[Save index.html](https://github.com/benthepythondev00/playground-rubygems-scraper/raw/refs/heads/main/index.html) and open the saved file in a modern browser. If you see source text, save it as `index.html`. The file works offline. No install or token is needed.

1. Choose a gem. The [saved Rails results](examples/rails.json) came from running the Actor locally against the [RubyGems search API](https://guides.rubygems.org/rubygems-org-api/) on 17 December 2026.
2. Expand `version_downloads`. For Rails 8.1.4.1 the sample has 10,001,710 downloads out of 833,775,245 across all versions, about 1.20%. Downloads count fetches, so the percentage cannot tell you how many applications use that release.
3. Use **Open JSON file** to examine an Apify dataset export up to 5 MB. Choose a JSON array with a gem `name`, a `version` string and `"source": "RubyGems"`. Files stay local. The share is unavailable when either count is missing, the total is zero or the version count exceeds the total.

![Rails version share, searchable row fields and request builder](explorer.png)

## Make an API request

Change **Search query** and **Max results** to generate fresh code. The bundled results stay unchanged. Choose **JSON** for Apify Console, **Python** for a preview before execution, or **cURL** for Bash. Keep your Apify token in the local environment variable `APIFY_TOKEN`. Never paste it into the explorer.

From the [downloaded repository](https://github.com/benthepythondev00/playground-rubygems-scraper/archive/refs/heads/main.zip), preview the [example input](examples/input.json) with Python 3.10 or later.

```sh
python3 examples/gems.py --dry-run
```

For one billable request choose **one** of the commands below. If a call times out, check Apify Console before retrying. The run can continue after the connection closes.

```sh
python3 examples/gems.py --run > result.json
# Alternatively, with Bash and curl 7.76 or later
bash examples/gems.sh > result.json
```

Open `result.json` in the explorer. Python writes a local `.gems-first-use.json` once per working directory after a nonempty RubyGems response. It contains only an event name and row count. The kit sends no analytics. A receipt says nothing about payment.

## Questions

**Which fields can I use in a package report?** Ruby developers and data analysts can compare package names, versions, download counts, license arrays, authors and project links. The [derived row schema](schema/row.json) describes the parser fields. The [Apify dataset view](schema/dataset.json) selects eight for display. The [output schema](schema/output.json) describes the results link.

**Why did I get fewer results than requested?** Build 1.0.4 reads a single results page. The [input schema](schema/input.json) allows 1 through 200 and defaults to 50. The explorer starts at three so the example stays small.

**What does a run cost?** The tool is free. At the [recorded Free plan rates](schema/snapshot.json), one 512 MB start costs $0.00005 and each saved row costs $0.002. The Python and cURL examples set `maxTotalChargeUsd` to $0.00605 for three rows. The JSON input does not set a spending limit. Check [current Apify pricing](https://apify.com/benthepythondev/rubygems-scraper/pricing) before running.

## Rebuild and test

With Python 3.10+ and Node.js 18+ in the repository root, run these offline checks.

```sh
python3 build.py
node --test tests/request.test.cjs
python3 -m unittest discover -s tests
```

The code is under the [MIT license](LICENSE). IBM Plex is covered by the [SIL Open Font License](OFL.txt). The sample metadata comes from the respective gem publishers. This independent tool is unaffiliated with RubyGems.
