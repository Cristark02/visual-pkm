import { useCallback, useEffect, useState, useRef, useMemo } from 'react';
import ReactFlow, { 
  Background, 
  MiniMap,
  applyNodeChanges,
  applyEdgeChanges,
  ConnectionMode,
  MarkerType,
  SelectionMode,
  useReactFlow,
  useStoreApi
} from 'reactflow';
import type {
  Connection,
  Edge as RFEdge,
  Node as RFNode,
  NodeChange,
  EdgeChange,
  NodePositionChange
} from 'reactflow';
import 'reactflow/dist/style.css';
import { useStore } from '../store/useStore';
import CanvasControls from './CanvasControls';
import IndividualNode from './nodes/IndividualNode';
import ClusterNode from './nodes/ClusterNode';
import TextAnnotationNode from './nodes/TextAnnotationNode';
import ImageAnnotationNode from './nodes/ImageAnnotationNode';
import ParallelEdge from './edges/ParallelEdge';
import { getTaxonomyRelation } from '../config/taxonomy';
import { isPointInCluster } from '../lib/geometry';
import { computeGraphFilters, filterRefDate } from '../lib/graphFilters';
import { getEdgeTemporalState } from '../lib/temporal';
import { NODE_BAR_SLOTS } from '../lib/nodeBarSlot';
import { registerFlowInstance } from '../lib/placeNode';
import { createZoomVariable } from '../lib/zoomVariable';
// Zoom muy amplio: se puede alejar mucho y acercar mucho; el botón «Centrar» devuelve la vista
const MIN_ZOOM = 0.02;
const MAX_ZOOM = 12;
import { useUI } from '../store/useUI';
import { useUIMode } from '../lib/useMedia';
import { entityRect, revealRect } from '../lib/viewport';
import ArrowAnnotationNode from './nodes/ArrowAnnotationNode';

const nodeTypes = {
  individual: IndividualNode,
  cluster: ClusterNode,
  textAnnotation: TextAnnotationNode,
  imageAnnotation: ImageAnnotationNode,
  arrowAnnotation: ArrowAnnotationNode,
};

const edgeTypes = {
  parallel: ParallelEdge,
};

// Los grupos van translúcidos para no tapar en el minimapa a las personas que contienen
const miniMapNodeColor = (n: RFNode) => (n.type === 'cluster' ? 'rgba(253, 186, 116, 0.35)' : '#f97316');


const checkOverlap = (n1: RFNode, n2: RFNode) => {
  const w1 = n1.data?.visualDimensions?.width || 800;
  const h1 = n1.data?.visualDimensions?.height || 800;
  const w2 = n2.data?.visualDimensions?.width || 800;
  const h2 = n2.data?.visualDimensions?.height || 800;
  
  return (
    n1.position.x < n2.position.x + w2 &&
    n1.position.x + w1 > n2.position.x &&
    n1.position.y < n2.position.y + h2 &&
    n1.position.y + h1 > n2.position.y
  );
};

const byId = <T extends { id: string }>(items: T[]) => new Map(items.map(item => [item.id, item]));

const isInside = (individual: RFNode, cluster: RFNode) =>
  isPointInCluster(individual.position.x + 40, individual.position.y + 40, {
    x: cluster.position.x,
    y: cluster.position.y,
    width: cluster.data?.visualDimensions?.width || 800,
    height: cluster.data?.visualDimensions?.height || 800,
    shape: cluster.data?.biographicalAttributes?.shape
  });

