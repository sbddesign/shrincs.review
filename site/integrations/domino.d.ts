// @mixmark-io/domino (Turndown's HTML parser) ships its types as `declare module "domino"`; this names the real package.
declare module "@mixmark-io/domino" {
  export function createDocument(html?: string, force?: boolean): Document;
}
