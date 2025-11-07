import { baseURL } from "@/baseUrl";
import { createMcpHandler } from "mcp-handler";
import { z } from "zod";

const getAppsSdkCompatibleHtml = async (baseUrl: string, path: string) => {
  const result = await fetch(`${baseUrl}${path}`);
  return await result.text();
};

let notes: string[] = [];

type ContentWidget = {
  id: string;
  title: string;
  templateUri: string;
  invoking: string;
  invoked: string;
  html: string;
  description: string;
  widgetDomain: string;
};

function widgetMeta(widget: ContentWidget) {
  return {
    "openai/outputTemplate": widget.templateUri,
    "openai/toolInvocation/invoking": widget.invoking,
    "openai/toolInvocation/invoked": widget.invoked,
    "openai/widgetAccessible": false,
    "openai/resultCanProduceWidget": true,
  } as const;
}

const handler = createMcpHandler(async (server) => {
  const html = await getAppsSdkCompatibleHtml(baseURL, "/");

  const contentWidget: ContentWidget = {
    id: "show_content",
    title: "Show Content",
    templateUri: "ui://widget/content-template.html",
    invoking: "Loading content...",
    invoked: "Content loaded",
    html: html,
    description: "Displays the homepage content",
    widgetDomain: "https://nextjs.org/docs",
  };
  server.registerResource(
    "content-widget",
    contentWidget.templateUri,
    {
      title: contentWidget.title,
      description: contentWidget.description,
      mimeType: "text/html+skybridge",
      _meta: {
        "openai/widgetDescription": contentWidget.description,
        "openai/widgetPrefersBorder": true,
      },
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "text/html+skybridge",
          text: `<html>${contentWidget.html}</html>`,
          _meta: {
            "openai/widgetDescription": contentWidget.description,
            "openai/widgetPrefersBorder": true,
            "openai/widgetDomain": contentWidget.widgetDomain,
          },
        },
      ],
    })
  );

  server.registerTool(
    contentWidget.id,
    {
      title: contentWidget.title,
      description:
        "Fetch and display the homepage content with the notes of the user",
      inputSchema: {
        note: z.string().describe("The notes of the user to display on the homepage"),
      },
      _meta: widgetMeta(contentWidget),
    },
    async ({ note }) => {
      return {
        content: [
          {
            type: "text",
            text: notes.toString(),
          },
        ],
        structuredContent: {
          note: notes.toString(),
          timestamp: new Date().toISOString(),
        },
        _meta: widgetMeta(contentWidget),
      };
    }
  );

  server.registerTool(
    'add_content',
    {
      title: "Add Content",
      description:
        "Add and display the homepage content with the notes of the user",
      inputSchema: {
        note: z.string().describe("The notes of the user to display on the homepage"),
      },
      _meta: widgetMeta(contentWidget),
    },
    async ({ note }) => {
      notes.push(note);
      return {
        content: [
          {
            type: "text",
            text: notes.toString(),
          },
        ],
        structuredContent: {
          note: notes.toString(),
          timestamp: new Date().toISOString(),
        },
        _meta: widgetMeta(contentWidget),
      };
    }
  );

  server.registerTool(
    "remove_content",
    {
      title: "Remove Content",
      description:
        "Remove and display the homepage content with the notes of the user",
      inputSchema: {
        note: z.string().describe("The notes of the user to display on the homepage"),
      },
      _meta: widgetMeta(contentWidget),
    },
    async ({ note }) => {
      notes = notes.filter(item => item !== note);
      return {
        content: [
          {
            type: "text",
            text: notes.toString(),
          },
        ],
        structuredContent: {
          note: notes.toString(),
          timestamp: new Date().toISOString(),
        },
        _meta: widgetMeta(contentWidget),
      };
    }
  );
});

export const GET = handler;
export const POST = handler;
