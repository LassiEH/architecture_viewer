"use client";
import { useState, useCallback} from 'react';
import {
  ReactFlow,
  addEdge,
  applyNodeChanges,
  applyEdgeChanges,
  type Node,
  type Edge,
  type OnConnect,
  type OnNodesChange,
  type OnEdgesChange,
  useReactFlow,
  ReactFlowProvider
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

const initialNodes: Node[] = [];

const initialEdges: Edge[] = [];

function FlowApp() {
  const [nodes, setNodes] = useState<Node[]>(initialNodes);
  const [edges, setEdges] = useState<Edge[]>(initialEdges);
  const { getViewport, setViewport } = useReactFlow();
 
  const onNodesChange: OnNodesChange = useCallback(
    (changes) => setNodes((nodesSnapshot) => applyNodeChanges(changes, nodesSnapshot)),
    [setNodes],
  );
  const onEdgesChange: OnEdgesChange = useCallback(
    (changes) => setEdges((edgesSnapshot) => applyEdgeChanges(changes, edgesSnapshot)),
    [setEdges],
  );
  const onConnect: OnConnect = useCallback(
    (params) => setEdges((edgesSnapshot) => addEdge(params, edgesSnapshot)),
    [setEdges],
  );

  /**
   * Lisää kaavioon Node-elementti
   */
  const addNode = useCallback(() => {
    const newNode: Node = {
      id: `node_${Date.now()}`,
      type: 'default',
      data: { label: `Node ${nodes.length + 1}`},
      position: { x: Math.random() * 250, y: Math.random() * 250}
    };

    setNodes((nodes) => nodes.concat(newNode));
  }, [nodes, setNodes]);

  /**
   * Tallenna kaavio selaimen paikalliseen säilöön
   */
  const saveFlow = useCallback(async () => {
    const flowData = {
      nodes, edges, viewport: getViewport()
    };
    console.log("Save")
    localStorage.setItem('saved-flow', JSON.stringify(flowData));
    alert('Flow saved succesfully');
  }, [nodes, edges, getViewport])

  /**
   * Lataa kaavio selaimen paikallisesta säilöstä
   */
  const loadFlow = useCallback(() => {
    const saved = localStorage.getItem('saved-flow');
    if (!saved) return;

    try {
      const flowData = JSON.parse(saved);

      if (flowData.nodes) setNodes(flowData.nodes);
      if (flowData.edges) setEdges(flowData.edges);
    } catch (error) {
      console.error("parse fail:", error);
    }
  }, [setNodes, setEdges, setViewport]);

  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <div>
        <p>Architecture viewer</p>
      </div>
      <div style={{ position: 'relative', top: 10, left: 10, display: 'flex'}}>
        <button onClick={addNode} > Add Node </button>
        <button onClick={saveFlow} > Save</button>
        <button onClick={loadFlow} > Load</button>
      </div>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        fitView
      />
    </div>
  );
}

export default function App() {
  return (
    <ReactFlowProvider>
      <FlowApp />
    </ReactFlowProvider>
  )
}
