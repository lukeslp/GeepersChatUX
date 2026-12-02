# Geepers Chat

I use Geepers Chat to prototype a React/Vite chat interface exported from Figma. I included sample conversations, provider settings, reference panels, and a hexagonal brainstorming view.

The original design is available at https://www.figma.com/design/WTIA8055s2mXlljvYYYpTn/Geepers-Chat.

## Run and build

With Node.js and npm installed:

```sh
npm install
npm run dev
```

Build the static site into `dist/`:

```sh
npm run build
```

## Working interactions and limits

- Switch between sample conversations, start a conversation, and send messages that receive a fixed simulated reply after a delay.
- Toggle the theme, open settings and reference panels, and switch between chat and the sample hex grid.
- Choose providers and models, edit a sample server URL or system prompt, and adjust generation and voice settings.

Replies, connection tests, voice controls, tools, and provider integrations are simulated. No model or provider requests are made. Image attachment and microphone buttons are placeholders. Model lists and references are sample data, and generation settings do not affect replies.

Settings, including the theme, server URL, system prompt, and provider/model selections, persist in browser localStorage under `geepers-settings-v1` when storage is available. Conversations last only for the current page session. API-key entry is disabled, keys are never saved, and loading older settings removes previously stored keys. Clear the localStorage entry to reset preferences.

The stylesheet requests Google Fonts; system fonts provide a fallback when offline.

## License and third-party material

The project is licensed under the [MIT License](LICENSE). React, React DOM, Lucide icons, Tailwind CSS, and Vite are third-party dependencies with their own licenses. The unused vendored shadcn/ui components and fallback-image component have been removed; see [attributions](ATTRIBUTIONS.md).
