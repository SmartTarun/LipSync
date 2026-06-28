/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { AvatarConfig, VisemeType } from './types';
import { AvatarCanvas } from './components/AvatarCanvas';
import { CustomizerPanel, PRESET_AVATARS } from './components/CustomizerPanel';
import { AudioControls } from './components/AudioControls';
import { ExportPanel } from './components/ExportPanel';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Smile, Mic, Video, Sparkles, HelpCircle, Laptop, 
  Github, Layers, Heart, Compass, CheckCircle 
} from 'lucide-react';

export default function App() {
  // 1. Core Avatar Configuration state
  const [currentConfig, setCurrentConfig] = useState<AvatarConfig>({
    ...PRESET_AVATARS[0] // Default to Julian (Narrator)
  });

  // Customized avatars list persisted in LocalStorage
  const [savedAvatars, setSavedAvatars] = useState<AvatarConfig[]>([]);

  // 2. Audio synchronizer states
  const [activeViseme, setActiveViseme] = useState<VisemeType>('silence');
  const [audioAmplitude, setAudioAmplitude] = useState<number>(0);
  const [audioSource, setAudioSource] = useState<AudioNode | null>(null);
  const [audioContext, setAudioContext] = useState<AudioContext | null>(null);
  const [isPlayingOrRecording, setIsPlayingOrRecording] = useState(false);
  const [audioDuration, setAudioDuration] = useState(0);

  // 3. UI and background canvas settings
  const [backgroundType, setBackgroundType] = useState<'gradient' | 'studio' | 'green_screen' | 'transparent'>('studio');
  const [lookAt, setLookAt] = useState<{ x: number; y: number }>({ x: 250, y: 250 });
  const [canvasRefElement, setCanvasRefElement] = useState<HTMLCanvasElement | null>(null);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [hasShownToast, setHasShownToast] = useState(false);

  // Load saved avatars on mount
  useEffect(() => {
    const saved = localStorage.getItem('lip_sync_avatars');
    if (saved) {
      try {
        setSavedAvatars(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to parse saved avatars from local storage', e);
      }
    }
  }, []);

  // Monitor mouse cursor tracking to update character eye looks
  const handleMouseMove = (e: React.MouseEvent) => {
    // Read cursor position relative to viewport or app container
    const container = document.getElementById('avatar-stage-card');
    if (container) {
      const rect = container.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      setLookAt({ x, y });
    }
  };

  // Reset looking angle when cursor exits the viewport
  const handleMouseLeave = () => {
    setLookAt({ x: 250, y: 250 }); // center looking point
  };

  const handleSaveAvatar = (name: string) => {
    const newAvatar: AvatarConfig = {
      ...currentConfig,
      id: 'custom_' + Date.now(),
      name,
      isCustom: true,
    };

    const updated = [newAvatar, ...savedAvatars];
    setSavedAvatars(updated);
    localStorage.setItem('lip_sync_avatars', JSON.stringify(updated));
    setCurrentConfig(newAvatar);

    // Show custom toast alert
    setHasShownToast(true);
    setTimeout(() => setHasShownToast(false), 3000);
  };

  const handleDeleteAvatar = (id: string) => {
    const updated = savedAvatars.filter(item => item.id !== id);
    setSavedAvatars(updated);
    localStorage.setItem('lip_sync_avatars', JSON.stringify(updated));

    // Fallback if deleted current active config
    if (currentConfig.id === id) {
      setCurrentConfig({ ...PRESET_AVATARS[0] });
    }
  };

  return (
    <div 
      className="min-h-screen bg-[#050505] text-[#D1D5DB] flex flex-col font-sans selection:bg-indigo-500/30 selection:text-white"
      id="root-app-layout"
    >
      {/* Upper Navigation Bar */}
      <header className="h-16 border-b border-[#1F2937] px-6 flex items-center justify-between bg-[#0A0A0A] sticky top-0 z-40 shrink-0">
        <div className="flex items-center gap-4">
          <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center shadow-lg shadow-indigo-500/10">
            <span className="text-white font-bold text-xs">FS</span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-serif text-lg md:text-xl italic text-white tracking-wide leading-none">
                FaceSync Studio <span className="text-[9px] md:text-[10px] uppercase tracking-[0.2em] not-italic ml-2 opacity-50 font-sans font-semibold">Pro v4.2</span>
              </h1>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={() => setShowGuideModal(true)}
            className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition px-3 py-1.5 rounded bg-[#111] hover:bg-[#1F2937] border border-[#1F2937]"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>How it works</span>
          </button>
          
          <div className="hidden md:flex gap-2">
            <div className="px-3 py-1 bg-[#1F2937] rounded border border-[#374151] text-[10px] font-mono text-green-400 font-bold uppercase tracking-wider">REAL-TIME 60FPS</div>
            <div className="px-3 py-1 bg-[#1F2937] rounded border border-[#374151] text-[10px] font-mono text-gray-300 font-bold uppercase tracking-wider">4K RENDER READY</div>
          </div>
        </div>
      </header>

      {/* Main Dual-Column Sandbox View */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 overflow-hidden">
        
        {/* LEFT COLUMN: Stage, Canvas Controls & Exporter (5 Cols on Large Screens) */}
        <section className="lg:col-span-5 flex flex-col gap-6" id="left-stage-column">
          
          {/* Avatar Stage Card */}
          <div 
            id="avatar-stage-card"
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            className="relative bg-[#080808] rounded-xl border border-[#1F2937] p-5 flex flex-col items-center shadow-xl hover:border-[#374151]/80 transition-all duration-350 group overflow-hidden"
          >
            {/* Background Style Switcher - overlays at top of stage */}
            <div className="absolute top-4 left-4 z-10 flex gap-1.5 bg-[#050505]/90 border border-[#1F2937] p-1 rounded-lg">
              {(['studio', 'gradient', 'green_screen', 'transparent'] as const).map((bg) => (
                <button
                  key={bg}
                  onClick={() => setBackgroundType(bg)}
                  className={`text-[9px] font-bold px-2.5 py-1 rounded transition uppercase tracking-wider ${
                    backgroundType === bg 
                      ? 'bg-indigo-600 text-white' 
                      : 'text-gray-400 hover:text-white hover:bg-[#111]'
                  }`}
                  title={`${bg.replace('_', ' ')} background`}
                >
                  {bg === 'green_screen' ? 'Chroma' : bg}
                </button>
              ))}
            </div>

            {/* Stage Light Effect */}
            <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-indigo-500/5 to-transparent pointer-events-none rounded-t-xl" />

            {/* High DPI Render Canvas */}
            <div className="w-full max-w-[420px] aspect-square py-2 relative">
              <AvatarCanvas
                config={currentConfig}
                activeViseme={activeViseme}
                audioAmplitude={audioAmplitude}
                lookAt={lookAt}
                backgroundType={backgroundType}
                onCanvasReady={(canvas) => setCanvasRefElement(canvas)}
              />
              
              {/* Overlay trackers like wireframe aesthetics */}
              <div className="absolute top-2 right-2 pointer-events-none flex flex-col gap-1 text-right">
                <span className="text-[9px] text-gray-500 font-mono tracking-wider">FOV: 35mm</span>
                <span className="text-[9px] text-gray-500 font-mono tracking-wider">LOD: HIGH</span>
              </div>
            </div>

            {/* Interactive Eye Tracking Prompt */}
            <div className="w-full flex justify-between items-center text-[10px] text-gray-500 font-bold border-t border-[#1F2937]/50 pt-3 font-mono">
              <span className="flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-indigo-500" />
                <span>BACKING: <span className="text-gray-300 uppercase">{backgroundType.replace('_', ' ')}</span></span>
              </span>
              <span className="group-hover:text-indigo-400 transition-colors animate-pulse uppercase tracking-wider text-[9px]">
                👁️ Eye-tracking (moves with cursor)
              </span>
            </div>
          </div>

          {/* Video Studio Exporter Panel */}
          <ExportPanel
            canvasElement={canvasRefElement}
            audioCtx={audioContext}
            audioSourceNode={audioSource}
            isPlayingOrRecording={isPlayingOrRecording}
            avatarName={currentConfig.name}
            backgroundType={backgroundType}
          />
        </section>

        {/* RIGHT COLUMN: Configuration, Scripts & Speech Sources (7 Cols on Large Screens) */}
        <section className="lg:col-span-7 flex flex-col gap-6 h-full" id="right-controls-column">
          
          {/* Customizer panel */}
          <div className="flex-1">
            <CustomizerPanel
              currentConfig={currentConfig}
              onChange={(updated) => setCurrentConfig(updated)}
              savedAvatars={savedAvatars}
              onSaveAvatar={handleSaveAvatar}
              onDeleteAvatar={handleDeleteAvatar}
            />
          </div>

          {/* Audio/Script manager */}
          <div className="shrink-0">
            <AudioControls
              onVisemeChange={(v) => setActiveViseme(v)}
              onAmplitudeChange={(amp) => setAudioAmplitude(amp)}
              onAudioSourceChange={(source, ctx) => {
                setAudioSource(source);
                setAudioContext(ctx);
              }}
              onPlayingStateChange={(isPlaying, duration) => {
                setIsPlayingOrRecording(isPlaying);
                setAudioDuration(duration);
              }}
            />
          </div>
        </section>
      </main>

      {/* Persistent Footer */}
      <footer className="h-16 border-t border-[#1F2937] bg-[#0A0A0A] flex items-center px-6 justify-between text-[10px] font-mono text-gray-500 shrink-0">
        <div className="max-w-7xl w-full mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="tracking-wide">
            DESIGNED WITH HUMAN ANATOMY VISEMES · 100% SECURE LOCAL RENDER STATION
          </p>
          <div className="flex items-center gap-4 text-[11px] text-gray-400">
            <span className="flex items-center gap-1">
              <Heart className="w-3 h-3 text-indigo-500 fill-indigo-500 animate-pulse" />
              <span>Perfect Lip Sync Matcher</span>
            </span>
            <span>·</span>
            <span className="text-indigo-400">W3C SPEECH COMPLIANT</span>
          </div>
        </div>
      </footer>

      {/* TOAST SYSTEM (Custom alerts) */}
      <AnimatePresence>
        {hasShownToast && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-6 right-6 z-50 bg-[#0A0A0A] border border-[#1F2937] text-[#D1D5DB] rounded-lg px-4 py-3 shadow-2xl flex items-center gap-2.5"
          >
            <CheckCircle className="w-5 h-5 text-indigo-500" />
            <div>
              <span className="text-xs font-bold block text-white uppercase tracking-wider font-mono">Character Synced</span>
              <span className="text-[10px] text-gray-400 font-semibold">Avatar has been written to your custom local station.</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HOW IT WORKS MODAL */}
      <AnimatePresence>
        {showGuideModal && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#080808] border border-[#1F2937] rounded-xl p-6 max-w-lg w-full text-left space-y-4 shadow-2xl text-gray-300"
            >
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-indigo-500" />
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">Behind The FaceSync Engine</h3>
                </div>
                <button
                  onClick={() => setShowGuideModal(false)}
                  className="text-[10px] uppercase font-bold tracking-wider text-gray-500 hover:text-white px-2.5 py-1 rounded bg-[#111] hover:bg-[#1F2937] transition"
                >
                  Close
                </button>
              </div>

              <div className="space-y-4 text-xs text-gray-300 leading-relaxed font-sans">
                <div>
                  <h4 className="font-mono text-[10px] uppercase tracking-wider text-indigo-400 font-bold mb-1">1. Audio Analysis Engine</h4>
                  <p className="text-gray-400">
                    When audio is played or your microphone captures sound, we perform a real-time Fast Fourier Transform (FFT) on the audio signal using the browser's native Web Audio API. This analyzes specific formant resonances (low, mid, high frequencies) and maps the energy proportions to natural human speech mouth coordinates (visemes).
                  </p>
                </div>

                <div>
                  <h4 className="font-mono text-[10px] uppercase tracking-wider text-indigo-400 font-bold mb-1">2. Bezier Mouth Morphing</h4>
                  <p className="text-gray-400">
                    The mouth is drawn using multiple continuous Bezier curves forming the lips, teeth, throat, and tongue. On every frame, our animation loop smoothly interpolates (lerps) the mouth coordinates to match the active viseme.
                  </p>
                </div>

                <div>
                  <h4 className="font-mono text-[10px] uppercase tracking-wider text-indigo-400 font-bold mb-1">3. Video Canvas Recording</h4>
                  <p className="text-gray-400">
                    When you click "Record Live Lip Sync Canvas", we feed the canvas's rendering buffer (`canvas.captureStream`) and the analyzer's audio destination stream into a browser `MediaRecorder`, packing them together into a high-fidelity WebM or MP4 video format ready for immediate download!
                  </p>
                </div>
              </div>

              <div className="pt-2">
                <button
                  onClick={() => setShowGuideModal(false)}
                  className="w-full bg-white hover:bg-gray-200 text-black text-xs font-bold py-2.5 rounded transition uppercase tracking-wider font-mono"
                >
                  Understood, Let's Animate
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
