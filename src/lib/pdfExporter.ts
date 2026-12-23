import { jsPDF } from 'jspdf';
import { arrowLayers } from './arrowGeometry';
import 'svg2pdf.js';
import { STAR_POINTS, HEART_PATH } from './imageShapes';
import { useStore } from '../store/useStore';
import { useUI } from '../store/useUI';
import { resolveLocalMedia } from './mediaResolver';
import type { NodeModel } from '../types/store';

export function escapeXml(unsafe: string): string {
  if (!unsafe) return '';
  return String(unsafe)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const imageBase64Cache = new Map<string, Promise<string>>();

async function getCachedBase64(url: string): Promise<string> {
  if (!url) return '';
  if (url.startsWith('data:')) return url;
  if (!imageBase64Cache.has(url)) {
    imageBase64Cache.set(
      url,
      (async () => {
        let fetchUrl = url;
        if (!url.startsWith('blob:') && !url.startsWith('http://') && !url.startsWith('https://')) {
          const resolved = await resolveLocalMedia(url);
          if (resolved) fetchUrl = resolved;
        }
        try {
          return await urlToBase64(fetchUrl);
        } catch (err) {
          console.warn('Error resolviendo imagen a Base64 para PDF:', url, err);
          return url;
        }
      })()
    );
  }
  return imageBase64Cache.get(url)!;
}

async function urlToBase64(url: string): Promise<string> {
  const response = await fetch(url);
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function getInitials(given?: string, family?: string, fallback?: string) {
  const g = given?.trim() ? given.trim().charAt(0) : '';
  const f = family?.trim() ? family.trim().charAt(0) : '';
  if (g && f) return (g + f).toUpperCase();
  if (g) return g.toUpperCase();
  if (fallback?.trim()) {
    const parts = fallback.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    return parts[0].substring(0, 2).toUpperCase();
  }
  return '';
}

function stringToColor(str: string) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
  const c = (hash & 0x00FFFFFF).toString(16).toUpperCase();
  return '#' + '00000'.substring(0, 6 - c.length) + c;
}

const FONT_FAMILY = 'helvetica';

export function computeRotatedBounds(x: number, y: number, w: number, h: number, deg: number) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const rad = (deg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [px, py] of [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]) {
    const rx = cx + (px - cx) * cos - (py - cy) * sin;
    const ry = cy + (px - cx) * sin + (py - cy) * cos;
    minX = Math.min(minX, rx);
    minY = Math.min(minY, ry);
    maxX = Math.max(maxX, rx);
    maxY = Math.max(maxY, ry);
  }
  return { minX, minY, maxX, maxY, cx, cy };
}

function buildIndividualShapeSvg(shape: string, x: number, y: number, w: number, h: number, bgColor: string, borderColor: string): string {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const r = w / 2;
  const poly = (pts: [number, number][]) =>
    `<polygon points="${pts.map(([px, py]) => `${x + (px / 100) * w},${y + (py / 100) * h}`).join(' ')}" fill="${bgColor}" stroke="${borderColor}" stroke-width="4" />`;

  switch (shape) {
    case 'star':
      return poly(STAR_POINTS as [number, number][]);
    case 'heart':
      return poly([[50, 100], [10, 60], [0, 30], [15, 0], [50, 25], [85, 0], [100, 30], [90, 60]]);
    case 'hexagon':
      return poly([[25, 0], [75, 0], [100, 50], [75, 100], [25, 100], [0, 50]]);
    case 'diamond':
      return poly([[50, 0], [100, 50], [50, 100], [0, 50]]);
    case 'triangle':
      return poly([[50, 0], [100, 100], [0, 100]]);
    case 'pentagon':
      return poly([[50, 0], [100, 38], [81, 100], [19, 100], [0, 38]]);
    case 'octagon':
      return poly([[30, 0], [70, 0], [100, 30], [100, 70], [70, 100], [30, 100], [0, 70], [0, 30]]);
    case 'shield':
      return poly([[0, 0], [100, 0], [100, 75], [50, 100], [0, 75]]);
    case 'square':
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${bgColor}" stroke="${borderColor}" stroke-width="4" rx="12" ry="12"></rect>`;
    default:
      return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${bgColor}" stroke="${borderColor}" stroke-width="4"></circle>`;
  }
}

