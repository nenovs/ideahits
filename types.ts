
export interface NodeData {
  id: string;
  text: string;
  en: string;
  x: number;
  y: number;
  level: number;
  parentId?: string;
  isInitial?: boolean;
  isCollected?: boolean;
}

export interface LinkData {
  source: string;
  target: string;
}

export interface HistoryItem {
  id: string;
  rootWord: string;
  timestamp: number;
  nodes: NodeData[];
  links: LinkData[];
}

export interface AssociationResult {
  word: string;
  en: string;
}

export interface AssociationSettings {
  style: 'deep' | 'simple' | 'zen';
  language: 'zh' | 'en' | 'both';
  scenario: string;
}
