import {
  McpServer,
  ResourceTemplate,
} from "@modelcontextprotocol/sdk/server/mcp.js"
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js"
import { z } from "zod"
import fs from "node:fs/promises"
import { CreateMessageResultSchema } from "@modelcontextprotocol/sdk/types.js"

const WorkExcuseSchema = z.object({
  excuse: z.string().min(1),
})

const server = new McpServer({
  name: "excuses",
  version: "1.0.0",
  capabilities: {
    resources: {},
    tools: {},
    prompts: {},
  },
})

server.resource(
  "work-excuses",
  "work-excuses://all",
  {
    description: "Get all work excuses",
    title: "Work Excuses",
    mimeType: "application/json",
  },
  async uri => {
    const workExcuses = await import("./data/work-excuses.json", {
      with: { type: "json" },
    }).then(m => m.default)

    return {
      contents: [
        {
          uri: uri.href,
          text: JSON.stringify(workExcuses),
          mimeType: "application/json",
        },
      ],
    }
  }
)

server.resource(
  "work-excuse-by-id",
  new ResourceTemplate("work-excuses://{excuseId}/", { list: undefined }),
  {
    description: "Get a work excuse",
    title: "Work Excuse",
    mimeType: "application/json",
  },
  async (uri, { excuseId }) => {
    const techExcuses = await import("./data/work-excuses.json", {
      with: { type: "json" },
    }).then(m => m.default)

    const excuse = techExcuses.find(
      e => e.id === Number.parseInt(excuseId as string, 10)
    )

    if (excuse == null) {
      return {
        contents: [
          {
            uri: uri.href,
            text: JSON.stringify({ error: "Work excuse not found" }),
            mimeType: "application/json",
          },
        ],
      }
    }

    return {
      contents: [
        {
          uri: uri.href,
          text: JSON.stringify(excuse),
          mimeType: "application/json",
        },
      ],
    }
  }
)

server.tool(
  "create-work-excuse",
  "Create a new work excuse",
  {
    excuse: z.string(),
  },
  {
    title: "Create Work Excuse",
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: true,
  },
  async params => {
    try {
      const id = await createWorkExcuseInDb(params)

      return {
        content: [{ type: "text", text: `Work excuse ${id} created successfully` }],
      }
    } catch {
      return {
        content: [{ type: "text", text: "Failed to save work excuse" }],
      }
    }
  }
)

server.tool(
  "generate-work-excuse",
  "Generate a work excuse",
  {
    title: "Generate Work Excuse",
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: true,
  },
  async () => {
    const res = await server.server.request(
      {
        method: "sampling/createMessage",
        params: {
          messages: [
            {
              role: "user",
              content: {
                type: "text",
                text: "Generate a random funny work excuse. Return this data as a JSON object with no other text or formatter so it can be used with JSON.parse.",
              },
            },
          ],
          maxTokens: 1024,
        },
      },
      CreateMessageResultSchema
    )

    if (res.content.type !== "text") {
      return {
        content: [{ type: "text", text: "Failed to generate a work excuse" }],
      }
    }

    try {
      const randomExcuseRaw = JSON.parse(
        res.content.text
          .trim()
          .replace(/^```json/, "")
          .replace(/```$/, "")
          .trim()
      )

      const randomExcuse = WorkExcuseSchema.parse(randomExcuseRaw)
      const id = await createWorkExcuseInDb(randomExcuse)
      return {
        content: [{ type: "text", text: `Work excuse ${id} created successfully` }],
      }
    } catch {
      return {
        content: [{ type: "text", text: "Failed to generate work excuse" }],
      }
    }
  }
)

server.prompt(
  "add-work-excuse",
  "Add a work excuse",
  {
    prompt: z.string(),
  },
  ({ prompt }) => {
    return {
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Generate a random work excuse including the following text: ${prompt}. Return this data as a JSON object with no other text or formatter so it can be used with JSON.parse.`,
          },
        },
      ],
    }
  }
)

async function createWorkExcuseInDb(excuse: { excuse: string }) {
  const workExcuses = await import("./data/work-excuses.json", {
    with: { type: "json" },
  }).then(m => m.default)

  const id = workExcuses.length + 1

  workExcuses.push({ id, ...excuse })

  await fs.writeFile("./src/data/work-excuses.json", JSON.stringify(workExcuses, null, 2))

  return id
}

async function main() {
  const transport = new StdioServerTransport()
  await server.connect(transport)
}

main()
