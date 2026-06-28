/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type FaceShape = 'oval' | 'round' | 'square' | 'heart';
export type HairStyle = 'short' | 'long' | 'curly' | 'ponytail' | 'bald' | 'afro' | 'bob';
export type EyeShape = 'normal' | 'round' | 'almond' | 'closed';
export type EyebrowStyle = 'flat' | 'arched' | 'curved' | 'thick';
export type NoseStyle = 'button' | 'straight' | 'wide';
export type RestMouthStyle = 'smile' | 'neutral' | 'sad';
export type AccessoryType = 'none' | 'glasses_classic' | 'glasses_round' | 'earrings' | 'headband';
export type FacialHairStyle = 'none' | 'beard_full' | 'stubble' | 'mustache';
export type AvatarExpression = 'neutral' | 'happy' | 'surprise' | 'angry' | 'sad';

export interface AvatarConfig {
  id: string;
  name: string;
  skinColor: string;
  faceShape: FaceShape;
  hairStyle: HairStyle;
  hairColor: string;
  eyeShape: EyeShape;
  eyeColor: string;
  eyebrowStyle: EyebrowStyle;
  eyebrowColor: string;
  noseStyle: NoseStyle;
  restingMouth: RestMouthStyle;
  accessory: AccessoryType;
  accessoryColor: string;
  facialHair: FacialHairStyle;
  facialHairColor: string;
  expression: AvatarExpression;
  isCustom?: boolean;
  faceImage?: string;
  faceImageScale?: number;
  faceImageOffsetX?: number;
  faceImageOffsetY?: number;
}

// Representation of the physical geometry of the mouth, calculated dynamically
export interface MouthGeometry {
  width: number;
  height: number;
  cornerY: number;      // offset of mouth corners relative to center
  upperLipCurvature: number; // bezier control point offset
  lowerLipCurvature: number; // bezier control point offset
  teethOpen: number;    // how much teeth are visible (0 to 1)
  tongueVisible: number; // tongue exposure (0 to 1)
}

// Representing visemes (phonetic mouth positions)
export type VisemeType = 'silence' | 'ah' | 'ee' | 'oo' | 'fv' | 'teeth';

export interface VisemeConfig {
  type: VisemeType;
  geometry: MouthGeometry;
  label: string;
}

export interface AudioTrack {
  id: string;
  name: string;
  url: string;
  description: string;
  category: 'voice' | 'singing' | 'narration';
}

export interface SavedVideo {
  id: string;
  name: string;
  blobUrl: string;
  duration: number;
  createdAt: string;
  avatarName: string;
}
