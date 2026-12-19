declare module 'occt-import-js' {
  export interface OcctMesh {
    name?: string;
    color?: [number, number, number];
    attributes: {
      position: { array: Float32Array | number[] };
      normal?: { array: Float32Array | number[] };
    };
    index?: { array: Uint32Array | number[] };
  }
  export interface OcctResult {
    success: boolean;
    meshes: OcctMesh[];
  }
  export interface OcctModule {
    ReadStepFile: (content: Uint8Array, params: unknown) => OcctResult;
    ReadIgesFile: (content: Uint8Array, params: unknown) => OcctResult;
    ReadBrepFile: (content: Uint8Array, params: unknown) => OcctResult;
  }
  interface OcctFactoryOptions {
    locateFile?: (path: string, prefix: string) => string;
  }
  const factory: (options?: OcctFactoryOptions) => Promise<OcctModule>;
  export default factory;
}
