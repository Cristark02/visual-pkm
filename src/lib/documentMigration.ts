import type { VisualPkmDocument, NodeModel, EdgeModel, NodeType } from '../types/store';

/**
 * Normaliza y valida un documento para asegurar compatibilidad retroactiva con esquemas antiguos:
 * - Unifica dateOfBirth / birthDate / biographicalAttributes.birthDate -> identity.birthDate (única fuente canónica)
 * - Asegura que visualPosition y visualDimensions existan
 * - Inicializa campos seguros para nuevos tipos de nodos (anotaciones, flechas)
 * - Filtra y repara aristas malformadas
 */
export function normalizeDocument(raw: unknown): VisualPkmDocument {
  if (!raw || typeof raw !== 'object') {
    return {
      documentVersion: '1.0.0',
      metadata: {
        creationTimestamp: new Date().toISOString(),
        lastModifiedTimestamp: new Date().toISOString(),
        vaultOwner: 'Usuario',
        encryptionStatus: 'unencrypted',
      },
      nodes: [],
      edges: [],
    };
  }

  const r = raw as Record<string, any>;

  const metadata = {
    creationTimestamp: r.metadata?.creationTimestamp || new Date().toISOString(),
    lastModifiedTimestamp: r.metadata?.lastModifiedTimestamp || new Date().toISOString(),
    vaultOwner: r.metadata?.vaultOwner || 'Usuario',
    encryptionStatus: r.metadata?.encryptionStatus || 'unencrypted',
    ...(r.metadata || {}),
  };

  const validTypes: NodeType[] = ['individual', 'cluster', 'textAnnotation', 'imageAnnotation', 'arrowAnnotation'];
  const rawNodes = Array.isArray(r.nodes) ? r.nodes : [];
  const nodes: NodeModel[] = rawNodes.map((n: any, idx: number) => {
    const id = String(n?.id || `node-${idx}-${Date.now()}`);
    let type: NodeType = n?.type;
    if (!validTypes.includes(type)) {
      type = 'individual';
    }

    const data = n?.data && typeof n.data === 'object' ? { ...n.data } : {};
    const posX = Number(data.visualPosition?.x ?? n?.position?.x) || 0;
    const posY = Number(data.visualPosition?.y ?? n?.position?.y) || 0;

    // 1. Propiedad canónica única para fecha de nacimiento: identity.birthDate
    const legacyDob = data.identity?.birthDate || data.biographicalAttributes?.birthDate || data.dateOfBirth || data.birthDate || '';
    if (type === 'individual') {
      data.identity = { givenName: '', ...(data.identity || {}) };
      if (legacyDob) {
        data.identity.birthDate = String(legacyDob);
      }
    }
    delete data.dateOfBirth;
    delete data.birthDate;
    if (data.biographicalAttributes && 'birthDate' in data.biographicalAttributes) {
      const { birthDate: _removed, ...restBio } = data.biographicalAttributes;
      data.biographicalAttributes = restBio;
    }

    // 2. Inyectar visualPosition si falta
    if (!data.visualPosition || typeof data.visualPosition.x !== 'number' || typeof data.visualPosition.y !== 'number') {
      data.visualPosition = { x: posX, y: posY };
    }

    // 3. Inyectar visualDimensions si falta
    if (!data.visualDimensions) {
      if (type === 'cluster') {
        data.visualDimensions = { width: 800, height: 800 };
      } else if (type === 'individual') {
        data.visualDimensions = { width: 80, height: 80 };
      } else if (type === 'arrowAnnotation') {
        data.visualDimensions = { width: data.arrowStyle?.length || 160, height: 24 };
      } else {
        data.visualDimensions = { width: 200, height: 200 };
      }
    }

    // 4. Inyectar propiedades de flecha segura (evita que headThickness quede sin definir)
    if (type === 'arrowAnnotation') {
      const ast = data.arrowStyle || {};
      const t = ast.thickness ?? 4;
      data.arrowStyle = {
        length: 160,
        angle: 0,
        thickness: t,
        headThickness: ast.headThickness ?? t,
        dash: 'solid',
        head: 'end',
        color: '#475569',
        ...ast,
      };
    }

    return {
      id,
      type,
      data,
    };
  });

  const nodeIds = new Set(nodes.map(n => n.id));
  const rawEdges = Array.isArray(r.edges) ? r.edges : [];
  const edges: EdgeModel[] = rawEdges.map((e: any, idx: number) => {
    return {
      id: String(e?.id || `edge-${idx}-${Date.now()}`),
      sourceNodeId: String(e?.sourceNodeId || e?.source || ''),
      targetNodeId: String(e?.targetNodeId || e?.target || ''),
      semanticRelationshipType: String(e?.semanticRelationshipType || 'Amigo'),
      notes: e?.notes ? String(e.notes) : undefined,
      data: e?.data && typeof e.data === 'object' ? { ...e.data } : {},
    };
  }).filter((e: EdgeModel) => e.sourceNodeId && e.targetNodeId && (nodeIds.size === 0 || (nodeIds.has(e.sourceNodeId) && nodeIds.has(e.targetNodeId))));

  return {
    documentVersion: r.documentVersion || '1.0.0',
    metadata,
    nodes,
    edges,
  };
}
