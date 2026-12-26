/**
 * Resolve um caminho de asset público respeitando o base do Vite.
 *
 * Em dev (base "/") o resultado é idêntico ao caminho root-relative
 * original ("/assets/..."). No build do GitHub Pages (base
 * "/MafiaLife/") o prefixo do subpath é aplicado, para imagens e sons
 * não darem 404 fora da raiz do domínio.
 *
 * O guard com `?.` mantém o módulo importável fora do Vite
 * (ex.: testes em Node via tsx, onde import.meta.env é undefined).
 */
export function assetPath(path: string): string {
  const base = import.meta.env?.BASE_URL ?? '/';
  return `${base}${path.replace(/^\//, '')}`;
}
