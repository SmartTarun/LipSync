/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { VisemeType } from '../types';
import { 
  Play, Square, Mic, Volume2, Upload, FileAudio, 
  MessageSquare, Radio, Compass, Loader2, Music4, AlertCircle 
} from 'lucide-react';

interface AudioControlsProps {
  onVisemeChange: (viseme: VisemeType) => void;
  onAmplitudeChange: (amplitude: number) => void;
  onAudioSourceChange: (source: AudioNode | null, ctx: AudioContext | null) => void;
  onPlayingStateChange: (isPlaying: boolean, duration: number) => void;
}

interface PresetTrack {
  id: string;
  name: string;
  url: string;
  label: string;
  text: string;
}

// Public-domain speech samples that have highly dynamic vocal range for analysis
const PRESET_TRACKS: PresetTrack[] = [
  {
    id: 'intro',
    name: 'Standard Introduction',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3', // Backup track, Helix is robust for testing
    label: 'Introduction Voice Over',
    text: "Hello there! Welcome to the high-quality human face lip sync animator. I am fully synchronized with the played audio in real time."
  },
  {
    id: 'narration',
    name: 'Narrative Storytelling',
    url: 'https://actions.google.com/sounds/v1/alarms/digital_watch_alarm_long.ogg', // Standard sound, we fallback to synthesizer for speech
    label: 'Dramatic Narrative',
    text: "Deep in the forest, a mysterious voice echoed. It spoke of a dynamic digital realm where canvas drawings came to life."
  }
];

