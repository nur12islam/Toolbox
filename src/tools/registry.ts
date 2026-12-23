import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import {
  AlignLeft,
  ArrowLeftRight,
  Blend,
  BookImage,
  FileStack,
  IdCard,
  Layers,
  Minimize2,
  PenTool,
  Pipette,
  ScanFace,
  ScanQrCode,
  Scissors,
  Shapes,
  SlidersHorizontal,
  Sparkles,
  Type,
  Wand2,
} from 'lucide-react'

export type WorkspaceId = 'documents' | 'identity' | 'imaging' | 'brand' | 'utility'

export type WorkspaceDefinition = {
  id: WorkspaceId
  label: string
  shortLabel: string
  description: string
  accent: string
  icon: typeof Layers
}

export type ToolDefinition = {
  id: string
  name: string
  description: string
  category: string
  workspace: WorkspaceId
  accent: string
  icon: typeof Layers
  tag?: string
  processing: 'local' | 'cloud'
  keywords: string[]
  component: LazyExoticComponent<ComponentType>
}

const PhotoTool = lazy(() => import('./photo'))
const ImageTool = lazy(() => import('./image'))
const PdfTool = lazy(() => import('./pdf'))
const QrTool = lazy(() => import('./qr'))
const FaviconTool = lazy(() => import('./favicon'))
const ColorTool = lazy(() => import('./color'))
const GradientTool = lazy(() => import('./gradient'))
const MergePdfTool = lazy(() => import('./merge-pdf'))
const CompressPdfTool = lazy(() => import('./compress-pdf'))
const BackgroundRemoverTool = lazy(() => import('./remove-bg'))
const SignatureTool = lazy(() => import('./signature'))
const WordCounterTool = lazy(() => import('./word-count'))
const UnitConverterTool = lazy(() => import('./unit'))

/** Completely rearranged workspaces using rust-glass system colors */
export const workspaces: WorkspaceDefinition[] = [
  {
    id: 'documents',
    label: 'Documents & PDF',
    shortLabel: 'PDF Desk',
    description: 'Combine, slim down, and package documents into upload-ready PDFs.',
    accent: 'linear-gradient(135deg, #5856D6, #0A84FF)',
    icon: FileStack,
  },
  {
    id: 'identity',
    label: 'Forms & Identity',
    shortLabel: 'Forms',
    description: 'Draw crisp signatures and dial exam photos to strict KB limits.',
    accent: 'linear-gradient(135deg, #FF9500, #FF3B30)',
    icon: IdCard,
  },
  {
    id: 'imaging',
    label: 'Imaging & Cutouts',
    shortLabel: 'Imaging',
    description: 'Isolate subjects with clean cutouts or resize photos in seconds.',
    accent: 'linear-gradient(135deg, #FF2D6F, #AF52DE)',
    icon: Wand2,
  },
  {
    id: 'brand',
    label: 'Color & Brand',
    shortLabel: 'Brand Lab',
    description: 'Craft smooth CSS gradients, app icons, and inspected palettes.',
    accent: 'linear-gradient(135deg, #30B0C7, #0A84FF)',
    icon: Sparkles,
  },
  {
    id: 'utility',
    label: 'Text & Conversion',
    shortLabel: 'Quick Tools',
    description: 'Generate scannable QR codes, convert units, and count words.',
    accent: 'linear-gradient(135deg, #34C759, #30B0C7)',
    icon: Type,
  },
]

