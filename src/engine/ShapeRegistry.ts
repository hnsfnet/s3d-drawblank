import type { Shape as ShapeData, ToolType } from '../types';
import { BaseShape } from './BaseShape';
import { RectangleShape, CircleShape, LineShape, PenShape, TextShape } from './shapes';

export interface ToolMeta {
  type: ToolType;
  icon: string;
  label: string;
  shapeType?: ShapeData['type'];
  needsDragToCreate?: boolean;
}

type ShapeCtor = {
  new (data: any): BaseShape;
  deserialize(data: any): BaseShape;
};

export class ShapeRegistry {
  private static _shapeCtors = new Map<ShapeData['type'], ShapeCtor>();
  private static _tools: ToolMeta[] = [];
  private static _toolsMap = new Map<ToolType, ToolMeta>();

  static registerShape(type: ShapeData['type'], ctor: ShapeCtor) {
    this._shapeCtors.set(type, ctor);
  }

  static registerTool(meta: ToolMeta) {
    this._tools.push(meta);
    this._toolsMap.set(meta.type, meta);
  }

  static create(data: ShapeData): BaseShape {
    const Ctor = this._shapeCtors.get(data.type);
    if (!Ctor) throw new Error(`Unknown shape type: ${data.type}`);
    return new Ctor(data) as BaseShape;
  }

  static deserialize(data: ShapeData): BaseShape {
    const Ctor = this._shapeCtors.get(data.type);
    if (!Ctor) throw new Error(`Unknown shape type: ${data.type}`);
    return (Ctor as any).deserialize(data);
  }

  static getTools(): ToolMeta[] {
    return this._tools;
  }

  static getTool(type: ToolType): ToolMeta | undefined {
    return this._toolsMap.get(type);
  }
}

ShapeRegistry.registerShape('rectangle', RectangleShape);
ShapeRegistry.registerShape('circle', CircleShape);
ShapeRegistry.registerShape('line', LineShape);
ShapeRegistry.registerShape('pen', PenShape);
ShapeRegistry.registerShape('text', TextShape);

ShapeRegistry.registerTool({ type: 'select', icon: '↖', label: '选择' });
ShapeRegistry.registerTool({ type: 'pen', icon: '✏️', label: '画笔', shapeType: 'pen', needsDragToCreate: true });
ShapeRegistry.registerTool({ type: 'eraser', icon: '🧹', label: '橡皮擦', shapeType: 'pen', needsDragToCreate: true });
ShapeRegistry.registerTool({ type: 'line', icon: '／', label: '直线', shapeType: 'line', needsDragToCreate: true });
ShapeRegistry.registerTool({ type: 'rectangle', icon: '▭', label: '矩形', shapeType: 'rectangle', needsDragToCreate: true });
ShapeRegistry.registerTool({ type: 'circle', icon: '◯', label: '圆形', shapeType: 'circle', needsDragToCreate: true });
ShapeRegistry.registerTool({ type: 'text', icon: 'T', label: '文本', shapeType: 'text' });