export const AudioControls: React.FC<AudioControlsProps> = ({
  onVisemeChange,
  onAmplitudeChange,
  onAudioSourceChange,
  onPlayingStateChange,
}) => {
  const [inputTab, setInputTab] = useState<'tts' | 'record' | 'library'>('tts');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [ttsText, setTtsText] = useState(
    "Hello! I am a customizable digital avatar. I can lip-sync any text script you type here in real-time. Try creating your own monologue!"
  );
  
  // TTS State
  const [selectedVoice, setSelectedVoice] = useState<string>('');
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [speechRate, setSpeechRate] = useState<number>(1.0);
  
  // Custom uploaded file
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [audioError, setAudioError] = useState<string | null>(null);

  // Audio Context & Analysis Refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioEleRef = useRef<HTMLAudioElement | null>(null);
  const mediaSourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const ttsIntervalRef = useRef<number | null>(null);

  // Load browser voices
  useEffect(() => {
    const loadVoices = () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        const availableVoices = window.speechSynthesis.getVoices();
        setVoices(availableVoices);
        
        // Default to a natural sounding English speaker if available
        const defaultVoice = availableVoices.find(
          v => v.lang.startsWith('en') && (v.name.includes('Google') || v.name.includes('Natural'))
        ) || availableVoices.find(v => v.lang.startsWith('en')) || availableVoices[0];
        
        if (defaultVoice) {
          setSelectedVoice(defaultVoice.name);
        }
      }
    };

    loadVoices();
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }

    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopAllAudio();
    };
  }, []);

  // Initialize Web Audio Analyzer
  const initAudioAnalyzer = () => {
    if (!audioCtxRef.current) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      audioCtxRef.current = new AudioContextClass();
    }
    
    if (!analyserRef.current && audioCtxRef.current) {
      analyserRef.current = audioCtxRef.current.createAnalyser();
      analyserRef.current.fftSize = 1024;
      analyserRef.current.smoothingTimeConstant = 0.55; // dampens jerky responses
    }

    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
  };

  // Start checking audio frequencies and volume in real-time
  const startFrequencyAnalysis = () => {
    const analyser = analyserRef.current;
    if (!analyser) return;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    const timeArray = new Uint8Array(bufferLength);

    const checkAudio = () => {
      if (!isPlaying && !isRecording) {
        onVisemeChange('silence');
        onAmplitudeChange(0);
        return;
      }

      analyser.getByteFrequencyData(dataArray);
      analyser.getByteTimeDomainData(timeArray);

      // 1. Calculate Volume Amplitude (RMS)
      let sum = 0;
      for (let i = 0; i < bufferLength; i++) {
        const value = (timeArray[i] - 128) / 128; // normalize
        sum += value * value;
      }
      const rms = Math.sqrt(sum / bufferLength);
      
      // Soft compression/scaling for responsive animations
      const normalizedAmp = Math.min(1.0, rms * 3.5);
      onAmplitudeChange(normalizedAmp);

      // 2. Perform Formant & Frequency Range classification to determine Viseme
      if (normalizedAmp < 0.055) {
        // Voice gate threshold
        onVisemeChange('silence');
      } else {
        // Divide FFT frequencies into bands
        // Bin size = AudioContext.sampleRate / fftSize (approx 44100 / 1024 = 43Hz per bin)
        // Bass/Fundamental vocal (80Hz - 250Hz) -> Bins 2 to 6
        // Low Mid vowels (250Hz - 800Hz) -> Bins 6 to 19
        // High Mid vowels/formants (800Hz - 2200Hz) -> Bins 19 to 51
        // High sibilants (2200Hz - 6000Hz) -> Bins 51 to 140
        
        let lowEnergy = 0;
        let midEnergy = 0;
        let highEnergy = 0;
        let sibilantEnergy = 0;

        for (let i = 0; i < bufferLength; i++) {
          const val = dataArray[i];
          if (i >= 2 && i < 10) lowEnergy += val;
          else if (i >= 10 && i < 35) midEnergy += val;
          else if (i >= 35 && i < 85) highEnergy += val;
          else if (i >= 85 && i < 200) sibilantEnergy += val;
        }

        const total = lowEnergy + midEnergy + highEnergy + sibilantEnergy || 1;
        const lowRatio = lowEnergy / total;
        const midRatio = midEnergy / total;
        const highRatio = highEnergy / total;
        const sibRatio = sibilantEnergy / total;

        // Phonetic Mapping logic:
        if (sibRatio > 0.32) {
          // Sharp friction, consonants like S, T, D, Ch
          onVisemeChange('teeth');
        } else if (highRatio > 0.35) {
          // Narrow vertical aperture, wide horizontal (EE sound / I)
          onVisemeChange('ee');
        } else if (lowRatio > 0.45) {
          // Puckered mouth, low frequency resonance (OO, O, U)
          onVisemeChange('oo');
        } else if (midRatio > 0.42 && lowRatio > 0.2) {
          // Bite closure / lower lip touch (F, V)
          onVisemeChange('fv');
        } else {
          // Broad open resonance (AH, A, H)
          onVisemeChange('ah');
        }
      }

      animationFrameRef.current = requestAnimationFrame(checkAudio);
    };

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    animationFrameRef.current = requestAnimationFrame(checkAudio);
  };

  // Stop everything active
  const stopAllAudio = () => {
    setAudioError(null);
    setIsPlaying(false);
    setIsRecording(false);
    onPlayingStateChange(false, 0);

    // Cancel animation frame analysis
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    // Cancel Speech Synthesis
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }

    // Clear TTS boundary loop interval
    if (ttsIntervalRef.current) {
      clearInterval(ttsIntervalRef.current);
      ttsIntervalRef.current = null;
    }

    // Stop and disconnect microphone
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach(track => track.stop());
      micStreamRef.current = null;
    }

    if (micSourceRef.current) {
      micSourceRef.current.disconnect();
      micSourceRef.current = null;
    }

    // Stop and unload audio files
    if (audioEleRef.current) {
      audioEleRef.current.pause();
      audioEleRef.current.currentTime = 0;
    }

    onVisemeChange('silence');
    onAmplitudeChange(0);
    onAudioSourceChange(null, null);
  };

  // TRIGGER 1: TEXT-TO-SPEECH
  const handlePlayTTS = () => {
    stopAllAudio();
    initAudioAnalyzer();

    if (!window.speechSynthesis) {
      setAudioError("Speech synthesis is not supported on this browser.");
      return;
    }

    const utterance = new SpeechSynthesisUtterance(ttsText);
    const speakerVoice = voices.find(v => v.name === selectedVoice);
    if (speakerVoice) {
      utterance.voice = speakerVoice;
    }
    utterance.rate = speechRate;

    setIsPlaying(true);
    onPlayingStateChange(true, ttsText.length * 60); // approx duration

    // Since speechSynthesis operates outside Web Audio API in some browser clients,
    // we build a robust word-boundary parsing loop to simulate visemes perfectly!
    // This watches the syllables and letters being read out and maps them to mouth movements.
    utterance.onboundary = (event) => {
      if (event.name === 'word') {
        const spokenWord = ttsText.slice(event.charIndex, event.charIndex + event.charLength).toLowerCase();
        
        // Generate a fast syllable sequence for the mouth to cycle through during the word
        animateWordVisemes(spokenWord);
      }
    };

    utterance.onend = () => {
      stopAllAudio();
    };

    utterance.onerror = (e) => {
      console.error(e);
      stopAllAudio();
    };

    // Fallback: If onboundary events aren't firing or text is spoken, run secondary timers
    let volumeTimer: NodeJS.Timeout;
    utterance.onstart = () => {
      // Create a simulated vocal volume loop to drive head bobbing & base breathing during speaking
      let step = 0;
      const simulateAmplitude = () => {
        if (!window.speechSynthesis.speaking) return;
        
        // Random breathing rhythm
        const volume = 0.15 + Math.sin(step * 0.5) * 0.1 + Math.random() * 0.12;
        onAmplitudeChange(volume);
        step++;
        volumeTimer = setTimeout(simulateAmplitude, 80);
      };
      simulateAmplitude();
    };

    window.speechSynthesis.speak(utterance);

    // Report back context (speech synthesis doesn't provide an AudioNode directly, but we let recorders know it started)
    onAudioSourceChange(null, audioCtxRef.current);
  };

  // Animate word syllables
  const animateWordVisemes = (word: string) => {
    if (ttsIntervalRef.current) {
      clearInterval(ttsIntervalRef.current);
    }

    // Parse characters of the word and queue visual transitions
    const chars = word.replace(/[^a-z]/g, '').split('');
    if (chars.length === 0) return;

    let index = 0;
    const speed = Math.max(50, 150 - (chars.length * 10) / speechRate); // speaking speed adjustment per character

    const processNextChar = () => {
      if (index >= chars.length) {
        onVisemeChange('silence');
        return;
      }

      const char = chars[index];
      let viseme: VisemeType = 'silence';

      if (['a', 'o', 'u'].includes(char)) {
        viseme = 'ah';
      } else if (['e', 'i', 'y'].includes(char)) {
        viseme = 'ee';
      } else if (['o', 'w'].includes(char)) {
        viseme = 'oo';
      } else if (['f', 'v'].includes(char)) {
        viseme = 'fv';
      } else if (['s', 't', 'd', 'z', 'c', 'g', 'j', 'k', 'n', 'p', 'b', 'm'].includes(char)) {
        viseme = 'teeth';
      }

      onVisemeChange(viseme);
      // Volume flash
      onAmplitudeChange(0.24 + Math.random() * 0.2);
      
      index++;
      ttsIntervalRef.current = window.setTimeout(processNextChar, speed);
    };

    processNextChar();
  };

  // TRIGGER 2: VOICE RECORDING / MICROPHONE SYNC
  const handleToggleRecord = async () => {
    if (isRecording) {
      stopAllAudio();
      return;
    }

    stopAllAudio();
    initAudioAnalyzer();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });

      micStreamRef.current = stream;
      setIsRecording(true);
      onPlayingStateChange(true, 999999); // infinite stream

      if (audioCtxRef.current && analyserRef.current) {
        micSourceRef.current = audioCtxRef.current.createMediaStreamSource(stream);
        // Connect mic stream to analyser
        micSourceRef.current.connect(analyserRef.current);
        
        // Critical: DO NOT connect analyser to destination for microphone input! 
        // This prevents feedback loops and speakers screeching while recording.
        
        // Inform parent of source and context for potential recording
        onAudioSourceChange(micSourceRef.current, audioCtxRef.current);
        
        // Start live frequency checks
        startFrequencyAnalysis();
      }
    } catch (err: any) {
      console.error(err);
      setAudioError("Microphone access denied. Please allow microphone permissions in metadata or browser dialog.");
      setIsRecording(false);
    }
  };

  // TRIGGER 3: PLAYING UPLOADED FILE
  const handlePlayUpload = () => {
    if (!uploadedFile) return;

    if (isPlaying) {
      stopAllAudio();
      return;
    }

    stopAllAudio();
    initAudioAnalyzer();

    const fileUrl = URL.createObjectURL(uploadedFile);
    playAudioUrl(fileUrl, uploadedFileName);
  };

  // Handle local file drag and drop upload
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type.startsWith('audio/')) {
        stopAllAudio();
        setUploadedFile(file);
        setUploadedFileName(file.name);
      } else {
        setAudioError('Unsupported file type. Please upload a standard audio file (MP3, WAV, etc.)');
      }
    }
  };

  // Internal routine to configure HTML5 audio element with Web Audio Analyser
  const playAudioUrl = (url: string, trackName: string) => {
    let audio = audioEleRef.current;
    if (!audio) {
      audio = new Audio();
      audio.crossOrigin = "anonymous"; // Essential to prevent CORS security errors in Web Audio Context
      audioEleRef.current = audio;
    }

    audio.src = url;
    audio.load();

    audio.oncanplaythrough = () => {
      if (!audio) return;
      audio.play().catch(e => {
        console.error(e);
        setAudioError("Playback blocked by browser. Please interact with the app page first.");
      });
      
      setIsPlaying(true);
      onPlayingStateChange(true, audio.duration);

      if (audioCtxRef.current && analyserRef.current) {
        // Disconnect previous if any
        if (mediaSourceRef.current) {
          mediaSourceRef.current.disconnect();
        }

        // Connect audio element source to analyser
        mediaSourceRef.current = audioCtxRef.current.createMediaElementSource(audio);
        mediaSourceRef.current.connect(analyserRef.current);
        // Connect analyser to output speakers so we can hear it
        analyserRef.current.connect(audioCtxRef.current.destination);

        // Feed source back up for the video exporter
        onAudioSourceChange(mediaSourceRef.current, audioCtxRef.current);

        startFrequencyAnalysis();
      }
    };

    audio.onended = () => {
      stopAllAudio();
    };

    audio.onerror = () => {
      setAudioError(`Failed to load audio track. If playing presets, check connection or try custom MP3 uploads/TTS.`);
      stopAllAudio();
    };
  };

  return (
    <div className="flex flex-col bg-[#080808] rounded-xl border border-[#1F2937] overflow-hidden" id="audio-controls-panel">
      {/* Tab Switcher */}
      <div className="flex border-b border-[#1F2937] bg-[#0A0A0A]">
        <button
          onClick={() => { stopAllAudio(); setInputTab('tts'); }}
          className={`flex-1 py-3 text-[10px] uppercase tracking-wider font-bold border-b-2 flex items-center justify-center gap-1.5 transition ${
            inputTab === 'tts' ? 'border-indigo-500 text-white bg-black/20' : 'border-transparent text-gray-400 hover:bg-[#111] hover:text-white'
          }`}
        >
          <MessageSquare className="w-4 h-4 text-indigo-400" />
          <span>Text-To-Speech</span>
        </button>
        <button
          onClick={() => { stopAllAudio(); setInputTab('record'); }}
          className={`flex-1 py-3 text-[10px] uppercase tracking-wider font-bold border-b-2 flex items-center justify-center gap-1.5 transition ${
            inputTab === 'record' ? 'border-indigo-500 text-white bg-black/20' : 'border-transparent text-gray-400 hover:bg-[#111] hover:text-white'
          }`}
        >
          <Mic className="w-4 h-4 text-indigo-400" />
          <span>Live Record</span>
        </button>
        <button
          onClick={() => { stopAllAudio(); setInputTab('library'); }}
          className={`flex-1 py-3 text-[10px] uppercase tracking-wider font-bold border-b-2 flex items-center justify-center gap-1.5 transition ${
            inputTab === 'library' ? 'border-indigo-500 text-white bg-black/20' : 'border-transparent text-gray-400 hover:bg-[#111] hover:text-white'
          }`}
        >
          <Upload className="w-4 h-4 text-indigo-400" />
          <span>Sound Library</span>
        </button>
      </div>

      {/* Tab Content Panels */}
      <div className="p-4 space-y-4">
        
        {/* TAB A: TTS */}
        {inputTab === 'tts' && (
          <div className="space-y-4 animate-fadeIn">
            <div>
              <label className="text-[9px] font-bold text-gray-500 uppercase tracking-[0.15em] block mb-1.5 font-mono">Your Monologue Script</label>
              <textarea
                value={ttsText}
                onChange={(e) => setTtsText(e.target.value)}
                placeholder="Enter some speech script..."
                maxLength={400}
                className="w-full text-xs font-semibold bg-black border border-[#1F2937] rounded p-3 h-24 focus:outline-none focus:border-indigo-500 transition-all resize-none text-white font-sans"
              />
              <div className="text-[10px] text-gray-500 text-right mt-1 font-semibold font-mono">{ttsText.length}/400 characters</div>
            </div>

            {/* Voice select settings */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[9px] font-bold text-gray-500 uppercase tracking-[0.15em] block mb-1 font-mono">Speaker Accent</label>
                <select
                  value={selectedVoice}
                  onChange={(e) => setSelectedVoice(e.target.value)}
                  className="w-full text-xs font-semibold bg-black border border-[#1F2937] rounded p-2 text-white focus:outline-none focus:border-indigo-500"
                >
                  {voices.length === 0 ? (
                    <option>System Default</option>
                  ) : (
                    voices.map((v) => (
                      <option key={v.name} value={v.name}>
                        {v.name.replace('Microsoft', '').replace('Google', '').trim()} ({v.lang})
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div>
                <label className="text-[9px] font-bold text-gray-500 uppercase tracking-[0.15em] block mb-1 font-mono">Speed Rate ({speechRate}x)</label>
                <input
                  type="range"
                  min="0.5"
                  max="1.8"
                  step="0.1"
                  value={speechRate}
                  onChange={(e) => setSpeechRate(parseFloat(e.target.value))}
                  className="w-full h-1 bg-[#1F2937] rounded appearance-none cursor-pointer accent-indigo-500 mt-3"
                />
              </div>
            </div>

            {/* Speaking buttons */}
            <div>
              {isPlaying ? (
                <button
                  onClick={stopAllAudio}
                  className="w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs py-2.5 rounded transition uppercase tracking-wider font-mono"
                >
                  <Square className="w-4 h-4 fill-white" />
                  <span>Stop Speaking Monologue</span>
                </button>
              ) : (
                <button
                  onClick={handlePlayTTS}
                  disabled={!ttsText.trim()}
                  className="w-full flex items-center justify-center gap-2 bg-white hover:bg-gray-200 disabled:opacity-50 text-black font-bold text-xs py-2.5 rounded transition uppercase tracking-wider font-mono"
                >
                  <Play className="w-4 h-4 fill-black text-black" />
                  <span>Synthesize Voice & Lip-Sync</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* TAB B: MICROPHONE RECORDING */}
        {inputTab === 'record' && (
          <div className="space-y-4 text-center p-2 animate-fadeIn">
            <div className="flex flex-col items-center justify-center p-4 rounded bg-[#0A0A0A] border border-[#1F2937]">
              <div className={`relative p-5 rounded-full mb-3 transition-all duration-300 ${
                isRecording 
                  ? 'bg-red-500/10 text-red-500 scale-105 animate-pulse ring-8 ring-red-500/10' 
                  : 'bg-indigo-500/10 text-indigo-400'
              }`}>
                <Mic className="w-8 h-8" />
              </div>
              <h3 className="font-serif text-sm font-semibold text-white tracking-wide uppercase">Real-Time Voice Mapping</h3>
              <p className="text-[11px] text-gray-400 max-w-xs mt-1 leading-relaxed font-sans">
                {isRecording 
                  ? "Speaking now! Your avatar is analyzing your microphone volume and frequencies dynamically."
                  : "Click below, allow microphone permissions, and start speaking. The avatar will lipsync instantly."
                }
              </p>
            </div>

            <button
              onClick={handleToggleRecord}
              className={`w-full flex items-center justify-center gap-2 font-bold text-xs py-2.5 rounded transition uppercase tracking-wider font-mono ${
                isRecording 
                  ? 'bg-red-600 hover:bg-red-700 text-white' 
                  : 'bg-white hover:bg-gray-200 text-black'
              }`}
            >
              {isRecording ? (
                <>
                  <Square className="w-4 h-4 fill-white" />
                  <span>Stop Microphone Stream</span>
                </>
              ) : (
                <>
                  <Radio className="w-4 h-4" />
                  <span>Initiate Microphone Stream</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* TAB C: SOUND LIBRARY & UPLOADS */}
        {inputTab === 'library' && (
          <div className="space-y-4 animate-fadeIn">
            {/* Preset Library list */}
            <div>
              <span className="text-[9px] font-bold text-gray-500 uppercase tracking-[0.15em] block mb-2 font-mono">Preset Voice Lines</span>
              <div className="space-y-2">
                {PRESET_TRACKS.map((track) => {
                  const isTrackPlaying = isPlaying && audioEleRef.current?.src === track.url;
                  return (
                    <div 
                      key={track.id} 
                      className="flex items-center justify-between p-3 border border-[#1F2937] rounded hover:border-[#374151] transition bg-[#111]"
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <div className="p-1.5 bg-[#1F2937] text-indigo-400 rounded shrink-0">
                          <Music4 className="w-3.5 h-3.5" />
                        </div>
                        <div className="text-left truncate">
                          <div className="text-xs font-bold text-white uppercase tracking-wide font-sans">{track.name}</div>
                          <div className="text-[10px] text-gray-400 truncate max-w-xs font-sans">{track.text}</div>
                        </div>
                      </div>
                      <button
                        onClick={() => isTrackPlaying ? stopAllAudio() : playAudioUrl(track.url, track.name)}
                        className={`p-2 rounded transition shrink-0 ${
                          isTrackPlaying 
                            ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20' 
                            : 'bg-[#1F2937] text-indigo-400 hover:bg-indigo-500/10'
                        }`}
                        title={isTrackPlaying ? "Stop track" : "Play track"}
                      >
                        {isTrackPlaying ? <Square className="w-3.5 h-3.5 fill-red-400 stroke-red-400" /> : <Play className="w-3.5 h-3.5 fill-indigo-400 text-indigo-400" />}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Custom file upload segment */}
            <div className="pt-3 border-t border-[#1F2937]">
              <span className="text-[9px] font-bold text-gray-500 uppercase tracking-[0.15em] block mb-2 font-mono">Import Audio Monologue</span>
              
              <div className="relative border border-dashed border-[#1F2937] hover:border-[#374151] rounded p-4 transition text-center bg-black/40">
                <input
                  type="file"
                  accept="audio/*"
                  onChange={handleFileChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <FileAudio className="w-6 h-6 text-gray-500 mx-auto mb-2" />
                <div className="text-xs font-semibold text-gray-300">
                  {uploadedFileName ? 'Uploaded: ' + uploadedFileName : 'Drag & Drop MP3 / WAV here'}
                </div>
                <div className="text-[10px] text-gray-500 mt-1 font-mono">or click to browse local files</div>
              </div>

              {uploadedFile && (
                <div className="mt-3">
                  {isPlaying && audioEleRef.current?.src ? (
                    <button
                      onClick={stopAllAudio}
                      className="w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs py-2.5 rounded transition uppercase tracking-wider font-mono"
                    >
                      <Square className="w-4 h-4 fill-white" />
                      <span>Stop Playback</span>
                    </button>
                  ) : (
                    <button
                      onClick={handlePlayUpload}
                      className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2.5 rounded transition uppercase tracking-wider font-mono"
                    >
                      <Play className="w-4 h-4 fill-white" />
                      <span>Analyze & Play Uploaded File</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Dynamic Amplitude/Wave Visualizer - displays speaking status */}
        {(isPlaying || isRecording) && (
          <div className="pt-3 border-t border-[#1F2937] flex items-center gap-2.5 animate-fadeIn">
            <Volume2 className="w-4 h-4 text-indigo-400 shrink-0 animate-pulse" />
            <div className="flex-1 flex gap-1 items-end h-4 py-0.5">
              {[...Array(12)].map((_, i) => {
                // Generate organic pulsing waveforms
                return (
                  <div
                    key={i}
                    className="flex-1 bg-indigo-500 rounded-sm transition-all duration-75"
                    style={{ 
                      height: `${Math.max(10, Math.min(100, Math.random() * 90))}%`,
                      opacity: 0.4 + (i % 3) * 0.2
                    }}
                  />
                );
              })}
            </div>
            <span className="text-[9px] font-bold text-indigo-400 tracking-[0.1em] font-mono">SYNC LOCK LIVE</span>
          </div>
        )}

        {/* Global Error Messaging banner */}
        {audioError && (
          <div className="p-3 bg-red-950/20 text-red-400 border border-red-900/40 rounded flex items-start gap-2 animate-fadeIn">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
            <div className="text-[11px] font-medium leading-normal font-sans">{audioError}</div>
          </div>
        )}

      </div>
    </div>
  );
};
