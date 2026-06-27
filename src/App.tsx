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
  const { getViewport } = useReactFlow();
 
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

  const addNode = useCallback(() => {
    const newNode: Node = {
      id: `node_${Date.now()}`,
      type: 'default',
      data: { label: `Node ${nodes.length + 1}`},
      position: { x: Math.random() * 250, y: Math.random() * 250}
    };

    setNodes((nodes) => nodes.concat(newNode));
  }, [nodes, setNodes]);

  const saveFlow = useCallback(async () => {
    const flowData = {
      nodes, edges, viewport: getViewport()
    };
    console.log("Save")
    localStorage.setItem('saved-flow', JSON.stringify(flowData));
    alert('Flow saved succesfully');
  }, [nodes, edges, getViewport])

  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <div>
        <p>Architecture viewer</p>
      </div>
      <div style={{ position: 'relative', top: 10, left: 10, display: 'flex'}}>
        <button onClick={addNode} > Add Node </button>
        <button onClick={saveFlow} > Save</button>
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
