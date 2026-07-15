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
  ReactFlowProvider,
  Background,
  Controls
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

const TEST_USER_ID = "07aa5031-71aa-4d08-8679-a9077b37889b"

const initialNodes: Node[] = [];

const initialEdges: Edge[] = [];

function FlowApp() {
  const [nodes, setNodes] = useState<Node[]>(initialNodes);
  const [edges, setEdges] = useState<Edge[]>(initialEdges);
  const [diagramName, setDiagramName] = useState("Architecture diagram")
  const [isSaving, setIsSaving] = useState(false);
  const { getViewport, setViewport, toObject, screenToFlowPosition } = useReactFlow();
  const [selectedType, setSelectedType] = useState<'default' | 'input' | 'output'>('default');
  const [isAddModeActive, setIsAddModeActive] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);

    const currentFlowData = toObject();

    try {
      const response = await fetch('/api/diagrams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: diagramName,
          userId: TEST_USER_ID,
          flowData: currentFlowData
        }),
      });

      if (response.ok) {
        alert('Saved');
      } else {
        alert('Error');
      }
    } catch (err) {
      console.error(err);
      alert("Failed");
    } finally {
      setIsSaving(false);
    }
  };
 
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

  const handlePaneClick = useCallback((event: React.MouseEvent) => {
    if (!isAddModeActive) return;

    const projectedPosition = screenToFlowPosition({
      x: event.clientX,
      y: event.clientY,
    });

    const labelMapping = {
      default: 'Logic node',
      input: 'Frontend Entry',
      output: 'Database Store'
    };

    const newNode: Node = {
      id: `node_${Date.now()}`,
      type: selectedType,
      data: { label: `${labelMapping[selectedType]} ${nodes.length + 1}` },
      position: projectedPosition,
      style: {
        background: selectedType === 'input' ? '#e8f5e9' : selectedType === 'output' ? '#ffebee' : '#ffffff',
        border: `1px solid ${selectedType === 'input' ? '#28a745' : selectedType === 'output' ? '#dc3545' : '#0070f3'}`,
        borderRadius: '6px',
        padding: '10px',
        color: '#333'
      }
    };

    setNodes((nodes) => nodes.concat(newNode));

    setIsAddModeActive(false);
  }, [isAddModeActive, selectedType, nodes.length, screenToFlowPosition]);

  /**
   * Lisää kaavioon Node-elementti
   */
  const addNode = useCallback((type: 'default' | 'input' | 'output', label: string) => {
    const newNode: Node = {
      id: `node_${Date.now()}`,
      type: type,
      data: { label: `${label} ${nodes.length + 1}`},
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
    <div style={{ width: '100vw', height: '100vh', position:'relative' }}>
      <div style={{ position: 'absolute', top: 10, left: 10, zIndex: 10, display: 'flex', flexDirection: 'column', gap: '10px', background: '#fff', padding: '12px', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
        <input 
          type="text" 
          value={diagramName} 
          onChange={(e) => setDiagramName(e.target.value)} 
          style={{ border: '1px solid #ccc', padding: '5px', borderRadius: '4px' }}
        />
        <button 
          onClick={handleSave} 
          disabled={isSaving}
          style={{ background: '#0070f3', color: '#fff', border: 'none', padding: '5px 15px', borderRadius: '4px', cursor: 'pointer' }}
        >
          {isSaving ? 'Saving...' : 'Save Layout'}
        </button>
      </div>
      
      <div style={{ display: 'flex', gap: '8px' }}>
        <button onClick={addNode} style={{ flex: 1, padding: '6px'}}> 
          Add Node </button>
        <button onClick={saveFlow} style={{ padding: '6px'}}>
          Save
        </button>
        <button onClick={loadFlow} style={{ padding: '6px'}}>
          Load
        </button>
      </div>

      /* Diagram editor tools */
      <div style={{
        position: 'absolute', top: 85, left: 15, zIndex: 10,
        background: '#ffffff', width: '200px', padding: '14px',
        borderRadius: '8px', border: '1px solid #aea310'
      }}>
        <h4 style={{ margin: '0 0 1px 0', color: '#333', fontSize: '14px', letterSpacing: '0,5px'}}>Editor</h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px'}}>
          <div>
            <label style={{ display: 'block', color: '#666', marginBottom: '4px'}}> Choose Node </label>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value as any)}
              style={{ width: '100%', padding: '8px', border: '1px solid #ccc', background: '#799', cursor: 'pointer'}}
            >
              <option value='input'>Frontend Entry</option>
              <option value='default'>API</option>
              <option value='output'>Database</option>
            </select>
          </div>

          <button
            onClick={() => setIsAddModeActive(!isAddModeActive)}
            style={{
              padding: '10px',
              cursor: 'pointer',
              borderRadius: '4px',
              background: isAddModeActive ? '#28a745' : '#0070f3',
              color: '#fff',
              fontWeight: 'bold'
            }}
          >
            {isAddModeActive ? 'Click diagram canvas to drop' : 'Set placement pin'}
          </button>

          <button onClick={() => addNode('input', 'Frontend Entry')} style={{ padding: '8px', cursor: 'pointer', borderRadius: '4px', border: '1px solid #28a745', background: '#e8f5e9', color: '#1b5e20', fontWeight: '500' }}>
            Add frontend node
          </button>
        </div>
      </div>

      <div style={{ width: '100%', height: '100%', border: '2px solid #58f2' }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onPaneClick={handlePaneClick}
          fitView
          style={{ cursor: isAddModeActive ? 'crosshair' : 'grab'}}
        >
          <Background color="#cc9f" gap={10} size={1}/>
          <Controls />
        </ReactFlow>
      </div>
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
