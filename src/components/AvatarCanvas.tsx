/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { 
  AvatarConfig, MouthGeometry, VisemeType,
  FaceShape, HairStyle, EyeShape, EyebrowStyle, 
  NoseStyle, RestMouthStyle, AccessoryType, 
  FacialHairStyle, AvatarExpression 
} from '../types';

interface AvatarCanvasProps {
  config: AvatarConfig;
  activeViseme: VisemeType;
  audioAmplitude: number; // 0 to 1, drives dynamic scaling and volume response
  lookAt?: { x: number; y: number }; // Cursor coordinate for eyes tracking
  backgroundType: 'gradient' | 'studio' | 'green_screen' | 'transparent';
  onCanvasReady?: (canvas: HTMLCanvasElement) => void;
}

// Pre-defined viseme mouth shapes (dimensions relative to nominal 100% scale)
export const VISEME_GEOMETRIES: Record<VisemeType, MouthGeometry> = {
  silence: {
    width: 55,
    height: 4,
    cornerY: -1,
    upperLipCurvature: 2,
    lowerLipCurvature: 2,
    teethOpen: 0,
    tongueVisible: 0,
  },
  ah: {
    width: 60,
    height: 42,
    cornerY: 6,
    upperLipCurvature: 14,
    lowerLipCurvature: 18,
    teethOpen: 0.7,
    tongueVisible: 0.4,
  },
  ee: {
    width: 78,
    height: 12,
    cornerY: -5,
    upperLipCurvature: 3,
    lowerLipCurvature: 5,
    teethOpen: 0.8,
    tongueVisible: 0.1,
  },
  oo: {
    width: 34,
    height: 30,
    cornerY: 1,
    upperLipCurvature: 8,
    lowerLipCurvature: 8,
    teethOpen: 0.1,
    tongueVisible: 0.3,
  },
  fv: {
    width: 52,
    height: 6,
    cornerY: 0,
    upperLipCurvature: 1,
    lowerLipCurvature: 3,
    teethOpen: 0.4,
    tongueVisible: 0,
  },
  teeth: {
    width: 70,
    height: 8,
    cornerY: -3,
    upperLipCurvature: 2,
    lowerLipCurvature: 2,
    teethOpen: 0.9,
    tongueVisible: 0,
  },
};

// Helper for linear interpolation between mouth geometry points
const lerp = (start: number, end: number, amt: number) => {
  return (1 - amt) * start + amt * end;
};

const lerpGeometry = (current: MouthGeometry, target: MouthGeometry, amt: number): MouthGeometry => {
  return {
    width: lerp(current.width, target.width, amt),
    height: lerp(current.height, target.height, amt),
    cornerY: lerp(current.cornerY, target.cornerY, amt),
    upperLipCurvature: lerp(current.upperLipCurvature, target.upperLipCurvature, amt),
    lowerLipCurvature: lerp(current.lowerLipCurvature, target.lowerLipCurvature, amt),
    teethOpen: lerp(current.teethOpen, target.teethOpen, amt),
    tongueVisible: lerp(current.tongueVisible, target.tongueVisible, amt),
  };
};

// Skin tones
export const SKIN_TONES = [
  { name: 'Pale', value: '#ffd8c2' },
  { name: 'Warm Beige', value: '#f2cc96' },
  { name: 'Olive', value: '#d1a477' },
  { name: 'Bronze', value: '#a87544' },
  { name: 'Mocha', value: '#7a512d' },
  { name: 'Espresso', value: '#472d16' },
];

// Hair colors
export const HAIR_COLORS = [
  { name: 'Black', value: '#1a1a1a' },
  { name: 'Dark Brown', value: '#402410' },
  { name: 'Light Brown', value: '#7a4a25' },
  { name: 'Blonde', value: '#e3c276' },
  { name: 'Auburn', value: '#a33f1f' },
  { name: 'Silver Gray', value: '#a1a8ad' },
  { name: 'Cosmic Blue', value: '#2463eb' },
];

// Eye colors
export const EYE_COLORS = [
  { name: 'Dark Brown', value: '#4a2c11' },
  { name: 'Hazel', value: '#728a47' },
  { name: 'Blue', value: '#2e75b6' },
  { name: 'Green', value: '#1b8045' },
  { name: 'Amber', value: '#c77d1a' },
  { name: 'Steel Gray', value: '#64748b' },
];