/** All 13 tools rearranged with brand-new unique icons and squircle tints */
export const tools: ToolDefinition[] = [
  // 1. Documents & PDF
  {
    id: 'merge-pdf',
    name: 'Merge PDFs',
    description: 'Combine multiple PDF documents in any custom order.',
    category: 'Documents & PDF',
    workspace: 'documents',
    accent: 'linear-gradient(135deg, #5856D6, #7D7AFF)',
    icon: Layers,
    processing: 'local',
    keywords: ['join', 'combine', 'append', 'pdf', 'pages'],
    component: MergePdfTool,
  },
  {
    id: 'compress-pdf',
    name: 'Compress PDF',
    description: 'Shrink large PDFs by tuning page resolution and JPEG quality.',
    category: 'Documents & PDF',
    workspace: 'documents',
    accent: 'linear-gradient(135deg, #AF52DE, #8944AB)',
    icon: Minimize2,
    processing: 'local',
    keywords: ['shrink', 'reduce', 'smaller', 'mb', 'kb', 'email', 'pdf'],
    component: CompressPdfTool,
  },
  {
    id: 'pdf',
    name: 'Photos to PDF',
    description: 'Pack scans or photos into a clean, multi-page A4 PDF.',
    category: 'Documents & PDF',
    workspace: 'documents',
    accent: 'linear-gradient(135deg, #0A84FF, #30B0C7)',
    icon: BookImage,
    processing: 'local',
    keywords: ['image', 'jpg', 'png', 'scan', 'a4', 'convert', 'pdf'],
    component: PdfTool,
  },

  // 2. Forms & Identity
  {
    id: 'signature',
    name: 'Signature Pad',
    description: 'Sketch a smooth signature with mouse, touch, or stylus.',
    category: 'Forms & Identity',
    workspace: 'identity',
    accent: 'linear-gradient(135deg, #FF2D6F, #FF5E8A)',
    icon: PenTool,
    tag: 'New ink',
    processing: 'local',
    keywords: ['sign', 'draw', 'transparent', 'png', 'autograph', 'form'],
    component: SignatureTool,
  },
  {
    id: 'photo',
    name: 'Exam Photo Resizer',
    description: 'Crop passport photos and signatures to exact dimensions & KB limits.',
    category: 'Forms & Identity',
    workspace: 'identity',
    accent: 'linear-gradient(135deg, #FF9500, #FFB340)',
    icon: ScanFace,
    tag: 'Popular',
    processing: 'local',
    keywords: ['passport', 'scholarship', 'crop', 'kb', 'resize', 'signature', 'exam'],
    component: PhotoTool,
  },

  // 3. Imaging & Cutouts
  {
    id: 'remove-bg',
    name: 'Background Eraser',
    description: 'Cut out photo backgrounds locally on your device — transparent PNG or solid fill.',
    category: 'Imaging & Cutouts',
    workspace: 'imaging',
    accent: 'linear-gradient(135deg, #FF3B30, #FF6961)',
    icon: Scissors,
    tag: 'On-device AI',
    processing: 'local',
    keywords: ['cutout', 'remove', 'transparent', 'background', 'portrait', 'object', 'local', 'png'],
    component: BackgroundRemoverTool,
  },
  {
    id: 'image',
    name: 'Image Resizer',
    description: 'Resize dimensions, convert JPEG/PNG/WebP, and compress images.',
    category: 'Imaging & Cutouts',
    workspace: 'imaging',
    accent: 'linear-gradient(135deg, #30B0C7, #40C8E0)',
    icon: SlidersHorizontal,
    processing: 'local',
    keywords: ['resize', 'compress', 'webp', 'jpeg', 'png', 'picture', 'optimize'],
    component: ImageTool,
  },

  // 4. Color & Brand
  {
    id: 'gradient',
    name: 'Gradient Mixer',
    description: 'Blend linear or radial gradients and copy clean CSS in one tap.',
    category: 'Color & Brand',
    workspace: 'brand',
    accent: 'linear-gradient(135deg, #FF2D6F, #5856D6)',
    icon: Blend,
    processing: 'local',
    keywords: ['css', 'linear', 'radial', 'blend', 'background', 'palette'],
    component: GradientTool,
  },
  {
    id: 'favicon',
    name: 'App Icon & Favicon',
    description: 'Design rounded icons from letters or emojis with live tab preview.',
    category: 'Color & Brand',
    workspace: 'brand',
    accent: 'linear-gradient(135deg, #FF9500, #FFCC00)',
    icon: Shapes,
    processing: 'local',
    keywords: ['icon', 'emoji', 'logo', 'favicon', 'png', 'browser', 'tab'],
    component: FaviconTool,
  },
  {
    id: 'color',
    name: 'Color Inspector',
    description: 'Inspect HEX, RGB, HSL, harmonies, and contrast ratios instantly.',
    category: 'Color & Brand',
    workspace: 'brand',
    accent: 'linear-gradient(135deg, #0A84FF, #5856D6)',
    icon: Pipette,
    processing: 'local',
    keywords: ['hex', 'rgb', 'hsl', 'picker', 'contrast', 'harmony', 'swatch'],
    component: ColorTool,
  },

  // 5. Text & Conversion
  {
    id: 'qr',
    name: 'QR Code Studio',
    description: 'Generate custom-colored high-res QR codes as PNG or SVG.',
    category: 'Text & Conversion',
    workspace: 'utility',
    accent: 'linear-gradient(135deg, #34C759, #30D158)',
    icon: ScanQrCode,
    tag: 'Fast',
    processing: 'local',
    keywords: ['qr', 'link', 'url', 'wifi', 'scan', 'svg', 'png', 'barcode'],
    component: QrTool,
  },
  {
    id: 'unit',
    name: 'Unit Converter',
    description: 'Convert length, weight, temp, area, volume, speed, and data.',
    category: 'Text & Conversion',
    workspace: 'utility',
    accent: 'linear-gradient(135deg, #30B0C7, #34C759)',
    icon: ArrowLeftRight,
    processing: 'local',
    keywords: ['meters', 'feet', 'kg', 'lb', 'celsius', 'bytes', 'kib', 'convert'],
    component: UnitConverterTool,
  },
  {
    id: 'word-count',
    name: 'Word Counter',
    description: 'Count words, characters, sentences, paragraphs, and read time.',
    category: 'Text & Conversion',
    workspace: 'utility',
    accent: 'linear-gradient(135deg, #5856D6, #AF52DE)',
    icon: AlignLeft,
    processing: 'local',
    keywords: ['text', 'essay', 'characters', 'reading', 'length', 'words'],
    component: WordCounterTool,
  },
]

export const categories = ['All tools', ...workspaces.map((w) => w.label)]

export function getWorkspace(id: WorkspaceId) {
  return workspaces.find((w) => w.id === id) || workspaces[0]
}

export function searchTools(query: string) {
  const needle = query.trim().toLowerCase()
  if (!needle) return tools
  return tools
    .map((tool, idx) => {
      const name = tool.name.toLowerCase()
      const desc = tool.description.toLowerCase()
      const cat = tool.category.toLowerCase()
      const keys = tool.keywords.join(' ').toLowerCase()
      let score = 0
      if (name === needle) score = 100
      else if (name.startsWith(needle)) score = 80
      else if (name.includes(needle)) score = 60
      else if (keys.includes(needle)) score = 40
      else if (desc.includes(needle)) score = 20
      else if (cat.includes(needle)) score = 10
      return { tool, score, idx }
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.idx - b.idx)
    .map((entry) => entry.tool)
}