export default function GraphCanvas() {
  const storeNodes = useStore(s => s.nodes);
  const storeEdges = useStore(s => s.edges);
  const setSelectedEntity = useStore(s => s.setSelectedEntity);
  const addStoreEdge = useStore(s => s.addEdge);
  const updateNodeData = useStore(s => s.updateNodeData);
  const activeFilterCategories = useStore(s => s.activeFilterCategories);
  
  // --- Modo táctil ---
  const mode = useUIMode();
  const touchUI = mode !== 'desktop';
  const multiSelect = useUI(s => s.multiSelect);
  const connectFrom = useUI(s => s.connectFrom);
  const studioId = useUI(s => s.studioId);
  const advancedFilters = useUI(s => s.advancedFilters);
  const sheet = useUI(s => s.sheet);
  const flow = useReactFlow();
  const rfStore = useStoreApi();

  const [nodes, setNodes] = useState<RFNode[]>([]);
  const [edges, setEdges] = useState<RFEdge[]>([]);

  const nodesRef = useRef<RFNode[]>([]);
  const wrapRef = useRef<HTMLDivElement>(null);
  // true mientras el usuario arrastra el rectángulo de selección (caja drag)
  const boxSelecting = useRef(false);
  // true mientras es el propio lienzo quien escribe en useUI.selectedIds
  const selectionFromCanvas = useRef(false);
  
  // Ref para capturar el estado inicial de un drag
  const dragContext = useRef<{ active: boolean, clusterIds: string[], memberIds: string[] }>({ active: false, clusterIds: [], memberIds: [] });

  // Pellizco con dos dedos sobre un nodo (p. ej. un grupo grande): d3-drag del nodo se queda el
  // touchstart y el zoom de reactflow nunca lo recibe. Lo gestionamos aquí.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || !touchUI) return;
    let g: { d0: number; z0: number; x0: number; y0: number; cx: number; cy: number } | null = null;
    const dist = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const onStart = (e: TouchEvent) => {
      if (e.touches.length !== 2) return;
      const onNode = [...e.touches].some(t => (t.target as Element | null)?.closest?.('.react-flow__node'));
      if (!onNode) return;
      const rect = el.getBoundingClientRect();
      const v = flow.getViewport();
      g = {
        d0: dist(e.touches) || 1, z0: v.zoom, x0: v.x, y0: v.y,
        cx: (e.touches[0].clientX + e.touches[1].clientX) / 2 - rect.left,
        cy: (e.touches[0].clientY + e.touches[1].clientY) / 2 - rect.top,
      };
      e.stopPropagation();
    };
    const onMove = (e: TouchEvent) => {
      if (!g) return;
      e.stopPropagation(); e.preventDefault();
      if (e.touches.length !== 2) return;
      const rect = el.getBoundingClientRect();
      const z = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, g.z0 * (dist(e.touches) / g.d0)));
      const k = z / g.z0;
      const mx = (e.touches[0].clientX + e.touches[1].clientX) / 2 - rect.left;
      const my = (e.touches[0].clientY + e.touches[1].clientY) / 2 - rect.top;
      // el punto del lienzo bajo el centro inicial sigue bajo el centro actual
      flow.setViewport({ x: mx - (g.cx - g.x0) * k, y: my - (g.cy - g.y0) * k, zoom: z });
    };
    const onEnd = (e: TouchEvent) => { if (g) { e.stopPropagation(); if (e.touches.length < 2) g = null; } };
    el.addEventListener('touchstart', onStart, true);
    el.addEventListener('touchmove', onMove, { capture: true, passive: false });
    el.addEventListener('touchend', onEnd, true);
    el.addEventListener('touchcancel', onEnd, true);
    return () => {
      el.removeEventListener('touchstart', onStart, true);
      el.removeEventListener('touchmove', onMove, true);
      el.removeEventListener('touchend', onEnd, true);
      el.removeEventListener('touchcancel', onEnd, true);
    };
  }, [touchUI, flow]);

  // Tamaño de los tiradores independiente del zoom (--rf-zoom): con zoom bajo seguían siendo diminutos
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const variable = createZoomVariable(el);
    const apply = () => variable.update(rfStore.getState().transform[2]);
    apply();
    const unsubscribe = rfStore.subscribe(apply);
    return () => { unsubscribe(); variable.dispose(); };
  }, [rfStore]);

  useEffect(() => {
    rfStore.setState({ multiSelectionActive: multiSelect });
  }, [multiSelect, rfStore]);

  // Al entrar en selección múltiple se parte de cero
  useEffect(() => {
    if (multiSelect) useStore.getState().setSelectedEntity(null, null);
  }, [multiSelect]);

  // Revela la entidad seleccionada si queda fuera de la zona visible (tras barras/hojas inferiores)
  const selectedEntityId = useStore(s => s.selectedEntityId);
  useEffect(() => {
    if (!touchUI || !selectedEntityId) return;
    const t = setTimeout(() => {
      const st = useStore.getState();
      const r = entityRect(selectedEntityId, st.selectedEntityType ?? 'node', st.nodes, st.edges);
      if (r) revealRect(flow, r);
    }, 260);
    return () => clearTimeout(t);
  }, [touchUI, selectedEntityId, sheet, flow]);

  const { dimmedNodes, edgeStates } = useMemo(
    () => computeGraphFilters(storeNodes, storeEdges, activeFilterCategories, advancedFilters),
    [storeNodes, storeEdges, activeFilterCategories, advancedFilters]
  );

  // Cambios de selección hechos fuera del lienzo (pegar, buscar, Escape, deshacer...).
  // Los que vienen del propio lienzo no se reaplican: podrían pisar una selección más reciente.
  useEffect(() => useUI.subscribe((state, prev) => {
    if (state.selectedIds === prev.selectedIds || selectionFromCanvas.current) return;
    const ids = new Set(state.selectedIds);
    setNodes(nds => {
      const next = nds.map(n => (!!n.selected === ids.has(n.id) ? n : { ...n, selected: ids.has(n.id) }));
      nodesRef.current = next;
      return next;
    });
    // Sin esto quedaría dibujado el marco de la última caja de selección
    rfStore.setState({ nodesSelectionActive: false });
  }), [rfStore]);

  useEffect(() => {
    const edgeTypesByNode = new Map<string, Set<string>>();
    for (const edge of storeEdges) {
      const type = (edge.semanticRelationshipType || '').toLowerCase();
      if (!edgeTypesByNode.has(edge.sourceNodeId)) edgeTypesByNode.set(edge.sourceNodeId, new Set());
      if (!edgeTypesByNode.has(edge.targetNodeId)) edgeTypesByNode.set(edge.targetNodeId, new Set());
      edgeTypesByNode.get(edge.sourceNodeId)!.add(type);
      edgeTypesByNode.get(edge.targetNodeId)!.add(type);
    }

    const getComputedShape = (nodeId: string) => {
      const types = edgeTypesByNode.get(nodeId);
      if (!types) return 'circle';
      let isPartner = false;
      let isMentor = false;
      let isFamily = false;
      for (const t of types) {
        if (t.includes('pareja') || t.includes('cónyuge')) isPartner = true;
        if (t.includes('mentor') || t.includes('profesor')) isMentor = true;
        if (t.includes('padre') || t.includes('madre') || t.includes('hijo')) isFamily = true;
      }
      if (isPartner) return 'heart';
      if (isMentor) return 'star';
      if (isFamily) return 'square';
      return 'circle';
    };

    const selectedNow = useStore.getState().selectedEntityId;
    // Los nodos recién creados o pegados que el store da por seleccionados pasan a ser la única selección
    const currentById = byId(nodesRef.current);
    const wantedIds = new Set(useUI.getState().selectedIds);
    if (selectedNow) wantedIds.add(selectedNow);
    const freshSelection = new Set(storeNodes.filter(n => !currentById.has(n.id) && wantedIds.has(n.id)).map(n => n.id));
    const rfNodes: RFNode[] = storeNodes.map((n, i) => {
      let x = n.data.visualPosition?.x;
      let y = n.data.visualPosition?.y;
      const existingRf = currentById.get(n.id);

      if (x === undefined || y === undefined) {
        if (existingRf) {
          x = existingRf.position.x;
          y = existingRf.position.y;
        } else if (i === 0) {
          x = 0;
          y = 0;
        } else {
          const radiusStep = 180;
          const nodesPerRing = 8;
          const ringIndex = Math.floor((i - 1) / nodesPerRing) + 1;
          const indexInRing = (i - 1) % nodesPerRing;
          const currentRadius = ringIndex * radiusStep;
          const angleStep = (2 * Math.PI) / nodesPerRing;
          const angleOffset = (ringIndex % 2) * (angleStep / 2);
          const angle = indexInRing * angleStep + angleOffset;

          x = currentRadius * Math.cos(angle);
          y = currentRadius * Math.sin(angle);
        }
      }

      const isCluster = n.type === 'cluster';
      const w = n.data.visualDimensions?.width || (isCluster ? 800 : 80);
      const h = n.data.visualDimensions?.height || (isCluster ? 800 : 80);

      const isFilteredOut = dimmedNodes.has(n.id);
      // El texto se ajusta a su contenido (sin ancho/alto fijos); el resto de nodos usan su tamaño guardado
      const nodeStyle = isCluster 
        ? { width: w, height: h, zIndex: -1, opacity: isFilteredOut ? 0.25 : 1, transition: 'opacity 0.25s ease' }
        : n.type === 'textAnnotation'
          ? { zIndex: 1, opacity: isFilteredOut ? 0.25 : 1, transition: 'opacity 0.25s ease' }
          : { width: w, height: h, zIndex: 1, opacity: isFilteredOut ? 0.25 : 1, transition: 'opacity 0.25s ease' };

      // Conserva la selección existente, salvo que haya nodos nuevos seleccionados
      const wasSelected = freshSelection.size > 0 ? freshSelection.has(n.id) : !!existingRf?.selected;

      return {
        id: n.id,
        type: n.type,
        position: { x, y },
        selected: wasSelected,
        // Se conserva el tamaño medido: sin él, React Flow oculta el nodo un instante cada vez que se
        // reconstruye la lista (parpadeo al mover un slider, y el teclado se cerraría al escribir).
        // Si el tamaño cambia de verdad, su ResizeObserver lo vuelve a medir.
        ...(existingRf?.width && existingRf?.height
          ? { width: existingRf.width, height: existingRf.height }
          : {}),
        className: [
          connectFrom
            ? (n.id === connectFrom ? 'connect-source' : (n.type === 'individual' ? 'connect-candidate' : ''))
            : '',
          n.id === studioId ? 'studio-target' : '',
        ].filter(Boolean).join(' '),
        style: nodeStyle,
        data: {
          ...n.data,
          visualDimensions: { width: w, height: h },
          computedShape: isCluster ? undefined : getComputedShape(n.id)
        },
        dragHandle: '.react-flow__node'
      };
    });
    
    setNodes(rfNodes);
    nodesRef.current = rfNodes;
  }, [storeNodes, storeEdges, dimmedNodes, connectFrom, studioId]);

  useEffect(() => {
    const edgeGroups = new Map<string, typeof storeEdges>();
    storeEdges.forEach(e => {
      const pairId = [e.sourceNodeId, e.targetNodeId].sort().join('-');
      if (!edgeGroups.has(pairId)) edgeGroups.set(pairId, []);
      edgeGroups.get(pairId)!.push(e);
    });

    const refDate = filterRefDate(advancedFilters);
    const rfEdges: RFEdge[] = [];
    
    edgeGroups.forEach((group) => {
      const seenLabels = new Set<string>();

      group.forEach((e, index) => {
        const isBidirectional = group.some(ge => ge.sourceNodeId === e.targetNodeId && ge.targetNodeId === e.sourceNodeId);
        let offsetIndex = index;
        
        if (isBidirectional) {
          const sortedGroup = [...group].sort((a,b) => a.id.localeCompare(b.id));
          const idx = sortedGroup.findIndex(ge => ge.id === e.id);
          offsetIndex = idx === 0 ? 0 : Math.ceil(idx / 2) * (idx % 2 === 0 ? 1 : -1);
        } else if (group.length > 1) {
          offsetIndex = index === 0 ? 0 : Math.ceil(index / 2) * (index % 2 === 0 ? 1 : -1);
        }

        const semanticType = e.semanticRelationshipType || 'Conexión';
        const isDuplicateLabel = seenLabels.has(semanticType);
        seenLabels.add(semanticType);

        const taxRule = getTaxonomyRelation(semanticType);
        // La flecha solo existe en relaciones direccionales de la taxonomía (Mentor, Profesor...).
        // Por defecto apunta de origen a destino; el usuario solo puede cambiar el sentido.
        let markerEnd = undefined;
        let markerStart = undefined;
        if (taxRule.arrow) {
          const stored = e.data?.arrowDirection;
          const dir = !stored || stored === 'none' ? 'forward' : stored;
          const marker = { type: MarkerType.ArrowClosed, color: taxRule.color };
          if (dir === 'forward' || dir === 'mutual') markerEnd = marker;
          if (dir === 'backward' || dir === 'mutual') markerStart = marker;
        }

        rfEdges.push({
          id: e.id,
          source: e.sourceNodeId,
          target: e.targetNodeId,
          type: 'parallel',
          animated: false,
          markerStart,
          markerEnd,
          data: {
            ...e.data,
            semanticRelationshipType: semanticType,
            offsetIndex,
            isZigZag: semanticType === 'Conflicto',
            isDuplicateLabel,
            filterState: edgeStates.get(e.id),
            isExpired: getEdgeTemporalState(e, refDate) === 'expired'
          }
        });
      });
    });

    // === HASHING ESPACIAL PARA ETIQUETAS QUE SE CRUZAN GEOMÉTRICAMENTE ===
    // Calcula aproximadamente el punto medio de cada arista para detectar choques entre uniones *diferentes*
    const storeNodesById = byId(storeNodes);
    const occupiedSpaces: { x: number, y: number, baseLabel: string, edge: RFEdge }[] = [];

    rfEdges.forEach(edge => {
      // Ignorar si ya está oculto (ej. uniones paralelas duplicadas)
      if (edge.data.isDuplicateLabel) return;

      const sNode = storeNodesById.get(edge.source);
      const tNode = storeNodesById.get(edge.target);
      if (!sNode || !tNode) return;

      const sPos = sNode.data.visualPosition || { x: 0, y: 0 };
      const tPos = tNode.data.visualPosition || { x: 0, y: 0 };

      // Calcular punto medio aproximado
      const sx = sPos.x + 40; // ~40 es el centro del nodo estándar
      const sy = sPos.y + 40;
      const tx = tPos.x + 40;
      const ty = tPos.y + 40;
      const mx = (sx + tx) / 2;
      const my = (sy + ty) / 2;

      const g1 = sNode.data?.biographicalAttributes?.gender;
      const g2 = tNode.data?.biographicalAttributes?.gender;
      const hasMale = g1 === 'Hombre' || g2 === 'Hombre';
      
      const baseLabel = edge.data.semanticRelationshipType;

      // Buscar si ya hay otra etiqueta muy cerca (aumentamos el radio a 85px para más holgura)
      const collision = occupiedSpaces.find(pos => Math.hypot(pos.x - mx, pos.y - my) < 85);

      if (collision) {
        if (collision.baseLabel === baseLabel) {
          // ¡Fusión! Si se cruzan y son el mismo tipo base, ocultamos la segunda
          edge.data.isDuplicateLabel = true;
          // Si esta nueva línea tiene hombres, forzamos a la que sobrevive a usar género masculino
          if (hasMale) {
            collision.edge.data.forceMasculine = true;
          }
        } else {
          // Son distintas pero chocan en el espacio 2D. Aplicar un offset para apilarlas visualmente
          edge.data.collisionOffsetY = (collision.edge.data.collisionOffsetY || 0) + 14;
        }
      } else {
        occupiedSpaces.push({ x: mx, y: my, baseLabel, edge });
      }
    });

    setEdges(rfEdges);
  }, [storeEdges, storeNodes, edgeStates, advancedFilters]);

  const onNodeDragStart = useCallback((_: React.MouseEvent, node: RFNode) => {
    if (node.type === 'cluster') {
      const nodesById = byId(nodesRef.current);
      const allClusters = nodesRef.current.filter(n => n.type === 'cluster');
      const connectedClusters = new Set<string>([node.id]);
      
      if (node.data.isChainLinked) {
        let added = true;
        while (added) {
          added = false;
          allClusters.forEach(c => {
            if (!connectedClusters.has(c.id)) {
              const overlaps = Array.from(connectedClusters).some(ccId => {
                const cc = nodesById.get(ccId);
                return cc ? checkOverlap(c, cc) : false;
              });
              if (overlaps) {
                connectedClusters.add(c.id);
                added = true;
              }
            }
          });
        }
      }

      const members = nodesRef.current.filter(n => {
        if (n.type !== 'individual') return false;
        return Array.from(connectedClusters).some(ccId => {
          const cc = nodesById.get(ccId);
          return cc ? isInside(n, cc) : false;
        });
      });

      dragContext.current = {
        active: true,
        clusterIds: Array.from(connectedClusters),
        memberIds: members.map(m => m.id)
      };
    } else {
      dragContext.current = { active: false, clusterIds: [], memberIds: [] };
    }
  }, []);

  const onNodesChange = useCallback((changes: NodeChange[]) => {
    setNodes((nds) => {
      // Ignoramos cambios de dimensiones con valores a cero que envía React Flow al montar nodos.
      // Esto previene el bug de nodos invisibles al importar un proyecto.
      const validChanges = changes.filter(c => {
        if (c.type === 'dimensions') {
          return c.dimensions && c.dimensions.width > 0 && c.dimensions.height > 0;
        }
        // La caja de selección solo atrapa nodos: los grupos se ignoran (siguen
        // seleccionándose con un clic directo sobre su forma).
        if (c.type === 'select' && c.selected && boxSelecting.current) {
          return nds.find(n => n.id === c.id)?.type !== 'cluster';
        }
        return true;
      });

      const clusterDrags = validChanges.filter(c => c.type === 'position' && c.dragging) as NodePositionChange[];
      const extraChanges: NodeChange[] = [];

      if (clusterDrags.length > 0 && dragContext.current.active) {
        // Encontramos el delta del nodo arrastrado principal
        const mainDrag = clusterDrags[0];
        const mainNode = nds.find(n => n.id === mainDrag.id);
        
        if (mainNode && mainDrag.position) {
          const dx = mainDrag.position.x - mainNode.position.x;
          const dy = mainDrag.position.y - mainNode.position.y;

          if (dx !== 0 || dy !== 0) {
            const allToMove = new Set<string>([...dragContext.current.clusterIds, ...dragContext.current.memberIds]);
            allToMove.delete(mainDrag.id); // No mover al principal de nuevo
            
            const nodesById = byId(nds);
            allToMove.forEach((id: string) => {
              const n = nodesById.get(id);
              if (n) {
                extraChanges.push({
                  type: 'position',
                  id: n.id,
                  position: {
                    x: n.position.x + dx,
                    y: n.position.y + dy
                  },
                  dragging: true
                });
              }
            });
          }
        }
      }
      
      const newNodes = applyNodeChanges([...validChanges, ...extraChanges], nds);
      nodesRef.current = newNodes;
      return newNodes;
    });
  }, [updateNodeData]);

  const onEdgesChange = useCallback((changes: EdgeChange[]) => {
    // La caja de selección tampoco selecciona aristas.
    const valid = boxSelecting.current
      ? changes.filter(c => !(c.type === 'select' && c.selected))
      : changes;
    setEdges((eds) => applyEdgeChanges(valid, eds));
  }, []);

  const onNodesDelete = useCallback((deleted: RFNode[]) => {
    deleted.forEach(n => {
      if (useStore.getState().nodes.some(x => x.id === n.id)) useStore.getState().removeNode(n.id);
    });
  }, []);

  const onEdgesDelete = useCallback((deleted: RFEdge[]) => {
    // Si el borrado de un nodo ya arrastró sus aristas en el store, no duplicamos pasos de historial.
    deleted.forEach(e => {
      if (useStore.getState().edges.some(x => x.id === e.id)) useStore.getState().removeEdge(e.id);
    });
  }, []);

  const onConnect = useCallback((params: Connection) => {
    if (params.source && params.target && params.source !== params.target) {
      addStoreEdge(params.source, params.target);
    }
  }, [addStoreEdge]);

  const onNodeClick = useCallback((_: React.MouseEvent, node: RFNode) => {
    const ui = useUI.getState();
    // Modo "Conectar": el siguiente toque sobre otra persona crea la unión
    if (ui.connectFrom) {
      if (node.type === 'individual' && node.id !== ui.connectFrom) {
        addStoreEdge(ui.connectFrom, node.id);
        ui.setConnectFrom(null);
        if (window.matchMedia('(max-width: 767px)').matches) ui.setSheet('half');
      }
      return;
    }
    // En selección múltiple no se abre el panel de propiedades
    if (ui.multiSelect) return;
    // Táctil: tocar un texto, foto o flecha abre su editor a pantalla completa
    if (window.matchMedia('(pointer: coarse), (max-width: 767px)').matches &&
        (node.type === 'textAnnotation' || node.type === 'imageAnnotation' || node.type === 'arrowAnnotation')) {
      ui.openStudio(node.id);
    }
    setSelectedEntity(node.id, 'node');
  }, [setSelectedEntity, addStoreEdge]);

  const onEdgeClick = useCallback((_: React.MouseEvent, edge: RFEdge) => {
    setSelectedEntity(edge.id, 'edge');
  }, [setSelectedEntity]);

  const onPaneClick = useCallback(() => {
    const ui = useUI.getState();
    if (ui.connectFrom) { ui.setConnectFrom(null); return; }
    ui.setAddSheetOpen(false);
    setSelectedEntity(null, null);
  }, [setSelectedEntity]);

  const publishSelection = useCallback((sel: RFNode[]) => {
    selectionFromCanvas.current = true;
    useUI.getState().setSelectedIds(sel.map(n => n.id));
    selectionFromCanvas.current = false;
  }, []);

  // Durante la caja se espera a soltar: si la barra de selección apareciera bajo el puntero,
  // el lienzo recibiría un mouseleave y cortaría la caja a medias.
  const onSelectionChange = useCallback(({ nodes: sel }: { nodes: RFNode[] }) => {
    if (!boxSelecting.current) publishSelection(sel);
  }, [publishSelection]);

  const onSelectionEnd = useCallback(() => {
    boxSelecting.current = false;
    publishSelection(nodesRef.current.filter(n => n.selected));
  }, [publishSelection]);

  const onNodeDragStop = useCallback((_: React.MouseEvent, node: RFNode) => {
    const currentNodes = nodesRef.current;

    useStore.getState().pushSnapshot();

    // Guardar posiciones de todos los que se hayan movido
    if (dragContext.current.active) {
      const movedIds = new Set<string>([...dragContext.current.clusterIds, ...dragContext.current.memberIds, node.id]);
      const nodesById = byId(currentNodes);
      movedIds.forEach((id: string) => {
        const n = nodesById.get(id);
        if (n) updateNodeData(id, { visualPosition: n.position }, { history: false });
      });
      dragContext.current.active = false;
    } else {
      updateNodeData(node.id, { visualPosition: node.position }, { history: false });
      // Sincronizar nodos multiseleccionados
      const otherSelected = currentNodes.filter(n => n.selected && n.id !== node.id);
      otherSelected.forEach(sn => {
        updateNodeData(sn.id, { visualPosition: sn.position }, { history: false });
      });
    }
    
    // Recalcular membresías para todos los individuos
    currentNodes.forEach(n => {
      if (n.type === 'individual') {
        const overlappingClusters = currentNodes.filter(c => {
          if (c.type !== 'cluster') return false;
          return isInside(n, c);
        }).map(c => c.id);
        
        // Solo actualizar si hay un cambio real para evitar renders infinitos
        const oldIds = n.data.clusterIds || [];
        if (oldIds.length !== overlappingClusters.length || !oldIds.every((id: string) => overlappingClusters.includes(id))) {
          updateNodeData(n.id, { clusterIds: overlappingClusters }, { history: false });
        }
      }
    });
  }, [updateNodeData]);

  return (
    <div ref={wrapRef} className="graph-canvas w-full h-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeDragStart={onNodeDragStart}
        onNodeClick={onNodeClick}
        onEdgeClick={onEdgeClick}
        onPaneClick={onPaneClick}
        onConnect={onConnect}
        onNodeDragStop={onNodeDragStop}
        onNodesDelete={onNodesDelete}
        onEdgesDelete={onEdgesDelete}
        onInit={registerFlowInstance}
        onSelectionStart={() => { boxSelecting.current = true; }}
        onSelectionEnd={onSelectionEnd}
        multiSelectionKeyCode={['Control', 'Meta']}
        connectionMode={ConnectionMode.Loose}
        selectionMode={SelectionMode.Partial}
        // Ratón: arrastre izquierdo = caja de selección. Táctil: un dedo = mover el lienzo;
        // la caja solo se dibuja en "Selección múltiple". Dos dedos siempre hacen zoom/pan.
        panOnDrag={touchUI && !multiSelect ? true : [1, 2]}
        selectionOnDrag={!touchUI || multiSelect}
        zoomOnDoubleClick={!touchUI}
        nodeDragThreshold={touchUI ? 8 : 1}
        connectionRadius={touchUI ? 48 : 20}
        onSelectionChange={onSelectionChange}
        fitView
        fitViewOptions={{ padding: 0.2, maxZoom: 1.5 }}
        minZoom={MIN_ZOOM}
        maxZoom={MAX_ZOOM}
        className="touch-manipulation"
        proOptions={{ hideAttribution: true }}
      >
        <Background className="canvas-dot-grid" gap={20} size={2} />
        <CanvasControls className="canvas-controls mb-16 sm:mb-0" />
        <MiniMap zoomable pannable className="canvas-minimap hidden sm:block" nodeColor={miniMapNodeColor} maskColor="rgba(232, 93, 4, 0.12)" ariaLabel="Minimapa" />
      </ReactFlow>
      <div id={NODE_BAR_SLOTS.top} className="absolute inset-x-2 top-2 z-30 flex justify-center pointer-events-none" />
    </div>
  );
}