export interface ExportSvgResult {
  svgString: string;
  minX: number;
  minY: number;
  totalWidth: number;
  totalHeight: number;
}

export interface ExportPdfOptions {
  onlySelected?: boolean;
}

/**
 * Construye el SVG monolítico a partir del estado del grafo y del DOM actual de React Flow.
 */
export async function buildExportSvg(options?: ExportPdfOptions): Promise<ExportSvgResult | null> {
  const flowPane = document.querySelector('.react-flow__pane') as HTMLElement | null;
  if (!flowPane) return null;

  const onlySelected = !!options?.onlySelected;
  const storeState = useStore.getState();
  const storeNodes = storeState.nodes;
  const selectedIds = new Set(useUI.getState().selectedIds);
  if (storeState.selectedEntityType === 'node' && storeState.selectedEntityId) {
    selectedIds.add(storeState.selectedEntityId);
  }
  const activeFilter = onlySelected && selectedIds.size > 0;

  // Precargar en paralelo todas las imágenes necesarias
  const mediaUrls = new Set<string>();
  storeNodes.forEach((n: NodeModel) => {
    if (activeFilter && !selectedIds.has(n.id)) return;
    const p = n.data.mediaReferences?.primaryAvatarPath;
    if (p) mediaUrls.add(p);
  });
  const domImages = document.querySelectorAll('.react-flow__node img');
  domImages.forEach(img => {
    const src = (img as HTMLImageElement).src;
    if (src) mediaUrls.add(src);
  });
  await Promise.all(Array.from(mediaUrls).map(u => getCachedBase64(u)));

  // 1. Clonar las aristas (edges)
  const edgesSvg = document.querySelector('.react-flow__edges') as SVGSVGElement | null;
  let edgesGroupString = '';
  if (edgesSvg && !activeFilter) {
    const g = edgesSvg.querySelector('g');
    if (g) {
      const clone = g.cloneNode(true) as SVGGElement;
      clone.querySelectorAll('[data-export-ignore]').forEach(el => el.remove());
      edgesGroupString = clone.innerHTML;
    }
  }

  // 1.5 Extraer las etiquetas de las uniones (Edge Labels)
  let edgeLabelsSvgString = '';
  if (!activeFilter) {
    const edgeLabels = document.querySelectorAll('.react-flow__edgelabel-renderer > div');
    for (let i = 0; i < edgeLabels.length; i++) {
      const label = edgeLabels[i] as HTMLElement;
      if (label.getAttribute('data-export-ignore')) continue;
      const transform = label.style.transform;
      const text = label.textContent || '';
      if (!text) continue;

      const match = transform.match(/translate\(([-\d.]+)px,\s*([-\d.]+)px\)/);
      if (!match) continue;

      const x = parseFloat(match[1]);
      const y = parseFloat(match[2]);
      const color = label.style.color || '#3b82f6';
      const safeText = escapeXml(text);

      edgeLabelsSvgString += `<text x="${x}" y="${y + 4.2}" fill="white" stroke="white" stroke-width="4" stroke-linejoin="round" font-size="15" font-family="${FONT_FAMILY}" font-weight="bold" text-anchor="middle" letter-spacing="1.5">${safeText}</text>`;
      edgeLabelsSvgString += `<text x="${x}" y="${y + 4.2}" fill="${color}" font-size="15" font-family="${FONT_FAMILY}" font-weight="bold" text-anchor="middle" letter-spacing="1.5">${safeText}</text>`;
    }
  }

  // 2. Extraer los Nodos HTML y transmutarlos a SVG primitivo usando partes acumuladas O(n)
  const nodesHtml = document.querySelectorAll('.react-flow__node');
  const nodeParts: string[] = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

  for (let i = 0; i < nodesHtml.length; i++) {
    const node = nodesHtml[i] as HTMLElement;
    const nodeId = node.getAttribute('data-id');
    if (activeFilter && nodeId && !selectedIds.has(nodeId)) continue;
    const storeNode = storeNodes.find(n => n.id === nodeId);

    const transform = node.style.transform;
    const match = transform.match(/translate\(([-\d.]+)px,\s*([-\d.]+)px\)/);
    if (!match) continue;

    const x = parseFloat(match[1]);
    const y = parseFloat(match[2]);
    const w = node.offsetWidth || storeNode?.data?.visualDimensions?.width || 80;
    const h = node.offsetHeight || storeNode?.data?.visualDimensions?.height || 80;

    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x + w);
    maxY = Math.max(maxY, y + h);

    let chunk = '';
    const isCluster = node.classList.contains('react-flow__node-cluster');

    if (isCluster) {
      const svgG = node.querySelector('svg g');
      const h3 = node.querySelector('h3');
      const label = storeNode?.data?.semanticLabel || (h3 ? h3.textContent || '' : '');

      let fill = '#fff7ed';
      let fillOpacity = '0.35';
      let stroke = '#fb923c';
      let strokeWidth = '2';
      let strokeDasharray = 'none';
      const labelColor = storeNode?.data?.color || '#3b2418';

      if (svgG) {
        const rawFill = svgG.getAttribute('fill') || '';
        const hexMatch = rawFill.match(/^(#[0-9a-fA-F]{6})([0-9a-fA-F]{2})$/);
        const rgbaMatch = rawFill.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)$/);

        if (hexMatch) {
          fill = hexMatch[1];
          fillOpacity = (parseInt(hexMatch[2], 16) / 255).toFixed(2);
        } else if (rgbaMatch) {
          fill = `rgb(${rgbaMatch[1]}, ${rgbaMatch[2]}, ${rgbaMatch[3]})`;
          fillOpacity = rgbaMatch[4] !== undefined ? rgbaMatch[4] : '1';
        } else {
          fill = rawFill || fill;
        }

        stroke = svgG.getAttribute('stroke') || stroke;
        strokeWidth = svgG.getAttribute('stroke-width') || strokeWidth;
        strokeDasharray = svgG.getAttribute('stroke-dasharray') || 'none';
        const dashAttr = strokeDasharray !== 'none' ? `stroke-dasharray="${strokeDasharray}"` : '';

        const childEl = svgG.firstElementChild;
        if (childEl) {
          const tag = childEl.tagName.toLowerCase();
          if (tag === 'rect') {
            const rx = parseFloat(childEl.getAttribute('x') || '2') * (w / 100);
            const ry = parseFloat(childEl.getAttribute('y') || '2') * (h / 100);
            const rw = parseFloat(childEl.getAttribute('width') || '96') * (w / 100);
            const rh = parseFloat(childEl.getAttribute('height') || '96') * (h / 100);
            const rrad = parseFloat(childEl.getAttribute('rx') || '8') * (w / 100);
            chunk += `<rect x="${x + rx}" y="${y + ry}" width="${rw}" height="${rh}" rx="${rrad}" fill="${fill}" fill-opacity="${fillOpacity}" stroke="${stroke}" stroke-width="${strokeWidth}" ${dashAttr} />`;
          } else if (tag === 'ellipse' || tag === 'circle') {
            const cx = parseFloat(childEl.getAttribute('cx') || '50') * (w / 100);
            const cy = parseFloat(childEl.getAttribute('cy') || '50') * (h / 100);
            const rx = parseFloat(childEl.getAttribute('rx') || childEl.getAttribute('r') || '48') * (w / 100);
            const ry = parseFloat(childEl.getAttribute('ry') || childEl.getAttribute('r') || '48') * (h / 100);
            chunk += `<ellipse cx="${x + cx}" cy="${y + cy}" rx="${rx}" ry="${ry}" fill="${fill}" fill-opacity="${fillOpacity}" stroke="${stroke}" stroke-width="${strokeWidth}" ${dashAttr} />`;
          } else if (tag === 'polygon' || tag === 'polyline') {
            const rawPts = childEl.getAttribute('points') || '';
            const mappedPts = rawPts.trim().split(/\s+/).map(pt => {
              const [px, py] = pt.split(',').map(Number);
              return `${x + (px / 100) * w},${y + (py / 100) * h}`;
            }).join(' ');
            chunk += `<${tag} points="${mappedPts}" fill="${fill}" fill-opacity="${fillOpacity}" stroke="${stroke}" stroke-width="${strokeWidth}" ${dashAttr} />`;
          } else {
            chunk += `<g transform="translate(${x}, ${y}) scale(${w / 100}, ${h / 100})"><g fill="${fill}" fill-opacity="${fillOpacity}" stroke="${stroke}" stroke-width="0.3" ${dashAttr}>${svgG.innerHTML}</g></g>`;
          }
        }
      } else {
        chunk += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" fill-opacity="${fillOpacity}" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-dasharray="${strokeDasharray}" rx="16" ry="16"></rect>`;
      }

      chunk += `<text x="${x + w / 2}" y="${y + h / 2 + 10}" fill="${labelColor}" font-size="44" font-family="${FONT_FAMILY}" font-weight="bold" text-anchor="middle" opacity="0.6">${escapeXml(label)}</text>`;
    } else if (storeNode?.type === 'arrowAnnotation') {
      const st = storeNode.data.arrowStyle || {};
      const ang = st.angle ?? 0;
      const { geo, layers } = arrowLayers(st, 0);
      const cyA = y + h / 2;
      const rad = (ang * Math.PI) / 180;
      const cos = Math.cos(rad), sin = Math.sin(rad);
      for (const [lx, ly] of [[geo.bbox.minX, geo.bbox.minY], [geo.bbox.maxX, geo.bbox.minY], [geo.bbox.minX, geo.bbox.maxY], [geo.bbox.maxX, geo.bbox.maxY]]) {
        const wx = x + lx * cos - ly * sin, wy = cyA + lx * sin + ly * cos;
        minX = Math.min(minX, wx); minY = Math.min(minY, wy);
        maxX = Math.max(maxX, wx); maxY = Math.max(maxY, wy);
      }
      chunk += `<g transform="translate(${x} ${cyA}) rotate(${ang})">
        ${layers.map(l => `<path d="${l.d}" fill="${l.fill}" stroke="${l.stroke === 'rgba(0,0,0,0)' ? 'none' : l.stroke}" stroke-width="${l.sw}"${l.dash ? ` stroke-dasharray="${l.dash}"` : ''}${l.cap ? ` stroke-linecap="${l.cap}"` : ''}${l.join ? ` stroke-linejoin="${l.join}"` : ''}${l.opacity ? ` opacity="${l.opacity}"` : ''} transform="translate(${l.dx} ${l.dy})" />`).join('')}
      </g>`;
    } else if (storeNode?.type === 'textAnnotation') {
      const sc = storeNode.data.styleConfig || {};
      const txt = escapeXml(storeNode.data.description || '');
      const fs = sc.fontSize || 20;
      const hasBg = sc.showBackground !== false && (sc.highlightStyle || 'pill') !== 'transparent';
      const align = sc.textAlign || 'center';
      const anchor = align === 'left' ? 'start' : align === 'right' ? 'end' : 'middle';
      const tx = align === 'left' ? x + 16 : align === 'right' ? x + w - 16 : x + w / 2;
      const rx = (sc.highlightStyle || 'pill') === 'solid' ? 8 : 20;
      if (hasBg) {
        chunk += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" ry="${rx}" fill="${sc.bgColor || '#ffffff'}" />`;
      }
      txt.split('\n').forEach((line, li) => {
        chunk += `<text x="${tx}" y="${y + 12 + fs * 0.95 + li * fs * 1.4}" fill="${sc.textColor || '#1e293b'}" font-size="${fs}" font-family="${FONT_FAMILY}" font-weight="bold" text-anchor="${anchor}">${line}</text>`;
      });
    } else if (storeNode?.type === 'imageAnnotation') {
      const rawSrc = storeNode.data.mediaReferences?.primaryAvatarPath;
      if (!rawSrc) continue;
      const src = await getCachedBase64(rawSrc);
      const is = storeNode.data.imageStyle || {};
      const shape = is.shape || 'rounded';
      const zoom = is.zoom ?? 1;
      const ox = ((is.offsetX ?? 0) / 100) * w;
      const oy = ((is.offsetY ?? 0) / 100) * h;
      const cid = `imgclip-${(nodeId || String(i)).replace(/[^a-zA-Z0-9_-]/g, '')}`;
      let clipShape = '';
      if (shape === 'circle') clipShape = `<ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w / 2}" ry="${h / 2}" />`;
      else if (shape === 'star') clipShape = `<polygon points="${STAR_POINTS.map(([px, py]) => `${x + (px / 100) * w},${y + (py / 100) * h}`).join(' ')}" />`;
      else if (shape === 'heart') clipShape = `<path d="${HEART_PATH}" transform="translate(${x} ${y}) scale(${w} ${h})" />`;
      else clipShape = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${shape === 'rounded' ? Math.min(w, h) * 0.18 : 0}" />`;
      const iw = w * zoom, ih = h * zoom;
      chunk += `<defs><clipPath id="${cid}">${clipShape}</clipPath></defs>
        <g clip-path="url(#${cid})"><image href="${src}" x="${x + w / 2 + ox - iw / 2}" y="${y + h / 2 + oy - ih / 2}" width="${iw}" height="${ih}" preserveAspectRatio="xMidYMid slice" /></g>`;
    } else {
      // IndividualNode
      const innerDiv = node.querySelector('div > div') as HTMLElement | null;
      const givenName = storeNode?.data?.identity?.givenName || '';
      const familyName = storeNode?.data?.identity?.familyName || '';
      const fullName = [givenName, familyName].filter(Boolean).join(' ');
      const alias = storeNode?.data?.identity?.alias || '';

      const name = alias || fullName || storeNode?.data?.semanticLabel || 'Nodo';
      const initials = getInitials(givenName, familyName, alias || storeNode?.data?.semanticLabel);

      const bgColor = stringToColor(fullName || alias || 'X');
      const nodeColor = storeNode?.data?.color;
      const borderColor = nodeColor || '#f97316';
      const textColor = nodeColor || '#3b2418';

      const img = innerDiv?.querySelector('img') as HTMLImageElement | null;
      const shape = storeNode?.data?.biographicalAttributes?.shape || 'circle';

      const cx = x + w / 2;
      const cy = y + h / 2;
      const shapeSvg = buildIndividualShapeSvg(shape, x, y, w, h, bgColor, borderColor);
      chunk += shapeSvg;

      const rawAvatar = img?.src || storeNode?.data?.mediaReferences?.primaryAvatarPath;
      if (rawAvatar) {
        const b64 = await getCachedBase64(rawAvatar);
        const clipId = `clip-${(nodeId || String(i)).replace(/[^a-zA-Z0-9_-]/g, '')}`;
        chunk += shapeSvg.replace(`fill="${bgColor}"`, 'fill="#ffffff"');
        chunk += `
          <defs>
            <clipPath id="${clipId}">
              ${shapeSvg.replace(/fill=".*?"/, '').replace(/stroke=".*?"/, '')}
            </clipPath>
          </defs>
          <image x="${x}" y="${y}" width="${w}" height="${h}" href="${b64}" clip-path="url(#${clipId})" preserveAspectRatio="xMidYMid slice"></image>
        `;
      } else if (initials) {
        chunk += `<text x="${cx}" y="${cy + 8.4}" fill="#ffffff" font-size="24" font-family="${FONT_FAMILY}" font-weight="bold" text-anchor="middle">${escapeXml(initials)}</text>`;
      }

      if (name) {
        const charWidth = 6.5;
        const textWidth = name.length * charWidth;
        const rectWidth = Math.max(textWidth + 16, 40);
        chunk += `<rect x="${cx - rectWidth / 2}" y="${y + h + 6}" width="${rectWidth}" height="22" fill="#ffffff" stroke="#e5e7eb" stroke-width="1" rx="10" filter="url(#drop-shadow)"></rect>`;
        chunk += `<text x="${cx}" y="${y + h + 21}" fill="${textColor}" font-size="11" font-family="${FONT_FAMILY}" font-weight="bold" text-anchor="middle">${escapeXml(name)}</text>`;
      }
    }

    const rotDeg = storeNode?.data?.rotation;
    if (rotDeg && (storeNode?.type === 'textAnnotation' || storeNode?.type === 'imageAnnotation')) {
      const rb = computeRotatedBounds(x, y, w, h, rotDeg);
      minX = Math.min(minX, rb.minX);
      minY = Math.min(minY, rb.minY);
      maxX = Math.max(maxX, rb.maxX);
      maxY = Math.max(maxY, rb.maxY);
      chunk = `<g transform="rotate(${rotDeg} ${rb.cx} ${rb.cy})">${chunk}</g>`;
    }

    nodeParts.push(chunk);
  }

  // Documento vacío: evitar Infinity/NaN en viewBox y dimensiones
  if (!Number.isFinite(minX) || !Number.isFinite(minY) || !Number.isFinite(maxX) || !Number.isFinite(maxY)) {
    minX = 0;
    minY = 0;
    maxX = 800;
    maxY = 600;
  }

  minX -= 50;
  minY -= 50;
  maxX += 50;
  maxY += 50;

  const totalWidth = Math.max(800, maxX - minX);
  const totalHeight = Math.max(600, maxY - minY);
  const nodesSvgString = nodeParts.join('');

  const svgString = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX} ${minY} ${totalWidth} ${totalHeight}" width="${totalWidth}" height="${totalHeight}">
      <defs>
        <filter id="drop-shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#000000" flood-opacity="0.1" />
        </filter>
      </defs>
      <rect x="${minX}" y="${minY}" width="${totalWidth}" height="${totalHeight}" fill="#fffaf2"></rect>
      <g id="edges-layer">${edgesGroupString}</g>
      <g id="edge-labels-layer">${edgeLabelsSvgString}</g>
      <g id="nodes-layer">${nodesSvgString}</g>
    </svg>
  `;

  return { svgString, minX, minY, totalWidth, totalHeight };
}

export async function renderSvgToPdf(res: ExportSvgResult, filename = 'cerebro_externo_mapa.pdf') {
  const parser = new DOMParser();
  const svgDocument = parser.parseFromString(res.svgString, 'image/svg+xml');
  const svgElement = svgDocument.documentElement;

  const pdf = new jsPDF({
    orientation: res.totalWidth > res.totalHeight ? 'landscape' : 'portrait',
    unit: 'pt',
    format: [res.totalWidth, res.totalHeight],
  });

  await pdf.svg(svgElement, {
    x: 0,
    y: 0,
    width: res.totalWidth,
    height: res.totalHeight,
  });

  pdf.save(filename);
}

/**
 * Transmuta el grafo de React Flow (HTML + SVG) a un documento SVG monolítico
 * puro, sin foreignObjects, para exportarlo a PDF en alta fidelidad.
 */
export async function exportToVectorPDF(options?: ExportPdfOptions | unknown) {
  const cleanOpts: ExportPdfOptions | undefined =
    options && typeof options === 'object' && 'onlySelected' in options
      ? (options as ExportPdfOptions)
      : undefined;
  const res = await buildExportSvg(cleanOpts);
  if (!res) return;
  await renderSvgToPdf(res);
}
