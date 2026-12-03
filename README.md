# Tripo 3D for Activepieces

<img src="https://cdn.acedata2.cloud/tripo/catalog/tripo-icon-a80c573eb58a.png" alt="Tripo 3D" width="72">

[简体中文](README.zh-CN.md)

Create a Tripo 3D model from a text prompt, one image or multiple views, then recover the original task by task ID or trace ID. The lookup also reads existing model-processing or rig-check tasks. [Public API contract](https://docs.acedata.cloud/openapi/tripo.json)

## Install

In self-hosted Activepieces 0.94.0 or later, open **Platform Admin → Catalogue → Pieces → Install Piece**. Select **NPM Registry** and enter `@acedatacloud/piece-tripo` version `0.1.1`. To build a local archive, run `npm ci`, `npm test` and `npm pack`, then select **Upload Archive**. This independently maintained package is not represented as a listing in the Activepieces shared catalogue.

## Connect your application

Open an application with Tripo API access and copy its **API KEY**, or create a dedicated key under **Manage Keys → Create**. If your key uses **Allowed APIs**, allow `/tripo/generations` and `/tripo/tasks`. Enter the key in the Activepieces connection without a Bearer prefix. Check your application balance and current API pricing before running a generation. [Applications](https://platform.acedata.cloud/console/applications?utm_source=activepieces&utm_medium=referral&utm_campaign=evergreen) · [API pricing](https://platform.acedata.cloud/models?utm_source=activepieces&utm_medium=referral&utm_campaign=evergreen)

## Run the quickstart

Import [the example flow](examples/tripo-quickstart.json) and select your connection on both steps. Choose **Text prompt**, **Single image URL** or **Multiple image views**. For multiple views, provide a JSON array of 2–4 public HTTPS image URLs or `null` values in front, left, back, right order; the front and at least one other view are required. Use only material you are authorized to process.

The creation step submits one potentially billable asynchronous request and returns `task_id`. Keep **Retry on Failure** off for creation. The lookup step retrieves that same ID; it also accepts an original trace ID. A response remains pending until the task has a completion time, even if a preview is present. If pending, repeat only the lookup step later. A completed result exposes the model URL, preview, format and assets when present. A rig-check result exposes its structured status. An unresolved ID is distinct from a failed task.

Timeouts and 429 responses are not automatically retried. When submission fails before returning a task ID, check the original application request history before resubmitting. The Piece does not fetch reference URLs; it sends them to the fixed Ace Data Cloud API. Output URLs may expire.

Ace Data Cloud independently maintains this integration. The current service and model availability depend on your application permissions and the live API contract.
