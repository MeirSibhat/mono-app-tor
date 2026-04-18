declare module 'cors' {
  import { RequestHandler } from 'express';

  type CorsOriginCallback = (err: Error | null, allow?: boolean) => void;
  type StaticOrigin = string | boolean | RegExp | (string | boolean | RegExp)[];

  interface CorsOptions {
    origin?: StaticOrigin | ((origin: string | undefined, callback: CorsOriginCallback) => void);
    methods?: string | string[];
    allowedHeaders?: string | string[];
    exposedHeaders?: string | string[];
    credentials?: boolean;
    maxAge?: number;
    preflightContinue?: boolean;
    optionsSuccessStatus?: number;
  }

  function cors(options?: CorsOptions): RequestHandler;
  namespace cors {
    function corsWithOptions(options: CorsOptions): RequestHandler;
  }

  export = cors;
}