export const AvatarCanvas: React.FC<AvatarCanvasProps> = ({
  config,
  activeViseme,
  audioAmplitude,
  lookAt = { x: 250, y: 250 },
  backgroundType,
  onCanvasReady,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);

  // Smooth mouth transitions
  const currentGeometryRef = useRef<MouthGeometry>({ ...VISEME_GEOMETRIES.silence });
  
  // Blink state
  const blinkStateRef = useRef({
    isBlinking: false,
    duration: 120, // ms
    lastBlinkTime: 0,
    nextBlinkDelay: 3000, // ms
  });

  // Eye movement dampening
  const eyeLookRef = useRef({ x: 0, y: 0 });

  const [dimensions, setDimensions] = useState({ width: 500, height: 500 });
  const [faceImageElement, setFaceImageElement] = useState<HTMLImageElement | null>(null);

  // Preload and cache custom face image
  useEffect(() => {
    if (!config.faceImage) {
      setFaceImageElement(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = config.faceImage;
    img.onload = () => {
      setFaceImageElement(img);
    };
    img.onerror = () => {
      console.error('Failed to load custom face image');
      setFaceImageElement(null);
    };
  }, [config.faceImage]);

  // Watch for container resizes
  useEffect(() => {
    if (!containerRef.current) return;

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        // Make it square based on smallest dimension to keep viewport stable
        const size = Math.max(320, Math.min(width, height, 600));
        setDimensions({ width: size, height: size });
      }
    });

    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  // Set up callback when canvas mounts or changes
  useEffect(() => {
    if (canvasRef.current && onCanvasReady) {
      onCanvasReady(canvasRef.current);
    }
  }, [canvasRef.current, onCanvasReady]);

  // Main high-performance render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let startTime = Date.now();

    const render = () => {
      const now = Date.now();
      const elapsed = now - startTime;

      // Handle blink state updates
      const blink = blinkStateRef.current;
      if (!blink.isBlinking && now - blink.lastBlinkTime > blink.nextBlinkDelay) {
        blink.isBlinking = true;
        blink.lastBlinkTime = now;
        blink.duration = 100 + Math.random() * 80; // 100-180ms blink
      } else if (blink.isBlinking && now - blink.lastBlinkTime > blink.duration) {
        blink.isBlinking = false;
        blink.nextBlinkDelay = 2000 + Math.random() * 4000; // blink again in 2-6s
      }

      // Smooth eye tracking lerp
      const rect = canvas.getBoundingClientRect();
      const lookTargetX = rect.width > 0 ? (lookAt.x / rect.width) * 500 : 250;
      const lookTargetY = rect.height > 0 ? (lookAt.y / rect.height) * 500 : 250;
      // Convert to normalized offsets from center of eyes (-10 to +10 range)
      const eyeDx = ((lookTargetX - 250) / 250) * 12;
      const eyeDy = ((lookTargetY - 210) / 210) * 8;
      
      eyeLookRef.current.x = lerp(eyeLookRef.current.x, Math.max(-12, Math.min(12, eyeDx)), 0.15);
      eyeLookRef.current.y = lerp(eyeLookRef.current.y, Math.max(-8, Math.min(8, eyeDy)), 0.15);

      // Idle head bobbing & breathing coordinates (subtle sinusoidal offsets)
      const bobY = Math.sin(elapsed * 0.003) * 3 + (audioAmplitude * 2); // subtle breathing, moves up slightly with volume
      const bobAngle = Math.cos(elapsed * 0.0015) * 0.006; // subtle side-to-side head tilt

      // Calculate Target Viseme Geometry
      let targetGeom = { ...VISEME_GEOMETRIES[activeViseme] };
      
      // Dynamic modification of viseme based on real-time amplitude
      if (activeViseme !== 'silence') {
        const amplitudeFactor = Math.max(0.4, Math.min(1.4, audioAmplitude * 4.0));
        targetGeom.height *= amplitudeFactor;
        targetGeom.width *= Math.max(0.8, Math.min(1.2, 0.7 + audioAmplitude * 1.5));
      }

      // Interpolate current mouth shape towards target
      // Faster lerp for sharp onset consonant transitions, slightly slower for vowel releases
      const interpolationSpeed = activeViseme === 'silence' ? 0.22 : 0.35;
      currentGeometryRef.current = lerpGeometry(
        currentGeometryRef.current,
        targetGeom,
        interpolationSpeed
      );

      // Canvas Draw Operation
      drawScene(ctx, config, currentGeometryRef.current, blink.isBlinking, eyeLookRef.current, bobY, bobAngle, backgroundType);

      animationRef.current = requestAnimationFrame(render);
    };

    animationRef.current = requestAnimationFrame(render);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [config, activeViseme, audioAmplitude, lookAt, backgroundType, faceImageElement]);

  // Scene drawer
  const drawScene = (
    ctx: CanvasRenderingContext2D,
    cfg: AvatarConfig,
    mouthGeom: MouthGeometry,
    isBlinking: boolean,
    eyeLook: { x: number; y: number },
    bobY: number,
    bobAngle: number,
    bgType: 'gradient' | 'studio' | 'green_screen' | 'transparent'
  ) => {
    // 1. Draw Background
    ctx.clearRect(0, 0, 500, 500);
    
    if (bgType === 'green_screen') {
      ctx.fillStyle = '#00FF00'; // pure chroma-key green
      ctx.fillRect(0, 0, 500, 500);
    } else if (bgType === 'studio') {
      const grad = ctx.createRadialGradient(250, 250, 50, 250, 250, 300);
      grad.addColorStop(0, '#1e293b');
      grad.addColorStop(1, '#0f172a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 500, 500);
    } else if (bgType === 'gradient') {
      const grad = ctx.createLinearGradient(0, 0, 500, 500);
      grad.addColorStop(0, '#f8fafc');
      grad.addColorStop(1, '#e2e8f0');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 500, 500);
    } // transparent has no backing color

    // Save state for head-level rotations/translations (bobbing, breathing)
    ctx.save();
    
    // Setup camera pivot at neck base
    ctx.translate(250, 420);
    ctx.rotate(bobAngle);
    ctx.translate(-250, -420 + bobY);

    // 2. Neck
    ctx.fillStyle = darkenColor(cfg.skinColor, 20);
    ctx.beginPath();
    ctx.moveTo(210, 330);
    ctx.lineTo(290, 330);
    ctx.lineTo(310, 430);
    ctx.lineTo(190, 430);
    ctx.closePath();
    ctx.fill();

    // Subtle neck shadow
    ctx.fillStyle = darkenColor(cfg.skinColor, 32);
    ctx.beginPath();
    ctx.moveTo(210, 330);
    ctx.quadraticCurveTo(250, 350, 290, 330);
    ctx.lineTo(290, 355);
    ctx.quadraticCurveTo(250, 375, 210, 355);
    ctx.closePath();
    ctx.fill();

    // 3. Shoulders / Clothing
    ctx.fillStyle = '#3b82f6'; // vibrant blue shirt default
    ctx.beginPath();
    ctx.moveTo(110, 440);
    ctx.quadraticCurveTo(250, 410, 390, 440);
    ctx.lineTo(410, 500);
    ctx.lineTo(90, 500);
    ctx.closePath();
    ctx.fill();

    // V-neck shirt opening
    ctx.fillStyle = cfg.skinColor;
    ctx.beginPath();
    ctx.moveTo(230, 420);
    ctx.lineTo(270, 420);
    ctx.lineTo(250, 445);
    ctx.closePath();
    ctx.fill();

    // V-neck trim
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(225, 420);
    ctx.lineTo(250, 448);
    ctx.lineTo(275, 420);
    ctx.stroke();

    // 4. Back Hair (For long hair styles)
    if (cfg.hairStyle === 'long' || cfg.hairStyle === 'curly' || cfg.hairStyle === 'ponytail') {
      drawBackHair(ctx, cfg.hairStyle, cfg.hairColor);
    }

    // 5. Head Shape Base
    ctx.fillStyle = cfg.skinColor;
    ctx.beginPath();
    const centerX = 250;
    const centerY = 240;
    const rX = 110; // head horizontal radius
    const rY = 142; // head vertical radius

    if (cfg.faceShape === 'oval') {
      ctx.ellipse(centerX, centerY, rX, rY, 0, 0, Math.PI * 2);
    } else if (cfg.faceShape === 'round') {
      ctx.ellipse(centerX, centerY, rX + 6, rY - 10, 0, 0, Math.PI * 2);
    } else if (cfg.faceShape === 'square') {
      // Draw square jaw
      ctx.moveTo(centerX - rX, centerY - rY + 50);
      ctx.bezierCurveTo(centerX - rX, centerY + rY - 40, centerX - rX + 15, centerY + rY, centerX - 50, centerY + rY);
      ctx.lineTo(centerX + 50, centerY + rY);
      ctx.bezierCurveTo(centerX + rX - 15, centerY + rY, centerX + rX, centerY + rY - 40, centerX + rX, centerY - rY + 50);
      ctx.quadraticCurveTo(centerX + rX, centerY - rY, centerX, centerY - rY);
      ctx.quadraticCurveTo(centerX - rX, centerY - rY, centerX - rX, centerY - rY + 50);
    } else if (cfg.faceShape === 'heart') {
      // Draw pointed chin, wider temples
      ctx.moveTo(centerX, centerY - rY);
      ctx.bezierCurveTo(centerX + rX + 25, centerY - rY, centerX + rX, centerY - 20, centerX + rX - 10, centerY + 30);
      ctx.bezierCurveTo(centerX + rX - 20, centerY + 100, centerX + 30, centerY + rY, centerX, centerY + rY + 5);
      ctx.bezierCurveTo(centerX - 30, centerY + rY, centerX - rX + 20, centerY + 100, centerX - rX + 10, centerY + 30);
      ctx.bezierCurveTo(centerX - rX, centerY - 20, centerX - rX - 25, centerY - rY, centerX, centerY - rY);
    }
    ctx.closePath();
    ctx.fill();

    // Render custom face image inside head shape if loaded
    if (faceImageElement) {
      ctx.save();
      ctx.clip(); // Mask image within the head outline path

      const scale = (cfg.faceImageScale ?? 100) / 100;
      const offsetX = cfg.faceImageOffsetX ?? 0;
      const offsetY = cfg.faceImageOffsetY ?? 0;

      const drawWidth = rX * 2 * scale;
      const drawHeight = rY * 2 * scale;
      const drawX = centerX - rX - (drawWidth - rX * 2) / 2 + offsetX;
      const drawY = centerY - rY - (drawHeight - rY * 2) / 2 + offsetY;

      // Draw image using cover fit calculations
      const imgW = faceImageElement.width;
      const imgH = faceImageElement.height;
      const imgRatio = imgW / imgH;
      const destRatio = drawWidth / drawHeight;

      let sW = imgW;
      let sH = imgH;
      let sx = 0;
      let sy = 0;

      if (imgRatio > destRatio) {
        sW = imgH * destRatio;
        sx = (imgW - sW) / 2;
      } else {
        sH = imgW / destRatio;
        sy = (imgH - sH) / 2;
      }

      try {
        ctx.drawImage(
          faceImageElement,
          sx, sy, sW, sH,
          drawX, drawY, drawWidth, drawHeight
        );
      } catch (err) {
        console.error('Failed to render custom face image onto canvas:', err);
      }

      ctx.restore();
    }

    // Subtle face blush / dimensional shadows
    ctx.fillStyle = '#ff6b6b';
    ctx.globalAlpha = 0.12;
    // Cheek Blush left
    ctx.beginPath();
    ctx.arc(180, 275, 22, 0, Math.PI * 2);
    ctx.fill();
    // Cheek Blush right
    ctx.beginPath();
    ctx.arc(320, 275, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1.0;

    // Ears
    ctx.fillStyle = cfg.skinColor;
    // Left ear
    ctx.beginPath();
    ctx.ellipse(centerX - rX - 4, centerY + 10, 14, 26, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = darkenColor(cfg.skinColor, 12);
    ctx.lineWidth = 2;
    ctx.stroke();
    // Left Ear Inner shadow
    ctx.fillStyle = darkenColor(cfg.skinColor, 15);
    ctx.beginPath();
    ctx.ellipse(centerX - rX - 3, centerY + 10, 7, 14, -0.05, 0, Math.PI * 2);
    ctx.fill();

    // Right ear
    ctx.fillStyle = cfg.skinColor;
    ctx.beginPath();
    ctx.ellipse(centerX + rX + 4, centerY + 10, 14, 26, 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Right Ear Inner shadow
    ctx.fillStyle = darkenColor(cfg.skinColor, 15);
    ctx.beginPath();
    ctx.ellipse(centerX + rX + 3, centerY + 10, 7, 14, 0.05, 0, Math.PI * 2);
    ctx.fill();

    // Earrings accessory
    if (cfg.accessory === 'earrings') {
      ctx.fillStyle = '#fbbf24'; // beautiful gold
      ctx.beginPath();
      ctx.arc(centerX - rX - 6, centerY + 30, 6, 0, Math.PI * 2);
      ctx.arc(centerX + rX + 6, centerY + 30, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. Eyes (Left: 195, Y=215, Right: 305, Y=215)
    const eyeY = 215;
    const eyeSpacing = 55;
    drawEye(ctx, cfg, centerX - eyeSpacing, eyeY, isBlinking, eyeLook, cfg.expression);
    drawEye(ctx, cfg, centerX + eyeSpacing, eyeY, isBlinking, eyeLook, cfg.expression);

    // 7. Eyebrows
    drawEyebrow(ctx, cfg.eyebrowStyle, cfg.eyebrowColor, centerX - eyeSpacing, eyeY - 26, 'left', cfg.expression);
    drawEyebrow(ctx, cfg.eyebrowStyle, cfg.eyebrowColor, centerX + eyeSpacing, eyeY - 26, 'right', cfg.expression);

    // 8. Nose
    drawNose(ctx, cfg.noseStyle, centerX, centerY + 20, cfg.skinColor);

    // 9. Dynamic Lip-Synced Mouth
    const mouthY = 302;
    drawLipsAndOralCavity(ctx, mouthGeom, centerX, mouthY, cfg.skinColor);

    // 10. Facial Hair (stubble/beard fits over mouth/chin)
    if (cfg.facialHair !== 'none') {
      drawFacialHair(ctx, cfg.facialHair, cfg.facialHairColor, centerX, centerY, rX, rY);
    }

    // 11. Front Hair (Styles drawn on top of the head)
    drawFrontHair(ctx, cfg.hairStyle, cfg.hairColor, centerX, centerY - rY + 10);

    // 12. Head Accessories
    if (cfg.accessory === 'headband') {
      ctx.strokeStyle = cfg.accessoryColor;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      // Curved band over crown
      ctx.arc(centerX, centerY - 60, 94, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }

    if (cfg.accessory === 'glasses_classic' || cfg.accessory === 'glasses_round') {
      drawGlasses(ctx, cfg.accessory, cfg.accessoryColor, centerX, eyeY, eyeSpacing);
    }

    ctx.restore();
  };

  // Sub-drawing helpers
  const drawBackHair = (ctx: CanvasRenderingContext2D, style: HairStyle, color: string) => {
    ctx.fillStyle = darkenColor(color, 15); // slightly darker hair behind head for depth
    ctx.beginPath();
    if (style === 'long') {
      // Long flowy locks down shoulders
      ctx.moveTo(130, 180);
      ctx.bezierCurveTo(80, 240, 90, 360, 110, 450);
      ctx.lineTo(180, 450);
      ctx.quadraticCurveTo(155, 300, 160, 200);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(370, 180);
      ctx.bezierCurveTo(420, 240, 410, 360, 390, 450);
      ctx.lineTo(320, 450);
      ctx.quadraticCurveTo(345, 300, 340, 200);
      ctx.closePath();
      ctx.fill();
    } else if (style === 'curly') {
      // Bouncy curly hair outline
      for (let side = 0; side < 2; side++) {
        const sign = side === 0 ? -1 : 1;
        const hCenterX = 250 + sign * 115;
        ctx.beginPath();
        ctx.arc(hCenterX, 220, 45, 0, Math.PI * 2);
        ctx.arc(hCenterX, 280, 50, 0, Math.PI * 2);
        ctx.arc(hCenterX, 340, 45, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (style === 'ponytail') {
      // High ponytail puffing out from side-back
      ctx.beginPath();
      ctx.moveTo(270, 130);
      ctx.bezierCurveTo(360, 100, 390, 210, 370, 300);
      ctx.bezierCurveTo(340, 280, 310, 200, 280, 165);
      ctx.closePath();
      ctx.fill();
      
      // Hair tie
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.ellipse(274, 142, 6, 12, -0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const drawEye = (
    ctx: CanvasRenderingContext2D,
    cfg: AvatarConfig,
    cx: number,
    cy: number,
    isBlinking: boolean,
    look: { x: number; y: number },
    expression: AvatarExpression
  ) => {
    ctx.save();

    // Eye outer shape
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#2b1a0d';
    ctx.lineWidth = 1.5;

    if (isBlinking) {
      // Drawn as a closed curved line
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 18, cy);
      ctx.quadraticCurveTo(cx, cy + 3, cx + 18, cy);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Normal eye path
    ctx.beginPath();
    ctx.moveTo(cx - 19, cy);
    if (cfg.eyeShape === 'round') {
      ctx.quadraticCurveTo(cx, cy - 14, cx + 19, cy);
      ctx.quadraticCurveTo(cx, cy + 14, cx - 19, cy);
    } else if (cfg.eyeShape === 'almond') {
      ctx.quadraticCurveTo(cx, cy - 9, cx + 19, cy - 2);
      ctx.quadraticCurveTo(cx, cy + 9, cx - 19, cy);
    } else { // normal
      ctx.quadraticCurveTo(cx, cy - 11, cx + 19, cy);
      ctx.quadraticCurveTo(cx, cy + 11, cx - 19, cy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Clip iris drawing to the inside of the eye whites
    ctx.clip();

    // Iris (Eye color)
    ctx.fillStyle = cfg.eyeColor;
    ctx.beginPath();
    // Centered with dampened look offset
    ctx.arc(cx + look.x, cy + look.y, 10, 0, Math.PI * 2);
    ctx.fill();

    // Pupil
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(cx + look.x * 1.1, cy + look.y * 1.1, 5, 0, Math.PI * 2);
    ctx.fill();

    // Shiny Catchlight Reflection (essential for "live" high fidelity feel)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx + look.x - 3.5, cy + look.y - 3.5, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Eyelid crease shadow on top
    ctx.strokeStyle = darkenColor(cfg.skinColor, 20);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 18, cy - 7);
    ctx.quadraticCurveTo(cx, cy - 14, cx + 18, cy - 7);
    ctx.stroke();
  };

  const drawEyebrow = (
    ctx: CanvasRenderingContext2D,
    style: EyebrowStyle,
    color: string,
    cx: number,
    cy: number,
    side: 'left' | 'right',
    expression: AvatarExpression
  ) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = style === 'thick' ? 4.5 : 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const sign = side === 'left' ? -1 : 1;
    let eyebrowOffset = 0;
    let angleOffset = 0;

    // Apply expressions to eyebrows
    if (expression === 'surprise') {
      eyebrowOffset = -10; // Raised high
    } else if (expression === 'angry') {
      eyebrowOffset = 3;   // Lowered
      angleOffset = sign * 0.28; // Tilted inwards angrily
    } else if (expression === 'sad') {
      eyebrowOffset = -2;
      angleOffset = -sign * 0.22; // Tilted upwards sad
    } else if (expression === 'happy') {
      eyebrowOffset = -3;
    }

    ctx.translate(cx, cy + eyebrowOffset);
    ctx.rotate(angleOffset);

    ctx.beginPath();
    if (style === 'arched') {
      ctx.moveTo(-18 * sign, 1);
      ctx.quadraticCurveTo(0, -7, 18 * sign, 1);
    } else if (style === 'curved') {
      ctx.moveTo(-18 * sign, 0);
      ctx.quadraticCurveTo(0, -5, 18 * sign, -1);
    } else if (style === 'flat') {
      ctx.moveTo(-18 * sign, -2);
      ctx.lineTo(18 * sign, -3);
    } else { // thick / default
      ctx.moveTo(-18 * sign, 1);
      ctx.quadraticCurveTo(0, -6, 18 * sign, 0);
    }
    ctx.stroke();
    ctx.restore();
  };

  const drawNose = (
    ctx: CanvasRenderingContext2D,
    style: NoseStyle,
    cx: number,
    cy: number,
    skinColor: string
  ) => {
    ctx.strokeStyle = darkenColor(skinColor, 25);
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';

    ctx.beginPath();
    if (style === 'straight') {
      // long nose bridge
      ctx.moveTo(cx - 5, cy - 35);
      ctx.lineTo(cx - 5, cy);
      ctx.quadraticCurveTo(cx, cy + 4, cx + 5, cy);
    } else if (style === 'wide') {
      // wider nostrils
      ctx.moveTo(cx - 11, cy - 10);
      ctx.quadraticCurveTo(cx - 10, cy, cx, cy + 1);
      ctx.quadraticCurveTo(cx + 10, cy, cx + 11, cy - 10);
      // Nostril wings
      ctx.moveTo(cx - 14, cy - 3);
      ctx.quadraticCurveTo(cx - 12, cy - 5, cx - 10, cy - 3);
      ctx.moveTo(cx + 10, cy - 3);
      ctx.quadraticCurveTo(cx + 12, cy - 5, cx + 14, cy - 3);
    } else { // button
      ctx.moveTo(cx - 6, cy - 6);
      ctx.quadraticCurveTo(cx, cy, cx + 6, cy - 6);
    }
    ctx.stroke();
  };

  const drawLipsAndOralCavity = (
    ctx: CanvasRenderingContext2D,
    m: MouthGeometry,
    cx: number,
    cy: number,
    skinColor: string
  ) => {
    const halfW = m.width / 2;
    const halfH = m.height / 2;

    const leftX = cx - halfW;
    const rightX = cx + halfW;
    const midY = cy + m.cornerY;

    // A. ORAL CAVITY (Inner mouth dark red/black background, drawn ONLY if mouth is open)
    if (m.height > 1) {
      ctx.save();
      
      // Clip to inner mouth shape
      ctx.beginPath();
      ctx.moveTo(leftX, midY);
      // Upper inner path
      ctx.bezierCurveTo(
        cx - halfW * 0.5, cy - halfH - m.upperLipCurvature * 0.4,
        cx + halfW * 0.5, cy - halfH - m.upperLipCurvature * 0.4,
        rightX, midY
      );
      // Lower inner path
      ctx.bezierCurveTo(
        cx + halfW * 0.5, cy + halfH + m.lowerLipCurvature * 0.4,
        cx - halfW * 0.5, cy + halfH + m.lowerLipCurvature * 0.4,
        leftX, midY
      );
      ctx.closePath();
      
      // Fill throat cavity
      ctx.fillStyle = '#3a0c0c'; // deep maroon cavity
      ctx.fill();

      // Clip to throat area for internal components (Teeth, Tongue)
      ctx.clip();

      // 1. Tongue
      if (m.tongueVisible > 0.05) {
        ctx.fillStyle = '#ff6b8b'; // pink tongue
        ctx.beginPath();
        ctx.ellipse(cx, cy + halfH * 0.5 + 4, halfW * 0.7, halfH * 0.6 * m.tongueVisible, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#e04f70';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // 2. Upper Teeth (pearly white, drawn in upper part of cavity)
      if (m.teethOpen > 0.05) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(cx - halfW * 0.62, cy - halfH * 0.7);
        ctx.lineTo(cx + halfW * 0.62, cy - halfH * 0.7);
        // Tooth curve down
        const teethExposureHeight = halfH * 0.55 * m.teethOpen;
        ctx.bezierCurveTo(
          cx + halfW * 0.5, cy - halfH * 0.7 + teethExposureHeight,
          cx - halfW * 0.5, cy - halfH * 0.7 + teethExposureHeight,
          cx - halfW * 0.62, cy - halfH * 0.7
        );
        ctx.closePath();
        ctx.fill();
        
        // Vertical lines for teeth separation (subtle gray)
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 0.85;
        const spacing = halfW * 0.22;
        ctx.beginPath();
        for (let i = -2; i <= 2; i++) {
          ctx.moveTo(cx + i * spacing, cy - halfH * 0.7);
          ctx.lineTo(cx + i * spacing, cy - halfH * 0.7 + teethExposureHeight - 1);
        }
        ctx.stroke();
      }

      ctx.restore();
    }

    // B. LIPS (Upper and Lower Lips drawn on top of the cavity)
    const lipColor = darkenColor(skinColor, 28);
    const lipHighlight = darkenColor(skinColor, 12);
    ctx.strokeStyle = darkenColor(skinColor, 38);
    ctx.lineWidth = 1.5;

    // 1. Lower Lip
    ctx.fillStyle = lipColor;
    ctx.beginPath();
    ctx.moveTo(leftX, midY);
    // Lower inner boundary
    ctx.bezierCurveTo(
      cx - halfW * 0.5, cy + halfH,
      cx + halfW * 0.5, cy + halfH,
      rightX, midY
    );
    // Lower outer boundary (full volume lip)
    const lowerLipThickness = Math.max(7, 14 - halfH * 0.1);
    ctx.bezierCurveTo(
      cx + halfW * 0.5, cy + halfH + lowerLipThickness,
      cx - halfW * 0.5, cy + halfH + lowerLipThickness,
      leftX, midY
    );
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 2. Upper Lip (Cupid's Bow)
    ctx.beginPath();
    ctx.moveTo(leftX, midY);
    // Upper inner boundary
    ctx.bezierCurveTo(
      cx - halfW * 0.5, cy - halfH,
      cx + halfW * 0.5, cy - halfH,
      rightX, midY
    );
    // Upper outer boundary (Cupid's bow peak)
    const upperLipThickness = Math.max(6, 12 - halfH * 0.1);
    ctx.bezierCurveTo(
      cx + halfW * 0.4, cy - halfH - upperLipThickness + 1,
      cx + halfW * 0.12, cy - halfH - upperLipThickness,
      cx, cy - halfH - upperLipThickness + 3.5 // middle dip
    );
    ctx.bezierCurveTo(
      cx - halfW * 0.12, cy - halfH - upperLipThickness,
      cx - halfW * 0.4, cy - halfH - upperLipThickness + 1,
      leftX, midY
    );
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle lip texture shine highlight
    if (m.height < 15) {
      ctx.fillStyle = lipHighlight;
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy + halfH + 4, halfW * 0.45, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1.0;
    }
  };

  const drawFacialHair = (
    ctx: CanvasRenderingContext2D,
    style: FacialHairStyle,
    color: string,
    cx: number,
    cy: number,
    rX: number,
    rY: number
  ) => {
    ctx.fillStyle = color;
    ctx.save();

    if (style === 'mustache') {
      // Smart curved mustache above mouth
      ctx.beginPath();
      ctx.moveTo(cx - 38, cy + 50);
      ctx.quadraticCurveTo(cx - 18, cy + 40, cx, cy + 49);
      ctx.quadraticCurveTo(cx + 18, cy + 40, cx + 38, cy + 50);
      ctx.quadraticCurveTo(cx + 20, cy + 58, cx, cy + 51);
      ctx.quadraticCurveTo(cx - 20, cy + 58, cx - 38, cy + 50);
      ctx.closePath();
      ctx.fill();
    } else if (style === 'beard_full') {
      // Full bushy beard outline conforming to lower face
      ctx.globalAlpha = 0.98;
      ctx.beginPath();
      ctx.moveTo(cx - rX + 4, cy + 10); // cheek bone left
      ctx.quadraticCurveTo(cx - rX - 5, cy + rY * 0.6, cx - 50, cy + rY + 12);
      ctx.lineTo(cx + 50, cy + rY + 12);
      ctx.quadraticCurveTo(cx + rX + 5, cy + rY * 0.6, cx + rX - 4, cy + 10); // cheek bone right
      ctx.lineTo(cx + rX - 16, cy + 30);
      ctx.quadraticCurveTo(cx + rX - 10, cy + rY * 0.5, cx + 40, cy + rY - 14);
      ctx.lineTo(cx - 40, cy + rY - 14);
      ctx.quadraticCurveTo(cx - rX + 10, cy + rY * 0.5, cx - rX + 16, cy + 30);
      ctx.closePath();
      ctx.fill();

      // mustache as part of full beard
      ctx.beginPath();
      ctx.moveTo(cx - 36, cy + 48);
      ctx.quadraticCurveTo(cx - 18, cy + 38, cx, cy + 47);
      ctx.quadraticCurveTo(cx + 18, cy + 38, cx + 36, cy + 48);
      ctx.quadraticCurveTo(cx + 20, cy + 56, cx, cy + 50);
      ctx.quadraticCurveTo(cx - 20, cy + 56, cx - 36, cy + 48);
      ctx.closePath();
      ctx.fill();
    } else if (style === 'stubble') {
      // Low opacity shadow over the beard area
      ctx.fillStyle = '#000000';
      ctx.globalAlpha = 0.16; // soft shadow
      ctx.beginPath();
      ctx.moveTo(cx - rX + 3, cy + 15);
      ctx.quadraticCurveTo(cx - rX, cy + rY * 0.65, cx - 45, cy + rY + 5);
      ctx.lineTo(cx + 45, cy + rY + 5);
      ctx.quadraticCurveTo(cx + rX, cy + rY * 0.65, cx + rX - 3, cy + 15);
      ctx.lineTo(cx + rX - 15, cy + 35);
      ctx.quadraticCurveTo(cx + rX - 10, cy + rY * 0.5, cx + 35, cy + rY - 10);
      ctx.lineTo(cx - 35, cy + rY - 10);
      ctx.quadraticCurveTo(cx - rX + 10, cy + rY * 0.5, cx - rX + 15, cy + 35);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  };

  const drawFrontHair = (ctx: CanvasRenderingContext2D, style: HairStyle, color: string, cx: number, cyY: number) => {
    ctx.fillStyle = color;
    ctx.strokeStyle = darkenColor(color, 12);
    ctx.lineWidth = 1;

    ctx.save();
    ctx.translate(cx, cyY);

    if (style === 'short') {
      // Spiky/parted smart short hair
      ctx.beginPath();
      ctx.moveTo(-112, 10);
      ctx.bezierCurveTo(-110, -50, -50, -110, 0, -110);
      ctx.bezierCurveTo(50, -110, 110, -50, 112, 10);
      // bangs / spikes on forehead
      ctx.lineTo(95, 0);
      ctx.quadraticCurveTo(70, -25, 50, -15);
      ctx.quadraticCurveTo(25, -35, 0, -10);
      ctx.quadraticCurveTo(-25, -35, -50, -15);
      ctx.quadraticCurveTo(-70, -25, -95, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (style === 'long') {
      // Long bangs parted on the side
      ctx.beginPath();
      ctx.moveTo(-112, 10);
      ctx.bezierCurveTo(-110, -50, -50, -110, 0, -110);
      ctx.bezierCurveTo(50, -110, 110, -50, 112, 10);
      ctx.lineTo(95, 12);
      ctx.bezierCurveTo(80, -30, 40, -45, 0, -35); // side part curve
      ctx.bezierCurveTo(-40, -45, -80, -30, -95, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (style === 'curly') {
      // Fluffy clouds on top of head
      ctx.beginPath();
      ctx.arc(-80, -40, 42, 0, Math.PI * 2);
      ctx.arc(-40, -85, 46, 0, Math.PI * 2);
      ctx.arc(40, -85, 46, 0, Math.PI * 2);
      ctx.arc(80, -40, 42, 0, Math.PI * 2);
      ctx.arc(0, -60, 52, 0, Math.PI * 2);
      ctx.fill();
      
      // curly ringlets bangs
      ctx.beginPath();
      ctx.arc(-55, -5, 14, 0, Math.PI * 2);
      ctx.arc(-15, -12, 16, 0, Math.PI * 2);
      ctx.arc(20, -12, 16, 0, Math.PI * 2);
      ctx.arc(55, -5, 14, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === 'ponytail') {
      // Slicked back styling on head
      ctx.beginPath();
      ctx.moveTo(-112, 10);
      ctx.bezierCurveTo(-110, -58, -50, -102, 0, -102);
      ctx.bezierCurveTo(50, -102, 110, -58, 112, 10);
      ctx.quadraticCurveTo(80, -15, 60, -30);
      ctx.quadraticCurveTo(0, -15, -60, -30);
      ctx.quadraticCurveTo(-80, -15, -112, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (style === 'afro') {
      // Perfectly spherical large afro
      ctx.beginPath();
      ctx.arc(0, -35, 126, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === 'bob') {
      // Modern chic bob cutting across chin
      ctx.beginPath();
      ctx.moveTo(-114, 10);
      ctx.bezierCurveTo(-112, -75, -50, -112, 0, -112);
      ctx.bezierCurveTo(50, -112, 112, -75, 114, 10);
      // framing cheeks down to jaw
      ctx.lineTo(112, 115);
      ctx.bezierCurveTo(105, 115, 95, 30, 85, 10);
      ctx.bezierCurveTo(50, -25, -50, -25, -85, 10);
      ctx.bezierCurveTo(-95, 30, -105, 115, -112, 115);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (style === 'bald') {
      // nothing drawn on top, is bald!
    }

    ctx.restore();
  };

  const drawGlasses = (
    ctx: CanvasRenderingContext2D,
    type: AccessoryType,
    color: string,
    cx: number,
    cy: number,
    eyeSpacing: number
  ) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';

    const lx = cx - eyeSpacing;
    const rx = cx + eyeSpacing;

    if (type === 'glasses_classic') {
      // Rectangular frames
      ctx.strokeRect(lx - 22, cy - 14, 44, 28);
      ctx.strokeRect(rx - 22, cy - 14, 44, 28);
      
      // Bridge
      ctx.beginPath();
      ctx.moveTo(lx + 22, cy - 2);
      ctx.lineTo(rx - 22, cy - 2);
      ctx.stroke();

      // Temple hinges extending outwards
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(lx - 22, cy - 3);
      ctx.quadraticCurveTo(lx - 34, cy - 8, lx - 44, cy);
      ctx.moveTo(rx + 22, cy - 3);
      ctx.quadraticCurveTo(rx + 34, cy - 8, rx + 44, cy);
      ctx.stroke();
    } else if (type === 'glasses_round') {
      // Elegant round/circular glasses
      ctx.beginPath();
      ctx.arc(lx, cy, 21, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(rx, cy, 21, 0, Math.PI * 2);
      ctx.stroke();

      // Bridge arch
      ctx.beginPath();
      ctx.moveTo(lx + 21, cy - 3);
      ctx.quadraticCurveTo(cx, cy - 8, rx - 21, cy - 3);
      ctx.stroke();

      // Temples
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(lx - 21, cy);
      ctx.quadraticCurveTo(lx - 32, cy - 6, lx - 44, cy + 2);
      ctx.moveTo(rx + 21, cy);
      ctx.quadraticCurveTo(rx + 32, cy - 6, rx + 44, cy + 2);
      ctx.stroke();
    }
  };

  // Helper color darken utility for 2D shadows/lip outlines
  const darkenColor = (col: string, amt: number): string => {
    // If it's a hex
    if (col.startsWith('#')) {
      let num = parseInt(col.slice(1), 16);
      let r = (num >> 16) - amt;
      let g = ((num >> 8) & 0x00ff) - amt;
      let b = (num & 0x0000ff) - amt;
      
      r = Math.max(0, Math.min(255, r));
      g = Math.max(0, Math.min(255, g));
      b = Math.max(0, Math.min(255, b));
      
      return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
    }
    return col; // fallback
  };

  return (
    <div 
      ref={containerRef} 
      className="relative w-full aspect-square flex items-center justify-center bg-transparent rounded-xl overflow-hidden"
      id="avatar-canvas-container"
    >
      <canvas
        ref={canvasRef}
        width={500}
        height={500}
        className="w-full h-full max-w-[500px] max-h-[500px] rounded-xl shadow-2xl border border-[#1F2937] bg-black/40 backdrop-blur-md"
        id="avatar-render-canvas"
      />
    </div>
  );
};
