
import React, { useState, useCallback, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import NodeGraph from './components/NodeGraph';
import InspirationBoard from './components/InspirationBoard';
import HistoryPanel from './components/HistoryPanel';
import ReportModal from './components/ReportModal';
import GenerationSettings from './components/GenerationSettings';
import { NodeData, LinkData, HistoryItem, AssociationSettings } from './types';
import { getAssociations, generateCreativeReport } from './services/geminiService';

const App: React.FC = () => {
  const [nodes, setNodes] = useState<NodeData[]>([]);
  const [links, setLinks] = useState<LinkData[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState('');
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [report, setReport] = useState<string | null>(null);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  
  const [genSettings, setGenSettings] = useState<AssociationSettings>({
    style: 'simple',
    language: 'both',
    scenario: '生活应用'
  });

  useEffect(() => {
    const saved = localStorage.getItem('ideaSparkHistory');
    if (saved) {
      setHistory(JSON.parse(saved));
    }
    const savedTheme = localStorage.getItem('ideaSparkTheme');
    if (savedTheme === 'dark') {
      setIsDarkMode(true);
    }
  }, []);

  const toggleTheme = () => {
    const newTheme = !isDarkMode;
    setIsDarkMode(newTheme);
    localStorage.setItem('ideaSparkTheme', newTheme ? 'dark' : 'light');
  };

  const saveToHistory = useCallback((rootWord: string, currentNodes: NodeData[], currentLinks: LinkData[]) => {
    const newItem: HistoryItem = {
      id: uuidv4(),
      rootWord,
      timestamp: Date.now(),
      nodes: currentNodes,
      links: currentLinks
    };
    const updated = [newItem, ...history].slice(0, 10);
    setHistory(updated);
    localStorage.setItem('ideaSparkHistory', JSON.stringify(updated));
  }, [history]);

  const handleInputSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;

    const newNodeId = uuidv4();
    const isInitial = nodes.length === 0;
    
    const newNode: NodeData = {
      id: newNodeId,
      text: inputValue,
      en: inputValue.toLowerCase(), 
      x: window.innerWidth / 2,
      y: window.innerHeight / 2,
      level: 0,
      isInitial: isInitial,
    };

    if (selectedId && !isInitial) {
      const parent = nodes.find(n => n.id === selectedId);
      if (parent) {
        newNode.x = parent.x + (Math.random() - 0.5) * 50;
        newNode.y = parent.y + (Math.random() - 0.5) * 50;
        newNode.level = parent.level + 1;
        newNode.parentId = selectedId;
        
        setNodes(prev => [...prev, newNode]);
        setLinks(prev => [...prev, { source: selectedId, target: newNodeId }]);
      }
    } else {
      setNodes([newNode]);
      setLinks([]);
      saveToHistory(inputValue, [newNode], []);
    }

    setInputValue('');
  };

  const handleNodeClick = async (id: string) => {
    if (isLoading) return;
    
    if (selectedId === id) {
      setSelectedId(null);
      return;
    }
    setSelectedId(id);

    const node = nodes.find(n => n.id === id);
    const childrenCount = links.filter(l => 
      (typeof l.source === 'string' ? l.source : (l.source as any).id) === id
    ).length;
    
    if (node && childrenCount === 0) {
      setIsLoading(true);
      const associations = await getAssociations(node.text, genSettings);
      
      const newNodes: NodeData[] = associations.map((assoc, i) => {
        const angle = (i / associations.length) * Math.PI * 2;
        const radius = 220;
        return {
          id: uuidv4(),
          text: assoc.word,
          en: assoc.en,
          x: node.x + Math.cos(angle) * radius,
          y: node.y + Math.sin(angle) * radius,
          level: node.level + 1,
          parentId: id,
        };
      });

      const newLinks: LinkData[] = newNodes.map(nn => ({
        source: id,
        target: nn.id
      }));

      setNodes(prev => [...prev, ...newNodes]);
      setLinks(prev => [...prev, ...newLinks]);
      setIsLoading(false);
    }
  };

  const handleNodeContextMenu = (e: React.MouseEvent, id: string) => {
    setSelectedId(id);
  };

  const handleNodeDoubleRightClick = (id: string) => {
    setNodes(prev => prev.map(n => 
      n.id === id ? { ...n, isCollected: !n.isCollected } : n
    ));
  };

  const removeInspiration = (id: string) => {
    setNodes(prev => prev.map(n => 
      n.id === id ? { ...n, isCollected: false } : n
    ));
  };

  const handleGenerateReport = async (applicationFields: string[], manualKeywords: string = "") => {
    const inspirations = nodes.filter(n => n.isCollected);
    const rootNode = nodes.find(n => n.isInitial) || nodes[0];
    if (inspirations.length === 0 && !manualKeywords.trim() && !rootNode) return;

    setIsGeneratingReport(true);
    const result = await generateCreativeReport(rootNode ? rootNode.text : "未知主题", inspirations, applicationFields, manualKeywords);
    setReport(result);
    setIsGeneratingReport(false);
  };

  const loadHistoryItem = (item: HistoryItem) => {
    setNodes([...item.nodes.map(n => ({...n, x: n.x, y: n.y}))]);
    setLinks([...item.links]);
    setSelectedId(null);
  };

  return (
    <div className={`relative w-screen h-screen transition-colors duration-500 overflow-hidden ${isDarkMode ? 'bg-[#0a0a0a]' : 'bg-white'}`}>
      {/* Background Decor */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none opacity-30">
        <div className={`absolute top-[-20%] left-[-10%] w-[60%] h-[60%] rounded-full blur-[140px] transition-colors duration-700 ${isDarkMode ? 'bg-yellow-950/40' : 'bg-yellow-100'}`}></div>
        <div className={`absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] rounded-full blur-[140px] transition-colors duration-700 ${isDarkMode ? 'bg-blue-950/20' : 'bg-blue-50'}`}></div>
      </div>

      <InspirationBoard 
        inspirations={nodes.filter(n => n.isCollected)} 
        onRemove={removeInspiration}
        onGenerateReport={handleGenerateReport}
        loadingReport={isGeneratingReport}
        isDarkMode={isDarkMode}
      />
      
      <HistoryPanel history={history} onLoad={loadHistoryItem} />

      <GenerationSettings settings={genSettings} setSettings={setGenSettings} isDarkMode={isDarkMode} />

      {/* Theme Toggle Button */}
      <button 
        onClick={toggleTheme}
        className={`fixed top-6 right-[300px] w-12 h-12 rounded-full glass-morphism z-50 flex items-center justify-center transition-all shadow-xl hover:scale-110 active:scale-90 ${isDarkMode ? 'bg-white/10 text-yellow-400 border-white/20' : 'bg-black/5 text-gray-800'}`}
      >
        <i className={`fa-solid ${isDarkMode ? 'fa-sun' : 'fa-moon'} text-xl`}></i>
      </button>

      <NodeGraph 
        nodes={nodes} 
        links={links} 
        selectedId={selectedId}
        onNodeClick={handleNodeClick}
        onNodeContextMenu={handleNodeContextMenu}
        onNodeDoubleRightClick={handleNodeDoubleRightClick}
        isLoading={isLoading}
        isDarkMode={isDarkMode}
      />

      {/* Input Container */}
      <div className="fixed bottom-12 left-0 w-full flex justify-center z-50 pointer-events-none">
        <form 
          onSubmit={handleInputSubmit}
          className="w-full max-w-lg px-6 pointer-events-auto"
        >
          <div className={`relative rounded-[2rem] p-1 shadow-[0_20px_60px_rgba(0,0,0,0.3)] transition-all duration-500 hover:scale-[1.02] ${isDarkMode ? 'glass-morphism-dark border-white/10' : 'bg-black/90 border-black/5'}`}>
            <input 
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={selectedId ? `连接到: ${nodes.find(n => n.id === selectedId)?.text}` : "输入一个核心词汇开始..."}
              className="w-full bg-transparent text-white pl-8 pr-16 py-5 focus:outline-none placeholder-white/20 font-bold text-lg"
            />
            <button 
              type="submit"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-12 h-12 bg-yellow-400 rounded-2xl flex items-center justify-center text-black hover:bg-yellow-300 transition-all shadow-xl active:scale-90"
            >
              <i className="fa-solid fa-arrow-up text-xl"></i>
            </button>
          </div>
          {selectedId && (
            <div className="text-center mt-4">
              <span className={`text-[10px] font-black uppercase tracking-[0.3em] px-4 py-2 rounded-full backdrop-blur-md border transition-colors ${isDarkMode ? 'bg-white/10 text-white/40 border-white/5' : 'bg-white/40 text-black/40 border-black/5'}`}>
                Active Node: {nodes.find(n => n.id === selectedId)?.text}
              </span>
            </div>
          )}
        </form>
      </div>

      {report && <ReportModal report={report} onClose={() => setReport(null)} isDarkMode={isDarkMode} />}
    </div>
  );
};

export default App;
