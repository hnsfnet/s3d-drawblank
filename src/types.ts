export type ToolType = 'select' | 'pen' | 'eraser' | 'rectangle' | 'circle' | 'line' | 'text';

export type ShapeType = 'pen' | 'rectangle' | 'circle' | 'line' | 'text';

export interface Point {
  x: number;
  y: number;
}

export interface BaseShape {
  id: string;
  type: ShapeType;
  x: number;
  y: number;
  width: number;
  height: number;
  strokeColor: string;
  fillColor: string;
  strokeWidth: number;
  opacity: number;
  locked: boolean;
  hidden: boolean;
  name: string;
}

export interface PenShape extends BaseShape {
  type: 'pen';
  points: Point[];
}

export interface RectangleShape extends BaseShape {
  type: 'rectangle';
}

export interface CircleShape extends BaseShape {
  type: 'circle';
}

export interface LineShape extends BaseShape {
  type: 'line';
  startPoint: Point;
  endPoint: Point;
}

export interface TextShape extends BaseShape {
  type: 'text';
  text: string;
  fontSize: number;
}

export type Shape = PenShape | RectangleShape | CircleShape | LineShape | TextShape;

export interface Viewport {
  offsetX: number;
  offsetY: number;
  scale: number;
}

export type ControlPointType = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

export interface ControlPoint {
  type: ControlPointType;
  x: number;
  y: number;
}

export type PageType = 'templates' | 'canvas';

export interface Template {
  id: string;
  name: string;
  description: string;
  thumbnail: string;
  shapes: Shape[];
  viewport: Viewport;
  isPreset: boolean;
  createdAt: number;
}

export interface CanvasData {
  shapes: Shape[];
  viewport: Viewport;
}
