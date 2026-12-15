// Gera o bundle único da função da Vercel (api/_bundle.mjs). O Nest 12 é só ESM e o throttler é CJS
// (require() de ESM falha em runtime), então tudo é empacotado num arquivo e nada é carregado por
// require depois. O esbuild não emite metadados de decorators; o SWC (devDependency) emite.
import { build } from "esbuild";
import { readFile } from "node:fs/promises";
import { transform } from "@swc/core";

const swcDecorators = {
  name: "swc-decorators",
  setup(b) {
    b.onLoad({ filter: /\.ts$/ }, async ({ path }) => {
      const { code } = await transform(await readFile(path, "utf8"), {
        filename: path,
        sourceMaps: false,
        jsc: {
          target: "es2022",
          parser: { syntax: "typescript", decorators: true },
          transform: { legacyDecorator: true, decoratorMetadata: true },
        },
      });
      return { contents: code, loader: "js" };
    });
  },
};

await build({
  entryPoints: ["src/serverless/vercel-entry.ts"],
  outfile: "api/_bundle.mjs",
  bundle: true,
  platform: "node",
  target: "node22",
  format: "esm",
  sourcemap: false,
  logLevel: "info",
  plugins: [swcDecorators],
  // Dependências opcionais do Nest, carregadas sob demanda em try/catch (a API não as usa).
  external: [
    "class-transformer",
    "class-validator",
    "@nestjs/microservices",
    "@nestjs/microservices/*",
    "@nestjs/websockets",
    "@nestjs/websockets/*",
    "@nestjs/platform-fastify",
    "@fastify/static",
    "@fastify/view",
  ],
  // Dependências CJS empacotadas precisam de require/__dirname dentro de um módulo ESM.
  banner: {
    js: [
      'import { createRequire as __cr } from "node:module";',
      'import { fileURLToPath as __fu } from "node:url";',
      'import { dirname as __dn } from "node:path";',
      "const require = __cr(import.meta.url);",
      "const __filename = __fu(import.meta.url);",
      "const __dirname = __dn(__filename);",
    ].join("\n"),
  },
});
