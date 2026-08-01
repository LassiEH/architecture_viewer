"use client";
import { useState, useCallback, useEffect } from 'react';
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
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { getViewport, setViewport, toObject, screenToFlowPosition } = useReactFlow();
  const [selectedType, setSelectedType] = useState<'default' | 'input' | 'output'>('default');
  const [isAddModeActive, setIsAddModeActive] = useState(false);
  const [diagrams, setDiagrams] = useState<any[]>([]);
  const [activeDiagramId, setActiveDiagramId] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const fetchGroupDiagrams = async () => {
    try {
      const response = await fetch('/api/diagrams');
      if (response.ok) {
        const data = await response.json();
        setDiagrams(data);
      }
    } catch (err) {
      console.error("Error loading diagrams:", err)
    }
  };

  useEffect(() => {
    fetchGroupDiagrams();
  }, []);

  const handleSave = async () => {
    setIsSaving(true);

    const currentFlowData = toObject();

    try {
      const response = await fetch('/api/diagrams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: activeDiagramId,
          name: diagramName,
          flowData: currentFlowData
        }),
      });

      const result = await response.json();

      if (response.ok) {
        alert(activeDiagramId ? 'Diagram updated' : 'New diagram created');
        setActiveDiagramId(result.id);
        fetchGroupDiagrams();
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

  const handleDelete = async () => {
    if (!activeDiagramId) return;

    const confirmDelete = confirm(`Do you want to permanently delete '${diagramName}'`);
    if (!confirmDelete) return;

    try {
      const response = await fetch(`/api/diagrams?id=${activeDiagramId}`, {
        method: 'DELETE'
      });

      const result = await response.json();

      if (response.ok) {
        alert('Diagram deleted');
        setActiveDiagramId(null);
        setDiagramName('New Diagram');
        setNodes([]);
        setEdges([]);
        fetchGroupDiagrams();
      } else {
        alert(result.error || 'Failed deleting diagram');
      }
    } catch (err) {
      console.error(err);
      alert('Failed');
    }
  }

  const handleSelectDiagram = (id: string) => {
    if (!id) {
      setActiveDiagramId(null);
      setDiagramName("New diagram");
      setNodes([]);
      setEdges([]);
      return;
    }

    const selected = diagrams.find(d => d.id === id);
    if (selected) {
      setActiveDiagramId(selected.id);
      setDiagramName(selected.name);

      const flow = selected.diagramData;
      if (flow) {
        setNodes(flow.nodes || []);
        setEdges(flow.edges || []);
        if (flow.viewport) {
          setViewport({ x: flow.viewport.clientX, y: flow.viewport.clientY, zoom: flow.viewport.zoom }, { duration: 400 })
        }
      }
    }
  };

  const handleLableChange = (newLabel: string) => {
    if (!selectedNodeId) return;

    setNodes((nodes) => 
      nodes.map((node) => {
        if (node.id === selectedNodeId) {
          return {
            ...node,
            data: {
              ...node.data,
              label: newLabel,
            },
          };
        }
        return node;
      })
    );
  };

  const handleLogout = async () => {
    try {
      const res = await fetch('/api/auth/logout', { method: 'POST' });
      if (res.ok) {
        window.location.href = '/login';
      } else {
        alert('Failed logout')
      }
    } catch (err) {
      console.error('Error:', err);
      alert('An error happened');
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


  const selectedNode = nodes.find((n) => n.id === selectedNodeId);

  const [isTopBarOpen, setIsTopBarOpen] = useState(true);
  const [isSidePanelOpen, setIsSidePanelOpen] = useState(true);

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative', overflow: 'hidden', fontFamily: 'sans-serif' }}>
      
      <div style={{
        position: 'absolute',
        top: 10,
        left: 10,
        right: 10,
        zIndex: 10,
        background: '#fff',
        padding: '10px 16px',
        borderRadius: '8px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        transform: isTopBarOpen ? 'translateY(0)' : 'translateY(-70px)',
        opacity: isTopBarOpen ? 1 : 0,
        pointerEvents: isTopBarOpen ? 'auto' : 'none'
      }}>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <label style={{ fontSize: '11px', color: '#666', fontWeight: 'bold', marginBottom: '2px' }}>Open Team Diagram</label>
            <select 
              value={activeDiagramId || ''} 
              onChange={(e) => handleSelectDiagram(e.target.value)}
              style={{ padding: '6px', borderRadius: '4px', border: '1px solid #ccc', minWidth: '180px', color: '#000' }}
            >
              <option value="">Open new diagram</option>
              {diagrams.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>

          {activeDiagramId && (
            <button
              onClick={handleDelete}
              style={{
                background: '#dc3545',
                color: 'white',
                border: 'none',
                padding: '8px 14px',
                borderRadius: '4px',
                cursor: 'pointer',
                fontWeight: 'bold',
                fontSize: '13px',
                alignSelf: 'flex-end'
              }}
            >
              Delete
            </button>
          )}
        </div>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <label style={{ fontSize: '11px', color: '#666', fontWeight: 'bold', marginBottom: '2px' }}>Diagram Name</label>
            <input 
              type="text" 
              value={diagramName} 
              onChange={(e) => setDiagramName(e.target.value)} 
              style={{ border: '1px solid #ccc', padding: '6px 10px', borderRadius: '4px', color: '#000', fontWeight: 'bold' }}
            />
          </div>
          
          <button 
            onClick={handleSave} 
            disabled={isSaving}
            style={{ background: '#0070f3', color: '#fff', border: 'none', padding: '10px 18px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', alignSelf: 'flex-end' }}
          >
            {isSaving ? 'Saving...' : 'Save diagram'}
          </button>

          <div style={{ margin: '0 4px', alignSelf: 'center' }} />

          <div style={{ position: 'relative', alignSelf: 'flex-end'}}>
            <button
              onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
              style={{
                width: '36px', height: '36px', borderRadius: '50%',
                background: '#0070f3', color: 'white', border: 'none',
                cursor: 'pointer'
              }}
              title='User account'
            >
              User
            </button>

            {isUserMenuOpen && (
              <div
                style={{ 
                  position: 'absolute', top: '44px', right: 0,
                  background: 'white', borderRadius: '8px', border: '1px solid white',
                  padding: '8px', minWidth: '16px'
                }}
              >
                <div style={{ 
                  padding: '8px 16px', fontSize: '12px', borderBottom: '1px solid white' 
                  }}>
                  Logged in
                </div>
                
                <button
                  onClick={handleLogout}
                  style={{
                    width: '100%', padding: '10px 16px', border: 'none',
                    background: 'transparent', color: 'red', textAlign: 'left',
                    cursor: 'pointer', fontSize: '13px', fontWeight: '600', 
                    display: 'flex'
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = 'white')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                >
                  Log out
                </button>
              </div>
            )}
          </div>

        </div>
      </div>

      <button
        onClick={() => setIsTopBarOpen(!isTopBarOpen)}
        style={{
          position: 'absolute', top: isTopBarOpen ? 72 : 10, left: '50%', transform: 'translateX(-50%)', zIndex: 11,
          background: '#fff', border: '1px solid #ddd', borderTop: 'none', padding: '4px 12px', borderRadius: '0 0 6px 6px',
          cursor: 'pointer', fontSize: '12px', boxShadow: '0 2px 5px rgba(0,0,0,0.05)', color: '#555'
        }}
      >
        {isTopBarOpen ? 'Hide' : 'Show diagrams'}
      </button>


      <div style={{
        position: 'absolute',
        top: isTopBarOpen ? 85 : 45,
        left: 10,
        zIndex: 10,
        background: '#ffffff',
        width: '260px',
        padding: '16px',
        borderRadius: '8px',
        border: '1px solid #aea310',
        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        maxHeight: 'calc(100vh - 120px)',
        overflowY: 'auto',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        transform: isSidePanelOpen ? 'translateX(0)' : 'translateX(-300px)',
        opacity: isSidePanelOpen ? 1 : 0,
        pointerEvents: isSidePanelOpen ? 'auto' : 'none'
      }}>

        <div>
          <h4 style={{ margin: '0 0 10px 0', color: '#333', fontSize: '14px', letterSpacing: '0.5px', borderBottom: '1px solid #eee', paddingBottom: '6px' }}>Editor</h4>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px'}}>
            <div>
              <label style={{ display: 'block', color: '#666', marginBottom: '4px', fontSize: '12px'}}> Choose Node </label>
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value as any)}
                style={{ width: '100%', padding: '8px', border: '1px solid #ccc', borderRadius: '4px', background: '#fff', color: '#000', cursor: 'pointer'}}
              >
                <option value='input'>Frontend Entry</option>
                <option value='default'>API</option>
                <option value='output'>Database</option>
              </select>
            </div>

            <button
              onClick={() => setIsAddModeActive(!isAddModeActive)}
              style={{
                width: '100%',
                padding: '10px',
                cursor: 'pointer',
                borderRadius: '4px',
                border: 'none',
                background: isAddModeActive ? '#28a745' : '#0070f3',
                color: '#fff',
                fontWeight: 'bold',
                fontSize: '13px'
              }}
            >
              {isAddModeActive ? ' Click canvas to drop' : 'Set placement pin'}
            </button>
          </div>
        </div>

        {selectedNode ? (
          <div style={{ borderTop: '2px dashed #eee', paddingTop: '14px' }}>
            <h4 style={{ margin: '0 0 10px 0', color: '#333', fontSize: '13px', fontWeight: '600' }}>ℹ️ Node Properties</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '11px', color: '#666' }}>Edit Label</label>
              <input 
                type="text"
                value={selectedNode.data.label as string || ''}
                onChange={(e) => handleLableChange(e.target.value)}
                style={{ padding: '8px', borderRadius: '4px', border: '1px solid #0070f3', color: '#000', width: '100%', boxSizing: 'border-box' }}
              />
              <span style={{ fontSize: '10px', color: '#999' }}>ID: {selectedNode.id}</span>
            </div>
          </div>
        ) : (
          <div style={{ borderTop: '2px dashed #eee', paddingTop: '14px', fontSize: '12px', color: '#999', textAlign: 'center', fontStyle: 'italic' }}>
            Select a node to edit its properties
          </div>
        )}
      </div>

      <button
        onClick={() => setIsSidePanelOpen(!isSidePanelOpen)}
        style={{
          position: 'absolute', top: isTopBarOpen ? 85 : 45, left: isSidePanelOpen ? 290 : 10, zIndex: 11,
          background: '#fff', border: '1px solid #ddd', padding: '10px 6px', borderRadius: '4px',
          cursor: 'pointer', fontSize: '11px', boxShadow: '0 2px 5px rgba(0,0,0,0.05)', transition: 'left 0.3s'
        }}
      >
        {isSidePanelOpen ? '-' : '+'}
      </button>


      <div style={{ width: '100%', height: '100%' }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onNodeClick={(_, node) => setSelectedNodeId(node.id)}
          onPaneClick={(e) => {
            handlePaneClick(e);
            setSelectedNodeId(null);
          }}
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
