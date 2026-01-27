# Seeed Solution Toolbox

A collection of IoT development and hardware configuration tools built with Astro Islands architecture.

## Features

- **ESPHome Config Generator** - Visual YAML configuration builder for XIAO ESP32 series
- **Tool Registry** - Scalable architecture for adding new tools
- **Dark Theme** - Modern dark UI with consistent design system
- **Static Output** - Fast, CDN-friendly deployment

## Quick Start

```bash
# Install dependencies
bun install

# Start development server
bun run dev

# Build for production
bun run build

# Preview production build
bun run preview
```

## Tech Stack

| Technology | Version | Purpose |
|------------|---------|---------|
| Astro | 5.x | Static site generation |
| Vue | 3.5 | Interactive components |
| Nanostores | 0.11 | State management |
| TypeScript | 5.x | Type safety |
| Bun | 1.x | Package manager |

## Project Structure

```
src/
├── layouts/           # Page layouts (BaseLayout, ToolLayout)
├── components/        # Shared UI components (ToolCard, Header)
├── styles/            # CSS variables and global styles
├── pages/             # Route definitions
│   ├── index.astro    # Homepage
│   └── tools/[tool]/  # Dynamic tool routes
└── tools/             # Tool modules
    ├── _registry.ts   # Tool registration
    └── esphome-config/ # ESPHome Config Generator
```

## Available Tools

### ESPHome Config Generator

Generate ESPHome YAML configurations visually:

- Select device base (XIAO ESP32C3, ESP32S3, etc.)
- Add sensors (BME680, SHT30, etc.)
- Configure parameters
- Real-time YAML preview
- Download configuration files

**URL**: `/tools/esphome-config/`

## Adding New Tools

1. Create a new directory under `src/tools/`
2. Add `meta.ts` with tool metadata
3. Create `Tool.astro` entry component
4. Export from `index.ts`
5. Register in `_registry.ts`

See [AGENTS.md](./AGENTS.md) for detailed instructions.

## Deployment

### Cloudflare Pages

```bash
wrangler deploy
```

Configuration is in `wrangler.toml`:

```toml
name = "seeed-solution-toolbox"
compatibility_date = "2026-01-26"

[assets]
directory = "dist"
```

### Other Platforms

The `dist/` directory contains static files deployable to:
- Vercel
- Netlify
- GitHub Pages
- AWS S3 + CloudFront

## Development

| Command | Description |
|---------|-------------|
| `bun run dev` | Start dev server at localhost:4321 |
| `bun run build` | Build for production |
| `bun run preview` | Preview production build |
| `wrangler deploy` | Deploy to Cloudflare Pages |

## Architecture Decisions

### Why Astro Islands?

- **Performance**: Static HTML with selective hydration
- **Flexibility**: Use Vue only where interactivity is needed
- **SEO**: Full HTML rendered at build time
- **Bundle Size**: Minimal JavaScript shipped to client

### Why Nanostores?

- **Lightweight**: ~1KB vs Pinia's ~10KB
- **Framework Agnostic**: Works with Vue, React, or vanilla JS
- **Simple API**: Just atoms and computed stores
- **Cross-Island Sync**: State shared between Vue components

## Links

- [Seeed Studio](https://www.seeedstudio.com/)
- [ESPHome](https://esphome.io/)
- [XIAO ESP32 Series](https://wiki.seeedstudio.com/xiao_esp32c3_getting_started/)

## License

MIT License
