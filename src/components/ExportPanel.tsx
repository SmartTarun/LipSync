/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { SavedVideo } from '../types';
import { 
  Video, Square, Download, Trash2, Film, PlayCircle, 
  Info, Sparkles, CheckCircle, Clock 
} from 'lucide-react';

interface ExportPanelProps {
  canvasElement: HTMLCanvasElement | null;
  audioCtx: AudioContext | null;
  audioSourceNode: AudioNode | null;
  isPlayingOrRecording: boolean;
  avatarName: string;
  backgroundType: string;
}

export const ExportPanel: React.FC<ExportPanelProps> = ({
  canvasElement,
  audioCtx,
  audioSourceNode,
  isPlayingOrRecording,
  avatarName,
  backgroundType,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [selectedFormat, setSelectedFormat] = useState<string>('');
  const [supportedFormats, setSupportedFormats] = useState<{ mime: string; label: string }[]>([]);
  const [savedVideos, setSavedVideos] = useState<SavedVideo[]>([]);
  const [newExportName, setNewExportName] = useState('');

  // Recording References
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<number | null>(null);
  const audioDestinationRef = useRef<MediaStreamAudioDestinationNode | null>(null);

  // Probe supported formats on mount
  useEffect(() => {
    const formats = [
      { mime: 'video/webm;codecs=vp9,opus', label: 'WebM (VP9, High Quality)' },
      { mime: 'video/webm;codecs=vp8,opus', label: 'WebM (VP8, Fast)' },
      { mime: 'video/mp4;codecs=h264,aac', label: 'MP4 (H.264, standard)' },
      { mime: 'video/mp4;codecs=h264', label: 'MP4 (Standard)' },
      { mime: 'video/webm', label: 'WebM (Default)' }
    ];

    const supported = formats.filter(f => {
      try {
        return typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(f.mime);
      } catch (e) {
        return false;
      }
    });

    setSupportedFormats(supported);
    if (supported.length > 0) {
      setSelectedFormat(supported[0].mime);
    }
  }, []);

  // Timer interval for live recording timeline
  useEffect(() => {
    if (isRecording) {
      timerIntervalRef.current = window.setInterval(() => {
        setRecordingSeconds(prev => prev + 1);
      }, 1000);
    } else {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
      setRecordingSeconds(0);
    }

    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
    };
  }, [isRecording]);

  const handleStartRecording = () => {
    if (!canvasElement) return;

    recordedChunksRef.current = [];
    setIsRecording(true);

    try {
      // 1. Capture Canvas Stream (30 FPS)
      const canvasStream = canvasElement.captureStream(30);
      const combinedTracks: MediaStreamTrack[] = [];

      // Add video track
      canvasStream.getVideoTracks().forEach(track => combinedTracks.push(track));

      // 2. Gather Audio Tracks if active and accessible in the AudioContext
      if (audioCtx && audioSourceNode) {
        // Create a dedicated media stream destination to record the audio safely
        const dest = audioCtx.createMediaStreamDestination();
        audioDestinationRef.current = dest;

        // Route the active audio source into the recorder destination
        audioSourceNode.connect(dest);

        // Extract audio tracks
        dest.stream.getAudioTracks().forEach(track => combinedTracks.push(track));
      }

      // Create mixed stream
      const mixedStream = new MediaStream(combinedTracks);

      // 3. Initialize MediaRecorder with chosen MIME type
      const options = selectedFormat ? { mimeType: selectedFormat } : undefined;
      const recorder = new MediaRecorder(mixedStream, options);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        // Compile the chunks into a complete Blob
        const fileType = selectedFormat.split(';')[0] || 'video/webm';
        const blob = new Blob(recordedChunksRef.current, { type: fileType });
        const blobUrl = URL.createObjectURL(blob);

        const videoName = newExportName.trim() || `${avatarName} Speech`;
        const newVideo: SavedVideo = {
          id: 'vid_' + Date.now(),
          name: videoName,
          blobUrl,
          duration: recordingSeconds,
          createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          avatarName: avatarName,
        };

        setSavedVideos(prev => [newVideo, ...prev]);
        setNewExportName('');
      };

      // Start recording chunks of data every 200ms
      recorder.start(200);

    } catch (err) {
      console.error("Recording initiation failed:", err);
      setIsRecording(false);
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);

      // Clean up audio routing destination node to avoid leaking nodes
      if (audioDestinationRef.current && audioSourceNode) {
        try {
          audioSourceNode.disconnect(audioDestinationRef.current);
        } catch (e) {
          // ignore if already disconnected
        }
      }
    }
  };

  const handleDeleteVideo = (id: string) => {
    const target = savedVideos.find(v => v.id === id);
    if (target) {
      URL.revokeObjectURL(target.blobUrl); // Revoke from memory
    }
    setSavedVideos(prev => prev.filter(v => v.id !== id));
  };

  const formatDuration = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = sec % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const getFormatExtension = (mimeType: string) => {
    if (mimeType.includes('mp4')) return 'mp4';
    return 'webm';
  };

  return (
    <div className="bg-[#080808] rounded-xl border border-[#1F2937] p-4 space-y-4" id="export-panel">
      {/* Title */}
      <div className="flex items-center gap-2 pb-3 border-b border-[#1F2937]">
        <div className="p-1.5 bg-[#1F2937] text-indigo-400 rounded">
          <Film className="w-5 h-5" />
        </div>
        <div>
          <h2 className="font-serif text-sm font-semibold text-white tracking-wide uppercase">Video Studio Exporter</h2>
          <p className="text-[10px] text-gray-500 tracking-wider">Record canvas animations directly to video</p>
        </div>
      </div>

      {/* Exporter Form Setting */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-[9px] font-bold text-gray-500 uppercase tracking-[0.15em] block mb-1 font-mono">Export Format</label>
          <select
            value={selectedFormat}
            onChange={(e) => setSelectedFormat(e.target.value)}
            disabled={isRecording}
            className="w-full text-xs font-semibold bg-black border border-[#1F2937] rounded p-2 text-white focus:outline-none focus:border-indigo-500 disabled:opacity-50"
          >
            {supportedFormats.map((f) => (
              <option key={f.mime} value={f.mime}>
                {f.label}
              </option>
            ))}
            {supportedFormats.length === 0 && (
              <option>Default (Browser Fallback)</option>
            )}
          </select>
        </div>
        <div>
          <label className="text-[9px] font-bold text-gray-500 uppercase tracking-[0.15em] block mb-1 font-mono">Video Filename</label>
          <input
            type="text"
            placeholder={`${avatarName} Animation`}
            value={newExportName}
            onChange={(e) => setNewExportName(e.target.value)}
            disabled={isRecording}
            className="w-full text-xs font-semibold bg-black border border-[#1F2937] rounded p-2 text-white focus:outline-none focus:border-indigo-500 disabled:opacity-50 font-mono"
          />
        </div>
      </div>

      {/* Recording Trigger Zone */}
      <div className="pt-1">
        {isRecording ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-red-950/20 text-red-400 border border-red-900/40 rounded">
              <div className="flex items-center gap-3">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500"></span>
                </span>
                <span className="text-[10px] font-bold uppercase tracking-widest font-mono">RECORDING LIVE STREAM</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-bold font-mono">
                <Clock className="w-4 h-4 text-red-500" />
                <span>{formatDuration(recordingSeconds)}</span>
              </div>
            </div>

            <button
              onClick={handleStopRecording}
              className="w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs py-2.5 rounded transition uppercase tracking-wider font-mono"
            >
              <Square className="w-4 h-4 fill-white" />
              <span>Compile & Finalize Clip</span>
            </button>
          </div>
        ) : (
          <div>
            <button
              onClick={handleStartRecording}
              disabled={!canvasElement}
              className="w-full flex items-center justify-center gap-2 bg-white hover:bg-gray-200 disabled:opacity-50 text-black font-bold text-xs py-2.5 rounded transition uppercase tracking-wider font-mono shadow-md"
            >
              <Video className="w-4 h-4" />
              <span>Record Live Lip Sync Canvas</span>
            </button>
            
            {/* Guide hint */}
            {!isPlayingOrRecording && (
              <div className="mt-2.5 text-gray-400 flex items-start gap-1.5 p-3 bg-[#111] rounded border border-[#1F2937] text-[10px]">
                <Info className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
                <p className="leading-relaxed font-sans">
                  <strong>PRO-TIP:</strong> Hit the record button above first, then start speaking or play audio. All mouth morphs and face bobbing will compile into your high-quality video clip!
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* List of compiled/saved video clips */}
      {savedVideos.length > 0 && (
        <div className="pt-3 border-t border-[#1F2937] space-y-2.5">
          <span className="text-[9px] font-bold text-gray-500 uppercase tracking-[0.15em] block font-mono">Compiled Video Clips</span>
          <div className="space-y-3">
            {savedVideos.map((video) => (
              <div 
                key={video.id} 
                className="flex flex-col p-3 border border-[#1F2937] rounded bg-[#111] space-y-2.5"
              >
                {/* Meta details */}
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-2">
                    <PlayCircle className="w-4 h-4 text-indigo-400 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-white font-sans">{video.name}</div>
                      <div className="text-[9px] text-gray-500 font-semibold uppercase font-sans">
                        {video.avatarName} · {video.createdAt} · {formatDuration(video.duration)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <a
                      href={video.blobUrl}
                      download={`${video.name.replace(/\s+/g, '_')}.${getFormatExtension(selectedFormat)}`}
                      className="p-1.5 text-gray-400 hover:text-white rounded bg-[#1A1A1A] hover:bg-[#2A2A2A] transition shrink-0"
                      title="Download clip"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </a>
                    <button
                      onClick={() => handleDeleteVideo(video.id)}
                      className="p-1.5 text-gray-400 hover:text-red-400 rounded bg-[#1A1A1A] hover:bg-[#2A2A2A] transition shrink-0"
                      title="Delete clip"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Inline HTML5 Preview player (incredible experience!) */}
                <div className="relative w-full rounded overflow-hidden border border-[#1F2937] bg-black aspect-video flex items-center justify-center">
                  <video 
                    src={video.blobUrl} 
                    controls 
                    playsInline
                    className="w-full h-full max-h-[160px] object-contain"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
