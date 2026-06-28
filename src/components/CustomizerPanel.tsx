/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  AvatarConfig, FaceShape, HairStyle, EyeShape, EyebrowStyle, 
  NoseStyle, RestMouthStyle, AccessoryType, FacialHairStyle, AvatarExpression 
} from '../types';
import { SKIN_TONES, HAIR_COLORS, EYE_COLORS } from './AvatarCanvas';
import { User, Sparkles, Smile, Scissors, Glasses, Save, Trash2, Check, RefreshCw } from 'lucide-react';

interface CustomizerPanelProps {
  currentConfig: AvatarConfig;
  onChange: (config: AvatarConfig) => void;
  savedAvatars: AvatarConfig[];
  onSaveAvatar: (name: string) => void;
  onDeleteAvatar: (id: string) => void;
}

// Preset library
export const PRESET_AVATARS: AvatarConfig[] = [
  {
    id: 'preset_1',
    name: 'Julian (Narrator)',
    skinColor: '#f2cc96',
    faceShape: 'oval',
    hairStyle: 'short',
    hairColor: '#402410',
    eyeShape: 'normal',
    eyeColor: '#4a2c11',
    eyebrowStyle: 'thick',
    eyebrowColor: '#402410',
    noseStyle: 'straight',
    restingMouth: 'neutral',
    accessory: 'none',
    accessoryColor: '#e2e8f0',
    facialHair: 'stubble',
    facialHairColor: '#402410',
    expression: 'neutral',
  },
  {
    id: 'preset_2',
    name: 'Aria (Tech Expert)',
    skinColor: '#ffd8c2',
    faceShape: 'heart',
    hairStyle: 'bob',
    hairColor: '#a1a8ad',
    eyeShape: 'almond',
    eyeColor: '#2e75b6',
    eyebrowStyle: 'curved',
    eyebrowColor: '#402410',
    noseStyle: 'button',
    restingMouth: 'smile',
    accessory: 'glasses_round',
    accessoryColor: '#fbbf24',
    facialHair: 'none',
    facialHairColor: '#1a1a1a',
    expression: 'happy',
  },
  {
    id: 'preset_3',
    name: 'Mateo (Voice Actor)',
    skinColor: '#a87544',
    faceShape: 'square',
    hairStyle: 'afro',
    hairColor: '#1a1a1a',
    eyeShape: 'round',
    eyeColor: '#4a2c11',
    eyebrowStyle: 'flat',
    eyebrowColor: '#1a1a1a',
    noseStyle: 'wide',
    restingMouth: 'neutral',
    accessory: 'none',
    accessoryColor: '#000000',
    facialHair: 'beard_full',
    facialHairColor: '#1a1a1a',
    expression: 'neutral',
  },
  {
    id: 'preset_4',
    name: 'Chloe (Storyteller)',
    skinColor: '#d1a477',
    faceShape: 'oval',
    hairStyle: 'long',
    hairColor: '#e3c276',
    eyeShape: 'normal',
    eyeColor: '#1b8045',
    eyebrowStyle: 'arched',
    eyebrowColor: '#7a4a25',
    noseStyle: 'button',
    restingMouth: 'smile',
    accessory: 'headband',
    accessoryColor: '#ef4444',
    facialHair: 'none',
    facialHairColor: '#1a1a1a',
    expression: 'happy',
  },
  {
    id: 'preset_5',
    name: 'Devon (Host)',
    skinColor: '#ffd8c2',
    faceShape: 'round',
    hairStyle: 'curly',
    hairColor: '#a33f1f',
    eyeShape: 'round',
    eyeColor: '#64748b',
    eyebrowStyle: 'arched',
    eyebrowColor: '#a33f1f',
    noseStyle: 'straight',
    restingMouth: 'smile',
    accessory: 'glasses_classic',
    accessoryColor: '#1e293b',
    facialHair: 'mustache',
    facialHairColor: '#a33f1f',
    expression: 'happy',
  }
];

