import React, { useState, useEffect } from 'react';
import { ChevronRight, ChevronDown, Link2, ExternalLink, Pencil, Trash2, Plus, Check, X } from 'lucide-react';
import { isUrl } from '@/utils/jsonHelper';

interface JsonTreeNodeProps {
  path: (string | number)[];
  label?: string | number;
  value: any;
  level: number;
  isLast: boolean;
  onUrlClick: (url: string) => void;
  searchTerm: string;
  defaultExpanded: boolean;
  onUpdateNode: (path: (string | number)[], newValue: any) => void;
  onDeleteNode: (path: (string | number)[]) => void;
  onAddNode: (path: (string | number)[], keyOrIndex: string | number, value: any) => void;
  onRenameKey: (path: (string | number)[], newKey: string) => void;
}

// Recursive React component rendering a single JSON node with full CRUD management.
export function JsonTreeNode({
  path,
  label,
  value,
  level,
  isLast,
  onUrlClick,
  searchTerm,
  defaultExpanded,
  onUpdateNode,
  onDeleteNode,
  onAddNode,
  onRenameKey
}: JsonTreeNodeProps) {
  const [isCollapsed, setIsCollapsed] = useState(!defaultExpanded);

  // Inline editing states
  const [isEditingValue, setIsEditingValue] = useState(false);
  const [editValue, setEditValue] = useState('');

  const [isEditingKey, setIsEditingKey] = useState(false);
  const [editKey, setEditKey] = useState('');

  // Add child states
  const [isAdding, setIsAdding] = useState(false);
  const [newKey, setNewKey] = useState('');
  const [newType, setNewType] = useState<'string' | 'number' | 'boolean' | 'object' | 'array'>('string');
  const [newValue, setNewValue] = useState('');

  // Sync collapsed state when parent changes default expansion globally
  useEffect(() => {
    setIsCollapsed(!defaultExpanded);
  }, [defaultExpanded]);

  const isObject = value !== null && typeof value === 'object';
  const isArray = Array.isArray(value);

  // Helper to highlight characters matching search filter
  const highlightText = (text: string, search: string) => {
    if (!search) return text;
    const parts = text.split(new RegExp(`(${search})`, 'gi'));
    return (
      <>
        {parts.map((part, i) =>
          part.toLowerCase() === search.toLowerCase() ? (
            <mark key={i} className="bg-yellow-200 text-slate-900 px-0.5 rounded font-medium">
              {part}
            </mark>
          ) : (
            part
          )
        )}
      </>
    );
  };

  const labelStr = label !== undefined ? String(label) : '';
  const valueStr = !isObject ? String(value) : '';
  const labelMatches = searchTerm && labelStr.toLowerCase().includes(searchTerm.toLowerCase());
  const valueMatches = searchTerm && !isObject && valueStr.toLowerCase().includes(searchTerm.toLowerCase());

  // Edit Key Action
  const startEditKey = () => {
    if (label === undefined || typeof label === 'number') return;
    setEditKey(String(label));
    setIsEditingKey(true);
  };

  const saveEditKey = () => {
    if (!editKey.trim()) return;
    if (editKey.trim() !== label) {
      onRenameKey(path, editKey.trim());
    }
    setIsEditingKey(false);
  };

  // Edit Value Action
  const startEditValue = () => {
    if (isObject) return;
    setEditValue(value === null ? 'null' : String(value));
    setIsEditingValue(true);
  };

  const saveEditValue = () => {
    let parsedVal: any = editValue;
    if (value === null && editValue.toLowerCase() === 'null') {
      parsedVal = null;
    } else if (typeof value === 'boolean') {
      parsedVal = editValue === 'true';
    } else if (typeof value === 'number') {
      const num = Number(editValue);
      parsedVal = isNaN(num) ? editValue : num;
    }
    onUpdateNode(path, parsedVal);
    setIsEditingValue(false);
  };

  // Add Item/Property Action
  const handleAddSubmit = () => {
    if (!isArray && !newKey.trim()) {
      alert('Please enter a key name.');
      return;
    }

    let defaultVal: any = '';
    if (newType === 'number') {
      defaultVal = Number(newValue) || 0;
    } else if (newType === 'boolean') {
      defaultVal = newValue === 'true';
    } else if (newType === 'object') {
      defaultVal = {};
    } else if (newType === 'array') {
      defaultVal = [];
    } else {
      defaultVal = newValue;
    }

    const keyOrIdx = isArray ? Object.keys(value).length : newKey.trim();
    onAddNode(path, keyOrIdx, defaultVal);

    // Reset Form
    setNewKey('');
    setNewValue('');
    setNewType('string');
    setIsAdding(false);
  };

  // Render composite nodes (Objects & Arrays)
  if (isObject) {
    const keys = Object.keys(value);
    const isEmpty = keys.length === 0;
    const opener = isArray ? '[' : '{';
    const closer = isArray ? ']' : '}';

    return (
      <div className="font-json text-xs select-none">
        <div
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="flex items-center py-0.5 hover:bg-slate-100/60 rounded px-1 group cursor-pointer transition-colors"
        >
          {/* Expand/Collapse Chevron Indicator */}
          <span className="w-4 h-4 flex items-center justify-center text-slate-400 mr-1 shrink-0">
            {!isEmpty && (
              isCollapsed ? <ChevronRight size={12} /> : <ChevronDown size={12} />
            )}
          </span>

          {/* Key / Edit Key Input */}
          {label !== undefined && (
            <span className="shrink-0 flex items-center" onClick={(e) => isEditingKey && e.stopPropagation()}>
              {isEditingKey ? (
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    value={editKey}
                    onChange={(e) => setEditKey(e.target.value)}
                    className="px-1 py-0.5 border border-sky-400 rounded bg-white text-slate-800 text-[10px] w-20 font-sans focus:outline-none"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') saveEditKey();
                      if (e.key === 'Escape') setIsEditingKey(false);
                    }}
                  />
                  <button onClick={saveEditKey} className="p-0.5 hover:bg-sky-50 rounded text-emerald-600">
                    <Check size={10} />
                  </button>
                  <button onClick={() => setIsEditingKey(false)} className="p-0.5 hover:bg-rose-50 rounded text-rose-500">
                    <X size={10} />
                  </button>
                </div>
              ) : (
                <span
                  onDoubleClick={(e) => { e.stopPropagation(); startEditKey(); }}
                  className="text-indigo-600 font-semibold mr-1 hover:underline cursor-text"
                  title="Double click to rename key"
                >
                  {labelMatches ? highlightText(`"${label}"`, searchTerm) : `"${label}"`}
                </span>
              )}
              <span className="text-slate-400 font-normal mr-1.5">: </span>
            </span>
          )}

          {/* Bracket Opening & Count Badge */}
          <span className="text-slate-800 font-medium">
            {opener}
            {isCollapsed && !isEmpty && (
              <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-full mx-1 font-sans font-semibold">
                {keys.length} {keys.length === 1 ? 'item' : 'items'}
              </span>
            )}
            {isCollapsed ? closer : ''}
            {!isLast && isCollapsed ? ',' : ''}
          </span>

          {/* Action buttons on hover (Edit Key, Delete Object, Add child) */}
          <div className="ml-3 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
            {label !== undefined && typeof label !== 'number' && (
              <button
                onClick={startEditKey}
                className="p-0.5 hover:bg-slate-200 text-slate-400 hover:text-slate-600 rounded"
                title="Rename Key"
              >
                <Pencil size={10} />
              </button>
            )}
            <button
              onClick={() => {
                setIsAdding(!isAdding);
                if (isCollapsed) {
                  setIsCollapsed(false);
                }
              }}
              className="p-0.5 hover:bg-sky-100 text-sky-500 hover:text-sky-700 rounded"
              title={isArray ? "Add Item" : "Add Property"}
            >
              <Plus size={10} />
            </button>
            {path.length > 0 && (
              <button
                onClick={() => {
                  if (confirm(`Are you sure you want to delete ${isArray ? 'array' : 'object'} "${label || ''}"?`)) {
                    onDeleteNode(path);
                  }
                }}
                className="p-0.5 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded"
                title="Delete Node"
              >
                <Trash2 size={10} />
              </button>
            )}
          </div>
        </div>

        {/* Children Rendered Recursively */}
        {!isCollapsed && !isEmpty && (
          <div className="border-l border-slate-200 ml-[9px] pl-3.5 space-y-0.5">
            {keys.map((key, index) => {
              const childVal = value[key];
              const childLabel = isArray ? Number(key) : key;
              return (
                <JsonTreeNode
                  key={key}
                  path={[...path, childLabel]}
                  label={childLabel}
                  value={childVal}
                  level={level + 1}
                  isLast={index === keys.length - 1}
                  onUrlClick={onUrlClick}
                  searchTerm={searchTerm}
                  defaultExpanded={defaultExpanded}
                  onUpdateNode={onUpdateNode}
                  onDeleteNode={onDeleteNode}
                  onAddNode={onAddNode}
                  onRenameKey={onRenameKey}
                />
              );
            })}
          </div>
        )}

        {/* Inline Add Child Form */}
        {!isCollapsed && isAdding && (
          <div className="border-l border-slate-200 ml-[9px] pl-3.5 py-1">
            <div className="flex flex-wrap items-center gap-1.5 bg-sky-50/50 p-2 rounded-lg border border-sky-100 max-w-[280px] animate-fade-in font-sans">
              {!isArray && (
                <input
                  type="text"
                  placeholder="Key name"
                  value={newKey}
                  onChange={(e) => setNewKey(e.target.value)}
                  className="px-2 py-1 text-xs border border-slate-200 rounded focus:outline-none focus:border-sky-500 bg-white w-20 font-medium"
                />
              )}

              <select
                value={newType}
                onChange={(e) => {
                  setNewType(e.target.value as any);
                  setNewValue('');
                }}
                className="px-1.5 py-1 text-xs border border-slate-200 rounded focus:outline-none focus:border-sky-500 bg-white font-medium"
              >
                <option value="string">String</option>
                <option value="number">Number</option>
                <option value="boolean">Boolean</option>
                <option value="object">Object {}</option>
                <option value="array">Array []</option>
              </select>

              {newType !== 'object' && newType !== 'array' && (
                <>
                  {newType === 'boolean' ? (
                    <select
                      value={newValue}
                      onChange={(e) => setNewValue(e.target.value)}
                      className="px-1.5 py-1 text-xs border border-slate-200 rounded focus:outline-none focus:border-sky-500 bg-white font-medium"
                    >
                      <option value="">Select...</option>
                      <option value="true">True</option>
                      <option value="false">False</option>
                    </select>
                  ) : (
                    <input
                      type={newType === 'number' ? 'number' : 'text'}
                      placeholder="Value"
                      value={newValue}
                      onChange={(e) => setNewValue(e.target.value)}
                      className="px-2 py-1 text-xs border border-slate-200 rounded focus:outline-none focus:border-sky-500 bg-white w-20 font-medium"
                    />
                  )}
                </>
              )}

              <div className="flex gap-1">
                <button
                  onClick={handleAddSubmit}
                  className="p-1 bg-sky-600 text-white rounded hover:bg-sky-700 transition-colors shadow-sm"
                >
                  <Check size={12} />
                </button>
                <button
                  onClick={() => setIsAdding(false)}
                  className="p-1 bg-white border border-slate-200 text-slate-500 rounded hover:bg-slate-50 transition-colors"
                >
                  <X size={12} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Bracket Closing Statement */}
        {!isCollapsed && (
          <div className="pl-[21px] py-0.5 text-slate-800 font-medium group relative flex items-center">
            <span>{closer}</span>
            {!isLast ? ',' : ''}

            {/* Inline Add button next to closing brace */}
            <button
              onClick={() => setIsAdding(!isAdding)}
              className="ml-3 p-0.5 hover:bg-sky-100 text-sky-500 hover:text-sky-700 rounded opacity-0 group-hover:opacity-100 transition-opacity"
              title={isArray ? "Add Item" : "Add Property"}
            >
              <Plus size={10} />
            </button>
          </div>
        )}
      </div>
    );
  }

  // Render Primitive Values
  let valElement = null;

  if (isEditingValue) {
    valElement = (
      <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
        {typeof value === 'boolean' ? (
          <select
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            className="px-1 py-0.5 border border-sky-400 rounded bg-white text-slate-800 text-[10px] font-sans focus:outline-none"
            autoFocus
          >
            <option value="true">true</option>
            <option value="false">false</option>
          </select>
        ) : (
          <input
            type={typeof value === 'number' ? 'number' : 'text'}
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            className="px-1.5 py-0.5 border border-sky-400 rounded bg-white text-slate-800 text-[10px] w-28 font-sans focus:outline-none"
            autoFocus
            onKeyDown={(e) => {
              if (e.key === 'Enter') saveEditValue();
              if (e.key === 'Escape') setIsEditingValue(false);
            }}
          />
        )}
        <button onClick={saveEditValue} className="p-0.5 hover:bg-sky-50 rounded text-emerald-600">
          <Check size={10} />
        </button>
        <button onClick={() => setIsEditingValue(false)} className="p-0.5 hover:bg-rose-50 rounded text-rose-500">
          <X size={10} />
        </button>
      </div>
    );
  } else if (value === null) {
    valElement = <span className="text-slate-400 font-medium">null</span>;
  } else if (typeof value === 'boolean') {
    valElement = <span className="text-amber-600 font-bold">{String(value)}</span>;
  } else if (typeof value === 'number') {
    valElement = <span className="text-sky-600 font-bold">{value}</span>;
  } else if (typeof value === 'string') {
    if (isUrl(value)) {
      valElement = (
        <span
          onClick={() => onUrlClick(value)}
          className="inline-flex items-center gap-1.5 bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-700 hover:text-sky-800 px-2 py-0.5 rounded-lg cursor-pointer transition-all max-w-full group/url duration-200 shadow-sm animate-fade-in"
          title="Click to open in current window tab"
        >
          <Link2 size={11} className="shrink-0 text-sky-500" />
          <span className="truncate max-w-[120px] font-sans text-xs underline decoration-sky-300 decoration-1 hover:decoration-sky-600 font-semibold">
            {valueMatches ? highlightText(value, searchTerm) : value}
          </span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              chrome.tabs.create({ url: value });
            }}
            className="p-0.5 hover:bg-sky-200 rounded text-sky-500 hover:text-sky-700 shrink-0 opacity-60 hover:opacity-100 transition-opacity ml-0.5"
            title="Open in new tab"
          >
            <ExternalLink size={10} />
          </button>
        </span>
      );
    } else {
      valElement = (
        <span className="text-emerald-600 font-semibold break-all whitespace-pre-wrap">
          "{valueMatches ? highlightText(value, searchTerm) : value}"
        </span>
      );
    }
  }

  return (
    <div className="flex items-start py-0.5 font-json text-xs hover:bg-slate-100/40 rounded px-1 pl-[21px] group relative">
      {/* Primitive Key Label */}
      {label !== undefined && (
        <span className="text-slate-800 mr-1.5 shrink-0 flex items-center">
          {typeof label === 'number' ? (
            <span className="text-slate-400 font-normal">{label}: </span>
          ) : (
            <>
              {isEditingKey ? (
                <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                  <input
                    type="text"
                    value={editKey}
                    onChange={(e) => setEditKey(e.target.value)}
                    className="px-1 py-0.5 border border-sky-400 rounded bg-white text-slate-800 text-[10px] w-20 font-sans focus:outline-none"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') saveEditKey();
                      if (e.key === 'Escape') setIsEditingKey(false);
                    }}
                  />
                  <button onClick={saveEditKey} className="p-0.5 hover:bg-sky-50 rounded text-emerald-600">
                    <Check size={10} />
                  </button>
                  <button onClick={() => setIsEditingKey(false)} className="p-0.5 hover:bg-rose-50 rounded text-rose-500">
                    <X size={10} />
                  </button>
                </div>
              ) : (
                <span
                  onDoubleClick={(e) => { e.stopPropagation(); startEditKey(); }}
                  className="text-indigo-600 font-semibold hover:underline cursor-text"
                  title="Double click to rename key"
                >
                  {labelMatches ? highlightText(`"${label}"`, searchTerm) : `"${label}"`}
                </span>
              )}
              <span className="text-slate-400 font-normal mr-1.5">: </span>
            </>
          )}
        </span>
      )}

      {/* Primitive Value element */}
      <span className="min-w-0 flex items-center gap-1.5">
        <span onDoubleClick={startEditValue} className="cursor-text">{valElement}</span>
        {!isLast && !isEditingValue && <span className="text-slate-400">,</span>}

        {/* Hover Action controls for primitive nodes (Edit Key, Edit Value, Delete) */}
        {!isEditingValue && !isEditingKey && (
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity ml-2 shrink-0" onClick={(e) => e.stopPropagation()}>
            {label !== undefined && typeof label !== 'number' && (
              <button
                onClick={startEditKey}
                className="p-0.5 hover:bg-slate-200 text-slate-400 hover:text-slate-600 rounded"
                title="Rename Key"
              >
                <Pencil size={10} />
              </button>
            )}
            <button
              onClick={startEditValue}
              className="p-0.5 hover:bg-slate-200 text-slate-400 hover:text-slate-600 rounded"
              title="Edit Value"
            >
              <Pencil size={10} />
            </button>
            <button
              onClick={() => {
                if (confirm(`Are you sure you want to delete property "${label || ''}"?`)) {
                  onDeleteNode(path);
                }
              }}
              className="p-0.5 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded"
              title="Delete Property"
            >
              <Trash2 size={10} />
            </button>
          </div>
        )}
      </span>
    </div>
  );
}
