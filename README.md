# mcp-excuses-server

An **MCP (Model Context Protocol) stdio server** that exposes a small “work excuses” dataset as **resources**, and provides **tools** to add (and optionally generate) new excuses.

## What it provides

- **Resources**
  - `work-excuses://all` — fetch all excuses
  - `work-excuses://{excuseId}/` — fetch a single excuse by id
- **Tools**
  - `create-work-excuse` — append an excuse to `src/data/work-excuses.json`  
    Input: `{ "excuse": string }`
  - `generate-work-excuse` — (optional) generate an excuse via MCP sampling, then save it
- **Prompt**
  - `add-work-excuse` — prompt template for generating an excuse that includes your text

## Running locally

### Install

```bash
npm install
```

### Run the MCP server (stdio)

```bash
npm run server:dev
```

### Demo in Cursor

This repo includes `.cursor/mcp.json` so you can add the server to Cursor with zero setup. It runs:

- command: `npx`
- args: `tsx src/server.ts`

Once loaded, you should see an MCP server named **`excuses-mcp-server`** and be able to browse the resources/tools/prompts listed above.

### Inspect with the MCP Inspector

```bash
npm run server:inspect
```

## Notes / gotchas

- **Sampling-dependent tool**: `generate-work-excuse` uses `sampling/createMessage`, so it only works in hosts that provide an LLM for MCP sampling.