export const CustomizerPanel: React.FC<CustomizerPanelProps> = ({
  currentConfig,
  onChange,
  savedAvatars,
  onSaveAvatar,
  onDeleteAvatar,
}) => {
  const [activeTab, setActiveTab] = useState<'presets' | 'face' | 'hair' | 'accessories'>('presets');
  const [newName, setNewName] = useState(currentConfig.name || 'My Avatar');

  const updateProp = <K extends keyof AvatarConfig>(key: K, value: AvatarConfig[K]) => {
    onChange({
      ...currentConfig,
      [key]: value
    });
  };

  const handleRandomize = () => {
    const randomSkin = SKIN_TONES[Math.floor(Math.random() * SKIN_TONES.length)].value;
    const randomHairCol = HAIR_COLORS[Math.floor(Math.random() * HAIR_COLORS.length)].value;
    const randomEyeCol = EYE_COLORS[Math.floor(Math.random() * EYE_COLORS.length)].value;
    const faceShapes: FaceShape[] = ['oval', 'round', 'square', 'heart'];
    const hairStyles: HairStyle[] = ['short', 'long', 'curly', 'ponytail', 'bald', 'afro', 'bob'];
    const eyeShapes: EyeShape[] = ['normal', 'round', 'almond'];
    const eyebrowStyles: EyebrowStyle[] = ['flat', 'arched', 'curved', 'thick'];
    const noseStyles: NoseStyle[] = ['button', 'straight', 'wide'];
    const restingMouths: RestMouthStyle[] = ['smile', 'neutral', 'sad'];
    const accessories: AccessoryType[] = ['none', 'glasses_classic', 'glasses_round', 'earrings', 'headband'];
    const facialHairs: FacialHairStyle[] = ['none', 'beard_full', 'stubble', 'mustache'];

    const randomConfig: AvatarConfig = {
      id: currentConfig.id,
      name: currentConfig.name,
      skinColor: randomSkin,
      faceShape: faceShapes[Math.floor(Math.random() * faceShapes.length)],
      hairStyle: hairStyles[Math.floor(Math.random() * hairStyles.length)],
      hairColor: randomHairCol,
      eyeShape: eyeShapes[Math.floor(Math.random() * eyeShapes.length)],
      eyeColor: randomEyeCol,
      eyebrowStyle: eyebrowStyles[Math.floor(Math.random() * eyebrowStyles.length)],
      eyebrowColor: randomHairCol, // Match eyebrow to hair generally
      noseStyle: noseStyles[Math.floor(Math.random() * noseStyles.length)],
      restingMouth: restingMouths[Math.floor(Math.random() * restingMouths.length)],
      accessory: accessories[Math.floor(Math.random() * accessories.length)],
      accessoryColor: ['#ef4444', '#fbbf24', '#3b82f6', '#10b981', '#1e293b'][Math.floor(Math.random() * 5)],
      facialHair: facialHairs[Math.floor(Math.random() * facialHairs.length)],
      facialHairColor: randomHairCol,
      expression: currentConfig.expression,
    };
    onChange(randomConfig);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (newName.trim()) {
      onSaveAvatar(newName.trim());
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#080808] rounded-xl border border-[#1F2937] overflow-hidden" id="customizer-panel">
      {/* Header and Title */}
      <div className="p-4 border-b border-[#1F2937] flex items-center justify-between bg-[#0A0A0A]">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-[#1F2937] text-indigo-400 rounded">
            <User className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-serif text-sm font-semibold text-white tracking-wide uppercase">Character Builder</h2>
            <p className="text-[10px] text-gray-500 tracking-wider">Customize face, features, expressions</p>
          </div>
        </div>
        <button
          onClick={handleRandomize}
          className="flex items-center gap-1 text-[10px] uppercase tracking-wider px-2.5 py-1.5 font-bold rounded text-gray-400 hover:text-white hover:bg-[#1F2937] transition border border-[#1F2937] bg-black"
          title="Randomize features"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Random</span>
        </button>
      </div>

      {/* Main Form Name Field */}
      <div className="p-4 border-b border-[#1F2937] bg-black/40">
        <form onSubmit={handleSave} className="flex gap-2 items-center">
          <div className="relative flex-1">
            <input
              type="text"
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value);
                updateProp('name', e.target.value);
              }}
              placeholder="Avatar Name..."
              className="w-full text-xs font-semibold bg-black border border-[#1F2937] rounded px-3 py-2 text-white focus:outline-none focus:border-indigo-500 transition-all font-mono"
            />
          </div>
          <button
            type="submit"
            className="flex items-center gap-1.5 bg-white hover:bg-gray-200 text-black text-xs font-bold px-3.5 py-2 rounded transition shrink-0 uppercase tracking-wider font-mono"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Custom</span>
          </button>
        </form>
      </div>

      {/* Tabs Layout */}
      <div className="flex border-b border-[#1F2937] bg-[#0A0A0A] text-[10px] uppercase font-bold tracking-wider text-gray-400">
        <button
          onClick={() => setActiveTab('presets')}
          className={`flex-1 py-3 border-b-2 transition flex justify-center items-center gap-1.5 ${
            activeTab === 'presets' ? 'border-indigo-500 text-white bg-black/20' : 'border-transparent hover:bg-[#111] hover:text-white'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
          <span>Presets</span>
        </button>
        <button
          onClick={() => setActiveTab('face')}
          className={`flex-1 py-3 border-b-2 transition flex justify-center items-center gap-1.5 ${
            activeTab === 'face' ? 'border-indigo-500 text-white bg-black/20' : 'border-transparent hover:bg-[#111] hover:text-white'
          }`}
        >
          <Smile className="w-3.5 h-3.5 text-indigo-400" />
          <span>Face & Eyes</span>
        </button>
        <button
          onClick={() => setActiveTab('hair')}
          className={`flex-1 py-3 border-b-2 transition flex justify-center items-center gap-1.5 ${
            activeTab === 'hair' ? 'border-indigo-500 text-white bg-black/20' : 'border-transparent hover:bg-[#111] hover:text-white'
          }`}
        >
          <Scissors className="w-3.5 h-3.5 text-indigo-400" />
          <span>Hair & Beard</span>
        </button>
        <button
          onClick={() => setActiveTab('accessories')}
          className={`flex-1 py-3 border-b-2 transition flex justify-center items-center gap-1.5 ${
            activeTab === 'accessories' ? 'border-indigo-500 text-white bg-black/20' : 'border-transparent hover:bg-[#111] hover:text-white'
          }`}
        >
          <Glasses className="w-3.5 h-3.5 text-indigo-400" />
          <span>Style</span>
        </button>
      </div>

      {/* Scrollable controls panel */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5" style={{ maxHeight: 'calc(100vh - 350px)' }}>
        
        {/* TAB 1: PRESETS */}
        {activeTab === 'presets' && (
          <div className="space-y-4 animate-fadeIn">
            <div>
              <span className="text-[9px] font-bold text-gray-500 uppercase tracking-[0.15em] block mb-2 font-mono">Preset library</span>
              <div className="grid grid-cols-2 gap-2">
                {PRESET_AVATARS.map((preset) => {
                  const isSelected = currentConfig.id === preset.id;
                  return (
                    <button
                      key={preset.id}
                      onClick={() => {
                        onChange({ ...preset });
                        setNewName(preset.name);
                      }}
                      className={`text-left p-3 rounded border text-xs font-semibold flex flex-col gap-1 transition ${
                        isSelected 
                          ? 'border-indigo-500 bg-indigo-500/10 text-white' 
                          : 'border-[#1F2937] bg-[#111] hover:border-[#374151] text-[#D1D5DB]'
                      }`}
                    >
                      <div className="flex justify-between items-center w-full">
                        <span className="truncate pr-1">{preset.name}</span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-indigo-400 shrink-0" />}
                      </div>
                      <span className="text-[10px] text-gray-500 font-normal font-sans">
                        {preset.hairStyle} · {preset.faceShape}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {savedAvatars.length > 0 && (
              <div className="pt-2">
                <span className="text-[9px] font-bold text-gray-500 uppercase tracking-[0.15em] block mb-2 font-mono">My Saved Creations ({savedAvatars.length})</span>
                <div className="space-y-1.5">
                  {savedAvatars.map((saved) => {
                    const isSelected = currentConfig.id === saved.id;
                    return (
                      <div
                        key={saved.id}
                        className={`group flex items-center justify-between p-2.5 rounded border text-xs transition ${
                          isSelected 
                            ? 'border-indigo-500 bg-indigo-500/10 text-white' 
                            : 'border-[#1F2937] bg-[#111] hover:border-[#374151] text-[#D1D5DB]'
                        }`}
                      >
                        <button
                          onClick={() => {
                            onChange({ ...saved });
                            setNewName(saved.name);
                          }}
                          className="flex-1 text-left font-semibold truncate pr-2 font-sans"
                        >
                          {saved.name}
                        </button>
                        <button
                          onClick={() => onDeleteAvatar(saved.id)}
                          className="p-1 text-gray-500 hover:text-red-400 rounded bg-[#1A1A1A] hover:bg-[#2A2A2A] opacity-100 sm:opacity-0 group-hover:opacity-100 focus:opacity-100 transition-all shrink-0"
                          title="Delete saved avatar"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: FACE & EYES */}
        {activeTab === 'face' && (
          <div className="space-y-4 animate-fadeIn">
            {/* Custom Face Image upload */}
            <div className="pb-3 border-b border-[#1F2937]">
              <label className="text-[10px] font-mono tracking-wider text-gray-500 uppercase block mb-1.5">Custom Face Image / Photo</label>
              
              {!currentConfig.faceImage ? (
                <div className="relative border border-dashed border-[#1F2937] hover:border-[#374151] rounded p-4 transition text-center bg-black/40">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onload = (event) => {
                          const base64 = event.target?.result as string;
                          
                          // Resize image using offscreen canvas to keep localStorage light & fast
                          const img = new Image();
                          img.onload = () => {
                            const maxDim = 400;
                            let width = img.width;
                            let height = img.height;
                            
                            if (width > maxDim || height > maxDim) {
                              if (width > height) {
                                height = Math.round((height * maxDim) / width);
                                width = maxDim;
                              } else {
                                width = Math.round((width * maxDim) / height);
                                height = maxDim;
                              }
                            }
                            
                            const canvas = document.createElement('canvas');
                            canvas.width = width;
                            canvas.height = height;
                            const ctx = canvas.getContext('2d');
                            if (ctx) {
                              ctx.drawImage(img, 0, 0, width, height);
                              const resizedBase64 = canvas.toDataURL('image/jpeg', 0.85);
                              onChange({
                                ...currentConfig,
                                faceImage: resizedBase64,
                                faceImageScale: 100,
                                faceImageOffsetX: 0,
                                faceImageOffsetY: 0,
                              });
                            }
                          };
                          img.src = base64;
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <Smile className="w-6 h-6 text-gray-500 mx-auto mb-2" />
                  <div className="text-xs font-semibold text-gray-300">
                    Drag & Drop face photo here
                  </div>
                  <div className="text-[10px] text-gray-500 mt-1 font-mono">or click to browse image</div>
                </div>
              ) : (
                <div className="space-y-3 bg-[#111] p-3 rounded border border-[#1F2937]">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <img 
                        src={currentConfig.faceImage} 
                        alt="Custom Face" 
                        className="w-8 h-8 rounded object-cover border border-[#1F2937]" 
                      />
                      <div>
                        <div className="text-xs font-semibold text-white">Custom Face Active</div>
                        <button 
                          type="button"
                          onClick={() => {
                            onChange({
                              ...currentConfig,
                              faceImage: undefined,
                              faceImageScale: undefined,
                              faceImageOffsetX: undefined,
                              faceImageOffsetY: undefined,
                            });
                          }}
                          className="text-[10px] text-red-400 hover:underline flex items-center gap-1 mt-0.5"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Remove Photo</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Tuning Sliders */}
                  <div className="space-y-2.5 pt-2 border-t border-[#1F2937]">
                    <div>
                      <div className="flex justify-between text-[9px] font-mono text-gray-400 mb-1">
                        <span>IMAGE SCALE</span>
                        <span>{currentConfig.faceImageScale ?? 100}%</span>
                      </div>
                      <input
                        type="range"
                        min="50"
                        max="250"
                        value={currentConfig.faceImageScale ?? 100}
                        onChange={(e) => updateProp('faceImageScale', parseInt(e.target.value))}
                        className="w-full h-1 bg-[#1F2937] rounded appearance-none cursor-pointer accent-indigo-500"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="flex justify-between text-[9px] font-mono text-gray-400 mb-1">
                          <span>HORIZONTAL SHIFT (X)</span>
                          <span>{currentConfig.faceImageOffsetX ?? 0}px</span>
                        </div>
                        <input
                          type="range"
                          min="-150"
                          max="150"
                          value={currentConfig.faceImageOffsetX ?? 0}
                          onChange={(e) => updateProp('faceImageOffsetX', parseInt(e.target.value))}
                          className="w-full h-1 bg-[#1F2937] rounded appearance-none cursor-pointer accent-indigo-500"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-[9px] font-mono text-gray-400 mb-1">
                          <span>VERTICAL SHIFT (Y)</span>
                          <span>{currentConfig.faceImageOffsetY ?? 0}px</span>
                        </div>
                        <input
                          type="range"
                          min="-150"
                          max="150"
                          value={currentConfig.faceImageOffsetY ?? 0}
                          onChange={(e) => updateProp('faceImageOffsetY', parseInt(e.target.value))}
                          className="w-full h-1 bg-[#1F2937] rounded appearance-none cursor-pointer accent-indigo-500"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Skin Color */}
            <div>
              <label className="text-[10px] font-mono tracking-wider text-gray-500 uppercase block mb-1.5">Skin Tone</label>
              <div className="flex flex-wrap gap-2">
                {SKIN_TONES.map((t) => (
                  <button
                    key={t.value}
                    onClick={() => updateProp('skinColor', t.value)}
                    style={{ backgroundColor: t.value }}
                    className={`w-7 h-7 rounded-full border-2 transition relative ${
                      currentConfig.skinColor === t.value ? 'border-indigo-500 scale-110 shadow-lg' : 'border-[#1F2937] hover:scale-105'
                    }`}
                    title={t.name}
                  >
                    {currentConfig.skinColor === t.value && (
                      <span className="absolute inset-0 m-auto w-1.5 h-1.5 rounded-full bg-slate-900" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Face Shape */}
            <div>
              <label className="text-[10px] font-mono tracking-wider text-gray-500 uppercase block mb-1.5">Face Shape</label>
              <div className="grid grid-cols-2 gap-2">
                {(['oval', 'round', 'square', 'heart'] as FaceShape[]).map((shape) => (
                  <button
                    key={shape}
                    onClick={() => updateProp('faceShape', shape)}
                    className={`py-1.5 px-3 border text-xs font-semibold rounded capitalize transition ${
                      currentConfig.faceShape === shape 
                        ? 'border-indigo-500 bg-indigo-500/10 text-white' 
                        : 'border-[#1F2937] bg-[#111] hover:bg-[#1A1A1A] text-gray-300'
                    }`}
                  >
                    {shape}
                  </button>
                ))}
              </div>
            </div>

            {/* Eyes Section */}
            <div className="pt-3 border-t border-[#1F2937] space-y-4">
              <span className="text-[9px] font-bold text-gray-500 uppercase tracking-[0.15em] block font-mono">Ocular Customization</span>
              
              {/* Eye Color */}
              <div>
                <label className="text-[10px] font-mono tracking-wider text-gray-400 uppercase block mb-1.5">Iris Color</label>
                <div className="flex flex-wrap gap-2">
                  {EYE_COLORS.map((t) => (
                    <button
                      key={t.value}
                      onClick={() => updateProp('eyeColor', t.value)}
                      style={{ backgroundColor: t.value }}
                      className={`w-7 h-7 rounded-full border-2 transition relative ${
                        currentConfig.eyeColor === t.value ? 'border-indigo-500 scale-110 shadow-md' : 'border-[#1F2937] hover:scale-105'
                      }`}
                      title={t.name}
                    >
                      {currentConfig.eyeColor === t.value && (
                        <span className="absolute inset-0 m-auto w-1.5 h-1.5 rounded-full bg-white" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Eye Shape */}
              <div>
                <label className="text-[10px] font-mono tracking-wider text-gray-400 uppercase block mb-1.5">Eye Aperture Shape</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['normal', 'round', 'almond'] as EyeShape[]).map((shape) => (
                    <button
                      key={shape}
                      onClick={() => updateProp('eyeShape', shape)}
                      className={`py-1.5 px-2 border text-[11px] font-semibold rounded capitalize transition ${
                        currentConfig.eyeShape === shape 
                          ? 'border-indigo-500 bg-indigo-500/10 text-white' 
                          : 'border-[#1F2937] bg-[#111] hover:bg-[#1A1A1A] text-gray-300'
                      }`}
                    >
                      {shape}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Eyebrows Section */}
            <div className="pt-3 border-t border-[#1F2937] space-y-3">
              <span className="text-[9px] font-bold text-gray-500 uppercase tracking-[0.15em] block font-mono">Brow Definition</span>
              
              {/* Eyebrow Style */}
              <div>
                <label className="text-[10px] font-mono tracking-wider text-gray-400 uppercase block mb-1.5">Eyebrow Style</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['flat', 'arched', 'curved', 'thick'] as EyebrowStyle[]).map((style) => (
                    <button
                      key={style}
                      onClick={() => updateProp('eyebrowStyle', style)}
                      className={`py-1.5 px-3 border text-xs font-semibold rounded capitalize transition ${
                        currentConfig.eyebrowStyle === style 
                          ? 'border-indigo-500 bg-indigo-500/10 text-white' 
                          : 'border-[#1F2937] bg-[#111] hover:bg-[#1A1A1A] text-gray-300'
                      }`}
                    >
                      {style}
                    </button>
                  ))}
                </div>
              </div>

              {/* Eyebrow Color */}
              <div>
                <label className="text-[10px] font-mono tracking-wider text-gray-400 uppercase block mb-1.5">Eyebrow Color</label>
                <div className="flex flex-wrap gap-2">
                  {HAIR_COLORS.map((t) => (
                    <button
                      key={t.value}
                      onClick={() => updateProp('eyebrowColor', t.value)}
                      style={{ backgroundColor: t.value }}
                      className={`w-6 h-6 rounded-full border transition ${
                        currentConfig.eyebrowColor === t.value ? 'ring-2 ring-indigo-500 scale-110' : 'border-[#1F2937] hover:scale-105'
                      }`}
                      title={t.name}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: HAIR & BEARD */}
        {activeTab === 'hair' && (
          <div className="space-y-4 animate-fadeIn">
            {/* Hair Style */}
            <div>
              <label className="text-[10px] font-mono tracking-wider text-gray-500 uppercase block mb-1.5">Hair Style</label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['bald', 'short', 'bob', 'long', 'curly', 'ponytail', 'afro'] as HairStyle[]).map((style) => (
                  <button
                    key={style}
                    onClick={() => updateProp('hairStyle', style)}
                    className={`py-1.5 px-2 border text-[11px] font-semibold rounded capitalize transition ${
                      currentConfig.hairStyle === style 
                        ? 'border-indigo-500 bg-indigo-500/10 text-white' 
                        : 'border-[#1F2937] bg-[#111] hover:bg-[#1A1A1A] text-gray-300'
                    }`}
                  >
                    {style === 'bob' ? 'Chic Bob' : style}
                  </button>
                ))}
              </div>
            </div>

            {/* Hair Color */}
            {currentConfig.hairStyle !== 'bald' && (
              <div>
                <label className="text-[10px] font-mono tracking-wider text-gray-400 uppercase block mb-1.5">Hair Color tint</label>
                <div className="flex flex-wrap gap-2">
                  {HAIR_COLORS.map((t) => (
                    <button
                      key={t.value}
                      onClick={() => updateProp('hairColor', t.value)}
                      style={{ backgroundColor: t.value }}
                      className={`w-7 h-7 rounded-full border-2 transition relative ${
                        currentConfig.hairColor === t.value ? 'border-indigo-500 scale-110 shadow-md' : 'border-[#1F2937] hover:scale-105'
                      }`}
                      title={t.name}
                    >
                      {currentConfig.hairColor === t.value && (
                        <span className="absolute inset-0 m-auto w-1.5 h-1.5 rounded-full bg-white" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Facial Hair (Beards) */}
            <div className="pt-3 border-t border-[#1F2937] space-y-4">
              <span className="text-[9px] font-bold text-gray-500 uppercase tracking-[0.15em] block font-mono">Beard & Stubble</span>
              
              <div>
                <label className="text-[10px] font-mono tracking-wider text-gray-400 uppercase block mb-1.5">Facial Hair Style</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['none', 'stubble', 'mustache', 'beard_full'] as FacialHairStyle[]).map((style) => (
                    <button
                      key={style}
                      onClick={() => updateProp('facialHair', style)}
                      className={`py-1.5 px-3 border text-xs font-semibold rounded capitalize transition ${
                        currentConfig.facialHair === style 
                          ? 'border-indigo-500 bg-indigo-500/10 text-white' 
                          : 'border-[#1F2937] bg-[#111] hover:bg-[#1A1A1A] text-gray-300'
                      }`}
                    >
                      {style === 'beard_full' ? 'Full Beard' : style}
                    </button>
                  ))}
                </div>
              </div>

              {currentConfig.facialHair !== 'none' && (
                <div>
                  <label className="text-[10px] font-mono tracking-wider text-gray-400 uppercase block mb-1.5">Beard tint Color</label>
                  <div className="flex flex-wrap gap-2">
                    {HAIR_COLORS.map((t) => (
                      <button
                        key={t.value}
                        onClick={() => updateProp('facialHairColor', t.value)}
                        style={{ backgroundColor: t.value }}
                        className={`w-6 h-6 rounded-full border transition ${
                          currentConfig.facialHairColor === t.value ? 'ring-2 ring-indigo-500 scale-110' : 'border-[#1F2937] hover:scale-105'
                        }`}
                        title={t.name}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: ACCESSORIES & OTHER DETAILS */}
        {activeTab === 'accessories' && (
          <div className="space-y-4 animate-fadeIn">
            <div>
              <span className="text-[9px] font-bold text-gray-500 uppercase tracking-[0.15em] block mb-2 font-mono">Accessories & Framing</span>
              
              {/* Type */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono tracking-wider text-gray-400 uppercase block mb-1.5">Select Accessory</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['none', 'glasses_classic', 'glasses_round', 'earrings', 'headband'] as AccessoryType[]).map((acc) => (
                    <button
                      key={acc}
                      onClick={() => updateProp('accessory', acc)}
                      className={`py-1.5 px-2 border text-[11px] font-semibold rounded capitalize transition ${
                        currentConfig.accessory === acc 
                          ? 'border-indigo-500 bg-indigo-500/10 text-white' 
                          : 'border-[#1F2937] bg-[#111] hover:bg-[#1A1A1A] text-gray-300'
                      }`}
                    >
                      {acc.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              {/* Accessory Color */}
              {currentConfig.accessory !== 'none' && currentConfig.accessory !== 'earrings' && (
                <div className="mt-3">
                  <label className="text-[10px] font-mono tracking-wider text-gray-400 uppercase block mb-1.5">Accessory Color Accent</label>
                  <div className="flex flex-wrap gap-2">
                    {['#ef4444', '#fbbf24', '#3b82f6', '#10b981', '#1e293b', '#ec4899', '#ffffff'].map((color) => (
                      <button
                        key={color}
                        onClick={() => updateProp('accessoryColor', color)}
                        style={{ backgroundColor: color }}
                        className={`w-6 h-6 rounded-full border transition ${
                          currentConfig.accessoryColor === color ? 'ring-2 ring-indigo-500 scale-110' : 'border-[#1F2937] hover:scale-105'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Nose & Rest Mouth Shape */}
            <div className="pt-3 border-t border-[#1F2937] space-y-4">
              <span className="text-[9px] font-bold text-gray-500 uppercase tracking-[0.15em] block font-mono">Facial Structures</span>
              
              {/* Nose select */}
              <div>
                <label className="text-[10px] font-mono tracking-wider text-gray-400 uppercase block mb-1.5">Nose Contour</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['button', 'straight', 'wide'] as NoseStyle[]).map((nose) => (
                    <button
                      key={nose}
                      onClick={() => updateProp('noseStyle', nose)}
                      className={`py-1.5 px-2 border text-[11px] font-semibold rounded capitalize transition ${
                        currentConfig.noseStyle === nose 
                          ? 'border-indigo-500 bg-indigo-500/10 text-white' 
                          : 'border-[#1F2937] bg-[#111] hover:bg-[#1A1A1A] text-gray-300'
                      }`}
                    >
                      {nose}
                    </button>
                  ))}
                </div>
              </div>

              {/* Resting Mouth Shape */}
              <div>
                <label className="text-[10px] font-mono tracking-wider text-gray-400 uppercase block mb-1.5">Resting Mouth Style</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['smile', 'neutral', 'sad'] as RestMouthStyle[]).map((mStyle) => (
                    <button
                      key={mStyle}
                      onClick={() => updateProp('restingMouth', mStyle)}
                      className={`py-1.5 px-2 border text-[11px] font-semibold rounded capitalize transition ${
                        currentConfig.restingMouth === mStyle 
                          ? 'border-indigo-500 bg-indigo-500/10 text-white' 
                          : 'border-[#1F2937] bg-[#111] hover:bg-[#1A1A1A] text-gray-300'
                      }`}
                    >
                      {mStyle}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Expression Overwrite */}
            <div className="pt-3 border-t border-[#1F2937]">
              <label className="text-[10px] font-mono tracking-wider text-gray-400 uppercase block mb-1.5">Baseline Expression</label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['neutral', 'happy', 'surprise', 'angry', 'sad'] as AvatarExpression[]).map((exp) => (
                  <button
                    key={exp}
                    onClick={() => updateProp('expression', exp)}
                    className={`py-1.5 px-2 border text-[11px] font-semibold rounded capitalize transition ${
                      currentConfig.expression === exp 
                        ? 'border-indigo-500 bg-indigo-500/10 text-white' 
                        : 'border-[#1F2937] bg-[#111] hover:bg-[#1A1A1A] text-gray-300'
                    }`}
                  >
                    {exp}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
