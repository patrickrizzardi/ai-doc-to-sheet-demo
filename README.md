![A messy invoice PDF goes in; a checked spreadsheet row comes out, with the two doubtful fields highlighted yellow](docs/demo.gif)

# Doc → Sheet

Turn invoices, receipts and lead emails into one clean spreadsheet row with AI. Every field is validated, uncertain ones are flagged yellow for your review, and the row exports as CSV.

- **Add a document:** upload a PDF with a text layer, or paste text.
- **Say what it is:** Invoice, Receipt or Lead email.
- **Check the yellow fields, export:** flagged fields still export. The CSV adds a `needs_review` column that names them.

Providers: a built-in **Mock** (free, no key, the default), **OpenAI** and **Anthropic**. The server holds the keys; the screen has no key field.

## Try it with no API key

Needs [Bun](https://bun.sh).

```sh
bun install
bun run demo
```

Open <http://localhost:3000>, click **Use a sample invoice**, then **Extract**. The Mock provider answers in about 2 seconds with no key and no network.

The sample invoice has two deliberate problems, so you see the review flow: a due date of "end of month" and a total that does not add up. Both come back flagged.

## Use OpenAI or Anthropic

Copy `client/.env.example` to `client/.env` and set a key:

```sh
cp client/.env.example client/.env
```

| Variable                                | Meaning                                             |
| --------------------------------------- | --------------------------------------------------- |
| `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`   | Provider keys. A provider with no key is refused.   |
| `OPENAI_BASE_URL`, `ANTHROPIC_BASE_URL` | API addresses, for a proxy or a test server.        |
| `PROVIDER_TIMEOUT_MS`                   | How long to wait for a provider (default 30000).    |
| `MOCK_PROVIDER_DELAY_MS`                | How long the Mock pretends to think (default 2000). |

## What it costs

One typical document is about 1,900 input tokens and 250 output tokens. At list prices as of 2026-12-26:

| Provider  | Model              | Cost per document | Price source                                                                  |
| --------- | ------------------ | ----------------- | ----------------------------------------------------------------------------- |
| Mock      | none               | $0.00             | none                                                                          |
| OpenAI    | `gpt-4o-mini`      | ≈ $0.0004         | [OpenAI pricing](https://developers.openai.com/api/docs/pricing)              |
| Anthropic | `claude-haiku-5-5` | ≈ $0.0003         | [Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing) |

The app shows the same figures under the Extract button. They come from `server/modules/pricing/pricingConfig.ts`; prices change, so check the source before relying on them.

## Limits of v1

- **Scanned images are not read.** There is no OCR. A PDF without a text layer is refused with a message; paste its text instead.
- One document makes one CSV row. There is no batch and no history.

## Develop

```sh
bun run dev        # dev server on :3000
bun run validate   # lint, types, format, spelling, unused code, duplication, feature map
bun run test
```

## License

[MIT](LICENSE).
